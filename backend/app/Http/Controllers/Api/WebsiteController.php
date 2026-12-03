<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\WebsiteSection;
use App\Services\WebsiteBuilderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class WebsiteController extends Controller
{
    public function __construct(
        private readonly WebsiteBuilderService $builder
    ) {}

    public function updateSection(Request $request, Project $project, WebsiteSection $section): JsonResponse
    {
        abort_unless($section->project_id === $project->id, 404);

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:120'],
            'is_visible' => ['sometimes', 'boolean'],
            'content' => ['sometimes', 'array'],
        ]);

        $section->update([
            ...$validated,
            'version' => $section->version + 1,
        ]);

        return response()->json([
            'section' => $section->fresh(),
            'project' => $project->fresh(['sources', 'assets', 'facts', 'clarifications', 'sections']),
        ]);
    }

    public function regenerateSection(Request $request, Project $project, WebsiteSection $section): JsonResponse
    {
        abort_unless($section->project_id === $project->id, 404);

        $validated = $request->validate([
            'instruction' => ['nullable', 'string', 'max:500'],
        ]);

        $updated = $this->builder->regenerateSingleSection(
            $project,
            $section,
            $validated['instruction'] ?? null
        );

        return response()->json([
            'section' => $updated,
            'project' => $project->fresh(['sources', 'assets', 'facts', 'clarifications', 'sections']),
        ]);
    }

    public function updateSettings(Request $request, Project $project): JsonResponse
    {
        $validated = $request->validate([
            'business_name' => ['sometimes', 'string', 'max:200'],
            'slug' => ['sometimes', 'string', 'max:120'],
            'theme' => ['sometimes', 'array'],
            'theme.palette' => ['sometimes', 'string', 'in:stone,forest,terracotta,slate'],
            'theme.font' => ['sometimes', 'string', 'in:serif,sans'],
            'theme.mood' => ['sometimes', 'string', 'in:auto,warm_craft,editorial_luxe,modern_tech,classic_local'],
            'site_meta' => ['sometimes', 'array'],
        ]);

        if (isset($validated['slug'])) {
            $cleanSlug = Str::slug($validated['slug']);
            $exists = Project::where('slug', $cleanSlug)->where('id', '!=', $project->id)->exists();
            if ($cleanSlug === '' || $exists) {
                return response()->json(['message' => 'That public URL slug is unavailable or already taken.'], 422);
            }
            $validated['slug'] = $cleanSlug;
        }

        $project->update($validated);

        return response()->json([
            'project' => $project->fresh(['sources', 'assets', 'facts', 'clarifications', 'sections']),
        ]);
    }

    public function publish(Request $request, Project $project): JsonResponse
    {
        $publish = $request->boolean('publish', true);

        if ($publish) {
            if (! $project->slug) {
                $project->slug = Str::slug($project->business_name ?: 'site-'.$project->id);
            }
            $project->status = 'published';
            $project->published_at = $project->published_at ?: now();
        } else {
            $project->status = 'ready';
        }

        $project->save();

        return response()->json([
            'project' => $project->fresh(['sources', 'assets', 'facts', 'clarifications', 'sections']),
            'public_url' => url("/site/{$project->slug}"),
        ]);
    }
}
