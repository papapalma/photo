<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use App\Models\Template;
use App\Jobs\ProcessTemplate;

class ProcessPendingTemplates extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'templates:process-pending {--limit=20 : Maximum templates to process this run}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Process pending templates (fallback for environments without queue workers)';

    public function handle()
    {
        $limit = (int) $this->option('limit');
        $this->info("Looking for up to {$limit} pending templates...");

        $templates = Template::where('status', 'pending')->orderBy('created_at', 'asc')->limit($limit)->get();
        if ($templates->isEmpty()) {
            $this->info('No pending templates found.');
            return 0;
        }

        foreach ($templates as $template) {
            $this->line("Processing template id={$template->id} name={$template->name}");

            // Mark as processing to avoid races
            $template->status = 'processing';
            $template->save();

            try {
                // Run the handler directly (synchronous) so we don't rely on queue workers
                (new ProcessTemplate($template))->handle();
                $this->info("Done. Template id={$template->id} status={$template->status}");
            } catch (\Throwable $e) {
                Log::error('templates:process-pending failed for template '.$template->id.': '.$e->getMessage(), ['exception' => $e]);
                $template->status = 'failed';
                $cfg = $template->config_json ?? [];
                $cfg['errors'] = ['message' => $e->getMessage(), 'failed_at' => now()->toISOString()];
                $template->config_json = $cfg;
                $template->save();
                $this->error("Failed for template id={$template->id}: " . $e->getMessage());
            }
        }

        $this->info('Processing run finished.');
        return 0;
    }
}
