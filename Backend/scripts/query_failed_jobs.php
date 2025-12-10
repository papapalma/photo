<?php
chdir(__DIR__ . '/..');
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

try {
    $db = $app['db'];
    $rows = $db->table('failed_jobs')
        ->where('payload', 'like', '%App\\\\Jobs\\\\ProcessTemplate%')
        ->orderBy('failed_at', 'desc')
        ->limit(100)
        ->get();

    $out = [];
    foreach ($rows as $r) {
        $out[] = [
            'id' => $r->id,
            'connection' => $r->connection,
            'queue' => $r->queue,
            'payload_snippet' => substr($r->payload, 0, 1000),
            'exception' => $r->exception,
            'failed_at' => $r->failed_at,
        ];
    }

    echo json_encode(['failed_jobs' => $out], JSON_PRETTY_PRINT);
} catch (Throwable $e) {
    echo json_encode(['error' => $e->getMessage(), 'trace' => $e->getTraceAsString()], JSON_PRETTY_PRINT);
}
