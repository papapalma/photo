<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ExpenseController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $perPage = request()->query('per_page', request()->query('limit', 10));

        $query = \App\Models\Expense::query();

        // Search across id, description, vendor
        if ($search = request()->query('search')) {
            $query->where(function($q) use ($search) {
                $q->where('id', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhere('vendor', 'like', "%{$search}%");
            });
        }

        if ($category = request()->query('category')) {
            $query->where('category', $category);
        }

        // date range filters: start_date and end_date
        $start = request()->query('start_date');
        $end = request()->query('end_date');
        if ($start && $end) {
            $query->whereBetween('expense_date', [$start, $end]);
        }

        $expenses = $query->orderBy('expense_date', 'desc')->paginate((int) $perPage);

        return response()->json([
            'success' => true,
            'data' => $expenses,
        ]);
    }

    /**
     * Return distinct expense categories.
     */
    public function categories()
    {
        $categories = \App\Models\Expense::query()
            ->select('category')
            ->distinct()
            ->orderBy('category')
            ->pluck('category');

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'date' => 'required|date',
            'category' => 'required|string|max:191',
            'description' => 'required|string',
            'vendor' => 'nullable|string',
            'amount' => 'required|numeric',
        ]);

        $expense = \App\Models\Expense::create([
            // Title column exists and is required by the DB schema; derive a sensible title
            'title' => Str::limit(($data['description'] ?? $data['category'] ?? 'Expense'), 191),
            'expense_date' => $data['date'],
            'category' => $data['category'],
            'description' => $data['description'],
            'vendor' => $data['vendor'] ?? null,
            'amount' => $data['amount'],
            'user_id' => auth('sanctum')->id() ?? 1,
        ]);

        return response()->json([
            'success' => true,
            'data' => $expense,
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
