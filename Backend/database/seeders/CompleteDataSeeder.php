<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Models\User;
use App\Models\Product;
use App\Models\PhotoboothSession;
use App\Models\Photo;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\Expense;
use App\Models\UserLog;
use Carbon\Carbon;

class CompleteDataSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Run the database seeders.
     */
    public function run(): void
    {
        $this->command->info('🌱 Starting complete data seeding...');
        $this->seedUsers();
        $this->seedProducts();
        $this->seedPhotoboothSessions();
        $this->seedPhotos();
        $this->seedTransactions();
        $this->seedExpenses();
        $this->seedUserLogs();
        $this->command->info('✅ Complete data seeding finished!');
    }

    private function seedUsers(): void
    {
        $users = [
            ['name' => 'System Administrator', 'email' => 'admin@websystem.com', 'password' => 'admin123', 'role' => 'admin'],
            ['name' => 'John Treasurer', 'email' => 'treasurer@websystem.com', 'password' => 'treasurer123', 'role' => 'treasurer'],
            ['name' => 'Jane Secretary', 'email' => 'secretary@websystem.com', 'password' => 'secretary123', 'role' => 'secretary'],
            ['name' => 'Alice Member', 'email' => 'alice@websystem.com', 'password' => 'member123', 'role' => 'member'],
            ['name' => 'Bob Member', 'email' => 'bob@websystem.com', 'password' => 'member123', 'role' => 'member'],
            ['name' => 'Carol Member', 'email' => 'carol@websystem.com', 'password' => 'member123', 'role' => 'member'],
            ['name' => 'David Member', 'email' => 'david@websystem.com', 'password' => 'member123', 'role' => 'member'],
            ['name' => 'Eve Member', 'email' => 'eve@websystem.com', 'password' => 'member123', 'role' => 'member'],
        ];

        foreach ($users as $u) {
            User::updateOrCreate(
                ['email' => $u['email']],
                [
                    'name' => $u['name'],
                    'password' => Hash::make($u['password']),
                    'role' => $u['role'],
                    'email_verified_at' => now(),
                ]
            );
        }

        $this->command->info('👥 Users seeded successfully.');
    }

    private function seedProducts(): void
    {
        $products = [
            ['name' => 'Premium Photo Package', 'price' => 299.00, 'stock' => 50],
            ['name' => 'Standard Photo Package', 'price' => 199.00, 'stock' => 100],
            ['name' => 'Basic Photo Package', 'price' => 99.00, 'stock' => 150],
            ['name' => 'Digital Copy USB', 'price' => 149.00, 'stock' => 75],
            ['name' => 'Photo Album (Small)', 'price' => 399.00, 'stock' => 25],
            ['name' => 'Photo Album (Large)', 'price' => 599.00, 'stock' => 15],
        ];

        foreach ($products as $product) {
            Product::create($product);
        }

        $this->command->info('📦 Products seeded successfully.');
    }

    private function seedPhotoboothSessions(): void
    {
        $users = User::where('role', 'member')->get();

        for ($i = 1; $i <= 5; $i++) {
            PhotoboothSession::create([
                'session_code' => 'PB2024' . str_pad($i, 3, '0', STR_PAD_LEFT),
                'user_id' => $users->random()->id,
                'status' => 'completed',
                'created_at' => now()->subDays(rand(1, 30)),
            ]);
        }

        $this->command->info('📸 Photobooth sessions seeded successfully.');
    }

    private function seedPhotos(): void
    {
        $sessions = PhotoboothSession::all();

        foreach ($sessions as $session) {
            for ($i = 1; $i <= rand(3, 6); $i++) {
                Photo::create([
                    'session_id' => $session->id,
                    'path' => "photos/session_{$session->id}/photo_{$i}.jpg",
                    'thumbnail_path' => "photos/session_{$session->id}/thumb_photo_{$i}.jpg",
                ]);
            }
        }

        $this->command->info('🖼️ Photos seeded successfully.');
    }

    private function seedTransactions(): void
    {
        $users = User::where('role', 'member')->get();
        $products = Product::all();

        for ($i = 1; $i <= 10; $i++) {
            $user = $users->random();
            $transaction = Transaction::create([
                'user_id' => $user->id,
                'total_amount' => 0,
                'transaction_date' => now()->subDays(rand(1, 30))->toDateString(),
                'transaction_number' => 'TXN' . str_pad($i, 6, '0', STR_PAD_LEFT),
                'status' => 'completed',
            ]);

            $total = 0;
            for ($j = 1; $j <= rand(1, 3); $j++) {
                $product = $products->random();
                $qty = rand(1, 3);
                $price = $product->price;
                $subtotal = $price * $qty;

                TransactionItem::create([
                    'transaction_id' => $transaction->id,
                    'product_id' => $product->id,
                    'quantity' => $qty,
                    'price' => $price,
                ]);

                $total += $subtotal;
            }

            $transaction->update(['total_amount' => $total]);
        }

        $this->command->info('💰 Transactions seeded successfully with updated fields.');
    }

    private function seedExpenses(): void
    {
        $expenses = [
            [
                'title' => 'Camera Maintenance',
                'amount' => 2500.00,
                'category' => 'Equipment',
                'description' => 'Routine maintenance for studio cameras.',
                'vendor' => 'Camera World',
                'receipt_path' => 'receipts/camera_maintenance.pdf',
                'user_id' => User::where('role', 'treasurer')->first()->id,
                'approved_by' => User::where('role', 'admin')->first()->id,
                'approved_at' => now()->subDays(10),
                'expense_date' => now()->subDays(10)->toDateString(),
                'status' => 'approved',
            ],
            [
                'title' => 'Photo Paper Supplies',
                'amount' => 1200.00,
                'category' => 'Supplies',
                'description' => 'Bulk purchase of photo paper.',
                'vendor' => 'Office Depot',
                'receipt_path' => 'receipts/photo_paper_supplies.pdf',
                'user_id' => User::where('role', 'treasurer')->first()->id,
                'approved_by' => null,
                'approved_at' => null,
                'expense_date' => now()->subDays(5)->toDateString(),
                'status' => 'pending',
            ],
            [
                'title' => 'Studio Lighting Upgrade',
                'amount' => 5000.00,
                'category' => 'Equipment',
                'description' => 'Upgraded lighting equipment for studio.',
                'vendor' => 'Lighting Pros',
                'receipt_path' => 'receipts/studio_lighting_upgrade.pdf',
                'user_id' => User::where('role', 'treasurer')->first()->id,
                'approved_by' => User::where('role', 'admin')->first()->id,
                'approved_at' => now()->subDays(20),
                'expense_date' => now()->subDays(20)->toDateString(),
                'status' => 'approved',
            ],
        ];

        foreach ($expenses as $expense) {
            Expense::create($expense);
        }

        $this->command->info('💳 Expenses seeded successfully with updated fields.');
    }

    private function seedUserLogs(): void
    {
        $users = User::all();
        $actions = ['login', 'logout', 'upload_photo', 'create_transaction', 'view_reports'];

        for ($i = 1; $i <= 30; $i++) {
            $action = $actions[array_rand($actions)];
            $user = $users->random();
            UserLog::create([
                'user_id' => $user->id,
                'action' => $action,
                'category' => $this->determineCategory($action),
                'role' => $user->role, // Added role field
                'ip_address' => fake()->ipv4(), // Added IP address field
                'details' => [
                    'message' => 'Performed system activity'
                ],
                'created_at' => now()->subDays(rand(1, 20)),
            ]);
        }

        $this->command->info('📝 User logs seeded successfully with roles and IP addresses.');
    }

    private function determineCategory(string $action): string
    {
        $categories = [
            'login' => 'Authentication',
            'logout' => 'Authentication',
            'create_transaction' => 'Sales',
            'upload_photo' => 'Photobooth',
            'view_reports' => 'Reports',
        ];

        return $categories[$action] ?? 'General';
    }
}
