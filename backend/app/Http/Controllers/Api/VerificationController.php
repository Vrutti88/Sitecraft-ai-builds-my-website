<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectClarification;
use App\Models\ProjectFact;
use App\Services\WebsiteBuilderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VerificationController extends Controller
{
    public function __construct(
        private readonly WebsiteBuilderService $builder
    ) {}

    public function resolve(Request $request, Project $project): JsonResponse
    {
        $validated = $request->validate([
            'resolutions' => ['required', 'array', 'min:1'],
            'resolutions.*.id' => ['required', 'integer'],
            'resolutions.*.status' => ['required', 'string', 'in:resolved,skipped'],
            'resolutions.*.selected_option_id' => ['nullable', 'string', 'max:120'],
            'resolutions.*.user_answer' => ['nullable', 'string', 'max:10000'],
            'generate_site' => ['nullable', 'boolean'],
        ]);

        foreach ($validated['resolutions'] as $item) {
            /** @var ProjectClarification|null $clarification */
            $clarification = $project->clarifications()->where('id', $item['id'])->first();
            if ($clarification) {
                $this->builder->resolveClarification(
                    $clarification,
                    $item['status'],
                    $item['selected_option_id'] ?? null,
                    $item['user_answer'] ?? null
                );
            }
        }

        $stillPending = $project->clarifications()->where('resolution_status', 'pending')->exists();

        if (! $stillPending && ($validated['generate_site'] ?? false)) {
            $project = $this->builder->generateWebsite($project);
        } elseif (! $stillPending && $project->status === 'needs_verification') {
            $project->update(['status' => 'ready']);
        }

        return response()->json([
            'project' => $project->fresh(['sources', 'assets', 'facts', 'clarifications', 'sections']),
        ]);
    }

    public function storeFact(Request $request, Project $project): JsonResponse
    {
        $validated = $request->validate([
            'fact_key' => ['required', 'string', 'max:64'],
            'fact_label' => ['required', 'string', 'max:120'],
            'fact_value' => ['required', 'string', 'max:5000'],
        ]);

        $fact = ProjectFact::create([
            'project_id' => $project->id,
            'fact_key' => $validated['fact_key'],
            'fact_label' => $validated['fact_label'],
            'fact_value' => $validated['fact_value'],
            'source_label' => 'Added by Owner',
            'confidence' => 'high',
            'is_verified' => true,
        ]);

        return response()->json([
            'fact' => $fact,
            'project' => $project->fresh(['sources', 'assets', 'facts', 'clarifications', 'sections']),
        ], 201);
    }

    public function updateFact(Request $request, Project $project, ProjectFact $fact): JsonResponse
    {
        abort_unless($fact->project_id === $project->id, 404);

        $validated = $request->validate([
            'fact_value' => ['required', 'string', 'max:5000'],
            'is_verified' => ['nullable', 'boolean'],
        ]);

        $fact->update([
            'fact_value' => $validated['fact_value'],
            'is_verified' => $validated['is_verified'] ?? true,
        ]);

        return response()->json(['fact' => $fact->fresh()]);
    }

    public function destroyFact(Project $project, ProjectFact $fact): JsonResponse
    {
        abort_unless($fact->project_id === $project->id, 404);
        $fact->delete();

        return response()->json(['deleted' => true]);
    }

    public function generate(Project $project): JsonResponse
    {
        $project = $this->builder->generateWebsite($project);

        return response()->json(['project' => $project]);
    }
}
