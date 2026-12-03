<?php

namespace Tests\Feature;

use App\Services\GeminiService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Mockery;
use Tests\TestCase;

class WebsiteBuilderFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_intake_requires_at_least_one_input(): void
    {
        $response = $this->postJson('/api/projects', []);

        $response->assertStatus(422)
            ->assertJsonFragment([
                'message' => 'Please provide at least one input: business name, link, note, or uploaded file.',
            ]);
    }

    public function test_end_to_end_intake_edge_cases_verification_edit_regenerate_and_publish(): void
    {
        Storage::fake('public');

        Http::fake([
            'https://instagram.com/*' => Http::response('Log in to Instagram', 403),
            'https://www.bing.com/*' => Http::response('<rss><channel></channel></rss>', 200),
            'https://html.duckduckgo.com/*' => Http::response('<html><body></body></html>', 200),
        ]);

        $geminiMock = Mockery::mock(GeminiService::class);
        $geminiMock->shouldReceive('isConfigured')->andReturn(true);

        $geminiMock->shouldReceive('searchBusinessOnWeb')->once()->andReturn([
            'status' => 'parsed',
            'raw_text' => 'Found Kayani Bakery Camp and Kayani Bakery Baner.',
            'grounding_urls' => [],
        ]);

        $geminiMock->shouldReceive('extractAndAuditFacts')->once()->andReturn([
            'facts' => [
                [
                    'fact_key' => 'business_name',
                    'fact_label' => 'Business Name',
                    'fact_value' => 'Kayani Bakery',
                    'source_label' => 'Owner Notes',
                    'confidence' => 'high',
                ],
                [
                    'fact_key' => 'service_item',
                    'fact_label' => 'Menu Item',
                    'fact_value' => 'Shrewsbury Biscuits — ₹220 (250g box)',
                    'source_label' => 'Uploaded File: menu.txt',
                    'confidence' => 'high',
                ],
            ],
            'disambiguation_candidates' => [
                [
                    'id' => 'cand_camp',
                    'label' => 'Kayani Bakery — East Street, Camp',
                    'value' => '6, Dr Coyaji Rd, Camp, Pune',
                    'source_label' => 'Web Search',
                    'details' => 'Original 1955 East Street bakery',
                ],
                [
                    'id' => 'cand_baner',
                    'label' => 'Kayani Bakery — Baner Road',
                    'value' => 'Baner, Pune',
                    'source_label' => 'Web Search',
                    'details' => 'Separate listing in Baner',
                ],
            ],
            'conflicts' => [
                [
                    'field_key' => 'phone',
                    'question' => 'Two different phone numbers were found. Which one is correct?',
                    'context' => 'Uploaded menu lists +91 20 2636 0517 while web listing lists +91 98220 00001.',
                    'options' => [
                        [
                            'id' => 'opt_menu',
                            'label' => '+91 20 2636 0517 (from menu.txt)',
                            'value' => '+91 20 2636 0517',
                            'source_label' => 'Uploaded File: menu.txt',
                        ],
                        [
                            'id' => 'opt_web',
                            'label' => '+91 98220 00001 (from Web Search)',
                            'value' => '+91 98220 00001',
                            'source_label' => 'Web Search',
                        ],
                    ],
                ],
            ],
            'missing_questions' => [
                [
                    'field_key' => 'hours',
                    'question' => 'What are your opening hours?',
                    'context' => 'Opening hours were not listed in the uploaded file.',
                ],
            ],
        ]);

        $geminiMock->shouldReceive('generateWebsiteSections')->once()->andReturn([
            'theme' => ['palette' => 'terracotta', 'font' => 'serif'],
            'site_meta' => [
                'business_name' => 'Kayani Bakery',
                'city' => 'Pune',
                'phone' => '+91 20 2636 0517',
            ],
            'sections' => [
                [
                    'section_key' => 'hero',
                    'title' => 'Hero',
                    'is_visible' => true,
                    'content' => [
                        'eyebrow' => 'Bakery · Pune',
                        'headline' => 'Freshly baked Shrewsbury biscuits since 1955.',
                        'subheadline' => 'Visit us on East Street, Camp, Pune.',
                        'primary_cta_label' => 'See Menu',
                        'primary_cta_href' => '#offerings',
                        'hero_image_url' => null,
                        'hero_image_alt' => null,
                    ],
                    'source_notes' => ['Owner Notes', 'Uploaded File: menu.txt'],
                ],
                [
                    'section_key' => 'contact',
                    'title' => 'Visit & Contact',
                    'is_visible' => true,
                    'content' => [
                        'heading' => 'Visit & Contact',
                        'address' => '6, Dr Coyaji Rd, Camp, Pune',
                        'phone' => '+91 20 2636 0517',
                        'email' => null,
                        'hours' => ['7:30 AM - 1:00 PM, 3:30 PM - 7:30 PM'],
                        'social_links' => [
                            ['platform' => 'Instagram', 'url' => 'https://instagram.com/kayanibakerypune'],
                        ],
                    ],
                    'source_notes' => ['Confirmed by Owner'],
                ],
            ],
        ]);

        $geminiMock->shouldReceive('regenerateSection')->once()->andReturn([
            'title' => 'Hero',
            'content' => [
                'eyebrow' => 'Camp, Pune',
                'headline' => 'Pune’s neighborhood bakery on East Street.',
                'subheadline' => 'Known for Shrewsbury biscuits and mawa cakes.',
                'primary_cta_label' => 'Visit Today',
                'primary_cta_href' => '#contact',
                'hero_image_url' => null,
                'hero_image_alt' => null,
            ],
            'source_notes' => ['Owner Notes'],
        ]);

        $this->app->instance(GeminiService::class, $geminiMock);

        $menuFile = UploadedFile::fake()->createWithContent(
            'menu.txt',
            "Shrewsbury Biscuits - Rs 220\nPhone: +91 20 2636 0517"
        );

        // 1. Intake creates project, parses menu, detects blocked Instagram, creates clarifications
        $createRes = $this->post('/api/projects', [
            'business_name' => 'Kayani Bakery',
            'city' => 'Pune',
            'social_links' => ['https://instagram.com/kayanibakerypune'],
            'notes' => 'Known for Shrewsbury biscuits and mawa cakes.',
            'price_list_files' => [$menuFile],
        ], ['Accept' => 'application/json']);

        $createRes->assertStatus(201)
            ->assertJsonPath('project.status', 'needs_verification');

        $project = $createRes->json('project');
        $projectId = $project['id'];

        $kinds = collect($project['clarifications'])->pluck('kind')->all();
        $this->assertContains('disambiguation', $kinds);
        $this->assertContains('conflict', $kinds);
        $this->assertContains('blocked_source', $kinds);
        $this->assertContains('missing_fact', $kinds);

        // 2. Resolve all clarifications and trigger site generation
        $resolutions = collect($project['clarifications'])->map(function ($c) {
            return match ($c['kind']) {
                'disambiguation' => [
                    'id' => $c['id'],
                    'status' => 'resolved',
                    'selected_option_id' => 'cand_camp',
                    'user_answer' => '6, Dr Coyaji Rd, Camp, Pune',
                ],
                'conflict' => [
                    'id' => $c['id'],
                    'status' => 'resolved',
                    'selected_option_id' => 'opt_menu',
                    'user_answer' => '+91 20 2636 0517',
                ],
                'blocked_source' => [
                    'id' => $c['id'],
                    'status' => 'skipped',
                ],
                default => [
                    'id' => $c['id'],
                    'status' => 'resolved',
                    'user_answer' => '7:30 AM - 1:00 PM, 3:30 PM - 7:30 PM',
                ],
            };
        })->values()->all();

        $resolveRes = $this->postJson("/api/projects/{$projectId}/clarifications/resolve", [
            'resolutions' => $resolutions,
            'generate_site' => true,
        ]);

        $resolveRes->assertOk()
            ->assertJsonPath('project.status', 'ready');

        $slug = $resolveRes->json('project.slug');
        $heroSectionId = $resolveRes->json('project.sections.0.id');

        // Unpublished site returns 404 without ?preview=1
        $this->get("/site/{$slug}")->assertStatus(404);
        $this->get("/site/{$slug}?preview=1")->assertOk()->assertSee('Freshly baked Shrewsbury biscuits since 1955.');

        // 3. Edit a section
        $this->patchJson("/api/projects/{$projectId}/sections/{$heroSectionId}", [
            'content' => [
                'eyebrow' => 'Bakery · Pune',
                'headline' => 'Custom Edited Headline',
                'subheadline' => 'Visit us on East Street.',
                'primary_cta_label' => 'See Menu',
                'primary_cta_href' => '#offerings',
            ],
        ])->assertOk()->assertJsonPath('section.content.headline', 'Custom Edited Headline');

        // 4. Regenerate a single section
        $this->postJson("/api/projects/{$projectId}/sections/{$heroSectionId}/regenerate", [
            'instruction' => 'Make it shorter and neighborhood-focused',
        ])->assertOk()->assertJsonPath('section.content.headline', 'Pune’s neighborhood bakery on East Street.');

        // 5. Publish and verify public URL
        $this->postJson("/api/projects/{$projectId}/publish", ['publish' => true])
            ->assertOk()
            ->assertJsonPath('project.status', 'published');

        $this->get("/site/{$slug}")
            ->assertOk()
            ->assertSee('Kayani Bakery')
            ->assertSee('Pune’s neighborhood bakery on East Street.')
            ->assertSee('+91 20 2636 0517');
    }
}
