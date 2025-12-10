<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\UserLog;

class UserLogsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        UserLog::factory()->count(50)->create([
            'category' => 'Authentication',
        ]);

        UserLog::factory()->count(50)->create([
            'category' => 'Sales',
        ]);

        UserLog::factory()->count(50)->create([
            'category' => 'Photobooth',
        ]);
    }
}