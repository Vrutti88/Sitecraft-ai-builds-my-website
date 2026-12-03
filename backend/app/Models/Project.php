<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    protected $fillable = [
        'business_name',
        'city',
        'slug',
        'status',
        'theme',
        'intake_payload',
        'site_meta',
        'published_at',
    ];

    protected $casts = [
        'theme' => 'array',
        'intake_payload' => 'array',
        'site_meta' => 'array',
        'published_at' => 'datetime',
    ];

    public function sources(): HasMany
    {
        return $this->hasMany(ProjectSource::class)->orderBy('id');
    }

    public function assets(): HasMany
    {
        return $this->hasMany(ProjectAsset::class)->orderBy('sort_order')->orderBy('id');
    }

    public function facts(): HasMany
    {
        return $this->hasMany(ProjectFact::class)->orderBy('id');
    }

    public function clarifications(): HasMany
    {
        return $this->hasMany(ProjectClarification::class)->orderBy('id');
    }

    public function sections(): HasMany
    {
        return $this->hasMany(WebsiteSection::class)->orderBy('sort_order')->orderBy('id');
    }
}
