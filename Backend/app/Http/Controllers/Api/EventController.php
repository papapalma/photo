<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Event;
use Illuminate\Support\Facades\Validator;

class EventController extends Controller
{
    /**
     * Display a listing of the events.
     */
    public function index(Request $request)
    {
        $events = Event::orderBy('start_at', 'desc')->get();
        return response()->json(['data' => $events]);
    }

    /**
     * Public listing of active events for kiosks/photobooth (no auth required).
     */
    public function publicIndex(Request $request)
    {
        // Only list events that are explicitly public or active
        $events = Event::orderBy('start_at', 'desc')->get();
        $list = $events->filter(function ($e) {
            $meta = $e->metadata ?? [];
            if (is_string($meta)) {
                $meta = json_decode($meta, true) ?: [];
            } elseif (!is_array($meta)) {
                $meta = [];
            }
            $isPublicMeta = isset($meta['is_public']) && ($meta['is_public'] === 1 || $meta['is_public'] === true || $meta['is_public'] === '1');
            return $e->is_active || $isPublicMeta;
        })->values()->map(function ($e) {
            return [
                'id' => $e->id,
                'name' => $e->name,
                'start_at' => $e->start_at,
                'end_at' => $e->end_at,
                'description' => $e->description,
            ];
        });

        return response()->json(['data' => $list]);
    }

    /**
     * Store a newly created event.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'start_at' => 'nullable|date',
            'end_at' => 'nullable|date|after_or_equal:start_at',
            'is_active' => 'sometimes|boolean',
            'is_public' => 'sometimes',
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Validation failed', 'errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        // Support storing is_public inside metadata for flexible schema
        if (array_key_exists('is_public', $data)) {
            $meta = $data['metadata'] ?? [];
            if (!is_array($meta)) $meta = [];
            $meta['is_public'] = $data['is_public'];
            $data['metadata'] = $meta;
            unset($data['is_public']);
        }

        $event = Event::create($data);

        return response()->json(['data' => $event], 201);
    }

    /**
     * Display the specified event.
     */
    public function show(Event $event)
    {
        return response()->json(['data' => $event]);
    }

    /**
     * Update an event (allow toggling public flag stored inside metadata)
     */
    public function update(Request $request, Event $event)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'start_at' => 'nullable|date',
            'end_at' => 'nullable|date|after_or_equal:start_at',
            'is_active' => 'sometimes|boolean',
            'is_public' => 'sometimes',
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Validation failed', 'errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();

        if (array_key_exists('is_public', $data)) {
            $meta = $event->metadata ?? [];
            if (!is_array($meta)) $meta = is_string($meta) ? json_decode($meta, true) : [];
            $meta['is_public'] = $data['is_public'];
            $event->metadata = $meta;
            unset($data['is_public']);
        }

        $event->fill($data);
        $event->save();

        return response()->json(['data' => $event]);
    }
}
