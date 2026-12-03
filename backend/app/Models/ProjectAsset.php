<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectAsset extends Model
{
    protected $fillable = [
        'project_id',
        'original_name',
        'storage_path',
        'public_url',
        'mime_type',
        'size_bytes',
        'asset_kind',
        'role',
        'caption',
        'ai_description',
        'sort_order',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
