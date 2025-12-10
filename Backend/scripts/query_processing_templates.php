<?php
chdir(__DIR__ . '/..');
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

try {
    $db = $app['db'];
    $rows = $db->table('templates')
        ->whereIn('status', ['processing','pending'])
        ->orderBy('updated_at', 'desc')
        ->limit(100)
        ->get();

    $out = [];
    foreach ($rows as $r) {
        $out[] = [
            'id' => $r->id,
            'name' => $r->name,
            'status' => $r->status,
            'created_at' => $r->created_at,
            'updated_at' => $r->updated_at,
            'original_path' => $r->original_path,
            'thumb_path' => $r->thumb_path,
            'config_json' => json_decode($r->config_json, true),
        ];
    }

    echo json_encode(['templates' => $out], JSON_PRETTY_PRINT);
} catch (Throwable $e) {
    echo json_encode(['error' => $e->getMessage(), 'trace' => $e->getTraceAsString()], JSON_PRETTY_PRINT);
}
