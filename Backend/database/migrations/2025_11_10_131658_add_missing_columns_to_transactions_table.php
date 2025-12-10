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
        Schema::table('transactions', function (Blueprint $table) {
            $table->date('transaction_date')->nullable()->after('total_amount');
            $table->string('transaction_number')->unique()->nullable()->after('transaction_date');
            $table->enum('status', ['pending', 'completed', 'cancelled'])->default('completed')->after('transaction_number');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropColumn(['transaction_date', 'transaction_number', 'status']);
        });
    }
};
