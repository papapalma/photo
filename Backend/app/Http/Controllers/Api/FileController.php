<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Photo;
use App\Models\Template;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

class FileController extends Controller
{
    /**
     * Display a listing of all photos.
     */
    public function index(Request $request): JsonResponse
    {
        // Allow filtering by category (e.g., ?category=templates)
        $category = $request->query('category');

        if ($category === 'templates') {
            // Return templates as file-like records so frontend can include them in Files views
            $templates = Template::where('status', 'ready')->orderBy('created_at', 'desc')->get();
            $data = $templates->map(function ($t) {
                $cfg = $t->config_json ?? [];
                $placeholders = $cfg['placeholders'] ?? [];
                $meta = $cfg['meta'] ?? [];

                $filePath = $t->original_path ?? $t->thumb_path ?? null;
                $downloadUrl = null;
                if ($filePath) {
                    // Try to use our asset proxy route so responses include CORS headers
                    $parts = explode('/assets/', $filePath);
                    $suffix = count($parts) > 1 ? $parts[1] : basename($filePath);
                    $downloadUrl = url("/api/events/{$t->event_id}/templates/{$t->id}/asset/" . $suffix);
                }

                $size = null;
                $mime = null;
                try {
                    if ($filePath && Storage::disk(config('filesystems.default'))->exists($filePath)) {
                        $size = Storage::disk(config('filesystems.default'))->size($filePath);
                        $mime = Storage::mimeType($filePath);
                    }
                } catch (\Exception $e) {
                    // ignore size/mime failures
                }

                return [
                    'id' => $t->id,
                    'user_id' => $t->created_by,
                    'name' => $t->name,
                    'original_filename' => basename($filePath ?? ''),
                    'file_path' => $filePath,
                    'file_size' => $size ?? 0,
                    'mime_type' => $mime ?? 'image/png',
                    'category' => 'Templates',
                    'description' => $meta['description'] ?? null,
                    'is_public' => $meta['is_public'] ?? false,
                    'download_count' => 0,
                    'created_at' => $t->created_at,
                    'updated_at' => $t->updated_at,
                    'download_url' => $downloadUrl,
                    'placeholder_count' => $meta['placeholderCount'] ?? count($placeholders),
                ];
            });

            return response()->json(['data' => $data]);
        }

        $photos = Photo::with(['session.user'])->get();
        return response()->json(['data' => $photos]);
    }

    /**
     * Store a newly created photo.
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'session_id' => 'required|exists:photobooth_sessions,id',
            'path' => 'required|string',
            'thumbnail_path' => 'nullable|string',
        ]);

        $photo = Photo::create($request->validated());

        return response()->json($photo->load('session.user'), 201);
    }

    /**
     * Display the specified photo.
     */
    public function show(Photo $photo): JsonResponse
    {
        return response()->json($photo->load('session.user'));
    }

    /**
     * Update the specified photo.
     */
    public function update(Request $request, Photo $photo): JsonResponse
    {
        $request->validate([
            'path' => 'sometimes|required|string',
            'thumbnail_path' => 'nullable|string',
        ]);

        $photo->update($request->validated());

        return response()->json($photo->load('session.user'));
    }

    /**
     * Remove the specified photo.
     */
    public function destroy(Photo $photo): JsonResponse
    {
        $photo->delete();
        return response()->json(['message' => 'Photo deleted successfully']);
    }

    /**
     * Get all public photos.
     */
    public function publicFiles(): JsonResponse
    {
        // Public files endpoint: return public photos (used by Files UI for public listings)
        $photos = Photo::with(['session.user'])->get();
        return response()->json(['data' => $photos]);
    }

    /**
     * Get photos from user's sessions.
     */
    public function userFiles(): JsonResponse
    {
        $userId = Auth::id();
        $photos = Photo::whereHas('session', function ($query) use ($userId) {
            $query->where('user_id', $userId);
        })->with('session.user')->get();
        
        return response()->json($photos);
    }
}
