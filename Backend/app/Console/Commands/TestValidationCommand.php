<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Artisan;

class TestValidationCommand extends Command
{
    protected $signature = 'test:validation';
    protected $description = 'Test API validation responses';

    public function handle()
    {
        $this->info('Testing API Validation...');
        
        // Start the server in the background for testing
        $this->info('Starting Laravel server for testing...');
        
        // Test registration validation
        $this->testRegistrationValidation();
        
        // Test login validation
        $this->testLoginValidation();
        
        $this->info('🎉 Validation Testing Complete!');
    }

    private function testRegistrationValidation()
    {
        $this->info('1. Testing Registration Validation...');
        
        $testCases = [
            // Empty data
            [
                'data' => [],
                'expected_errors' => ['name', 'email', 'password']
            ],
            // Invalid email
            [
                'data' => [
                    'name' => 'Test User',
                    'email' => 'invalid-email',
                    'password' => 'password123',
                    'password_confirmation' => 'password123'
                ],
                'expected_errors' => ['email']
            ],
            // Short name
            [
                'data' => [
                    'name' => 'A',
                    'email' => 'test@example.com',
                    'password' => 'password123',
                    'password_confirmation' => 'password123'
                ],
                'expected_errors' => ['name']
            ],
            // Invalid name (numbers)
            [
                'data' => [
                    'name' => 'Test123',
                    'email' => 'test@example.com',
                    'password' => 'password123',
                    'password_confirmation' => 'password123'
                ],
                'expected_errors' => ['name']
            ],
            // Weak password
            [
                'data' => [
                    'name' => 'Test User',
                    'email' => 'test@example.com',
                    'password' => '123',
                    'password_confirmation' => '123'
                ],
                'expected_errors' => ['password']
            ],
            // Password mismatch
            [
                'data' => [
                    'name' => 'Test User',
                    'email' => 'test@example.com',
                    'password' => 'Password123!',
                    'password_confirmation' => 'DifferentPassword123!'
                ],
                'expected_errors' => ['password']
            ],
            // Invalid role
            [
                'data' => [
                    'name' => 'Test User',
                    'email' => 'test@example.com',
                    'password' => 'Password123!',
                    'password_confirmation' => 'Password123!',
                    'role' => 'invalid_role'
                ],
                'expected_errors' => ['role']
            ]
        ];

        foreach ($testCases as $index => $testCase) {
            $this->line("   Test case " . ($index + 1) . ": " . json_encode($testCase['data']));
            
            try {
                // Create a RegisterRequest and validate
                $request = new \App\Http\Requests\Auth\RegisterRequest();
                $request->replace($testCase['data']);
                
                // Manually validate since we can't easily mock HTTP requests
                $validator = \Illuminate\Support\Facades\Validator::make(
                    $testCase['data'],
                    $request->rules(),
                    $request->messages()
                );
                
                if ($validator->fails()) {
                    $errors = $validator->errors()->keys();
                    $expectedErrors = $testCase['expected_errors'];
                    
                    $hasExpectedErrors = !empty(array_intersect($expectedErrors, $errors));
                    
                    if ($hasExpectedErrors) {
                        $this->info("   ✅ Validation failed as expected");
                        $this->line("   Errors: " . implode(', ', $errors));
                        
                        // Show actual error messages
                        foreach ($expectedErrors as $field) {
                            if ($validator->errors()->has($field)) {
                                $message = $validator->errors()->first($field);
                                $this->line("   → {$field}: {$message}");
                            }
                        }
                    } else {
                        $this->error("   ❌ Expected errors: " . implode(', ', $expectedErrors));
                        $this->error("   Actual errors: " . implode(', ', $errors));
                    }
                } else {
                    $this->error("   ❌ Expected validation to fail but it passed");
                }
            } catch (\Exception $e) {
                $this->error("   ❌ Test failed: " . $e->getMessage());
            }
            
            $this->line('');
        }
    }

    private function testLoginValidation()
    {
        $this->info('2. Testing Login Validation...');
        
        $testCases = [
            // Empty data
            [
                'data' => [],
                'expected_errors' => ['email', 'password']
            ],
            // Invalid email
            [
                'data' => [
                    'email' => 'invalid-email',
                    'password' => 'password'
                ],
                'expected_errors' => ['email']
            ],
            // Empty password
            [
                'data' => [
                    'email' => 'test@example.com',
                    'password' => ''
                ],
                'expected_errors' => ['password']
            ]
        ];

        foreach ($testCases as $index => $testCase) {
            $this->line("   Test case " . ($index + 1) . ": " . json_encode($testCase['data']));
            
            try {
                $request = new \App\Http\Requests\Auth\LoginRequest();
                $request->replace($testCase['data']);
                
                $validator = \Illuminate\Support\Facades\Validator::make(
                    $testCase['data'],
                    $request->rules(),
                    $request->messages()
                );
                
                if ($validator->fails()) {
                    $errors = $validator->errors()->keys();
                    $expectedErrors = $testCase['expected_errors'];
                    
                    $hasExpectedErrors = !empty(array_intersect($expectedErrors, $errors));
                    
                    if ($hasExpectedErrors) {
                        $this->info("   ✅ Validation failed as expected");
                        $this->line("   Errors: " . implode(', ', $errors));
                        
                        foreach ($expectedErrors as $field) {
                            if ($validator->errors()->has($field)) {
                                $message = $validator->errors()->first($field);
                                $this->line("   → {$field}: {$message}");
                            }
                        }
                    } else {
                        $this->error("   ❌ Expected errors: " . implode(', ', $expectedErrors));
                        $this->error("   Actual errors: " . implode(', ', $errors));
                    }
                } else {
                    $this->error("   ❌ Expected validation to fail but it passed");
                }
            } catch (\Exception $e) {
                $this->error("   ❌ Test failed: " . $e->getMessage());
            }
            
            $this->line('');
        }
    }
}