<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('project_clarifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('kind', 40);
            $table->string('field_key', 64);
            $table->text('question');
            $table->text('context')->nullable();
            $table->json('options')->nullable();
            $table->string('resolution_status', 24)->default('pending');
            $table->text('user_answer')->nullable();
            $table->string('selected_option_id')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('project_clarifications');
    }
};
