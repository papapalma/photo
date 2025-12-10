<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->command->info('🌱 Starting database seeding...');
        
        // Use the comprehensive seeder that handles all models with simplified schema
        $this->call(CompleteDataSeeder::class);

        $this->command->info('🎉 Database seeding completed successfully!');
    }
}
