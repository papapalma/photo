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
            return;
        }

        Schema::table('templates', function (Blueprint $table) {
            if (!Schema::hasColumn('templates', 'config_json')) {
                $table->json('config_json')->nullable()->after('name');
            }
            if (!Schema::hasColumn('templates', 'original_path')) {
                $table->string('original_path')->nullable()->after('config_json');
            }
            if (!Schema::hasColumn('templates', 'thumb_path')) {
                $table->string('thumb_path')->nullable()->after('original_path');
            }
            if (!Schema::hasColumn('templates', 'version')) {
                $table->unsignedInteger('version')->default(1)->after('thumb_path');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasTable('templates')) {
            return;
        }

        Schema::table('templates', function (Blueprint $table) {
            if (Schema::hasColumn('templates', 'config_json')) {
                $table->dropColumn('config_json');
            }
            if (Schema::hasColumn('templates', 'original_path')) {
                $table->dropColumn('original_path');
            }
            if (Schema::hasColumn('templates', 'thumb_path')) {
                $table->dropColumn('thumb_path');
            }
            if (Schema::hasColumn('templates', 'version')) {
                $table->dropColumn('version');
            }
        });
    }
};
