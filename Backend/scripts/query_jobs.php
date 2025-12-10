<?php
// Lightweight script to query Laravel DB for ProcessTemplate jobs
chdir(__DIR__ . '/..');
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
// Bootstrap the kernel to set up config and DB
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

try {
    $db = $app['db'];
    $rows = $db->table('jobs')
        ->where('payload', 'like', '%App\\\\Jobs\\\\ProcessTemplate%')
        ->orderBy('created_at', 'desc')
        ->limit(100)
        ->get();

    $out = [];
    foreach ($rows as $r) {
        $out[] = [
            'id' => $r->id,
            'queue' => $r->queue,
            'payload_snippet' => substr($r->payload, 0, 1000),
            'attempts' => $r->attempts,
            'reserved_at' => $r->reserved_at,
            'available_at' => $r->available_at,
            'created_at' => $r->created_at,
        ];
    }

    echo json_encode(['jobs' => $out], JSON_PRETTY_PRINT);
} catch (Throwable $e) {
    echo json_encode(['error' => $e->getMessage(), 'trace' => $e->getTraceAsString()], JSON_PRETTY_PRINT);
}
