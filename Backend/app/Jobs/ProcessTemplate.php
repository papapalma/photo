<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Intervention\Image\ImageManagerStatic as Image;
use App\Models\Template;

class ProcessTemplate implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * Retry configuration for robustness.
     */
    public $tries = 3;
    public $backoff = 10; // seconds

    public Template $template;

    /**
     * Create a new job instance.
     */
    public function __construct(Template $template)
    {
        $this->template = $template;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        $template = $this->template;
        $diskName = config('filesystems.default');
        $disk = Storage::disk($diskName);

        try {
            $template->status = 'processing';
            $template->save();
                $startAt = microtime(true);
                Log::info('ProcessTemplate: start', ['template_id' => $template->id]);

            if (!$template->original_path || !$disk->exists($template->original_path)) {
                throw new \Exception('Original asset not found: ' . ($template->original_path ?? 'none'));
            }

            // Security check: validate file is actually an image and within size limits
            $fileSize = $disk->size($template->original_path);
            if ($fileSize > 20 * 1024 * 1024) { // 20MB limit
                throw new \Exception('File too large: ' . round($fileSize / 1024 / 1024, 2) . 'MB');
            }

            // Ensure we have a local temp copy for processing (works for local and remote disks)
            $tmpLocal = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'template_' . $template->id . '_' . uniqid() . '.orig';
            $readStream = $disk->readStream($template->original_path);
            if ($readStream === false) {
                throw new \Exception('Failed to open original asset stream');
            }
            $tmpFp = fopen($tmpLocal, 'wb');
            if ($tmpFp === false) {
                fclose($readStream);
                throw new \Exception('Failed to create temp file for processing');
            }
            stream_copy_to_stream($readStream, $tmpFp);
            fclose($tmpFp);
            fclose($readStream);
                $t1 = microtime(true);
                Log::info('ProcessTemplate: downloaded original', ['template_id' => $template->id, 'elapsed_ms' => round(($t1 - $startAt) * 1000)]);

            // Additional security: validate the downloaded file is actually an image
            $imageInfo = @getimagesize($tmpLocal);
            if (!$imageInfo) {
                @unlink($tmpLocal);
                throw new \Exception('Invalid image file detected during processing');
            }

            // Use Intervention Image if available to generate thumb, otherwise copy file
            $thumbPath = preg_replace('/\.[^.]+$/', '.thumb.png', $template->original_path);
                $t2 = microtime(true);
            if (class_exists(Image::class)) {
                $img = Image::make($tmpLocal)->orientate();
                $origW = $img->width();
                $origH = $img->height();
                $targetW = (int) config('image.thumbnail_width', 600);
                $format = (string) config('image.thumbnail_format', 'png');
                $img->resize($targetW, null, function ($constraint) { $constraint->aspectRatio(); });
                $thumbContents = (string) $img->encode($format);
                $disk->put($thumbPath, $thumbContents);
                    $t3 = microtime(true);
                    Log::info('ProcessTemplate: generated thumb (Intervention)', ['template_id' => $template->id, 'elapsed_ms' => round(($t3 - $t2) * 1000), 'format' => $format, 'width' => $targetW]);
            } else {
                // If Intervention/Imagick isn't available, try ImageMagick CLI (`magick`) as a fallback.
                $magickFound = null;
                // Windows: use `where`, Unix: use `command -v`
                if (stripos(PHP_OS_FAMILY, 'Windows') !== false) {
                    $whichOut = @shell_exec('where magick 2>&1');
                } else {
                    $whichOut = @shell_exec('command -v magick 2>&1');
                }

                if (!empty($whichOut)) {
                    // `where` can return multiple lines; take the first non-empty line
                    $lines = preg_split('/\r?\n/', trim($whichOut));
                    $magickFound = trim($lines[0]);
                }

                if ($magickFound) {
                    $tmpThumbLocal = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'thumb_' . uniqid() . '.png';
                    // Build a safe command to create a resized PNG thumbnail at ~600px width maintaining aspect ratio
                    // Use the magick executable path directly if provided, otherwise rely on `magick` in PATH
                    $magickExec = escapeshellcmd($magickFound);
                    $in = escapeshellarg($tmpLocal);
                    $out = escapeshellarg($tmpThumbLocal);
                    $cmd = "$magickExec $in -resize 600x $out";
                    @exec($cmd, $o, $rc);
                    if ($rc === 0 && file_exists($tmpThumbLocal)) {
                        $disk->put($thumbPath, fopen($tmpThumbLocal, 'r'));
                        [$origW, $origH] = getimagesize($tmpLocal);
                        @unlink($tmpThumbLocal);
                    } else {
                        // Last resort: copy original to thumb
                        $disk->put($thumbPath, file_get_contents($tmpLocal));
                        [$origW, $origH] = getimagesize($tmpLocal);
                    }
                } else {
                    // Fallback: copy original as thumb if no CLI available
                    $disk->put($thumbPath, file_get_contents($tmpLocal));
                    [$origW, $origH] = getimagesize($tmpLocal);
                }
            }
            $template->thumb_path = $thumbPath;

            // Normalize placeholders in config_json (0..1). If canvas w/h exist, use them; otherwise use image dims.
            $cfg = $template->config_json ?? [];
            $canvasW = isset($cfg['canvas']['w']) ? floatval($cfg['canvas']['w']) : ($origW ?? null);
            $canvasH = isset($cfg['canvas']['h']) ? floatval($cfg['canvas']['h']) : ($origH ?? null);

            if (!empty($cfg['placeholders']) && is_array($cfg['placeholders'])) {
                $normalized = [];
                foreach ($cfg['placeholders'] as $ph) {
                    $nx = isset($ph['x']) ? floatval($ph['x']) : 0;
                    $ny = isset($ph['y']) ? floatval($ph['y']) : 0;
                    $nw = isset($ph['w']) ? floatval($ph['w']) : 0;
                    $nh = isset($ph['h']) ? floatval($ph['h']) : 0;

                    // If values look like pixels (>1) and we have canvas dims, normalize
                    if ($canvasW && $nx > 1) $nx = $nx / $canvasW;
                    if ($canvasH && $ny > 1) $ny = $ny / $canvasH;
                    if ($canvasW && $nw > 1) $nw = $nw / $canvasW;
                    if ($canvasH && $nh > 1) $nh = $nh / $canvasH;

                    // Clamp
                    $nx = max(0, min(1, $nx));
                    $ny = max(0, min(1, $ny));
                    $nw = max(0, min(1, $nw));
                    $nh = max(0, min(1, $nh));

                    $normalized[] = array_merge($ph, [
                        'x' => $nx,
                        'y' => $ny,
                        'w' => $nw,
                        'h' => $nh,
                    ]);
                }

                // Store normalized placeholders into a normalized.json file next to assets
                $assetsDir = dirname($template->original_path);
                $normalizedPath = $assetsDir . '/normalized.json';
                // Ensure meta exists and set authoritative placeholderCount
                $cfg['meta'] = $cfg['meta'] ?? [];
                $cfg['meta']['placeholderCount'] = count($normalized);

                $normalizedContents = json_encode([
                    'canvas' => [ 'w' => $canvasW, 'h' => $canvasH ],
                    'placeholders' => $normalized,
                    'meta' => $cfg['meta'],
                ], JSON_PRETTY_PRINT);

                    $t4 = microtime(true);
                $disk->put($normalizedPath, $normalizedContents);
                    $t5 = microtime(true);
                    Log::info('ProcessTemplate: wrote normalized.json', ['template_id' => $template->id, 'elapsed_ms' => round(($t5 - $t4) * 1000)]);

                // Keep normalized path in config_json for reference
                $cfg['normalized_path'] = $normalizedPath;
                $cfg['placeholders'] = $normalized;
                // persist the updated meta (including placeholderCount) and placeholders
                $template->config_json = $cfg;
            }

            $template->status = 'ready';
            $template->save();
                $endAt = microtime(true);
                Log::info('ProcessTemplate: finished', ['template_id' => $template->id, 'total_ms' => round(($endAt - $startAt) * 1000)]);
        } catch (\Throwable $e) {
            Log::error('ProcessTemplate failed for template '.$template->id.': '.$e->getMessage(), [
                'template_id' => $template->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            $template->status = 'failed';
            
            // Store error details in config_json for debugging
            $config = $template->config_json ?? [];
            $config['errors'] = [
                'message' => $e->getMessage(),
                'failed_at' => now()->toISOString()
            ];
            $template->config_json = $config;
            $template->save();
        } finally {
            // Cleanup temp file
            if (!empty($tmpLocal) && file_exists($tmpLocal)) {
                @unlink($tmpLocal);
            }
        }
    }
}

