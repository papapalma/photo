<?php

// Provide lightweight stubs for static analysis when the imagick extension
// is not installed. These are only declared when the real classes are
// unavailable so they won't interfere at runtime if the extension is present.
namespace {
    if (!extension_loaded('imagick') && !class_exists('Imagick')) {
        class Imagick
        {
            const COLORSPACE_RGB = 0;
            const COMPOSITE_OVER = 0;
            const FILTER_LANCZOS = 0;
            const COMPRESSION_JPEG = 0;
            const RESOLUTION_PIXELSPERINCH = 1;

            public function __construct($path = null) { }
            public function setImageColorspace($c) { }
            public function thumbnailImage($w, $h, $a = true, $b = true) { }
            public function setImageFormat($fmt) { }
            public function writeImage($path) { }
            public function clear() { }
            public function destroy() { }
            public function getImageMimeType() { return null; }
            public function setImageCompression($c) { }
            public function setImageCompressionQuality($q) { }
            public function stripImage() { }
            public function resizeImage($w, $h, $filter = null, $blur = 1, $fit = true) { }
            public function getImageWidth() { return 1; }
            public function getImageHeight() { return 1; }
            public function compositeImage($other, $op, $x, $y) { }
            public function newImage($w, $h, $pixel) { }
            public function setImageUnits($u) { }
            public function setImageResolution($x, $y) { }
        }
    }
    if (!extension_loaded('imagick') && !class_exists('ImagickPixel')) {
        class ImagickPixel {
            public function __construct($color = 'white') { }
        }
    }
}

namespace App\Services {

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Throwable;
use Imagick;
use ImagickPixel;
use Intervention\Image\ImageManager;

class ImageProcessingService
{
    /**
     * Create thumbnail from uploaded image.
     */
    public function createThumbnail(UploadedFile $file, string $thumbnailPath, int $width = 300, int $height = 300): string
    {
        // Prefer Imagick if available for higher-quality resizes
        if (extension_loaded('imagick')) {
            try {
                $img = new \Imagick($file->getRealPath());
                $img->setImageColorspace(\Imagick::COLORSPACE_RGB);
                $img->thumbnailImage($width, $height, true, true);
                $img->setImageFormat('png');
                $img->writeImage($thumbnailPath);
                $img->clear();
                $img->destroy();

                return $thumbnailPath;
            } catch (Throwable $e) {
                // fall through to fallback copy
            }
        }

        // Fallback: use Intervention/Image (GD) if available for resizing, otherwise copy
        try {
            $manager = new ImageManager(['driver' => 'gd']);
            $img = $manager->make($file->getRealPath())->resize($width, $height, function ($constraint) {
                $constraint->aspectRatio();
                $constraint->upsize();
            })->encode('png');
            file_put_contents($thumbnailPath, (string) $img);
            return $thumbnailPath;
        } catch (Throwable $e) {
            copy($file->getRealPath(), $thumbnailPath);
            return $thumbnailPath;
        }
    }

    /**
     * Create thumbnail from existing image path.
     */
    public function createThumbnailFromPath(string $imagePath, string $thumbnailPath, int $width = 300, int $height = 300): string
    {
        if (extension_loaded('imagick')) {
            try {
                $img = new \Imagick($imagePath);
                $img->setImageColorspace(\Imagick::COLORSPACE_RGB);
                $img->thumbnailImage($width, $height, true, true);
                $img->setImageFormat('png');
                $img->writeImage($thumbnailPath);
                $img->clear();
                $img->destroy();

                return $thumbnailPath;
            } catch (Throwable $e) {
                // fallback
            }
        }

        // Fallback: Intervention/Image resize
        try {
            $manager = new ImageManager(['driver' => 'gd']);
            $img = $manager->make($imagePath)->resize($width, $height, function ($constraint) {
                $constraint->aspectRatio();
                $constraint->upsize();
            })->encode('png');
            file_put_contents($thumbnailPath, (string) $img);
            return $thumbnailPath;
        } catch (Throwable $e) {
            copy($imagePath, $thumbnailPath);
            return $thumbnailPath;
        }
    }

    /**
     * Optimize image quality.
     */
    public function optimizeImage(string $imagePath, int $quality = 80): string
    {
        if (extension_loaded('imagick')) {
            try {
                $img = new \Imagick($imagePath);
                if ($img->getImageMimeType() === 'image/jpeg') {
                    $img->setImageCompression(\Imagick::COMPRESSION_JPEG);
                    $img->setImageCompressionQuality($quality);
                }
                $img->stripImage();
                $img->writeImage($imagePath);
                $img->clear();
                $img->destroy();
            } catch (Throwable $e) {
                // ignore and return original
            }
        }

        // Fallback: use Intervention to re-encode with quality for JPEGs
        try {
            $manager = new ImageManager(['driver' => 'gd']);
            $img = $manager->make($imagePath);
            if (strtolower(pathinfo($imagePath, PATHINFO_EXTENSION)) === 'jpg' || strtolower(pathinfo($imagePath, PATHINFO_EXTENSION)) === 'jpeg') {
                $img->save($imagePath, $quality, 'jpg');
            } else {
                $img->save($imagePath);
            }
        } catch (Throwable $e) {
            // ignore
        }

        return $imagePath;
    }

    /**
     * Get image dimensions.
     */
    public function getImageDimensions(UploadedFile $file): array
    {
        $imageInfo = getimagesize($file->getRealPath());
        
        return [
            'width' => $imageInfo[0] ?? 0,
            'height' => $imageInfo[1] ?? 0,
        ];
    }

    /**
     * Resize image to specific dimensions.
     */
    public function resizeImage(string $imagePath, int $width, int $height): string
    {
        if (extension_loaded('imagick')) {
            try {
                $img = new \Imagick($imagePath);
                $img->setImageColorspace(\Imagick::COLORSPACE_RGB);
                $img->resizeImage($width, $height, \Imagick::FILTER_LANCZOS, 1, true);
                $img->setImageFormat('png');
                $img->writeImage($imagePath);
                $img->clear();
                $img->destroy();
            } catch (Throwable $e) {
                // ignore fallback
            }
        }

        // Fallback: Intervention resize
        try {
            $manager = new ImageManager(['driver' => 'gd']);
            $img = $manager->make($imagePath)->resize($width, $height, function ($constraint) {
                $constraint->aspectRatio();
                $constraint->upsize();
            })->encode('png');
            file_put_contents($imagePath, (string) $img);
        } catch (Throwable $e) {
            // ignore
        }

        return $imagePath;
    }

    /**
     * Composite a capture over a template background and optional overlays.
     * - $capturePath and assets paths should be local filesystem paths.
     * - $assets may contain keys: background, overlays (array of paths and metadata), placeholders (metadata)
     */
    public function compositeCaptureWithTemplate(string $capturePath, array $assets, string $outputPath, int $dpi = 300): string
    {
        // If Imagick is available, prefer it. Otherwise, use Intervention (GD) fallback for compositing.
        if (!extension_loaded('imagick')) {
            try {
                $manager = new ImageManager(['driver' => 'gd']);

                // Load capture
                $cap = $manager->make($capturePath);

                // Prepare background canvas
                if (!empty($assets['background']) && file_exists($assets['background'])) {
                    $bg = $manager->make($assets['background']);
                    $bgW = $bg->width();
                    $bgH = $bg->height();
                } else {
                    $bgW = $cap->width();
                    $bgH = $cap->height();
                    $bg = $manager->canvas($bgW, $bgH, '#ffffff');
                }

                // Resize capture to fit within background
                $cap->resize($bgW, $bgH, function ($constraint) {
                    $constraint->aspectRatio();
                    $constraint->upsize();
                });

                // Center composite
                $x = (int)(($bgW - $cap->width()) / 2);
                $y = (int)(($bgH - $cap->height()) / 2);
                $bg->insert($cap, 'top-left', $x, $y);

                // Apply overlays
                if (!empty($assets['overlays']) && is_array($assets['overlays'])) {
                    foreach ($assets['overlays'] as $overlayInfo) {
                        $overlayPath = is_array($overlayInfo) ? ($overlayInfo['path'] ?? null) : $overlayInfo;
                        if ($overlayPath && file_exists($overlayPath)) {
                            $ov = $manager->make($overlayPath);
                            $bg->insert($ov, 'top-left', 0, 0);
                        }
                    }
                }

                // Save output (Intervention cannot reliably set DPI; we save as PNG)
                $bg->save($outputPath);
                return $outputPath;
            } catch (Throwable $e) {
                // fallback to copy
                copy($capturePath, $outputPath);
                return $outputPath;
            }
        }

        try {
            $bgPath = $assets['background'] ?? null;

            if ($bgPath && file_exists($bgPath)) {
                $bg = new \Imagick($bgPath);
                $bg->setImageColorspace(\Imagick::COLORSPACE_RGB);
            } else {
                // create a canvas from capture size if no background
                $capTmp = new \Imagick($capturePath);
                $bg = new \Imagick();
                $bg->newImage($capTmp->getImageWidth(), $capTmp->getImageHeight(), new \ImagickPixel('white'));
                $bg->setImageFormat('png');
                $capTmp->clear();
                $capTmp->destroy();
            }

            // Read capture
            $cap = new \Imagick($capturePath);

            // Ensure capture fits within background: scale down preserving aspect ratio
            $bgW = $bg->getImageWidth();
            $bgH = $bg->getImageHeight();
            $cap->thumbnailImage($bgW, $bgH, true, true);

            // Composite capture centered on background
            $x = (int)(($bgW - $cap->getImageWidth()) / 2);
            $y = (int)(($bgH - $cap->getImageHeight()) / 2);
            $bg->compositeImage($cap, \Imagick::COMPOSITE_OVER, $x, $y);

            // Apply overlays if any (overlays expected to be local paths)
            if (!empty($assets['overlays']) && is_array($assets['overlays'])) {
                foreach ($assets['overlays'] as $overlayInfo) {
                    $overlayPath = is_array($overlayInfo) ? ($overlayInfo['path'] ?? null) : $overlayInfo;
                    if ($overlayPath && file_exists($overlayPath)) {
                        $ov = new \Imagick($overlayPath);
                        // place overlay at 0,0 by default; advanced placement metadata not implemented yet
                        $bg->compositeImage($ov, \Imagick::COMPOSITE_OVER, 0, 0);
                        $ov->clear();
                        $ov->destroy();
                    }
                }
            }

            // Set resolution (DPI)
            $bg->setImageUnits(\Imagick::RESOLUTION_PIXELSPERINCH);
            $bg->setImageResolution($dpi, $dpi);
            $bg->setImageFormat('png');
            $bg->writeImage($outputPath);

            // cleanup
            $cap->clear();
            $cap->destroy();
            $bg->clear();
            $bg->destroy();

            return $outputPath;
        } catch (Throwable $e) {
            // fallback to copying capture
            copy($capturePath, $outputPath);
            return $outputPath;
        }
    }

    /**
     * Validate image file.
     */
    public function validateImage(UploadedFile $file): bool
    {
        $allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        $maxSize = 10 * 1024 * 1024; // 10MB
        
        return in_array($file->getMimeType(), $allowedMimes) && $file->getSize() <= $maxSize;
    }
}

}