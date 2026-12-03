<?php

namespace App\Services;

use App\Models\Project;
use App\Models\WebsiteSection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GeminiService
{
    private string $apiKey;

    private string $model;

    public function __construct()
    {
        $this->apiKey = (string) config('services.gemini.key', '');
        $this->model = (string) config('services.gemini.model', 'gemini-3.5-flash-lite');
    }

    public function isConfigured(): bool
    {
        return $this->apiKey !== '' && $this->apiKey !== 'your_gemini_api_key_here';
    }

    /**
     * Search the live web for a business using Gemini Google Search Grounding.
     */
    public function searchBusinessOnWeb(string $businessName, string $city, array $hints = []): array
    {
        if (! $this->isConfigured() || trim($businessName) === '') {
            return [
                'status' => 'skipped',
                'raw_text' => '',
                'grounding_urls' => [],
            ];
        }

        $hintText = empty($hints) ? '' : "\nAdditional context provided by user: ".implode('; ', $hints);
        $prompt = <<<PROMPT
Search the web for the business: "{$businessName}" in "{$city}".{$hintText}

Return ONLY a JSON object (no extra prose) with this exact structure:
{
  "candidates": [
    {
      "name": "Exact business name found",
      "address": "Full address if found, else null",
      "phone": "Phone number if found, else null",
      "website": "Official website URL if found, else null",
      "hours": "Opening hours if found, else null",
      "category": "Business category if found, else null",
      "summary": "1-2 sentence factual summary strictly from search results",
      "offerings": ["Item or service explicitly mentioned"],
      "social_links": ["Social URLs found"],
      "source_urls": ["URLs supporting these facts"]
    }
  ]
}

Rules:
- If multiple distinct businesses or branches match "{$businessName}" in "{$city}", include each distinct match as a separate object in "candidates" (up to 4).
- If nothing reliable is found, return {"candidates": []}.
- NEVER guess or invent phone numbers, addresses, prices, or hours. Use null when not explicitly shown in search results.
PROMPT;

        try {
            $response = $this->callGemini([
                'contents' => [
                    ['parts' => [['text' => $prompt]]],
                ],
                'tools' => [
                    ['google_search' => new \stdClass],
                ],
                'generationConfig' => [
                    'temperature' => 0.1,
                ],
            ]);

            $text = $this->extractText($response);
            $chunks = data_get($response, 'candidates.0.groundingMetadata.groundingChunks', []);
            $urls = [];
            foreach ($chunks as $chunk) {
                $uri = data_get($chunk, 'web.uri');
                $title = data_get($chunk, 'web.title');
                if ($uri) {
                    $urls[] = ['title' => $title ?: $uri, 'url' => $uri];
                }
            }

            $parsed = $this->decodeJsonLoose($text);

            return [
                'status' => 'parsed',
                'raw_text' => $text,
                'parsed' => $parsed,
                'grounding_urls' => $urls,
            ];
        } catch (\Throwable $e) {
            Log::warning('Gemini web search grounding failed', ['error' => $e->getMessage()]);

            return [
                'status' => 'failed',
                'error' => $e->getMessage(),
                'raw_text' => '',
                'grounding_urls' => [],
            ];
        }
    }

    /**
     * Analyze an uploaded photo or price list image using Gemini Vision.
     */
    public function analyzeImage(string $absolutePath, string $mimeType, string $assetKind): array
    {
        if (! $this->isConfigured() || ! is_file($absolutePath)) {
            return [
                'role' => $assetKind === 'price_list' ? 'document' : 'gallery',
                'caption' => null,
                'extracted_text' => null,
            ];
        }

        $base64 = base64_encode((string) file_get_contents($absolutePath));

        $instruction = $assetKind === 'price_list'
            ? 'This image is a price list, menu, or brochure. Transcribe every readable item, category, and exact price verbatim. If a price or word is blurry/illegible, write "[unclear]". Do NOT invent items or prices.'
            : 'Describe this business photo factually in one concise sentence for website alt-text/caption. Also classify its best role on a business website: "logo" (if it is a brand logo/graphic), "hero" (if it is an inviting storefront, interior, or main showcase shot), or "gallery" (if it is a supporting photo). Never invent business names or locations not visible.';

        $prompt = <<<PROMPT
{$instruction}

Return ONLY JSON:
{
  "role": "logo|hero|gallery|document",
  "caption": "Short factual caption (<= 14 words)",
  "extracted_text": "Full transcribed text if menu/price list/signage with text, otherwise null"
}
PROMPT;

        try {
            $response = $this->callGemini([
                'contents' => [[
                    'parts' => [
                        ['text' => $prompt],
                        [
                            'inlineData' => [
                                'mimeType' => $mimeType,
                                'data' => $base64,
                            ],
                        ],
                    ],
                ]],
                'generationConfig' => [
                    'temperature' => 0.1,
                    'responseMimeType' => 'application/json',
                ],
            ]);

            $decoded = $this->decodeJsonLoose($this->extractText($response));

            return [
                'role' => in_array($decoded['role'] ?? '', ['logo', 'hero', 'gallery', 'document'], true)
                    ? $decoded['role']
                    : ($assetKind === 'price_list' ? 'document' : 'gallery'),
                'caption' => $decoded['caption'] ?? null,
                'extracted_text' => $decoded['extracted_text'] ?? null,
            ];
        } catch (\Throwable $e) {
            Log::warning('Gemini image analysis failed', ['error' => $e->getMessage()]);

            return [
                'role' => $assetKind === 'price_list' ? 'document' : 'gallery',
                'caption' => null,
                'extracted_text' => null,
            ];
        }
    }

    /**
     * Extract verified facts with source provenance and detect disambiguation, conflicts, and missing essentials.
     */
    public function extractAndAuditFacts(Project $project, array $sourcesPayload): array
    {
        $this->ensureConfigured();

        $sourcesJson = json_encode($sourcesPayload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $userBusinessName = $project->business_name ?: 'Not provided';
        $userCity = $project->city ?: 'Not provided';

        $prompt = <<<PROMPT
You are a strict fact-extraction and verification engine for a business website builder.

User-provided business name: "{$userBusinessName}"
User-provided city: "{$userCity}"

Below are all collected sources (each has `source_id`, `source_label`, `type`, `status`, `extracted_text`, `metadata`):
{$sourcesJson}

GOLDEN RULE:
- NEVER invent, assume, or extrapolate any fact (phone, email, address, hours, prices, year founded, ratings, services, or story).
- Every extracted fact MUST trace directly to an explicit statement in one of the provided sources.
- Always check for these 3 edge cases:
  1. DISAMBIGUATION: If web search / sources show 2 or more distinct businesses or locations matching the business name & city, list them under `disambiguation_candidates` so the user can choose which one is theirs.
  2. CONFLICTS: If two sources disagree on the same field (e.g., two different phone numbers, two different street addresses, different opening hours, or different emails), DO NOT pick one yourself — add an entry to `conflicts` showing both values and their sources so the user decides.
  3. MISSING ESSENTIALS: If key website details (`phone_or_email`, `address`, `hours`, `offerings`) are completely absent from all readable sources, add concise questions in `missing_questions` asking the user to supply them (or skip). Note: if a social URL had `status: "blocked"`, do NOT treat it as containing data.

Return ONLY valid JSON matching this schema:
{
  "facts": [
    {
      "fact_key": "business_name|tagline|category|phone|email|address|city|hours|website|social_instagram|social_facebook|social_other|service_item|about_point",
      "fact_label": "Human readable label e.g. Phone Number",
      "fact_value": "Exact value from source (for service_item format as 'Item Name — Price (Description if any)')",
      "source_id": 123,
      "source_label": "Exact source_label from input",
      "confidence": "high|medium|low"
    }
  ],
  "disambiguation_candidates": [
    {
      "id": "cand_1",
      "label": "Business Name — Neighborhood/Street",
      "value": "Short identifying summary including address/phone if known",
      "source_label": "Web Search",
      "details": "Why this might be a separate business/branch"
    }
  ],
  "conflicts": [
    {
      "field_key": "phone|address|hours|email|business_name",
      "question": "Clear question asking the user which value is right",
      "context": "Brief explanation of which sources disagree",
      "options": [
        {
          "id": "opt_1",
          "label": "Value 1 (from Source A)",
          "value": "Value 1",
          "source_label": "Source A"
        },
        {
          "id": "opt_2",
          "label": "Value 2 (from Source B)",
          "value": "Value 2",
          "source_label": "Source B"
        }
      ]
    }
  ],
  "missing_questions": [
    {
      "field_key": "phone|email|address|hours|offerings|about",
      "question": "Short, direct question for the business owner",
      "context": "e.g., Not found in your uploaded brochure or reachable links."
    }
  ]
}
PROMPT;

        $response = $this->callGemini([
            'contents' => [['parts' => [['text' => $prompt]]]],
            'generationConfig' => [
                'temperature' => 0.1,
                'responseMimeType' => 'application/json',
            ],
        ]);

        return $this->decodeJsonLoose($this->extractText($response));
    }

    /**
     * Generate all website sections strictly grounded in verified facts and uploaded assets.
     */
    public function generateWebsiteSections(Project $project, array $verifiedContext): array
    {
        $this->ensureConfigured();

        $contextJson = json_encode($verifiedContext, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        $prompt = <<<PROMPT
You are designing and writing copy for a small business website.

VERIFIED BUSINESS DATA (facts, resolved user answers, and uploaded assets):
{$contextJson}

STRICT GROUNDING RULES:
1. NEVER invent facts. Do NOT fabricate phone numbers, street addresses, opening hours, prices, years established, team names, awards, customer testimonials, or services that are not in VERIFIED BUSINESS DATA.
2. If a field (like hours, email, or phone) is missing from VERIFIED BUSINESS DATA, set it to null or omit it cleanly — NEVER use placeholder fake data like "555-0199" or "Lorem ipsum".
3. For images, ONLY use exact `public_url` values listed in `assets` in VERIFIED BUSINESS DATA. If there are no photos, leave image fields null / `photos: []`.
4. Keep the copy natural, human, crisp, and editorial — avoid generic AI buzzwords like "elevate", "unleash", "seamless", "bespoke journey", or "premier destination".

Choose a minimal theme palette fitting the business (`stone`, `forest`, `terracotta`, or `slate`) and font pairing (`serif` or `sans`).

Return ONLY valid JSON with this exact shape:
{
  "theme": {
    "palette": "stone|forest|terracotta|slate",
    "font": "serif|sans"
  },
  "site_meta": {
    "business_name": "Verified business name",
    "category": "Category or null",
    "tagline": "Short grounded tagline",
    "city": "City or null",
    "phone": "Verified phone or null",
    "email": "Verified email or null",
    "address": "Verified address or null"
  },
  "sections": [
    {
      "section_key": "hero",
      "title": "Hero",
      "is_visible": true,
      "content": {
        "eyebrow": "Category · City (only if known)",
        "headline": "Clear, compelling headline grounded in what the business actually does",
        "subheadline": "1-2 factual sentences about the business",
        "primary_cta_label": "e.g. Call Us / View Menu / Get in Touch",
        "primary_cta_href": "#contact or #offerings",
        "hero_image_url": "exact public_url from assets or null",
        "hero_image_alt": "factual alt text or null"
      },
      "source_notes": ["List of source labels backing this section"]
    },
    {
      "section_key": "about",
      "title": "About",
      "is_visible": true,
      "content": {
        "heading": "About Us (or business-specific heading)",
        "story_paragraphs": ["1-2 concise factual paragraphs strictly from verified data"],
        "highlights": [
          { "label": "Short label", "value": "Factual value" }
        ]
      },
      "source_notes": ["..."]
    },
    {
      "section_key": "offerings",
      "title": "Menu & Services",
      "is_visible": true,
      "content": {
        "heading": "Menu / Services / Price List (match business type)",
        "intro": "Short factual intro or null",
        "categories": [
          {
            "name": "Category name",
            "items": [
              { "name": "Item name", "price": "Exact price or null", "description": "Factual description or null" }
            ]
          }
        ]
      },
      "source_notes": ["..."]
    },
    {
      "section_key": "gallery",
      "title": "Gallery",
      "is_visible": true,
      "content": {
        "heading": "Inside & Highlights",
        "intro": "Short factual line or null",
        "photos": [
          { "asset_id": 1, "url": "exact public_url", "caption": "factual caption" }
        ]
      },
      "source_notes": ["Uploaded Photos"]
    },
    {
      "section_key": "contact",
      "title": "Visit & Contact",
      "is_visible": true,
      "content": {
        "heading": "Visit & Contact",
        "address": "Verified address or null",
        "phone": "Verified phone or null",
        "email": "Verified email or null",
        "hours": ["Each verified opening hours line"],
        "social_links": [
          { "platform": "Instagram|Facebook|Google Maps|Website", "url": "exact URL" }
        ]
      },
      "source_notes": ["..."]
    }
  ]
}
PROMPT;

        $response = $this->callGemini([
            'contents' => [['parts' => [['text' => $prompt]]]],
            'generationConfig' => [
                'temperature' => 0.25,
                'responseMimeType' => 'application/json',
            ],
        ]);

        return $this->decodeJsonLoose($this->extractText($response));
    }

    /**
     * Regenerate a single website section with optional user guidance while obeying the Golden Rule.
     */
    public function regenerateSection(
        Project $project,
        WebsiteSection $section,
        array $verifiedContext,
        ?string $instruction = null
    ): array {
        $this->ensureConfigured();

        $contextJson = json_encode($verifiedContext, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $currentContentJson = json_encode($section->content, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $userNote = $instruction ? "User refinement instruction: \"{$instruction}\"" : 'User refinement instruction: Refresh the phrasing and structure while keeping it concise and natural.';

        $prompt = <<<PROMPT
Regenerate ONLY the "{$section->section_key}" website section for "{$project->business_name}".

{$userNote}

Current section JSON:
{$currentContentJson}

VERIFIED BUSINESS DATA:
{$contextJson}

STRICT RULES:
- Keep the exact same JSON keys inside `content` as the current section.
- NEVER invent facts, prices, hours, addresses, phone numbers, or image URLs not present in VERIFIED BUSINESS DATA.
- Avoid generic AI buzzwords. Write crisp, human copy.

Return ONLY valid JSON:
{
  "title": "{$section->title}",
  "content": { ...same structure as current section content... },
  "source_notes": ["Sources backing this regenerated section"]
}
PROMPT;

        $response = $this->callGemini([
            'contents' => [['parts' => [['text' => $prompt]]]],
            'generationConfig' => [
                'temperature' => 0.4,
                'responseMimeType' => 'application/json',
            ],
        ]);

        return $this->decodeJsonLoose($this->extractText($response));
    }

    private function ensureConfigured(): void
    {
        if (! $this->isConfigured()) {
            throw new \RuntimeException('GEMINI_API_KEY is not configured in backend/.env. Add a valid Gemini API key and restart.');
        }
    }

    private function callGemini(array $payload): array
    {
        $models = array_values(array_unique([
            $this->model,
            'gemini-3.5-flash-lite',
            'gemini-3-flash-preview',
            'gemini-3.1-flash-lite',
            'gemini-flash-latest',
            'gemini-flash-lite-latest',
        ]));

        $lastError = 'Unknown Gemini API error.';

        foreach ($models as $idx => $model) {
            $attempts = $idx === 0 ? 2 : 1;

            for ($attempt = 1; $attempt <= $attempts; $attempt++) {
                $url = sprintf(
                    'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s',
                    urlencode($model),
                    urlencode($this->apiKey)
                );

                try {
                    $response = Http::timeout(25)
                        ->acceptJson()
                        ->post($url, $payload);

                    if ($response->successful()) {
                        return $response->json() ?? [];
                    }

                    $status = $response->status();
                    $errMsg = data_get($response->json(), 'error.message') ?? $response->body();
                    $lastError = $errMsg;

                    // Fail fast on client/auth/schema errors or quota exhaustion on search grounding
                    $isQuotaError = $status === 429 && str_contains(strtolower($errMsg), 'quota');
                    $isTransient = in_array($status, [404, 429, 500, 502, 503, 504], true)
                        && ! ($isQuotaError && isset($payload['tools']));
                    if (! $isTransient) {
                        throw new \RuntimeException('Gemini API error: '.$errMsg);
                    }

                    Log::warning('Gemini transient error, retrying/failing over', [
                        'model' => $model,
                        'attempt' => $attempt,
                        'status' => $status,
                        'error' => $errMsg,
                    ]);
                } catch (\Illuminate\Http\Client\ConnectionException $e) {
                    $lastError = $e->getMessage();
                    Log::warning('Gemini connection timeout, retrying/failing over', [
                        'model' => $model,
                        'attempt' => $attempt,
                        'error' => $lastError,
                    ]);
                }

                if ($attempt < $attempts) {
                    usleep(800000);
                }
            }
        }

        throw new \RuntimeException('Gemini API error: '.$lastError);
    }

    private function extractText(array $response): string
    {
        $parts = data_get($response, 'candidates.0.content.parts', []);
        $texts = [];
        foreach ($parts as $part) {
            if (isset($part['text'])) {
                $texts[] = $part['text'];
            }
        }

        return trim(implode("\n", $texts));
    }

    private function decodeJsonLoose(string $text): array
    {
        $clean = trim($text);
        if (preg_match('/```(?:json)?\s*([\s\S]*?)```/i', $clean, $m)) {
            $clean = trim($m[1]);
        }

        $decoded = json_decode($clean, true);
        if (is_array($decoded)) {
            return $decoded;
        }

        $start = strpos($clean, '{');
        $end = strrpos($clean, '}');
        if ($start !== false && $end !== false && $end > $start) {
            $slice = substr($clean, $start, $end - $start + 1);
            $decoded = json_decode($slice, true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }

        throw new \RuntimeException('Failed to parse structured JSON from Gemini response.');
    }
}
