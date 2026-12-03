<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WebsiteSection extends Model
{
    protected $fillable = [
        'project_id',
        'section_key',
        'title',
        'sort_order',
        'is_visible',
        'content',
        'source_notes',
        'version',
    ];

    protected $casts = [
        'is_visible' => 'boolean',
        'content' => 'array',
        'source_notes' => 'array',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
