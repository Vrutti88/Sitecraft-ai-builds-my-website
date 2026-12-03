<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('business_name')->nullable();
            $table->string('city')->nullable();
            $table->string('slug')->nullable()->unique();
            $table->string('status', 32)->default('intake')->index();
            $table->json('theme')->nullable();
            $table->json('intake_payload')->nullable();
            $table->json('site_meta')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('projects');
    }
};
