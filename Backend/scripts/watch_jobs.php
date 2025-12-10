<?php
// Watch the jobs table for new ProcessTemplate entries for a short period.
chdir(__DIR__ . '/..');
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();
$db = $app['db'];

$seen = [];
$end = time() + 60; // watch for 60 seconds
echo "Watching jobs table for ProcessTemplate entries for 60s...\n";
while (time() <= $end) {
    try {
        $rows = $db->table('jobs')
            ->where('payload', 'like', '%App\\\\Jobs\\\\ProcessTemplate%')
            ->orderBy('created_at', 'desc')
            ->get();

        foreach ($rows as $r) {
            if (in_array($r->id, $seen)) continue;
            $seen[] = $r->id;
            $snippet = substr($r->payload, 0, 1000);
            $entry = [
                'id' => $r->id,
                'queue' => $r->queue,
                'attempts' => $r->attempts,
                'reserved_at' => $r->reserved_at,
                'available_at' => $r->available_at,
                'created_at' => $r->created_at,
                'payload_snippet' => $snippet,
            ];
            echo json_encode($entry, JSON_PRETTY_PRINT) . "\n";
        }
    } catch (Throwable $e) {
        echo "Error: " . $e->getMessage() . "\n";
    }

    usleep(500000); // 0.5s
}

if (empty($seen)) {
    echo "No ProcessTemplate job rows observed during watch period.\n";
} else {
    echo "Watch complete. Observed " . count($seen) . " unique job rows.\n";
}
