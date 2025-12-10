<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('templates')) {
            Schema::create('templates', function (Blueprint $table) {
            $table->id();
            // Associations
            // `events` table may not exist in all installations; keep event_id as an indexed nullable field (no FK)
            $table->unsignedBigInteger('event_id')->nullable()->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();

            // Basic fields
            $table->string('name');
            $table->string('status', 50)->default('pending')->index(); // pending, processing, ready, failed
            $table->timestamp('ready_at')->nullable();

            // JSON blobs to store asset paths and template metadata (placeholders, sizes)
            $table->json('assets')->nullable();
            $table->json('metadata')->nullable();

            // Optional storage path root for the template assets
            $table->string('storage_path')->nullable();

            $table->timestamps();
            $table->softDeletes();
        });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('templates')) {
            Schema::dropIfExists('templates');
        }
    }
};
