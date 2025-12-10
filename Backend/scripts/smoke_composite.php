<?php

require __DIR__ . '/../vendor/autoload.php';

use Intervention\Image\ImageManager;
use App\Services\ImageProcessingService;

// Simple smoke test for compositeCaptureWithTemplate()
$base = __DIR__;
$tmp = $base . '/tmp';
if (!is_dir($tmp)) {
    mkdir($tmp, 0755, true);
}

$bgPath = $tmp . '/bg.png';
$capPath = $tmp . '/capture.png';
$outPath = $tmp . '/render_out.png';

$manager = new ImageManager(['driver' => 'gd']);

// Create background (800x600) with a gradient-like fill (solid color for simplicity)
// Create a simple background (800x600) with a bordered rectangle
$bg = $manager->canvas(800, 600, '#f0e6d6');
$bg->rectangle(50, 50, 750, 550, function ($draw) {
    $draw->background('#ffe0b2');
    $draw->border(4, '#cc9f6b');
});
$bg->save($bgPath);

// Create capture (400x300) with a different color
$cap = $manager->canvas(400, 300, '#b2e0ff');
// draw a simple circle in the capture to make it visually distinct
$cap->ellipse(200, 150, 120, 80, function ($draw) {
    $draw->background('#80bfff');
    $draw->border(3, '#005577');
});
$cap->save($capPath);

$imgService = new ImageProcessingService();

try {
    $output = $imgService->compositeCaptureWithTemplate($capPath, ['background' => $bgPath], $outPath);
    if (file_exists($output)) {
        $size = filesize($output);
        [$w, $h] = getimagesize($output);
        echo "Rendered: $output\n";
        echo "Size: $size bytes\n";
        echo "Dimensions: {$w}x{$h}\n";
        exit(0);
    } else {
        echo "Render failed: output file not found.\n";
        exit(2);
    }
} catch (Throwable $e) {
    echo "Render exception: " . $e->getMessage() . "\n";
    exit(3);
}
