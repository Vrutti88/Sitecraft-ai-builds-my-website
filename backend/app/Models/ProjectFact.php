<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectFact extends Model
{
    protected $fillable = [
        'project_id',
        'source_id',
        'fact_key',
        'fact_label',
        'fact_value',
        'source_label',
        'confidence',
        'is_verified',
    ];

    protected $casts = [
        'is_verified' => 'boolean',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function source(): BelongsTo
    {
        return $this->belongsTo(ProjectSource::class, 'source_id');
    }
}
