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
        Schema::table('pages', function (Blueprint $table) {
            // Nullable + unindexed: pages without an explicit order
            // fall back to the end of the nav (handled in the app,
            // not the DB) rather than needing a default value here.
            $table->integer('nav_order')->nullable()->after('is_home');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pages', function (Blueprint $table) {
            $table->dropColumn('nav_order');
        });
    }
};
