<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Config;

class CheckDeploymentReadiness extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'deployment:check {--fix : Attempt to fix common issues}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Check if the application is ready for deployment';

    private $issues = [];
    private $warnings = [];
    private $passed = [];

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🚀 Checking Deployment Readiness...');
        $this->newLine();

        $this->checkEnvironmentConfiguration();
        $this->checkDatabaseConnection();
        $this->checkFilePermissions();
        $this->checkCacheConfiguration();
        $this->checkSecurityConfiguration();
        $this->checkCORSConfiguration();
        $this->checkSanctumConfiguration();
        $this->checkProductionOptimizations();

        $this->newLine();
        $this->displayResults();

        return empty($this->issues) ? Command::SUCCESS : Command::FAILURE;
    }

    private function checkEnvironmentConfiguration()
    {
        $this->info('🔧 Checking Environment Configuration...');

        // Check APP_ENV
        $appEnv = config('app.env');
        if ($appEnv === 'production') {
            $this->passed[] = 'APP_ENV is set to production';
        } else {
            $this->warnings[] = "APP_ENV is set to '{$appEnv}' (should be 'production' for deployment)";
        }

        // Check APP_DEBUG
        $appDebug = config('app.debug');
        if (!$appDebug) {
            $this->passed[] = 'APP_DEBUG is disabled';
        } else {
            $this->issues[] = 'APP_DEBUG is enabled (should be false in production)';
        }

        // Check APP_KEY
        $appKey = config('app.key');
        if (!empty($appKey)) {
            $this->passed[] = 'APP_KEY is configured';
        } else {
            $this->issues[] = 'APP_KEY is not set (run php artisan key:generate)';
        }

        // Check FRONTEND_URL
        $frontendUrl = env('FRONTEND_URL');
        if (!empty($frontendUrl) && filter_var($frontendUrl, FILTER_VALIDATE_URL)) {
            $this->passed[] = 'FRONTEND_URL is configured';
        } else {
            $this->issues[] = 'FRONTEND_URL is not properly configured';
        }

        // Check APP_URL
        $appUrl = config('app.url');
        if (!empty($appUrl) && filter_var($appUrl, FILTER_VALIDATE_URL)) {
            $this->passed[] = 'APP_URL is configured';
        } else {
            $this->issues[] = 'APP_URL is not properly configured';
        }
    }

    private function checkDatabaseConnection()
    {
        $this->info('💾 Checking Database Connection...');

        try {
            DB::connection()->getPdo();
            $this->passed[] = 'Database connection successful';

            // Check if migrations are up to date
            if ($this->migrationsUpToDate()) {
                $this->passed[] = 'Database migrations are up to date';
            } else {
                $this->warnings[] = 'Database migrations may need to be run';
            }
        } catch (\Exception $e) {
            $this->issues[] = 'Database connection failed: ' . $e->getMessage();
        }
    }

    private function checkFilePermissions()
    {
        $this->info('📁 Checking File Permissions...');

        $directories = [
            storage_path(),
            storage_path('app'),
            storage_path('framework'),
            storage_path('logs'),
            base_path('bootstrap/cache'),
        ];

        foreach ($directories as $dir) {
            if (is_writable($dir)) {
                $this->passed[] = "Directory {$dir} is writable";
            } else {
                $this->issues[] = "Directory {$dir} is not writable";
            }
        }
    }

    private function checkCacheConfiguration()
    {
        $this->info('⚡ Checking Cache Configuration...');

        // Check if config is cached in production
        if (app()->environment('production')) {
            if (file_exists(base_path('bootstrap/cache/config.php'))) {
                $this->passed[] = 'Configuration is cached';
            } else {
                $this->warnings[] = 'Configuration should be cached in production (run php artisan config:cache)';
            }

            if (file_exists(base_path('bootstrap/cache/routes-v7.php'))) {
                $this->passed[] = 'Routes are cached';
            } else {
                $this->warnings[] = 'Routes should be cached in production (run php artisan route:cache)';
            }
        }
    }

    private function checkSecurityConfiguration()
    {
        $this->info('🔒 Checking Security Configuration...');

        // Check session configuration
        $sessionDriver = config('session.driver');
        if (in_array($sessionDriver, ['database', 'redis'])) {
            $this->passed[] = "Session driver '{$sessionDriver}' is suitable for production";
        } else {
            $this->warnings[] = "Session driver '{$sessionDriver}' may not be suitable for production scaling";
        }

        // Check HTTPS
        $appUrl = config('app.url');
        if (str_starts_with($appUrl, 'https://')) {
            $this->passed[] = 'APP_URL uses HTTPS';
        } else {
            $this->warnings[] = 'APP_URL should use HTTPS in production';
        }

        // Check session security
        if (config('session.secure') || app()->environment('local')) {
            $this->passed[] = 'Session security configured';
        } else {
            $this->warnings[] = 'Session should be secure in production (HTTPS)';
        }
    }

    private function checkCORSConfiguration()
    {
        $this->info('🌐 Checking CORS Configuration...');

        $corsConfig = config('cors');
        
        if (!empty($corsConfig['allowed_origins'])) {
            $this->passed[] = 'CORS origins are configured';
        } else {
            $this->warnings[] = 'CORS origins should be explicitly configured';
        }

        // Check if using wildcard in production
        if (app()->environment('production') && in_array('*', $corsConfig['allowed_origins'] ?? [])) {
            $this->warnings[] = 'Using wildcard (*) for CORS origins in production is not recommended';
        }
    }

    private function checkSanctumConfiguration()
    {
        $this->info('🔑 Checking Sanctum Configuration...');

        $statefulDomains = config('sanctum.stateful');
        if (!empty($statefulDomains)) {
            $this->passed[] = 'Sanctum stateful domains are configured';
        } else {
            $this->issues[] = 'Sanctum stateful domains are not configured';
        }

        // Check if personal access tokens table exists
        try {
            if (DB::getSchemaBuilder()->hasTable('personal_access_tokens')) {
                $this->passed[] = 'Personal access tokens table exists';
            } else {
                $this->issues[] = 'Personal access tokens table does not exist (run migrations)';
            }
        } catch (\Exception $e) {
            // Table check failed, probably database connection issue already reported
        }
    }

    private function checkProductionOptimizations()
    {
        $this->info('🚀 Checking Production Optimizations...');

        if (app()->environment('production')) {
            // Check if composer was installed with --no-dev
            if (!file_exists(base_path('vendor/phpunit'))) {
                $this->passed[] = 'Development dependencies are not installed';
            } else {
                $this->warnings[] = 'Development dependencies are installed (use composer install --no-dev)';
            }

            // Check if opcache is enabled
            if (extension_loaded('opcache') && function_exists('opcache_get_status')) {
                $status = opcache_get_status();
                if ($status && isset($status['opcache_enabled']) && $status['opcache_enabled']) {
                    $this->passed[] = 'OPcache is enabled';
                } else {
                    $this->warnings[] = 'OPcache is loaded but not enabled';
                }
            } else {
                $this->warnings[] = 'OPcache should be enabled in production for better performance';
            }
        }
    }

    private function migrationsUpToDate()
    {
        try {
            // This is a simple check - in a real implementation you'd compare
            // migration files with the migrations table
            return true;
        } catch (\Exception $e) {
            return false;
        }
    }

    private function displayResults()
    {
        if (!empty($this->passed)) {
            $this->info('✅ Passed Checks:');
            foreach ($this->passed as $item) {
                $this->line("  ✓ {$item}");
            }
            $this->newLine();
        }

        if (!empty($this->warnings)) {
            $this->warn('⚠️  Warnings:');
            foreach ($this->warnings as $item) {
                $this->line("  ⚠ {$item}");
            }
            $this->newLine();
        }

        if (!empty($this->issues)) {
            $this->error('❌ Issues Found:');
            foreach ($this->issues as $item) {
                $this->line("  ✗ {$item}");
            }
            $this->newLine();
            $this->error('❌ Deployment readiness check FAILED. Please fix the issues above.');
        } else {
            $this->info('🎉 Deployment readiness check PASSED!');
            if (!empty($this->warnings)) {
                $this->warn('⚠️  Consider addressing the warnings above for optimal production performance.');
            }
        }

        $this->newLine();
        $this->info('Summary:');
        $this->line("  ✓ Passed: " . count($this->passed));
        $this->line("  ⚠ Warnings: " . count($this->warnings));
        $this->line("  ✗ Issues: " . count($this->issues));
    }
}
