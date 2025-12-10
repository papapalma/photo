<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PhotoboothSession;
use App\Models\Photo;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Auth;

class PhotoboothController extends Controller
{
    /**
     * Display a listing of photobooth sessions.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $query = PhotoboothSession::with(['user', 'photos'])
                ->withCount('photos');

            // Apply limit if specified
            if ($request->has('limit')) {
                $limit = (int) $request->get('limit', 10);
                $sessions = $query->orderBy('created_at', 'desc')->limit($limit)->get();
            } else {
                $sessions = $query->orderBy('created_at', 'desc')->paginate($request->get('per_page', 15));
            }

            return response()->json([
                'success' => true,
                'data' => $sessions,
                'message' => 'Photobooth sessions retrieved successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch photobooth sessions',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Store a newly created photobooth session.
     */
    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'event_name' => 'required|string|max:255',
                'description' => 'nullable|string|max:1000',
            ]);

            $session = PhotoboothSession::create([
                'session_code' => PhotoboothSession::generateSessionCode(),
                'event_name' => $validated['event_name'],
                'description' => $validated['description'] ?? null,
                'user_id' => Auth::id(),
                'status' => 'active',
                'started_at' => now(),
            ]);

            return response()->json([
                'success' => true,
                'data' => $session->load(['user']),
                'message' => 'Photobooth session created successfully'
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create photobooth session',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Display the specified photobooth session.
     */
    public function show(PhotoboothSession $session): JsonResponse
    {
        try {
            $session->load(['user', 'photos']);

            return response()->json([
                'success' => true,
                'data' => $session,
                'message' => 'Photobooth session retrieved successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch photobooth session',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Complete a photobooth session.
     */
    public function complete(PhotoboothSession $session): JsonResponse
    {
        try {
            $session->complete();

            return response()->json([
                'success' => true,
                'data' => $session->fresh(['user', 'photos']),
                'message' => 'Photobooth session completed successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to complete photobooth session',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove the specified photobooth session.
     */
    public function destroy(PhotoboothSession $session): JsonResponse
    {
        try {
            // Delete associated photos and files
            foreach ($session->photos as $photo) {
                if ($photo->file_path && Storage::exists($photo->file_path)) {
                    Storage::delete($photo->file_path);
                }
                if ($photo->thumbnail_path && Storage::exists($photo->thumbnail_path)) {
                    Storage::delete($photo->thumbnail_path);
                }
                $photo->delete();
            }

            $session->delete();

            return response()->json([
                'success' => true,
                'message' => 'Photobooth session deleted successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete photobooth session',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Upload a photo to a photobooth session.
     */
    public function uploadPhoto(Request $request, PhotoboothSession $session): JsonResponse
    {
        try {
            $validated = $request->validate([
                'photo' => 'required|image|mimes:jpeg,png,jpg|max:10240', // 10MB max
                'caption' => 'nullable|string|max:255',
            ]);

            if (!$session->isActive()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Session is not active'
                ], 400);
            }

            $file = $request->file('photo');
            $filename = time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
            $path = $file->storeAs('photobooth/sessions/' . $session->id, $filename, 'public');

            $photo = Photo::create([
                'session_id' => $session->id,
                'filename' => $filename,
                'file_path' => $path,
                'file_size' => $file->getSize(),
                'mime_type' => $file->getMimeType(),
                'caption' => $validated['caption'] ?? null,
            ]);

            return response()->json([
                'success' => true,
                'data' => $photo,
                'message' => 'Photo uploaded successfully'
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to upload photo',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get photos for a photobooth session.
     */
    public function getPhotos(PhotoboothSession $session): JsonResponse
    {
        try {
            $photos = $session->photos()->orderBy('created_at', 'desc')->get();

            return response()->json([
                'success' => true,
                'data' => $photos,
                'message' => 'Photos retrieved successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch photos',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete a photo.
     */
    public function deletePhoto(Photo $photo): JsonResponse
    {
        try {
            if ($photo->file_path && Storage::exists($photo->file_path)) {
                Storage::delete($photo->file_path);
            }
            if ($photo->thumbnail_path && Storage::exists($photo->thumbnail_path)) {
                Storage::delete($photo->thumbnail_path);
            }

            $photo->delete();

            return response()->json([
                'success' => true,
                'message' => 'Photo deleted successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete photo',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Toggle favorite status of a photo.
     */
    public function toggleFavorite(Photo $photo): JsonResponse
    {
        try {
            if ($photo->is_favorite) {
                $photo->unmarkAsFavorite();
                $message = 'Photo unmarked as favorite';
            } else {
                $photo->markAsFavorite();
                $message = 'Photo marked as favorite';
            }

            return response()->json([
                'success' => true,
                'data' => $photo->fresh(),
                'message' => $message
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to toggle favorite',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
