<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;

class UserController extends Controller
{
    // List users with basic pagination and optional search
    public function index(Request $request)
    {
        $perPage = max(1, (int) $request->input('per_page', 20));
        $search = trim((string) $request->input('search', ''));
        $role = trim((string) $request->input('role', ''));

        $query = User::query();
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                  ->orWhere('email', 'LIKE', "%{$search}%");
            });
        }

        if ($role !== '') {
            $query->where('role', $role);
        }

        // Include soft-deleted users in the list
        if (method_exists(User::class, 'withTrashed')) {
            $query = $query->withTrashed();
        }

        $users = $query->orderByDesc('id')->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $users
        ]);
    }

    // Soft delete a user account
    public function softDelete(Request $request, $id)
    {
        $user = User::find($id);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User not found'], 404);
        }
        if (!method_exists($user, 'delete')) {
            return response()->json(['success' => false, 'message' => 'Soft delete not supported'], 400);
        }
        $user->delete();
        return response()->json(['success' => true, 'message' => 'User soft-deleted']);
    }

    // Restore a soft-deleted user
    public function restore(Request $request, $id)
    {
        if (!method_exists(User::class, 'withTrashed')) {
            return response()->json(['success' => false, 'message' => 'Restore not supported'], 400);
        }
        $user = User::withTrashed()->find($id);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User not found'], 404);
        }
        if (method_exists($user, 'restore')) {
            $user->restore();
            return response()->json(['success' => true, 'message' => 'User restored']);
        }
        return response()->json(['success' => false, 'message' => 'Restore not supported'], 400);
    }

    // Distinct roles for dropdown
    public function roles(Request $request)
    {
        $roles = User::query()
            ->select('role')
            ->whereNotNull('role')
            ->distinct()
            ->orderBy('role')
            ->pluck('role');
        return response()->json([
            'success' => true,
            'data' => $roles,
        ]);
    }
}
