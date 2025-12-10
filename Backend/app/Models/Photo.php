<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Photo extends Model
{
    use HasFactory;

    protected $fillable = [
        'session_id',
        'path',
        'thumbnail_path',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * Get the session that owns this photo.
     */
    public function session()
    {
        return $this->belongsTo(PhotoboothSession::class, 'session_id');
    }

    /**
     * Get the photo URL.
     */
    public function getUrlAttribute(): string
    {
        return asset('storage/' . ltrim($this->path, '/'));
    }

    /**
     * Get the thumbnail URL.
     */
    public function getThumbnailUrlAttribute(): ?string
    {
        if (!$this->thumbnail_path) {
            return null;
        }
        
        return asset('storage/' . ltrim($this->thumbnail_path, '/'));
    }

    /**
     * Get the file size in human readable format.
     */
    public function getFormattedSizeAttribute(): string
    {
        $bytes = $this->file_size;
        $units = ['B', 'KB', 'MB', 'GB'];
        
        for ($i = 0; $bytes > 1024 && $i < count($units) - 1; $i++) {
            $bytes /= 1024;
        }
        
        return round($bytes, 2) . ' ' . $units[$i];
    }

    /**
     * Mark photo as favorite.
     */
    public function markAsFavorite(): void
    {
        $this->update(['is_favorite' => true]);
    }

    /**
     * Unmark photo as favorite.
     */
    public function unmarkAsFavorite(): void
    {
        $this->update(['is_favorite' => false]);
    }
}
