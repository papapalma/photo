<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class TransactionController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        // Return paginated transactions. Support `per_page` or `limit` query params for frontend.
        $perPage = request()->query('per_page', request()->query('limit', 10));

        // Eager-load related item->product so frontend receives product names with each transaction
        $transactions = \App\Models\Transaction::with(['user', 'items.product'])
            ->orderBy('created_at', 'desc')
            ->paginate((int) $perPage);

        return response()->json([
            'success' => true,
            'data' => $transactions,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'customer_name' => 'required|string|max:255',
            'payment_method' => 'required|string',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'tax_amount' => 'nullable|numeric|min:0',
            'discount_amount' => 'nullable|numeric|min:0',
            'transaction_date' => 'nullable|date',
        ]);

        // Calculate total amount
        $totalAmount = 0;
        foreach ($validated['items'] as $item) {
            $totalAmount += $item['quantity'] * $item['unit_price'];
        }

        // Add tax and subtract discount
        $totalAmount += ($validated['tax_amount'] ?? 0);
        $totalAmount -= ($validated['discount_amount'] ?? 0);

        // Assign the creating user if available; fallback to user id 1 for scripts/tests
        $userId = $request->user()?->id ?? 1;

        $transaction = \App\Models\Transaction::create([
            'user_id' => $userId,
            'customer_name' => $validated['customer_name'],
            'payment_method' => $validated['payment_method'],
            'total_amount' => $totalAmount,
            'tax_amount' => $validated['tax_amount'] ?? 0,
            'discount_amount' => $validated['discount_amount'] ?? 0,
            'transaction_date' => $validated['transaction_date'] ?? now(),
            'transaction_number' => \App\Models\Transaction::generateTransactionNumber(),
            'status' => 'completed',
        ]);

        // Create transaction items and update stock
        foreach ($validated['items'] as $item) {
            $transaction->items()->create([
                'product_id' => $item['product_id'],
                'quantity' => $item['quantity'],
                'price' => $item['unit_price'],
            ]);

            // Update product stock
            $product = \App\Models\Product::find($item['product_id']);
            if ($product) {
                $product->decrement('stock', $item['quantity']);
            }
        }

        return response()->json([
            'success' => true,
            'data' => $transaction->load(['items.product']),
            'message' => 'Transaction created successfully',
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }
}
