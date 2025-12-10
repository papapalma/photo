<?php
// Run a ProcessTemplate job synchronously for a given template id to unblock processing.
chdir(__DIR__ . '/..');
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

if ($argc < 2) {
    echo "Usage: php run_process_template.php <template_id>\n";
    exit(1);
}
$id = intval($argv[1]);
try {
    $template = App\Models\Template::findOrFail($id);
    echo "Processing template id={$id} name={$template->name}\n";
    $job = new App\Jobs\ProcessTemplate($template);
    $job->handle();
    echo "Done. Template status: {$template->fresh()->status}\n";
} catch (Throwable $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo $e->getTraceAsString();
    exit(2);
}
