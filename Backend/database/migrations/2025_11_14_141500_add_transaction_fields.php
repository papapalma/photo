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
            if (!Schema::hasColumn('transactions', 'customer_name')) {
                $table->string('customer_name')->nullable()->after('user_id');
            }
            if (!Schema::hasColumn('transactions', 'payment_method')) {
                $table->string('payment_method')->nullable()->after('customer_name');
            }
            if (!Schema::hasColumn('transactions', 'tax_amount')) {
                $table->decimal('tax_amount', 10, 2)->default(0)->after('total_amount');
            }
            if (!Schema::hasColumn('transactions', 'discount_amount')) {
                $table->decimal('discount_amount', 10, 2)->default(0)->after('tax_amount');
            }
            if (!Schema::hasColumn('transactions', 'transaction_date')) {
                $table->dateTime('transaction_date')->nullable()->after('discount_amount');
            }
            if (!Schema::hasColumn('transactions', 'transaction_number')) {
                $table->string('transaction_number')->nullable()->after('transaction_date');
            }
            if (!Schema::hasColumn('transactions', 'status')) {
                $table->string('status')->default('completed')->after('transaction_number');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $cols = ['customer_name','payment_method','tax_amount','discount_amount','transaction_date','transaction_number','status'];
            foreach ($cols as $c) {
                if (Schema::hasColumn('transactions', $c)) {
                    $table->dropColumn($c);
                }
            }
        });
    }
};
