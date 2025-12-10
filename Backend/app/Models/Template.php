<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Template extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int,string>
     */
    protected $fillable = [
        'event_id',
        'created_by',
        'name',
        'status',
        'assets',
        'metadata',
        'storage_path',
        'ready_at',
        // Fields added by migrations
        'config_json',
        'original_path',
        'thumb_path',
        'version',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string,string>
     */
    protected $casts = [
        'assets' => 'array',
        'metadata' => 'array',
        'ready_at' => 'datetime',
        'config_json' => 'array',
    ];

    /**
     * The user (admin) who created the template.
     */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * The event this template belongs to (optional).
     * Use a string class to avoid hard failure if Event model is not present.
     */
    public function event(): BelongsTo
    {
        return $this->belongsTo('App\\Models\\Event', 'event_id');
    }
}
