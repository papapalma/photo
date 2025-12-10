<?php
chdir(__DIR__ . '/..');
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$config = $app['config'];
echo json_encode([
    'queue_default' => $config->get('queue.default'),
    'env_queue_connection' => getenv('QUEUE_CONNECTION'),
    'env_db_queue' => getenv('DB_QUEUE'),
    'filesystems_default' => $config->get('filesystems.default'),
], JSON_PRETTY_PRINT);
