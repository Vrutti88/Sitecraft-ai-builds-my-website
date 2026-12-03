<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectClarification extends Model
{
    protected $fillable = [
        'project_id',
        'kind',
        'field_key',
        'question',
        'context',
        'options',
        'resolution_status',
        'user_answer',
        'selected_option_id',
    ];

    protected $casts = [
        'options' => 'array',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
