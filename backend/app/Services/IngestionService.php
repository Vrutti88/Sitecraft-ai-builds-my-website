<?php

namespace App\Services;

use App\Models\Project;
use App\Models\ProjectAsset;
use App\Models\ProjectSource;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Smalot\PdfParser\Parser as PdfParser;

class IngestionService
{
    private const BLOCKED_SOCIAL_DOMAINS = [
        'instagram.com',
        'facebook.com',
        'fb.com',
        'm.facebook.com',
        'linkedin.com',
        'tiktok.com',
        'x.com',
        'twitter.com',
    ];

    public function __construct(
        private readonly GeminiService $gemini
    ) {}

    /**
     * Save and extract an uploaded file (PDF, price list, CSV/TXT, or photo).
     */
    public function ingestUploadedFile(Project $project, UploadedFile $file, string $declaredKind = 'auto', bool $skipImageAi = false): ProjectAsset
    {
        $mime = $file->getMimeType() ?: 'application/octet-stream';
        $ext = strtolower($file->getClientOriginalExtension());
        $originalName = $file->getClientOriginalName();

        $isPdf = $ext === 'pdf' || str_contains($mime, 'pdf');
        $isTextDoc = in_array($ext, ['txt', 'csv', 'md', 'json'], true) || str_starts_with($mime, 'text/');
        $isImage = str_starts_with($mime, 'image/');

        $assetKind = match (true) {
            $declaredKind === 'price_list' => 'price_list',
            $isPdf => 'pdf',
            $isTextDoc => 'price_list',
            default => 'photo',
        };

        $path = $file->store("projects/{$project->id}", 'public');
        $publicUrl = '/storage/'.$path;
        $absolutePath = Storage::disk('public')->path($path);

        $asset = ProjectAsset::create([
            'project_id' => $project->id,
            'original_name' => $originalName,
            'storage_path' => $path,
            'public_url' => $publicUrl,
            'mime_type' => $mime,
            'size_bytes' => $file->getSize() ?: 0,
            'asset_kind' => $assetKind,
            'role' => $isImage && $assetKind !== 'price_list' ? 'gallery' : 'document',
            'sort_order' => $project->assets()->count(),
        ]);

        if ($isPdf) {
            $this->extractPdfSource($project, $asset, $absolutePath);
        } elseif ($isTextDoc) {
            $text = mb_substr((string) file_get_contents($absolutePath), 0, 20000);
            ProjectSource::create([
                'project_id' => $project->id,
                'type' => 'price_list',
                'label' => "Uploaded File: {$originalName}",
                'status' => trim($text) !== '' ? 'parsed' : 'partial',
                'status_message' => trim($text) !== '' ? 'Text/price list parsed.' : 'File appeared empty.',
                'extracted_text' => $text,
            ]);
        } elseif ($isImage && ! $skipImageAi) {
            $analysis = $this->gemini->analyzeImage($absolutePath, $mime, $assetKind);
            $asset->update([
                'role' => $analysis['role'],
                'caption' => $analysis['caption'],
                'ai_description' => $analysis['extracted_text'] ?: $analysis['caption'],
            ]);

            if (! empty($analysis['extracted_text'])) {
                ProjectSource::create([
                    'project_id' => $project->id,
                    'type' => $assetKind === 'price_list' ? 'price_list' : 'photo_ocr',
                    'label' => "Image Read: {$originalName}",
                    'status' => 'parsed',
                    'status_message' => 'Transcribed text from uploaded image.',
                    'extracted_text' => $analysis['extracted_text'],
                ]);
            }
        }

        return $asset->fresh();
    }

    /**
     * Attempt to fetch and parse a provided URL (Google Business, Social link, or Website).
     * Detects anti-scraping / login walls cleanly without crashing.
     */
    public function ingestUrl(Project $project, string $url, string $type = 'website_url'): ProjectSource
    {
        $url = trim($url);
        if (! preg_match('#^https?://#i', $url)) {
            $url = 'https://'.$url;
        }

        $host = strtolower((string) parse_url($url, PHP_URL_HOST));
        $hostClean = preg_replace('/^www\./', '', $host);
        $label = $this->formatUrlLabel($url, $type);

        try {
            $response = Http::timeout(12)
                ->withOptions(['allow_redirects' => ['max' => 5]])
                ->withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
                    'Accept' => 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language' => 'en-US,en;q=0.9',
                ])
                ->get($url);

            $statusCode = $response->status();
            $body = (string) $response->body();

            if (in_array($statusCode, [401, 403, 429, 999], true) || $this->looksBlocked($body, $hostClean)) {
                $reason = $this->isSocialDomain($hostClean)
                    ? "{$hostClean} blocked automated scraping or requires login. Keep the link on your site and paste your bio, services, or hours manually if needed."
                    : "Site returned HTTP {$statusCode} / bot protection and could not be read automatically.";

                return ProjectSource::create([
                    'project_id' => $project->id,
                    'type' => $type,
                    'label' => $label,
                    'source_url' => $url,
                    'status' => 'blocked',
                    'status_message' => $reason,
                    'extracted_text' => null,
                    'metadata' => ['http_status' => $statusCode, 'host' => $hostClean],
                ]);
            }

            if ($statusCode >= 400) {
                return ProjectSource::create([
                    'project_id' => $project->id,
                    'type' => $type,
                    'label' => $label,
                    'source_url' => $url,
                    'status' => 'failed',
                    'status_message' => "URL returned HTTP {$statusCode}.",
                    'metadata' => ['http_status' => $statusCode, 'host' => $hostClean],
                ]);
            }

            $parsed = $this->extractHtmlContent($body);

            if (mb_strlen($parsed['text']) < 40 && $this->isSocialDomain($hostClean)) {
                return ProjectSource::create([
                    'project_id' => $project->id,
                    'type' => $type,
                    'label' => $label,
                    'source_url' => $url,
                    'status' => 'blocked',
                    'status_message' => "{$hostClean} returned a JS/login shell with no readable business details.",
                    'extracted_text' => $parsed['text'] ?: null,
                    'metadata' => ['http_status' => $statusCode, 'host' => $hostClean],
                ]);
            }

            return ProjectSource::create([
                'project_id' => $project->id,
                'type' => $type,
                'label' => $label,
                'source_url' => $url,
                'status' => 'parsed',
                'status_message' => 'Page content extracted successfully.',
                'extracted_text' => $parsed['text'],
                'metadata' => [
                    'http_status' => $statusCode,
                    'title' => $parsed['title'],
                    'json_ld' => $parsed['json_ld'],
                ],
            ]);
        } catch (\Throwable $e) {
            Log::info('URL ingestion failed', ['url' => $url, 'error' => $e->getMessage()]);

            return ProjectSource::create([
                'project_id' => $project->id,
                'type' => $type,
                'label' => $label,
                'source_url' => $url,
                'status' => 'failed',
                'status_message' => 'Could not connect to this URL ('.$e->getMessage().').',
                'metadata' => ['host' => $hostClean],
            ]);
        }
    }

    /**
     * Search the web using Gemini Search Grounding plus Bing RSS / DuckDuckGo fallbacks.
     */
    public function ingestWebSearch(Project $project, string $businessName, string $city, array $hints = []): void
    {
        if (trim($businessName) === '') {
            return;
        }

        $query = trim($businessName.' '.$city);
        $geminiResult = $this->gemini->searchBusinessOnWeb($businessName, $city, $hints);
        $bingSnippets = $this->searchBingRss($query);
        $ddgSnippets = empty($bingSnippets) ? $this->searchDuckDuckGo($query) : [];

        $parts = [];
        if (! empty($geminiResult['raw_text'])) {
            $parts[] = "Gemini Live Web Search Results:\n".$geminiResult['raw_text'];
        }
        if (! empty($bingSnippets)) {
            $lines = array_map(
                fn ($item) => "- {$item['title']} ({$item['url']}): {$item['snippet']}",
                $bingSnippets
            );
            $parts[] = "Web Search Snippets:\n".implode("\n", $lines);
        }
        if (! empty($ddgSnippets)) {
            $lines = array_map(
                fn ($item) => "- {$item['title']} ({$item['url']}): {$item['snippet']}",
                $ddgSnippets
            );
            $parts[] = "DuckDuckGo Search Snippets:\n".implode("\n", $lines);
        }

        $combinedText = implode("\n\n", $parts);
        $status = trim($combinedText) !== '' ? 'parsed' : 'failed';

        ProjectSource::create([
            'project_id' => $project->id,
            'type' => 'web_search',
            'label' => "Web Search: {$businessName}".($city ? " ({$city})" : ''),
            'status' => $status,
            'status_message' => $status === 'parsed'
                ? 'Live web search completed.'
                : 'No web results retrieved.',
            'extracted_text' => $combinedText ?: null,
            'metadata' => [
                'grounding_urls' => $geminiResult['grounding_urls'] ?? [],
                'bing_results' => $bingSnippets,
                'ddg_results' => $ddgSnippets,
            ],
        ]);
    }

    private function extractPdfSource(Project $project, ProjectAsset $asset, string $absolutePath): void
    {
        try {
            $parser = new PdfParser;
            $pdf = $parser->parseFile($absolutePath);
            $text = preg_replace('/\s+/', ' ', (string) $pdf->getText());
            $text = trim(mb_substr((string) $text, 0, 25000));

            if ($text === '') {
                ProjectSource::create([
                    'project_id' => $project->id,
                    'type' => 'pdf',
                    'label' => "PDF: {$asset->original_name}",
                    'status' => 'partial',
                    'status_message' => 'PDF contains no selectable text (likely scanned image). Upload a screenshot/photo of the page or paste the details.',
                    'extracted_text' => null,
                ]);

                return;
            }

            ProjectSource::create([
                'project_id' => $project->id,
                'type' => 'pdf',
                'label' => "PDF: {$asset->original_name}",
                'status' => 'parsed',
                'status_message' => 'Extracted text from PDF document.',
                'extracted_text' => $text,
            ]);
        } catch (\Throwable $e) {
            ProjectSource::create([
                'project_id' => $project->id,
                'type' => 'pdf',
                'label' => "PDF: {$asset->original_name}",
                'status' => 'failed',
                'status_message' => 'Could not parse PDF: '.$e->getMessage(),
            ]);
        }
    }

    private function searchBingRss(string $query): array
    {
        try {
            $response = Http::timeout(8)
                ->withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
                ])
                ->get('https://www.bing.com/search', [
                    'q' => $query,
                    'format' => 'rss',
                ]);

            if ($response->failed()) {
                return [];
            }

            libxml_use_internal_errors(true);
            $xml = simplexml_load_string((string) $response->body());
            libxml_clear_errors();

            if (! $xml || ! isset($xml->channel->item)) {
                return [];
            }

            $keywords = array_values(array_filter(
                preg_split('/\s+/', strtolower($query)) ?: [],
                fn ($w) => mb_strlen($w) >= 3
            ));

            $results = [];
            foreach ($xml->channel->item as $item) {
                if (count($results) >= 6) {
                    break;
                }
                $title = trim((string) $item->title);
                $url = trim((string) $item->link);
                $snippet = trim((string) $item->description);
                $haystack = strtolower($title.' '.$url.' '.$snippet);

                $matches = empty($keywords) || collect($keywords)->contains(fn ($kw) => str_contains($haystack, $kw));
                if ($title !== '' && $url !== '' && $matches) {
                    $results[] = [
                        'title' => $title,
                        'url' => $url,
                        'snippet' => $snippet,
                    ];
                }
            }

            return $results;
        } catch (\Throwable) {
            return [];
        }
    }

    private function searchDuckDuckGo(string $query): array
    {
        try {
            $response = Http::timeout(8)
                ->withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
                ])
                ->get('https://html.duckduckgo.com/html/', ['q' => $query]);

            if ($response->failed()) {
                return [];
            }

            $html = (string) $response->body();
            libxml_use_internal_errors(true);
            $dom = new \DOMDocument;
            $dom->loadHTML($html);
            libxml_clear_errors();

            $xpath = new \DOMXPath($dom);
            $results = [];
            $nodes = $xpath->query('//div[contains(@class, "result__body")]');
            if ($nodes) {
                foreach ($nodes as $idx => $node) {
                    if ($idx >= 5) {
                        break;
                    }
                    $a = $xpath->query('.//a[contains(@class, "result__a")]', $node)->item(0);
                    $snip = $xpath->query('.//*[contains(@class, "result__snippet")]', $node)->item(0);
                    if ($a) {
                        $results[] = [
                            'title' => trim($a->textContent),
                            'url' => $a->getAttribute('href'),
                            'snippet' => $snip ? trim($snip->textContent) : '',
                        ];
                    }
                }
            }

            return $results;
        } catch (\Throwable) {
            return [];
        }
    }

    private function extractHtmlContent(string $html): array
    {
        libxml_use_internal_errors(true);
        $dom = new \DOMDocument;
        $dom->loadHTML('<?xml encoding="utf-8" ?>'.$html);
        libxml_clear_errors();

        $xpath = new \DOMXPath($dom);

        $title = '';
        $titleNode = $xpath->query('//title')->item(0);
        if ($titleNode) {
            $title = trim($titleNode->textContent);
        }

        $metaLines = [];
        foreach ($xpath->query('//meta[@name="description" or @property="og:title" or @property="og:description"]') as $meta) {
            $content = trim((string) $meta->getAttribute('content'));
            if ($content !== '') {
                $metaLines[] = $content;
            }
        }

        $jsonLd = [];
        foreach ($xpath->query('//script[@type="application/ld+json"]') as $ldNode) {
            $raw = trim($ldNode->textContent);
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                $jsonLd[] = $decoded;
            }
        }

        foreach ($xpath->query('//script|//style|//noscript|//svg') as $remove) {
            $remove->parentNode?->removeChild($remove);
        }

        $bodyNode = $xpath->query('//body')->item(0);
        $visibleText = $bodyNode ? $bodyNode->textContent : $dom->textContent;
        $visibleText = trim((string) preg_replace('/\s+/', ' ', (string) $visibleText));

        $blocks = array_filter([
            $title ? "Page Title: {$title}" : null,
            ! empty($metaLines) ? 'Meta: '.implode(' | ', array_unique($metaLines)) : null,
            ! empty($jsonLd) ? 'Structured Data: '.mb_substr(json_encode($jsonLd, JSON_UNESCAPED_SLASHES), 0, 3000) : null,
            $visibleText ? 'Page Text: '.mb_substr($visibleText, 0, 9000) : null,
        ]);

        return [
            'title' => $title,
            'json_ld' => $jsonLd,
            'text' => implode("\n", $blocks),
        ];
    }

    private function looksBlocked(string $body, string $host): bool
    {
        $lower = strtolower($body);
        $markers = [
            'log in to instagram',
            'login/?next=',
            'you must log in to continue',
            'security check required',
            'cf-browser-verification',
            'just a moment...',
            'enable cookies',
            'authwall',
        ];

        foreach ($markers as $marker) {
            if (str_contains($lower, $marker)) {
                return true;
            }
        }

        if ($this->isSocialDomain($host) && mb_strlen(strip_tags($body)) < 250) {
            return true;
        }

        return false;
    }

    private function isSocialDomain(string $host): bool
    {
        foreach (self::BLOCKED_SOCIAL_DOMAINS as $domain) {
            if ($host === $domain || str_ends_with($host, '.'.$domain)) {
                return true;
            }
        }

        return false;
    }

    private function formatUrlLabel(string $url, string $type): string
    {
        $host = preg_replace('/^www\./', '', (string) parse_url($url, PHP_URL_HOST));

        return match ($type) {
            'google_listing' => "Google Listing ({$host})",
            'social_link' => "Social ({$host})",
            default => "Website ({$host})",
        };
    }
}
