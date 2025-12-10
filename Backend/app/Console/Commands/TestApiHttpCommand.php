<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class TestApiHttpCommand extends Command
{
    protected $signature = 'test:http';
    protected $description = 'Test API endpoints with actual HTTP requests';

    private $baseUrl = 'http://127.0.0.1:8000/api';

    public function handle()
    {
        $this->info('🚀 Testing API Endpoints with HTTP Requests...');
        $this->line('Base URL: ' . $this->baseUrl);
        $this->line('');
        
        // Test registration validation
        $this->testRegistrationValidation();
        
        // Test successful registration
        $token = $this->testSuccessfulRegistration();
        
        if ($token) {
            // Test login validation
            $this->testLoginValidation();
            
            // Test successful login
            $this->testSuccessfulLogin();
            
            // Test authenticated endpoints
            $this->testAuthenticatedEndpoints($token);
            
            // Test logout
            $this->testLogout($token);
        }
        
        $this->info('🎉 HTTP API Testing Complete!');
    }
    
    private function testRegistrationValidation()
    {
        $this->info('📋 Testing Registration Validation...');
        
        $testCases = [
            [
                'name' => 'Empty registration',
                'data' => [],
                'expectedErrors' => ['name', 'email', 'password']
            ],
            [
                'name' => 'Invalid email',
                'data' => [
                    'name' => 'Test User',
                    'email' => 'invalid-email',
                    'password' => 'Password123!',
                    'password_confirmation' => 'Password123!'
                ],
                'expectedErrors' => ['email']
            ],
            [
                'name' => 'Short name',
                'data' => [
                    'name' => 'A',
                    'email' => 'test@example.com',
                    'password' => 'Password123!',
                    'password_confirmation' => 'Password123!'
                ],
                'expectedErrors' => ['name']
            ],
            [
                'name' => 'Weak password',
                'data' => [
                    'name' => 'Test User',
                    'email' => 'test@example.com',
                    'password' => '123',
                    'password_confirmation' => '123'
                ],
                'expectedErrors' => ['password']
            ]
        ];
        
        foreach ($testCases as $testCase) {
            $this->line("  Testing: {$testCase['name']}");
            
            try {
                $response = Http::timeout(10)->post($this->baseUrl . '/register', $testCase['data']);
                
                if ($response->status() === 422) {
                    $errors = $response->json('errors');
                    $this->info('    ✅ Validation failed as expected (422)');
                    
                    foreach ($testCase['expectedErrors'] as $expectedField) {
                        if (isset($errors[$expectedField])) {
                            $this->line("    → {$expectedField}: " . $errors[$expectedField][0]);
                        } else {
                            $this->warn("    ⚠️ Missing expected error for {$expectedField}");
                        }
                    }
                } else {
                    $this->error("    ❌ Expected 422, got {$response->status()}");
                    if ($response->json()) {
                        $this->line("    → Response: " . json_encode($response->json()));
                    }
                }
            } catch (\Exception $e) {
                $this->error("    ❌ Request failed: " . $e->getMessage());
            }
            
            $this->line('');
        }
    }
    
    private function testSuccessfulRegistration(): ?string
    {
        $this->info('📋 Testing Successful Registration...');
        
        // Clean up any existing test user
        try {
            \App\Models\User::where('email', 'api.test@example.com')->delete();
        } catch (\Exception $e) {
            // Ignore
        }
        
        $data = [
            'name' => 'API Test User',
            'email' => 'api.test@example.com',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
            'role' => 'user'
        ];
        
        try {
            $response = Http::timeout(10)->post($this->baseUrl . '/register', $data);
            
            if ($response->successful()) {
                $responseData = $response->json();
                $this->info('  ✅ Registration successful');
                $this->line('  → Status: ' . $response->status());
                $this->line('  → User ID: ' . $responseData['user']['id']);
                $this->line('  → User Name: ' . $responseData['user']['name']);
                $this->line('  → Token: ' . substr($responseData['token'], 0, 20) . '...');
                
                $this->line('');
                return $responseData['token'];
            } else {
                $this->error('  ❌ Registration failed: ' . $response->status());
                if ($response->json()) {
                    $this->error('  → Response: ' . json_encode($response->json(), JSON_PRETTY_PRINT));
                }
            }
        } catch (\Exception $e) {
            $this->error('  ❌ Registration request failed: ' . $e->getMessage());
        }
        
        $this->line('');
        return null;
    }
    
    private function testLoginValidation()
    {
        $this->info('📋 Testing Login Validation...');
        
        $testCases = [
            [
                'name' => 'Empty login',
                'data' => [],
                'expectedErrors' => ['email', 'password']
            ],
            [
                'name' => 'Invalid email format',
                'data' => [
                    'email' => 'invalid-email',
                    'password' => 'password'
                ],
                'expectedErrors' => ['email']
            ],
            [
                'name' => 'Missing password',
                'data' => [
                    'email' => 'test@example.com'
                ],
                'expectedErrors' => ['password']
            ]
        ];
        
        foreach ($testCases as $testCase) {
            $this->line("  Testing: {$testCase['name']}");
            
            try {
                $response = Http::timeout(10)->post($this->baseUrl . '/login', $testCase['data']);
                
                if ($response->status() === 422) {
                    $errors = $response->json('errors');
                    $this->info('    ✅ Validation failed as expected (422)');
                    
                    foreach ($testCase['expectedErrors'] as $expectedField) {
                        if (isset($errors[$expectedField])) {
                            $this->line("    → {$expectedField}: " . $errors[$expectedField][0]);
                        } else {
                            $this->warn("    ⚠️ Missing expected error for {$expectedField}");
                        }
                    }
                } else {
                    $this->error("    ❌ Expected 422, got {$response->status()}");
                    if ($response->json()) {
                        $this->line("    → Response: " . json_encode($response->json()));
                    }
                }
            } catch (\Exception $e) {
                $this->error("    ❌ Request failed: " . $e->getMessage());
            }
            
            $this->line('');
        }
    }
    
    private function testSuccessfulLogin()
    {
        $this->info('📋 Testing Successful Login...');
        
        $data = [
            'email' => 'api.test@example.com',
            'password' => 'Password123!'
        ];
        
        try {
            $response = Http::timeout(10)->post($this->baseUrl . '/login', $data);
            
            if ($response->successful()) {
                $responseData = $response->json();
                $this->info('  ✅ Login successful');
                $this->line('  → Status: ' . $response->status());
                $this->line('  → User Name: ' . $responseData['user']['name']);
                $this->line('  → Token: ' . substr($responseData['token'], 0, 20) . '...');
            } else {
                $this->error('  ❌ Login failed: ' . $response->status());
                if ($response->json()) {
                    $this->error('  → Response: ' . json_encode($response->json(), JSON_PRETTY_PRINT));
                }
            }
        } catch (\Exception $e) {
            $this->error('  ❌ Login request failed: ' . $e->getMessage());
        }
        
        $this->line('');
    }
    
    private function testAuthenticatedEndpoints(string $token)
    {
        $this->info('📋 Testing Authenticated Endpoints...');
        
        // Test current user endpoint
        $this->line('  Testing: GET /user');
        try {
            $response = Http::timeout(10)
                ->withToken($token)
                ->get($this->baseUrl . '/user');
            
            if ($response->successful()) {
                $user = $response->json();
                $this->info('    ✅ Current user retrieved');
                $this->line('    → User Name: ' . $user['name']);
                $this->line('    → User Email: ' . $user['email']);
                $this->line('    → User Role: ' . $user['role']);
            } else {
                $this->error('    ❌ Failed to get current user: ' . $response->status());
                if ($response->json()) {
                    $this->line('    → Response: ' . json_encode($response->json()));
                }
            }
        } catch (\Exception $e) {
            $this->error('    ❌ Request failed: ' . $e->getMessage());
        }
        
        $this->line('');
    }
    
    private function testLogout(string $token)
    {
        $this->info('📋 Testing Logout...');
        
        try {
            $response = Http::timeout(10)
                ->withToken($token)
                ->post($this->baseUrl . '/logout');
            
            if ($response->successful()) {
                $this->info('  ✅ Logout successful');
                $this->line('  → Status: ' . $response->status());
                
                // Test that token is now invalid
                $this->line('  Testing token invalidation...');
                $testResponse = Http::timeout(10)
                    ->withToken($token)
                    ->get($this->baseUrl . '/user');
                
                if ($testResponse->status() === 401) {
                    $this->info('  ✅ Token properly invalidated');
                } else {
                    $this->warn('  ⚠️ Token still valid after logout: ' . $testResponse->status());
                }
            } else {
                $this->error('  ❌ Logout failed: ' . $response->status());
                if ($response->json()) {
                    $this->line('  → Response: ' . json_encode($response->json()));
                }
            }
        } catch (\Exception $e) {
            $this->error('  ❌ Logout request failed: ' . $e->getMessage());
        }
        
        // Clean up test user
        try {
            \App\Models\User::where('email', 'api.test@example.com')->delete();
            $this->info('  ✅ Test user cleaned up');
        } catch (\Exception $e) {
            $this->warn('  ⚠️ Failed to clean up test user: ' . $e->getMessage());
        }
        
        $this->line('');
    }
}