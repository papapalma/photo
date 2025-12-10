<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();
$db = $app->make('db');

echo "=== TEMPLATES WITH status='processing' ===\n";
$rows = $db->table('templates')->where('status', 'processing')->get();
if (count($rows) === 0) {
    echo "(none)\n";
} else {
    foreach ($rows as $r) {
        echo sprintf("id=%s name=%s event_id=%s original_path=%s thumb_path=%s created_at=%s\n", $r->id, $r->name ?? '', $r->event_id, $r->original_path ?? '', $r->thumb_path ?? '', $r->created_at);
    }
}

echo "\n=== last 20 jobs (jobs table) ===\n";
$jobs = $db->table('jobs')->orderBy('id','desc')->limit(20)->get();
foreach ($jobs as $j) {
    echo sprintf("job_id=%s queue=%s attempts=%s available_at=%s created_at=%s payload_snippet=%s\n----\n", $j->id, $j->queue, $j->attempts, $j->available_at, $j->created_at, substr($j->payload,0,200));
}

echo "\n=== last 20 failed_jobs ===\n";
$fj = $db->table('failed_jobs')->orderBy('id','desc')->limit(20)->get();
foreach ($fj as $f) {
    echo sprintf("failed_id=%s connection=%s queue=%s exception_snippet=%s\n----\n", $f->id, $f->connection, $f->queue, substr($f->exception,0,200));
}

echo "\n=== END ===\n";
