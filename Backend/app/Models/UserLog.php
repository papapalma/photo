<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UserLog extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'action',
        'details',
        'category', // Added category field
        'role', // Added role field
        'ip_address', // Added IP address field
        'created_at',
    ];

    // Cast details JSON to array when reading/writing and created_at/updated_at to datetime
    protected $casts = [
        'details' => 'array',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * Get the user that owns this log entry.
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Boot the model.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($log) {
            if (!$log->created_at) {
                $log->created_at = now();
            }
        });
    }

    /**
     * Scope to get logs by action.
     *
     * @param \Illuminate\Database\Eloquent\Builder $query The query builder instance.
     * @param string $action The action to filter logs by.
     * @return \Illuminate\Database\Eloquent\Builder The modified query builder.
     */
    public function scopeByAction($query, string $action)
    {
        /* @var \Illuminate\Database\Eloquent\Builder $query */
        return $query->where('action', $action);
    }

    /**
     * Scope to get logs by user.
     *
     * @param \Illuminate\Database\Eloquent\Builder $query
     * @param int $userId
     * @return \Illuminate\Database\Eloquent\Builder
     */
    public function scopeByUser($query, int $userId)
    {
        /* @var \Illuminate\Database\Eloquent\Builder $query */
        return $query->where('user_id', $userId);
    }

    /**
     * Scope to get logs by date range.
     *
     * @param \Illuminate\Database\Eloquent\Builder $query
     * @param \DateTime|string $startDate
     * @param \DateTime|string $endDate
     * @return \Illuminate\Database\Eloquent\Builder
     */
    public function scopeByDateRange($query, $startDate, $endDate)
    {
        /* @var \Illuminate\Database\Eloquent\Builder $query */
        return $query->whereBetween('created_at', [$startDate, $endDate]);
    }

    /**
     * Scope to get recent logs.
     *
     * @param \Illuminate\Database\Eloquent\Builder $query
     * @param int $limit
     * @return \Illuminate\Database\Eloquent\Builder
     */
    public function scopeRecent($query, int $limit = 50)
    {
        /* @var \Illuminate\Database\Eloquent\Builder $query */
        return $query->orderBy('created_at', 'desc')->limit($limit);
    }
}
