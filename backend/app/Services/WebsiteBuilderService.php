<?php

namespace App\Services;

use App\Models\Project;
use App\Models\ProjectClarification;
use App\Models\ProjectFact;
use App\Models\ProjectSource;
use App\Models\WebsiteSection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class WebsiteBuilderService
{
    public function __construct(
        private readonly GeminiService $gemini
    ) {}

    /**
     * Run AI fact extraction + edge-case detection across all ingested sources.
     */
    public function auditProjectSources(Project $project): Project
    {
        $project->load(['sources', 'assets']);

        $project->facts()->delete();
        $project->clarifications()->delete();

        $sourcesPayload = $project->sources->map(fn (ProjectSource $source) => [
            'source_id' => $source->id,
            'source_label' => $source->label,
            'type' => $source->type,
            'status' => $source->status,
            'source_url' => $source->source_url,
            'extracted_text' => mb_substr((string) $source->extracted_text, 0, 12000),
        ])->values()->all();

        $audit = $this->gemini->extractAndAuditFacts($project, $sourcesPayload);

        $conflictKeys = collect($audit['conflicts'] ?? [])
            ->pluck('field_key')
            ->filter()
            ->all();

        $validSourceIds = $project->sources->pluck('id')->all();

        foreach ($audit['facts'] ?? [] as $fact) {
            if (empty($fact['fact_value']) || empty($fact['fact_key'])) {
                continue;
            }
            $sourceId = isset($fact['source_id']) && in_array((int) $fact['source_id'], $validSourceIds, true)
                ? (int) $fact['source_id']
                : null;

            ProjectFact::create([
                'project_id' => $project->id,
                'source_id' => $sourceId,
                'fact_key' => (string) $fact['fact_key'],
                'fact_label' => (string) ($fact['fact_label'] ?? Str::headline((string) $fact['fact_key'])),
                'fact_value' => (string) $fact['fact_value'],
                'source_label' => (string) ($fact['source_label'] ?? 'Provided Source'),
                'confidence' => in_array($fact['confidence'] ?? '', ['high', 'medium', 'low'], true)
                    ? $fact['confidence']
                    : 'medium',
                'is_verified' => ! in_array($fact['fact_key'], $conflictKeys, true),
            ]);
        }

        // 1. Duplicate / ambiguous business names
        $candidates = $audit['disambiguation_candidates'] ?? [];
        if (count($candidates) > 1) {
            $options = array_values(array_map(function ($cand, $idx) {
                return [
                    'id' => (string) ($cand['id'] ?? 'cand_'.($idx + 1)),
                    'label' => (string) ($cand['label'] ?? 'Candidate '.($idx + 1)),
                    'value' => (string) ($cand['value'] ?? ''),
                    'source_label' => (string) ($cand['source_label'] ?? 'Web Search'),
                    'details' => (string) ($cand['details'] ?? ''),
                ];
            }, $candidates, array_keys($candidates)));

            $options[] = [
                'id' => 'none_use_uploaded',
                'label' => 'None of these — use only my uploaded files & details',
                'value' => 'Ignore external search matches',
                'source_label' => 'Owner Override',
                'details' => 'Build strictly from the files and notes I provided.',
            ];

            ProjectClarification::create([
                'project_id' => $project->id,
                'kind' => 'disambiguation',
                'field_key' => 'business_identity',
                'question' => sprintf(
                    'We found %d businesses matching "%s"%s. Which one is yours?',
                    count($candidates),
                    $project->business_name ?: 'this name',
                    $project->city ? " in {$project->city}" : ''
                ),
                'context' => 'Selecting the exact match prevents mixing up details from another business with the same name.',
                'options' => $options,
                'resolution_status' => 'pending',
            ]);
        }

        // 2. Conflicting facts across sources
        foreach ($audit['conflicts'] ?? [] as $conflict) {
            if (empty($conflict['question']) || empty($conflict['options'])) {
                continue;
            }
            ProjectClarification::create([
                'project_id' => $project->id,
                'kind' => 'conflict',
                'field_key' => (string) ($conflict['field_key'] ?? 'detail'),
                'question' => (string) $conflict['question'],
                'context' => (string) ($conflict['context'] ?? 'Different sources reported different values.'),
                'options' => $conflict['options'],
                'resolution_status' => 'pending',
            ]);
        }

        // 3. Social / protected URLs that blocked scraping
        foreach ($project->sources->where('status', 'blocked') as $blockedSource) {
            ProjectClarification::create([
                'project_id' => $project->id,
                'kind' => 'blocked_source',
                'field_key' => 'blocked_source_'.$blockedSource->id,
                'question' => "{$blockedSource->label} blocked automated reading. Want to paste its bio, services, or hours?",
                'context' => $blockedSource->status_message ?: 'This site restricts automated scraping. We will still link to it on your website.',
                'options' => null,
                'resolution_status' => 'pending',
            ]);
        }

        // 4. Missing essential details (Golden Rule: ask, never invent)
        foreach ($audit['missing_questions'] ?? [] as $missing) {
            if (empty($missing['question'])) {
                continue;
            }
            ProjectClarification::create([
                'project_id' => $project->id,
                'kind' => 'missing_fact',
                'field_key' => (string) ($missing['field_key'] ?? 'detail'),
                'question' => (string) $missing['question'],
                'context' => (string) ($missing['context'] ?? 'Not found in any readable source. Leave blank or skip if you do not want this shown.'),
                'options' => null,
                'resolution_status' => 'pending',
            ]);
        }

        // Update project business_name if inferred from facts and missing on project
        if (! $project->business_name) {
            $nameFact = $project->facts()->where('fact_key', 'business_name')->first();
            if ($nameFact) {
                $project->business_name = $nameFact->fact_value;
            }
        }

        $hasPending = $project->clarifications()->where('resolution_status', 'pending')->exists();
        $project->status = $hasPending ? 'needs_verification' : 'ready';
        $project->save();

        return $project->fresh(['sources', 'assets', 'facts', 'clarifications', 'sections']);
    }

    /**
     * Resolve or skip a clarification item, updating verified facts accordingly.
     */
    public function resolveClarification(
        ProjectClarification $clarification,
        string $status,
        ?string $selectedOptionId = null,
        ?string $userAnswer = null
    ): ProjectClarification {
        $clarification->resolution_status = $status;
        $clarification->selected_option_id = $selectedOptionId;
        $clarification->user_answer = $userAnswer !== null ? trim($userAnswer) : null;
        $clarification->save();

        $project = $clarification->project;

        if ($status === 'resolved') {
            $resolvedValue = $clarification->user_answer;
            $sourceLabel = 'Confirmed by Owner';

            if ($selectedOptionId && is_array($clarification->options)) {
                foreach ($clarification->options as $opt) {
                    if (($opt['id'] ?? null) === $selectedOptionId) {
                        $resolvedValue = $resolvedValue ?: ($opt['value'] ?? $opt['label'] ?? '');
                        $sourceLabel = ($opt['source_label'] ?? 'Selected Option').' (Confirmed by Owner)';
                        break;
                    }
                }
            }

            if ($clarification->kind === 'conflict' && $resolvedValue !== null && $resolvedValue !== '') {
                $project->facts()->where('fact_key', $clarification->field_key)->delete();
                ProjectFact::create([
                    'project_id' => $project->id,
                    'fact_key' => $clarification->field_key,
                    'fact_label' => Str::headline($clarification->field_key),
                    'fact_value' => $resolvedValue,
                    'source_label' => $sourceLabel,
                    'confidence' => 'high',
                    'is_verified' => true,
                ]);
            } elseif ($clarification->kind === 'blocked_source' && $resolvedValue) {
                $source = ProjectSource::create([
                    'project_id' => $project->id,
                    'type' => 'user_note',
                    'label' => 'Pasted from Blocked Profile',
                    'status' => 'parsed',
                    'status_message' => 'Owner pasted text from blocked social profile.',
                    'extracted_text' => $resolvedValue,
                ]);

                ProjectFact::create([
                    'project_id' => $project->id,
                    'source_id' => $source->id,
                    'fact_key' => 'about_point',
                    'fact_label' => 'Profile Details',
                    'fact_value' => $resolvedValue,
                    'source_label' => $source->label,
                    'confidence' => 'high',
                    'is_verified' => true,
                ]);
            } elseif ($clarification->kind === 'missing_fact' && $resolvedValue) {
                ProjectFact::create([
                    'project_id' => $project->id,
                    'fact_key' => $clarification->field_key,
                    'fact_label' => Str::headline($clarification->field_key),
                    'fact_value' => $resolvedValue,
                    'source_label' => 'Provided by Owner',
                    'confidence' => 'high',
                    'is_verified' => true,
                ]);
            } elseif ($clarification->kind === 'disambiguation') {
                if ($selectedOptionId === 'none_use_uploaded') {
                    // Remove unverified web_search facts so only uploaded/user sources remain
                    $webIds = $project->sources()->where('type', 'web_search')->pluck('id');
                    $project->facts()->whereIn('source_id', $webIds)->delete();
                } elseif ($resolvedValue) {
                    ProjectFact::create([
                        'project_id' => $project->id,
                        'fact_key' => 'confirmed_business_match',
                        'fact_label' => 'Confirmed Business Identity',
                        'fact_value' => $resolvedValue,
                        'source_label' => $sourceLabel,
                        'confidence' => 'high',
                        'is_verified' => true,
                    ]);
                }
            }
        }

        return $clarification->fresh();
    }

    /**
     * Build the strictly verified context array passed to Gemini for site generation.
     */
    public function buildVerifiedContext(Project $project): array
    {
        $project->load(['facts', 'assets', 'sources', 'clarifications']);

        $socialLinks = [];
        foreach ($project->sources as $source) {
            if (in_array($source->type, ['social_link', 'google_listing', 'website_url'], true) && $source->source_url) {
                $socialLinks[] = [
                    'type' => $source->type,
                    'label' => $source->label,
                    'url' => $source->source_url,
                ];
            }
        }

        return [
            'business_name' => $project->business_name,
            'city' => $project->city,
            'verified_facts' => $project->facts->map(fn (ProjectFact $f) => [
                'key' => $f->fact_key,
                'label' => $f->fact_label,
                'value' => $f->fact_value,
                'source' => $f->source_label,
                'verified' => $f->is_verified,
            ])->values()->all(),
            'resolved_clarifications' => $project->clarifications
                ->where('resolution_status', 'resolved')
                ->map(fn (ProjectClarification $c) => [
                    'kind' => $c->kind,
                    'field_key' => $c->field_key,
                    'question' => $c->question,
                    'answer' => $c->user_answer,
                    'selected_option_id' => $c->selected_option_id,
                ])->values()->all(),
            'outbound_links' => $socialLinks,
            'assets' => $project->assets
                ->whereIn('asset_kind', ['photo'])
                ->map(fn ($a) => [
                    'asset_id' => $a->id,
                    'public_url' => $a->public_url,
                    'role' => $a->role,
                    'caption' => $a->caption,
                    'description' => $a->ai_description,
                ])->values()->all(),
        ];
    }

    /**
     * Generate and persist website sections in MySQL.
     */
    public function generateWebsite(Project $project): Project
    {
        $context = $this->buildVerifiedContext($project);
        $generated = $this->gemini->generateWebsiteSections($project, $context);

        $validAssetUrls = $project->assets()
            ->where('asset_kind', 'photo')
            ->pluck('public_url')
            ->all();

        return DB::transaction(function () use ($project, $generated, $validAssetUrls) {
            $meta = $generated['site_meta'] ?? [];
            $businessName = $meta['business_name'] ?? $project->business_name ?? 'My Business';

            if (! $project->slug) {
                $project->slug = $this->makeUniqueSlug($businessName, $project->city, $project->id);
            }

            $project->business_name = $businessName;
            $project->theme = $generated['theme'] ?? ['palette' => 'stone', 'font' => 'serif'];
            $project->site_meta = $meta;
            if ($project->status !== 'published') {
                $project->status = 'ready';
            }
            $project->save();

            $project->sections()->delete();

            foreach ($generated['sections'] ?? [] as $idx => $sec) {
                $key = (string) ($sec['section_key'] ?? 'section_'.$idx);
                $content = $this->sanitizeSectionAssets($key, $sec['content'] ?? [], $validAssetUrls, $project);

                WebsiteSection::create([
                    'project_id' => $project->id,
                    'section_key' => $key,
                    'title' => (string) ($sec['title'] ?? Str::headline($key)),
                    'sort_order' => $idx,
                    'is_visible' => (bool) ($sec['is_visible'] ?? true),
                    'content' => $content,
                    'source_notes' => $sec['source_notes'] ?? [],
                    'version' => 1,
                ]);
            }

            return $project->fresh(['sources', 'assets', 'facts', 'clarifications', 'sections']);
        });
    }

    /**
     * Regenerate a single website section using verified context.
     */
    public function regenerateSingleSection(Project $project, WebsiteSection $section, ?string $instruction = null): WebsiteSection
    {
        $context = $this->buildVerifiedContext($project);
        $regenerated = $this->gemini->regenerateSection($project, $section, $context, $instruction);

        $validAssetUrls = $project->assets()
            ->where('asset_kind', 'photo')
            ->pluck('public_url')
            ->all();

        $content = $this->sanitizeSectionAssets(
            $section->section_key,
            $regenerated['content'] ?? $section->content,
            $validAssetUrls,
            $project
        );

        $section->update([
            'title' => (string) ($regenerated['title'] ?? $section->title),
            'content' => $content,
            'source_notes' => $regenerated['source_notes'] ?? $section->source_notes,
            'version' => $section->version + 1,
        ]);

        return $section->fresh();
    }

    private function sanitizeSectionAssets(string $sectionKey, array $content, array $validAssetUrls, Project $project): array
    {
        if ($sectionKey === 'hero') {
            $heroUrl = $content['hero_image_url'] ?? null;
            if ($heroUrl && ! in_array($heroUrl, $validAssetUrls, true)) {
                $content['hero_image_url'] = $validAssetUrls[0] ?? null;
            }
        }

        if ($sectionKey === 'gallery') {
            $photos = $content['photos'] ?? [];
            $filtered = [];
            foreach ($photos as $photo) {
                $url = $photo['url'] ?? null;
                if ($url && in_array($url, $validAssetUrls, true)) {
                    $filtered[] = $photo;
                }
            }
            if (empty($filtered) && ! empty($validAssetUrls)) {
                $filtered = $project->assets()
                    ->where('asset_kind', 'photo')
                    ->get()
                    ->map(fn ($a) => [
                        'asset_id' => $a->id,
                        'url' => $a->public_url,
                        'caption' => $a->caption ?: $a->original_name,
                    ])->all();
            }
            $content['photos'] = $filtered;
        }

        return $content;
    }

    private function makeUniqueSlug(string $name, ?string $city, int $projectId): string
    {
        $base = Str::slug(trim($name.' '.($city ?: '')));
        if ($base === '') {
            $base = 'site-'.$projectId;
        }

        $slug = $base;
        $counter = 2;
        while (Project::where('slug', $slug)->where('id', '!=', $projectId)->exists()) {
            $slug = $base.'-'.$counter++;
        }

        return $slug;
    }
}
