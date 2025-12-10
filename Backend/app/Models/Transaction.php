<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Transaction extends Model
{
    use HasFactory;
    /**
     * Only include columns that exist in the database schema.
     */
    protected $fillable = [
        'user_id',
        'total_amount',
        'transaction_date',
        'transaction_number',
        'status',
        // Additional fields used when creating transactions
        'customer_name',
        'payment_method',
        'tax_amount',
        'discount_amount',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'transaction_date' => 'date',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * The user who created the transaction (optional relation).
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Transaction items (lines) belonging to this transaction.
     */
    public function items()
    {
        return $this->hasMany(TransactionItem::class);
    }

    /**
     * Generate a unique transaction number.
     */
    public static function generateTransactionNumber(): string
    {
        do {
            $number = 'TXN' . date('Ymd') . str_pad(mt_rand(1, 9999), 4, '0', STR_PAD_LEFT);
        } while (self::where('transaction_number', $number)->exists());

        return $number;
    }

    /**
     * Convenience: whether a transaction is completed.
     */
    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    /**
     * Recalculate total_amount from items and persist it.
     * Uses price * quantity from related items (transaction_items.price)
     */
    public function recalculateTotal(): void
    {
        $total = $this->items->reduce(function ($sum, $item) {
            return $sum + ($item->quantity * $item->price);
        }, 0);

        $this->update(['total_amount' => $total]);
    }
}