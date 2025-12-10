<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Transaction;
use App\Models\Expense;
use App\Models\Photo;
use App\Models\PhotoboothSession;
use App\Models\User;
use App\Models\UserLog;
use App\Models\Product;
use Carbon\Carbon;
use Illuminate\Support\Facades\Schema;

class ReportController extends Controller
{
    /**
     * Get dashboard metrics and data
     */
    public function dashboard()
    {
        try {
            // Calculate total revenue from transactions
            $totalRevenue = Transaction::sum('total_amount');
            
            // Calculate total expenses
            $totalExpenses = Expense::sum('amount');
            
            // Count total users (replacing members)
            $totalUsers = User::count();
            
            // Count total photos
            $totalPhotos = Photo::count();
            
            // Get recent transactions
            $recentTransactions = Transaction::with(['items.product'])
                ->orderBy('created_at', 'desc')
                ->limit(5)
                ->get();
            
            // Get recent photobooth sessions
            $recentSessions = PhotoboothSession::withCount('photos')
                ->orderBy('created_at', 'desc')
                ->limit(5)
                ->get();
            // Prepare monthly revenue/expenses for last 6 months (for dashboard chart)
            $schema = Schema::getConnection()->getSchemaBuilder();

            if ($schema->hasColumn('transactions', 'transaction_date')) {
                $monthlyRevenue = Transaction::selectRaw('MONTH(transaction_date) as month, YEAR(transaction_date) as year, SUM(total_amount) as revenue')
                    ->where('transaction_date', '>=', Carbon::now()->subMonths(6))
                    ->groupBy('year', 'month')
                    ->orderBy('year', 'desc')
                    ->orderBy('month', 'desc')
                    ->get();
            } else {
                $monthlyRevenue = Transaction::selectRaw('MONTH(created_at) as month, YEAR(created_at) as year, SUM(total_amount) as revenue')
                    ->where('created_at', '>=', Carbon::now()->subMonths(6))
                    ->groupBy('year', 'month')
                    ->orderBy('year', 'desc')
                    ->orderBy('month', 'desc')
                    ->get();
            }

            if ($schema->hasColumn('expenses', 'expense_date') && $schema->hasColumn('expenses', 'status')) {
                $monthlyExpenses = Expense::selectRaw('MONTH(expense_date) as month, YEAR(expense_date) as year, SUM(amount) as expenses')
                    ->where('expense_date', '>=', Carbon::now()->subMonths(6))
                    ->where('status', 'approved')
                    ->groupBy('year', 'month')
                    ->orderBy('year', 'desc')
                    ->orderBy('month', 'desc')
                    ->get();
            } else {
                $monthlyExpenses = Expense::selectRaw('MONTH(created_at) as month, YEAR(created_at) as year, SUM(amount) as expenses')
                    ->where('created_at', '>=', Carbon::now()->subMonths(6))
                    ->groupBy('year', 'month')
                    ->orderBy('year', 'desc')
                    ->orderBy('month', 'desc')
                    ->get();
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'totalRevenue' => $totalRevenue,
                    'totalExpenses' => $totalExpenses,
                    'totalUsers' => $totalUsers,
                    'totalPhotos' => $totalPhotos,
                    'recentTransactions' => $recentTransactions,
                    'recentSessions' => $recentSessions,
                    'monthlyRevenue' => $monthlyRevenue,
                    'monthlyExpenses' => $monthlyExpenses,
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch dashboard data',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get revenue data for dashboard
     */
    public function revenue()
    {
        try {
            $totalRevenue = Transaction::sum('total_amount');
            
            return response()->json([
                'success' => true,
                'total' => $totalRevenue
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch revenue data',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get expenses data for dashboard
     */
    public function expenses()
    {
        try {
            // Check if status column exists
            $schema = Schema::getConnection()->getSchemaBuilder();
            if ($schema->hasColumn('expenses', 'status')) {
                $totalExpenses = Expense::where('status', 'approved')->sum('amount');
            } else {
                $totalExpenses = Expense::sum('amount');
            }
            
            return response()->json([
                'success' => true,
                'total' => $totalExpenses
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch expenses data',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get photos count for dashboard
     */
    public function photosCount()
    {
        try {
            $totalPhotos = Photo::count();
            
            return response()->json([
                'success' => true,
                'count' => $totalPhotos
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch photos count',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get financial reports
     */
    public function financial()
    {
        try {
            // Check if transaction_date column exists
            $schema = Schema::getConnection()->getSchemaBuilder();
            
            if ($schema->hasColumn('transactions', 'transaction_date')) {
                // Monthly revenue for the last 6 months
                $monthlyRevenue = Transaction::selectRaw('MONTH(transaction_date) as month, YEAR(transaction_date) as year, SUM(total_amount) as revenue')
                    ->where('transaction_date', '>=', Carbon::now()->subMonths(6))
                    ->groupBy('year', 'month')
                    ->orderBy('year', 'desc')
                    ->orderBy('month', 'desc')
                    ->get();
            } else {
                // Fallback to created_at if transaction_date doesn't exist
                $monthlyRevenue = Transaction::selectRaw('MONTH(created_at) as month, YEAR(created_at) as year, SUM(total_amount) as revenue')
                    ->where('created_at', '>=', Carbon::now()->subMonths(6))
                    ->groupBy('year', 'month')
                    ->orderBy('year', 'desc')
                    ->orderBy('month', 'desc')
                    ->get();
            }

            if ($schema->hasColumn('expenses', 'expense_date') && $schema->hasColumn('expenses', 'status')) {
                // Monthly expenses for the last 6 months
                $monthlyExpenses = Expense::selectRaw('MONTH(expense_date) as month, YEAR(expense_date) as year, SUM(amount) as expenses')
                    ->where('expense_date', '>=', Carbon::now()->subMonths(6))
                    ->where('status', 'approved')
                    ->groupBy('year', 'month')
                    ->orderBy('year', 'desc')
                    ->orderBy('month', 'desc')
                    ->get();
            } else {
                // Fallback to created_at
                $monthlyExpenses = Expense::selectRaw('MONTH(created_at) as month, YEAR(created_at) as year, SUM(amount) as expenses')
                    ->where('created_at', '>=', Carbon::now()->subMonths(6))
                    ->groupBy('year', 'month')
                    ->orderBy('year', 'desc')
                    ->orderBy('month', 'desc')
                    ->get();
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'monthlyRevenue' => $monthlyRevenue,
                    'monthlyExpenses' => $monthlyExpenses
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch financial report',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get sales reports
     */
    public function salesReport()
    {
        try {
            // Get sales by product
            $salesByProduct = Transaction::join('transaction_items', 'transactions.id', '=', 'transaction_items.transaction_id')
                ->join('products', 'transaction_items.product_id', '=', 'products.id')
                ->selectRaw('products.name, SUM(transaction_items.quantity) as total_quantity, SUM(transaction_items.quantity * transaction_items.price) as total_sales')
                ->groupBy('products.id', 'products.name')
                ->orderBy('total_sales', 'desc')
                ->get();

            return response()->json([
                'success' => true,
                'data' => [
                    'salesByProduct' => $salesByProduct
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch sales report',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get inventory reports
     */
    public function inventoryReport()
    {
        try {
            // Get current stock levels
            $inventoryData = Product::select('id', 'name', 'price', 'stock')
                ->orderBy('stock', 'asc')
                ->get();

            return response()->json([
                'success' => true,
                'data' => [
                    'inventory' => $inventoryData
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch inventory report',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get system report data
     */
    public function systemReport()
    {
        try {
            $systemInfo = [
                'php_version' => phpversion(),
                'laravel_version' => app()->version(),
                'database_connection' => config('database.default'),
                'cache_driver' => config('cache.default'),
                'queue_driver' => config('queue.default'),
            ];

            return response()->json([
                'success' => true,
                'data' => $systemInfo
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch system report',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get activity logs
     */
    public function activityLogs()
    {
        try {
            $logs = UserLog::with('user')
                ->select(['id', 'user_id', 'action', 'details', 'category', 'role', 'ip_address', 'created_at']) // Include role and IP address
                ->orderBy('created_at', 'desc')
                ->paginate(10);

            return response()->json([
                'success' => true,
                'data' => $logs
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch activity logs',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Add new inventory item
     */
    public function addInventory(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0',
            'stock' => 'required|integer|min:0',
        ]);

        $product = Product::create([
            'name' => $validated['name'],
            'price' => $validated['price'],
            'stock' => $validated['stock'],
        ]);

        return response()->json([
            'success' => true,
            'data' => $product,
        ], 201);
    }

    /**
     * Restock existing inventory item
     */
    public function restockInventory(Request $request)
    {
        $validated = $request->validate([
            'product_id' => 'required|integer|exists:products,id',
            'quantity' => 'required|integer|min:1',
            'supplier' => 'nullable|string|max:255',
            'cost' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        $product = Product::findOrFail($validated['product_id']);
        $product->increment('stock', $validated['quantity']);

        return response()->json([
            'success' => true,
            'data' => $product,
        ], 200);
    }
}
