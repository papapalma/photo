<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class TestApiCommand extends Command
{
    protected $signature = 'test:api';
    protected $description = 'Test API functionality';

    public function handle()
    {
        $this->info('Testing Laravel Backend API...');
        
        // Clean up any existing test data first
        $this->info('0. Cleaning up any existing test data...');
        try {
            User::where('email', 'test@example.com')->delete();
            $this->info('✅ Existing test data cleaned up');
        } catch (\Exception $e) {
            $this->warn('⚠️ No existing test data to clean: ' . $e->getMessage());
        }

        // Test 1: Create a test user
        $this->info('1. Testing User Creation...');
        try {
            $user = User::create([
                'name' => 'Test User',
                'email' => 'test@example.com',
                'password' => Hash::make('password'),
                'role' => 'admin'
            ]);
            $this->info('✅ User created successfully: ' . $user->email);
        } catch (\Exception $e) {
            $this->error('❌ User creation failed: ' . $e->getMessage());
        }

        // Test 2: Test Sanctum token creation
        $this->info('2. Testing Sanctum Token Creation...');
        try {
            $user = User::where('email', 'test@example.com')->first();
            if ($user) {
                $token = $user->createToken('test-token')->plainTextToken;
                $this->info('✅ Sanctum token created successfully');
                $this->line('Token: ' . substr($token, 0, 20) . '...');
            }
        } catch (\Exception $e) {
            $this->error('❌ Token creation failed: ' . $e->getMessage());
        }

        // Test 3: Test database connections
        $this->info('3. Testing Database Connections...');
        try {
            $userCount = User::count();
            $this->info("✅ Database connected. Total users: {$userCount}");
        } catch (\Exception $e) {
            $this->error('❌ Database connection failed: ' . $e->getMessage());
        }

        // Test 4: Test Models
        $this->info('4. Testing Models...');
        $models = [
            'User' => \App\Models\User::class,
            'PhotoboothSession' => \App\Models\PhotoboothSession::class,
            'Photo' => \App\Models\Photo::class,
            'Product' => \App\Models\Product::class,
            'Transaction' => \App\Models\Transaction::class,
            'TransactionItem' => \App\Models\TransactionItem::class,
            'Expense' => \App\Models\Expense::class,
            'File' => \App\Models\File::class,
            'UserLog' => \App\Models\UserLog::class,
        ];

        foreach ($models as $name => $class) {
            try {
                if (class_exists($class)) {
                    $this->info("✅ {$name} model exists");
                } else {
                    $this->error("❌ {$name} model not found");
                }
            } catch (\Exception $e) {
                $this->error("❌ {$name} model error: " . $e->getMessage());
            }
        }

        // Clean up test user
        $this->info('5. Cleaning up...');
        try {
            User::where('email', 'test@example.com')->delete();
            $this->info('✅ Test user cleaned up');
        } catch (\Exception $e) {
            $this->error('❌ Cleanup failed: ' . $e->getMessage());
        }

        $this->info('🎉 API Testing Complete!');
    }
}