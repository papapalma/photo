<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use App\Models\Template;
use App\Models\Event;
use App\Jobs\ProcessTemplate;
use Illuminate\Support\Facades\Log;

class TemplateController extends Controller
{
    public function __construct()
    {
        // Apply auth by default but allow the publicIndex to be accessed without auth
        $this->middleware('auth:sanctum')->except(['publicIndex', 'asset']);
    }

    /**
     * Store a newly created template for an event.
     */
    public function store(Request $request, $eventId)
    {
        // Authorize via policy (TemplatePolicy should restrict to admins)
        $this->authorize('create', Template::class);

        $validated = $request->validate([
            'name' => 'nullable|string|max:255',
            'background' => 'required|file|image|mimes:jpeg,jpg,png,gif,webp|max:15360', // 15MB max
            'overlays' => 'nullable|array|max:10', // Max 10 overlays
            'overlays.*' => 'file|image|mimes:jpeg,jpg,png,gif,webp|max:5120', // 5MB max each
            'config_json' => 'nullable|string|max:10240', // Max 10KB JSON config
        ]);

        // Validate and parse config_json if provided
        $configJson = null;
        if (!empty($validated['config_json'])) {
            try {
                $configJson = json_decode($validated['config_json'], true);
                if (json_last_error() !== JSON_ERROR_NONE) {
                    return response()->json(['success' => false, 'errors' => ['config_json' => ['Invalid JSON configuration']]], 422);
                }
                
                // Basic security validation of config structure
                if (isset($configJson['placeholders']) && is_array($configJson['placeholders'])) {
                    if (count($configJson['placeholders']) > 20) {
                        return response()->json(['success' => false, 'errors' => ['placeholders' => ['Too many placeholders (max 20)']]], 422);
                    }
                }
            } catch (\Exception $e) {
                return response()->json(['success' => false, 'errors' => ['config_json' => ['Invalid template configuration']]], 422);
            }
        }

        // Basic pre-checks: dimensions and optional virus scan
        $background = $request->file('background');
        if ($background && $background->isValid()) {
            $this->assertImageDimensions($background->getPathname(), 100, 100, 8000, 8000);
            $this->scanFileForViruses($background->getPathname());
        }

        $overlaysFiles = $request->file('overlays', []);
        foreach ($overlaysFiles as $overlay) {
            if ($overlay && $overlay->isValid()) {
                $this->assertImageDimensions($overlay->getPathname(), 10, 10, 4000, 4000);
                $this->scanFileForViruses($overlay->getPathname());
            }
        }

        // Create template record first
        // derive default name from background filename if not provided
        $defaultName = 'Template ' . now()->toDateTimeString();
        if ($request->file('background')) {
            $orig = $request->file('background')->getClientOriginalName();
            if ($orig) {
                $defaultName = pathinfo($orig, PATHINFO_FILENAME);
            }
        }

        $template = Template::create([
            'event_id' => $eventId,
            'name' => $validated['name'] ?? $defaultName,
            'config_json' => $configJson,
            'status' => 'pending',
            'created_by' => Auth::id(),
        ]);
        // Log activity
        try {
            app(\App\Services\ActivityLogService::class)->log('template.upload', 'Template uploaded', [
                'event_id' => (int) $eventId,
                'template_id' => (int) $template->id,
                'name' => $template->name,
            ]);
        } catch (\Throwable $e) {
            Log::warning('ActivityLogService logAction failed for template upload', ['error' => $e->getMessage()]);
        }

        $basePath = "events/{$eventId}/templates/{$template->id}/assets";

        // Store background (with deduplication by content hash)
        if ($background && $background->isValid()) {
            $bg = $background;
            $ext = $this->sanitizeFileExtension($bg->getClientOriginalExtension() ?: 'png');
            // compute SHA-256 of uploaded file to detect duplicates
            $hash = hash_file('sha256', $bg->getPathname());
            $bgFileName = 'background.' . $ext;
            $bgPath = Storage::disk(config('filesystems.default'))->putFileAs($basePath, $bg, $bgFileName);
            // store hash in metadata for future duplicate detection
            $meta = $template->metadata ?? [];
            if (!is_array($meta)) { $meta = is_string($meta) ? json_decode($meta, true) : []; }
            $meta['background_hash'] = $hash;
            $template->metadata = $meta;
            $template->original_path = $bgPath;
        }

        // Store overlays
        $overlayNames = [];
        foreach ($overlaysFiles as $i => $overlay) {
            if ($overlay && $overlay->isValid()) {
                $ext = $this->sanitizeFileExtension($overlay->getClientOriginalExtension() ?: 'png');
                $name = "overlay_{$i}." . $ext;
                // Stream write for overlays to reduce memory footprint
                $disk = Storage::disk(config('filesystems.default'));
                $stream = fopen($overlay->getPathname(), 'rb');
                $path = $basePath . '/' . $name;
                $disk->put($path, $stream);
                if (is_resource($stream)) { fclose($stream); }
                $p = $path;
                $overlayNames[] = $p;
            }
        }

        if (!empty($overlayNames)) {
            $cfg = $template->config_json ?? [];
            // Normalize overlays ordering and names
            $cfg['overlays'] = array_values($overlayNames);
            // Ensure meta exists and normalize key fields
            $cfg['meta'] = $cfg['meta'] ?? [];
            $cfg['meta']['overlayCount'] = count($overlayNames);
            $cfg['meta']['author'] = $cfg['meta']['author'] ?? (Auth::user()?->name ?? 'unknown');
            $cfg['meta']['version'] = $cfg['meta']['version'] ?? 1;
            $template->config_json = $cfg;
        }

        // Respect explicit `is_public` form field (from frontend) and store in metadata for flexibility
        $isPublic = $request->input('is_public');
        if (!is_null($isPublic)) {
            $meta = $template->metadata ?? [];
            if (!is_array($meta)) $meta = is_string($meta) ? json_decode($meta, true) : [];
            // Normalize common truthy values
            $meta['is_public'] = ($isPublic === '1' || $isPublic === 1 || $isPublic === true || $isPublic === 'true');
            $template->metadata = $meta;
        }

        $template->save();

        // Determine whether to process synchronously or via the queue. We parse
        // the env value explicitly to handle string booleans from .env files.
        $sync = filter_var(env('PROCESS_TEMPLATES_SYNC', true), FILTER_VALIDATE_BOOLEAN);

        if ($sync) {
            Log::info('TemplateController: PROCESS_TEMPLATES_SYNC=true, running ProcessTemplate synchronously', ['template_id' => $template->id]);
            try {
                (new ProcessTemplate($template))->handle();
                Log::info('TemplateController: synchronous ProcessTemplate completed', ['template_id' => $template->id, 'status' => $template->status]);
            } catch (\Throwable $e) {
                Log::error('TemplateController: synchronous ProcessTemplate failed', ['template_id' => $template->id, 'error' => $e->getMessage()]);
                $template->update(['status' => 'failed']);
                $cfg = $template->config_json ?? [];
                $cfg['errors'] = ['message' => $e->getMessage(), 'failed_at' => now()->toISOString()];
                $template->config_json = $cfg;
                $template->save();
                return response()->json(['message' => 'Template processing failed during upload'], 500);
            }
        } else {
            // Dispatch processing job with lightweight instrumentation to detect duplicates
            $dispatchId = uniqid('dispatch_', true);
            Log::info('TemplateController: enqueue ProcessTemplate job (pre-dispatch)', [
                'template_id' => $template->id,
                'dispatch_id' => $dispatchId,
                'ip' => $request->ip(),
                'user_agent' => $request->header('User-Agent'),
            ]);

            try {
                ProcessTemplate::dispatch($template);
                Log::info('TemplateController: enqueued ProcessTemplate job (post-dispatch)', [
                    'template_id' => $template->id,
                    'dispatch_id' => $dispatchId,
                ]);
            } catch (\Throwable $e) {
                Log::error('TemplateController: failed to enqueue ProcessTemplate job', [
                    'template_id' => $template->id,
                    'dispatch_id' => $dispatchId,
                    'error' => $e->getMessage(),
                ]);
                $template->update(['status' => 'failed']);
                return response()->json(['message' => 'Failed to enqueue processing job'], 500);
            }
        }

        // If processing ran synchronously or processing already completed, return final status so client can continue uploading.
        $template = $template->fresh();
        $responseCode = 202; // default: accepted (background processing)
        $responsePayload = ['template_id' => $template->id, 'status' => $template->status];

        if ($template->status === 'ready') {
            // Build a richer response for ready templates so frontend can immediately use them.
            $disk = Storage::disk(config('filesystems.default'));
            $thumbUrl = null;
            if ($template->thumb_path && $disk->exists($template->thumb_path)) {
                $diskName = config('filesystems.default');
                if ($diskName === 'public') {
                    $thumbUrl = Storage::url($template->thumb_path);
                } else {
                    $thumbUrl = Storage::temporaryUrl($template->thumb_path, now()->addMinutes(15));
                }
            }

            $cfg = $template->config_json ?? [];
            $placeholders = $cfg['placeholders'] ?? [];
            $meta = $cfg['meta'] ?? [];
            $placeholderCount = $meta['placeholderCount'] ?? count($placeholders);

            $responsePayload = array_merge($responsePayload, [
                'status' => 'ready',
                'thumb_url' => $thumbUrl,
                'placeholder_count' => $placeholderCount,
            ]);

            $responseCode = 201; // created & ready
        }

        return response()->json(['success' => true, 'data' => $responsePayload], $responseCode);
    }

    /**
     * List templates for a given event.
     */
    public function index(Request $request, $eventId)
    {
        // Basic authorization: only authenticated users with role can list templates
        // For stricter checks, use policies.
        $templates = Template::where('event_id', $eventId)->orderBy('created_at', 'desc')->get();

        $data = $templates->map(function ($t) {
            $item = [
                'id' => $t->id,
                'name' => $t->name,
                'status' => $t->status,
                'created_at' => $t->created_at,
            ];
            if ($t->status === 'ready') {
                $disk = Storage::disk(config('filesystems.default'));
                $diskName = config('filesystems.default');
                if ($t->thumb_path && $disk->exists($t->thumb_path)) {
                    if ($diskName === 'public') {
                        $item['thumb_url'] = Storage::url($t->thumb_path);
                    } else {
                        try {
                            $item['thumb_url'] = Storage::temporaryUrl($t->thumb_path, now()->addMinutes(15));
                        } catch (\Exception $e) {
                            $item['thumb_url'] = Storage::url($t->thumb_path);
                        }
                    }
                }

                if ($t->original_path && $disk->exists($t->original_path)) {
                    if ($diskName === 'public') {
                        $item['background_url'] = Storage::url($t->original_path);
                    } else {
                        try {
                            $item['background_url'] = Storage::temporaryUrl($t->original_path, now()->addMinutes(15));
                        } catch (\Exception $e) {
                            $item['background_url'] = Storage::url($t->original_path);
                        }
                    }
                }
            }
            // Expose placeholder count (prefer explicit meta if present, otherwise derive from placeholders)
            $cfg = $t->config_json ?? [];
            $placeholders = $cfg['placeholders'] ?? [];
            $meta = $cfg['meta'] ?? [];
            $item['placeholder_count'] = $meta['placeholderCount'] ?? count($placeholders);
            // Include config_json so public clients can compose templates using
            // normalized placeholders and canvas information.
            if (!empty($cfg)) {
                $item['config_json'] = $cfg;
            }
            return $item;
        });

        return response()->json(['success' => true, 'data' => $data]);
    }

    /**
     * Public listing of ready templates for an event (no auth required).
     * Returns only ready templates and accessible thumb URLs.
     */
    public function publicIndex(Request $request, $eventId)
    {
        // Historically this endpoint required the Event to be marked public/active
        // before returning templates. The system now stores templates on the
        // private disk for security; allow kiosks/photobooth clients to request
        // ready templates from the private storage regardless of the event's
        // public flag. Consumers should still only receive templates whose
        // `status` is `ready`.
        $event = Event::find($eventId);
        if (!$event) return response()->json(['message' => 'Event not found'], 404);

        // Return only ready templates; thumbnails are exposed via signed URLs
        // so private storage can be used safely by kiosk clients.
        $templates = Template::where('event_id', $eventId)->where('status', 'ready')->orderBy('created_at', 'desc')->get();

        $data = $templates->map(function ($t) {
            $item = [
                'id' => $t->id,
                'name' => $t->name,
                'status' => $t->status,
                'created_at' => $t->created_at,
            ];

            // Prepare storage disk once
            $disk = Storage::disk(config('filesystems.default'));
            $diskName = config('filesystems.default');

            // Thumb URL (signed if private)
            if ($t->thumb_path && $disk->exists($t->thumb_path)) {
                if ($diskName === 'public') {
                    $item['thumb_url'] = Storage::url($t->thumb_path);
                } else {
                    try {
                        $item['thumb_url'] = Storage::temporaryUrl($t->thumb_path, now()->addMinutes(15));
                    } catch (\Exception $e) {
                        $item['thumb_url'] = Storage::url($t->thumb_path);
                    }
                }
            }

            // Background URL (signed if private) so clients can render the template background
            if ($t->original_path && $disk->exists($t->original_path)) {
                if ($diskName === 'public') {
                    $item['background_url'] = Storage::url($t->original_path);
                } else {
                    try {
                        $item['background_url'] = Storage::temporaryUrl($t->original_path, now()->addMinutes(15));
                    } catch (\Exception $e) {
                        $item['background_url'] = Storage::url($t->original_path);
                    }
                }
            }

            // Expose placeholder count (prefer explicit meta if present, otherwise derive from placeholders)
            $cfg = $t->config_json ?? [];
            $placeholders = $cfg['placeholders'] ?? [];
            $meta = $cfg['meta'] ?? [];
            $item['placeholder_count'] = $meta['placeholderCount'] ?? count($placeholders);

            // Include full config_json so kiosk/photobooth can retrieve
            // normalized placeholders and canvas size for client-side composition.
            if (!empty($cfg)) {
                $item['config_json'] = $cfg;
            }

            return $item;
        });

        return response()->json(['success' => true, 'data' => $data]);
    }

    /**
     * Get template processing status and metadata.
     */
    public function status(Request $request, $id)
    {
        $template = Template::findOrFail($id);
        
        // Basic authorization: user must be authenticated
        // For stricter checks, add policy: $this->authorize('view', $template);
        
        $response = [
            'id' => $template->id,
            'status' => $template->status, // pending, processing, ready, failed
            'name' => $template->name,
            'created_at' => $template->created_at,
        ];

        if ($template->status === 'ready' && $template->thumb_path) {
            $disk = Storage::disk(config('filesystems.default'));
            if ($disk->exists($template->thumb_path)) {
                // If disk is public, use public URL; otherwise generate signed URL
                $diskName = config('filesystems.default');
                if ($diskName === 'public') {
                    $response['thumb_url'] = Storage::url($template->thumb_path);
                } else {
                    // Generate a short-lived signed URL (15 min)
                    $response['thumb_url'] = Storage::temporaryUrl($template->thumb_path, now()->addMinutes(15));
                }
            }
        }

        if ($template->status === 'failed') {
            // Optionally include error message from config_json or a dedicated column
            $response['errors'] = $template->config_json['errors'] ?? ['Processing failed'];
        }

        // Expose placeholder_count for convenience (prefer meta if present)
        $cfg = $template->config_json ?? [];
        $placeholders = $cfg['placeholders'] ?? [];
        $meta = $cfg['meta'] ?? [];
        $response['placeholder_count'] = $meta['placeholderCount'] ?? count($placeholders);

        return response()->json(['success' => true, 'data' => $response]);
    }

    /**
     * Serve a template asset file with permissive CORS headers so frontend
     * clients can safely draw the image into a canvas without tainting it.
     *
     * Example: GET /api/events/1/templates/13/asset/background.png
     */
    public function asset(Request $request, $eventId, $templateId, $path)
    {
        $disk = Storage::disk(config('filesystems.default'));
        $assetPath = "events/{$eventId}/templates/{$templateId}/assets/{$path}";

        if (!$disk->exists($assetPath)) {
            return response()->json(['message' => 'Asset not found'], 404);
        }

        try {
            $content = $disk->get($assetPath);
            $mime = Storage::mimeType($assetPath) ?? 'application/octet-stream';
            // Simple ETag based on md5 of contents. For large files, consider file size + last modified time.
            $etag = 'W/"'.md5($content).'"';
            $clientEtag = $request->header('If-None-Match');
            if ($clientEtag && trim($clientEtag) === $etag) {
                return response('', 304)
                    ->header('ETag', $etag)
                    ->header('Cache-Control', 'max-age=300, public');
            }

            // Determine allowed origin (production hardening)
            $origin = $request->headers->get('Origin');
            $allowedOrigins = array_filter([
                env('FRONTEND_URL'),
                env('FRONTEND_URL_ADDITIONAL'),
                // Dev convenience
                env('APP_ENV') === 'local' ? 'http://localhost:3000' : null,
                env('APP_ENV') === 'local' ? 'http://127.0.0.1:3000' : null,
            ]);
            $allowOrigin = '*';
            if (!empty($origin) && in_array($origin, $allowedOrigins, true)) {
                $allowOrigin = $origin;
            } elseif (env('APP_ENV') === 'production') {
                // In production, only allow configured origins
                $allowOrigin = $allowedOrigins[0] ?? '';
            }

            return response($content, 200)
                ->header('Content-Type', $mime)
                ->header('ETag', $etag)
                ->header('Access-Control-Allow-Origin', $allowOrigin)
                ->header('Access-Control-Allow-Methods', 'GET, OPTIONS')
                ->header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
                ->header('Cache-Control', 'max-age=300, public');
        } catch (\Exception $e) {
            Log::error('TemplateController::asset error', ['path' => $assetPath, 'error' => $e->getMessage()]);
            return response()->json(['message' => 'Failed to read asset'], 500);
        }
    }

    /**
     * Helper to build a URL to a stored file depending on disk visibility.
     */
    protected function buildStorageUrl(string $path): string
    {
        $diskName = config('filesystems.default');
        if ($diskName === 'public') {
            return Storage::url($path);
        }
        try {
            return Storage::temporaryUrl($path, now()->addMinutes(15));
        } catch (\Exception $e) {
            return Storage::url($path);
        }
    }

    protected function assertImageDimensions(string $path, int $minW, int $minH, int $maxW, int $maxH): void
    {
        $info = @getimagesize($path);
        if (!$info) {
            abort(422, 'Uploaded file is not a valid image.');
        }
        [$width, $height] = [$info[0], $info[1]];
        if ($width < $minW || $height < $minH) {
            abort(422, "Image dimensions are too small ({$width}x{$height}); minimum is {$minW}x{$minH}.");
        }
        if ($width > $maxW || $height > $maxH) {
            abort(422, "Image dimensions are too large ({$width}x{$height}); maximum is {$maxW}x{$maxH}.");
        }
    }

    protected function scanFileForViruses(string $path): void
    {
        // Only attempt if clamscan is available (Windows: where, Unix: command -v)
        $cmdCheck = (stripos(PHP_OS_FAMILY, 'Windows') !== false) ? 'where clamscan' : 'command -v clamscan';
        $out = null; $code = 1;
        @exec($cmdCheck, $out, $code);
        if ($code !== 0) {
            logger()->warning('ClamAV `clamscan` not found on PATH; skipping virus scan for uploaded template.');
            return;
        }

        $cmd = 'clamscan --no-summary ' . escapeshellarg($path);
        @exec($cmd, $output, $ret);
        if ($ret === 1) {
            abort(422, 'Uploaded file failed virus scan and was rejected.');
        }
        if ($ret > 1) {
            logger()->warning('ClamAV scan returned error code ' . $ret . ' for file ' . $path);
        }
    }

    protected function sanitizeFileExtension(string $extension): string
    {
        // Allow only safe image extensions
        $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
        $extension = strtolower(trim($extension));
        
        if (!in_array($extension, $allowedExtensions)) {
            return 'png'; // Default to PNG if extension is not allowed
        }
        
        return $extension;
    }
}
