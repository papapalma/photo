<?php

namespace App\Jobs;

use App\Models\Template;
use App\Models\Photo;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use App\Services\ImageProcessingService;

class RenderPhoto implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $templateId;
    public string $capturePath; // path in storage or local temp path
    public ?int $userId;
    public bool $persist;

    /**
     * Create a new job instance.
     */
    public function __construct(Template $template, string $capturePath, ?int $userId = null, bool $persist = false)
    {
        $this->templateId = $template->id;
        $this->capturePath = $capturePath;
        $this->userId = $userId;
        $this->persist = $persist;
    }

    /**
     * Execute the job.
     */
    public function handle(): ?string
    {
        $template = Template::find($this->templateId);
        if (!$template) {
            return null;
        }

        // Decide storage disk and output directory
        $disk = config('photo.default_disk', config('filesystems.default'));
        $outputRoot = $template->storage_path ? rtrim($template->storage_path, '/') . '/renders' : 'renders/' . date('Y/m/d');
        $filename = 'render_' . Str::random(12) . '.png';
        $outputPath = rtrim($outputRoot, '/') . '/' . $filename;

        try {
            // Materialize capture and template assets locally for compositing
            $imgService = new ImageProcessingService();

            // Prepare local capture path
            $localCapture = null;
            if (Storage::exists($this->capturePath)) {
                try {
                    $localCapture = Storage::path($this->capturePath);
                } catch (\Throwable $e) {
                    $tmpCap = tempnam(sys_get_temp_dir(), 'cap_');
                    $contents = Storage::get($this->capturePath);
                    file_put_contents($tmpCap, $contents);
                    $localCapture = $tmpCap;
                }
            } elseif (file_exists($this->capturePath)) {
                $localCapture = $this->capturePath;
            }

            // Prepare local copies for background/overlays
            $localAssets = [];
            $assets = (array) $template->assets;
            if (!empty($assets['background'])) {
                $bgPath = $assets['background'];
                if (Storage::exists($bgPath)) {
                    try {
                        $localAssets['background'] = Storage::path($bgPath);
                    } catch (\Throwable $e) {
                        $tmp = tempnam(sys_get_temp_dir(), 'tmpl_bg_');
                        file_put_contents($tmp, Storage::get($bgPath));
                        $localAssets['background'] = $tmp;
                    }
                } elseif (file_exists($bgPath)) {
                    $localAssets['background'] = $bgPath;
                }
            }

            if (!empty($assets['overlays']) && is_array($assets['overlays'])) {
                $localAssets['overlays'] = [];
                foreach ($assets['overlays'] as $ov) {
                    $ovPath = is_array($ov) ? ($ov['path'] ?? null) : $ov;
                    if (!$ovPath) {
                        continue;
                    }
                    if (Storage::exists($ovPath)) {
                        try {
                            $localAssets['overlays'][] = Storage::path($ovPath);
                        } catch (\Throwable $e) {
                            $tmp = tempnam(sys_get_temp_dir(), 'tmpl_ov_');
                            file_put_contents($tmp, Storage::get($ovPath));
                            $localAssets['overlays'][] = $tmp;
                        }
                    } elseif (file_exists($ovPath)) {
                        $localAssets['overlays'][] = $ovPath;
                    }
                }
            }

            // Compose output locally
            $localOut = sys_get_temp_dir() . '/render_' . uniqid() . '.png';
            if ($localCapture) {
                $imgService->compositeCaptureWithTemplate($localCapture, $localAssets, $localOut, 300);
            } else {
                // No local capture available; fallback to copying directly
                throw new \RuntimeException('No capture available for rendering');
            }

            // Upload composed result to storage
            $stream = fopen($localOut, 'r');
            Storage::disk($disk)->put($outputPath, $stream);
            if (is_resource($stream)) {
                fclose($stream);
            }

            // Clean up local temporary files
            if (isset($tmp) && file_exists($tmp)) {
                @unlink($tmp);
            }
            if (isset($tmpCap) && file_exists($tmpCap)) {
                @unlink($tmpCap);
            }
            if (file_exists($localOut)) {
                @unlink($localOut);
            }

            // If we should persist a Photo record for logged-in user
            $renderUrl = null;
            if ($this->persist) {
                // create Photo record (session handling can be added later)
                $photo = Photo::create([
                    'session_id' => null,
                    'path' => $outputPath,
                    'thumbnail_path' => null,
                ]);

                // Generate signed URL if S3, otherwise public URL
                $renderUrl = $this->generateUrl($disk, $outputPath, config('photo.signed_url_minutes', 1440));
            } else {
                // For anonymous requests we return an ephemeral URL (temporaryUrl if available)
                $renderUrl = $this->generateUrl($disk, $outputPath, config('photo.signed_url_minutes', 60));
            }

            // Optionally update template or other metadata with last render
            $template->metadata = array_merge((array) $template->metadata, ['last_render' => $outputPath]);
            $template->save();

            return $renderUrl;
        } catch (\Throwable $e) {
            // Log and rethrow to surface queue failure
            logger()->error('RenderPhoto job failed: ' . $e->getMessage(), ['template_id' => $this->templateId]);
            throw $e;
        }
    }

    /**
     * Generate a URL for the stored file (signed or public based on disk capabilities).
     */
    protected function generateUrl(string $disk, string $path, int $expiryMinutes): string
    {
        $diskInstance = Storage::disk($disk);
        
        // Try to generate a temporary signed URL (works with S3 and similar drivers)
        try {
            if (method_exists($diskInstance, 'temporaryUrl')) {
                return $diskInstance->temporaryUrl($path, now()->addMinutes($expiryMinutes));
            }
        } catch (\Throwable $e) {
            logger()->debug('temporaryUrl not supported for disk: ' . $disk);
        }

        // Try to get a public URL (works with local public disk)
        try {
            if (method_exists($diskInstance, 'url')) {
                return $diskInstance->url($path);
            }
        } catch (\Throwable $e) {
            logger()->debug('url() not supported for disk: ' . $disk);
        }

        // Fallback to a simple path-based URL
        return '/' . ltrim($path, '/');
    }
}
