<?php

namespace App\Http\Controllers;

use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\View\View;

class PublicSiteController extends Controller
{
    public function show(Request $request, string $slug): View
    {
        $project = Project::where('slug', $slug)
            ->with(['sections', 'assets'])
            ->firstOrFail();

        $isPreview = $request->boolean('preview');
        if ($project->status !== 'published' && ! $isPreview) {
            abort(404);
        }

        $sectionsByKey = $project->sections
            ->where('is_visible', true)
            ->keyBy('section_key');

        $logo = $project->assets->firstWhere('role', 'logo');

        return view('site.show', [
            'project' => $project,
            'sections' => $sectionsByKey,
            'logo' => $logo,
            'isPreview' => $isPreview && $project->status !== 'published',
        ]);
    }
}
