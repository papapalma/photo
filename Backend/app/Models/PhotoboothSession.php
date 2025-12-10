<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PhotoboothSession extends Model
{
    use HasFactory;

    protected $fillable = [
        'session_code',
        'user_id',
        'status',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * Get the user that owns this session.
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the photos for this session.
     */
    public function photos()
    {
        return $this->hasMany(Photo::class, 'session_id');
    }

    /**
     * Generate a unique session code.
     */
    public static function generateSessionCode(): string
    {
        do {
            $code = 'PB' . date('Ymd') . str_pad(mt_rand(1, 99), 2, '0', STR_PAD_LEFT);
        } while (self::where('session_code', $code)->exists());

        return $code;
    }

    /**
     * Check if session is active.
     */
    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    /**
     * Check if session is completed.
     */
    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    /**
     * Complete the session.
     */
    public function complete(): void
    {
        $this->update([
            'status' => 'completed',
            'completed_at' => now(),
            'session_duration' => $this->started_at->diffInMinutes(now()),
            'total_photos' => $this->photos()->count(),
        ]);
    }
}
