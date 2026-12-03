<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectAsset;
use App\Models\ProjectSource;
use App\Services\IngestionService;
use App\Services\WebsiteBuilderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProjectController extends Controller
{
    public function __construct(
        private readonly IngestionService $ingestion,
        private readonly WebsiteBuilderService $builder,
    ) {}

    public function index(): JsonResponse
    {
        $projects = Project::query()
            ->select(['id', 'business_name', 'city', 'slug', 'status', 'theme', 'published_at', 'created_at', 'updated_at'])
            ->withCount(['sources', 'assets', 'clarifications'])
            ->latest('updated_at')
            ->get();

        return response()->json(['projects' => $projects]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'business_name' => ['nullable', 'string', 'max:200'],
            'city' => ['nullable', 'string', 'max:150'],
            'google_listing_url' => ['nullable', 'string', 'max:1000'],
            'website_url' => ['nullable', 'string', 'max:1000'],
            'notes' => ['nullable', 'string', 'max:15000'],
            'social_links' => ['nullable'],
            'files.*' => ['file', 'max:15360'],
            'price_list_files.*' => ['file', 'max:15360'],
        ]);

        $socialLinks = $this->normalizeLinks($request->input('social_links'));
        $hasFiles = $request->hasFile('files') || $request->hasFile('price_list_files');
        $hasAnyInput = ! empty($validated['business_name'])
            || ! empty($validated['google_listing_url'])
            || ! empty($validated['website_url'])
            || ! empty($validated['notes'])
            || ! empty($socialLinks)
            || $hasFiles;

        if (! $hasAnyInput) {
            return response()->json([
                'message' => 'Please provide at least one input: business name, link, note, or uploaded file.',
            ], 422);
        }

        $project = Project::create([
            'business_name' => $validated['business_name'] ?? null,
            'city' => $validated['city'] ?? null,
            'status' => 'intake',
            'theme' => ['palette' => 'stone', 'font' => 'serif'],
            'intake_payload' => [
                'google_listing_url' => $validated['google_listing_url'] ?? null,
                'website_url' => $validated['website_url'] ?? null,
                'social_links' => $socialLinks,
                'notes' => $validated['notes'] ?? null,
            ],
        ]);

        if (! empty($validated['notes'])) {
            ProjectSource::create([
                'project_id' => $project->id,
                'type' => 'user_note',
                'label' => 'Owner Notes',
                'status' => 'parsed',
                'status_message' => 'Owner-provided description/notes saved.',
                'extracted_text' => $validated['notes'],
            ]);
        }

        if (! empty($validated['website_url'])) {
            $this->ingestion->ingestUrl($project, $validated['website_url'], 'website_url');
        }

        if (! empty($validated['google_listing_url'])) {
            $this->ingestion->ingestUrl($project, $validated['google_listing_url'], 'google_listing');
        }

        foreach ($socialLinks as $socialUrl) {
            $this->ingestion->ingestUrl($project, $socialUrl, 'social_link');
        }

        if ($request->hasFile('files')) {
            foreach ($request->file('files') as $file) {
                $this->ingestion->ingestUploadedFile($project, $file, 'auto');
            }
        }

        if ($request->hasFile('price_list_files')) {
            foreach ($request->file('price_list_files') as $file) {
                $this->ingestion->ingestUploadedFile($project, $file, 'price_list');
            }
        }

        if (! empty($validated['business_name'])) {
            $hints = array_filter([
                $validated['website_url'] ?? null,
                $validated['google_listing_url'] ?? null,
                ...$socialLinks,
            ]);
            $this->ingestion->ingestWebSearch($project, $validated['business_name'], (string) ($validated['city'] ?? ''), $hints);
        }

        $project = $this->builder->auditProjectSources($project);

        return response()->json(['project' => $project], 201);
    }

    public function show(Project $project): JsonResponse
    {
        $project->load(['sources', 'assets', 'facts', 'clarifications', 'sections']);

        return response()->json(['project' => $project]);
    }

    public function addAssets(Request $request, Project $project): JsonResponse
    {
        $request->validate([
            'files.*' => ['required', 'file', 'max:15360'],
            'kind' => ['nullable', 'string', 'in:auto,price_list,photo'],
            'role' => ['nullable', 'string', 'in:auto,hero,logo,gallery'],
        ]);

        $kind = (string) $request->input('kind', 'auto');
        $explicitRole = (string) $request->input('role', 'auto');
        $created = [];
        if ($request->hasFile('files')) {
            foreach ($request->file('files') as $file) {
                $asset = $this->ingestion->ingestUploadedFile(
                    $project,
                    $file,
                    $kind,
                    $explicitRole !== 'auto'
                );

                if ($explicitRole !== 'auto' && $asset->asset_kind === 'photo') {
                    if ($explicitRole === 'logo') {
                        $project->assets()->where('role', 'logo')->where('id', '!=', $asset->id)->update(['role' => 'gallery']);
                    }
                    $asset->update(['role' => $explicitRole]);
                    $asset = $asset->fresh();
                }

                $created[] = $asset;
            }
        }

        return response()->json([
            'assets' => $created,
            'project' => $project->fresh(['sources', 'assets', 'facts', 'clarifications', 'sections']),
        ]);
    }

    public function updateAsset(Request $request, Project $project, ProjectAsset $asset): JsonResponse
    {
        abort_unless($asset->project_id === $project->id, 404);

        $validated = $request->validate([
            'role' => ['sometimes', 'string', 'in:hero,logo,gallery,document'],
            'caption' => ['nullable', 'string', 'max:255'],
        ]);

        if (($validated['role'] ?? null) === 'logo') {
            $project->assets()->where('role', 'logo')->where('id', '!=', $asset->id)->update(['role' => 'gallery']);
        }

        $asset->update($validated);

        return response()->json([
            'asset' => $asset->fresh(),
            'project' => $project->fresh(['sources', 'assets', 'facts', 'clarifications', 'sections']),
        ]);
    }

    public function deleteAsset(Project $project, ProjectAsset $asset): JsonResponse
    {
        abort_unless($asset->project_id === $project->id, 404);

        Storage::disk('public')->delete($asset->storage_path);
        $asset->delete();

        return response()->json([
            'deleted' => true,
            'project' => $project->fresh(['sources', 'assets', 'facts', 'clarifications', 'sections']),
        ]);
    }

    public function destroy(Project $project): JsonResponse
    {
        Storage::disk('public')->deleteDirectory("projects/{$project->id}");
        $project->delete();

        return response()->json(['deleted' => true]);
    }

    private function normalizeLinks(mixed $raw): array
    {
        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                $raw = $decoded;
            } else {
                $raw = preg_split('/[\r\n,]+/', $raw) ?: [];
            }
        }

        if (! is_array($raw)) {
            return [];
        }

        return array_values(array_unique(array_filter(array_map(
            fn ($item) => is_string($item) ? trim($item) : '',
            $raw
        ))));
    }
}
