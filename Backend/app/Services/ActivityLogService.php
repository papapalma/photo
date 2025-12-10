<?php

namespace App\Services;

use App\Models\UserLog;
use Illuminate\Http\Request;

class ActivityLogService
{
    /**
     * Log user activity.
     */
    public function log(string $action, string $description, ?array $properties = null, ?int $userId = null): void
    {
        $details = [
            'description' => $description,
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'properties' => $properties,
            'timestamp' => now()->toDateTimeString()
        ];

        UserLog::create([
            'user_id' => $userId ?? request()->user()?->id,
            'action' => $action,
            'details' => $details,
            'created_at' => now(),
            'ip_address' => request()->ip(),
            'role' => request()->user()?->role ?? 'member',
        ]);
    }

    /**
     * Log user login.
     */
    public function logLogin(Request $request, ?int $userId = null, ?string $userRole = null): void
    {
        $details = [
            'email' => $request->email,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'timestamp' => now()->toDateTimeString()
        ];

        UserLog::create([
            'user_id' => $userId ?? request()->user()?->id,
            'action' => 'login',
            'category' => $this->determineCategory('login'),
            'details' => $details,
            'created_at' => now(),
            'ip_address' => $request->ip(),
            'role' => $userRole ?? request()->user()?->role ?? 'member',
        ]);
    }

    /**
     * Log user logout.
     */
    public function logLogout(?int $userId = null): void
    {
        $details = [
            'description' => 'User logged out',
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'timestamp' => now()->toDateTimeString()
        ];

        UserLog::create([
            'user_id' => $userId ?? request()->user()?->id,
            'action' => 'logout',
            'category' => $this->determineCategory('logout'),
            'details' => $details,
            'created_at' => now(),
            'ip_address' => request()->ip(),
            'role' => request()->user()?->role ?? 'member',
        ]);
    }

    /**
     * Log transaction creation.
     */
    public function logTransaction(string $transactionId, ?int $userId = null): void
    {
        $details = [
            'description' => "Processed transaction: $transactionId",
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'timestamp' => now()->toDateTimeString()
        ];

        UserLog::create([
            'user_id' => $userId ?? request()->user()?->id,
            'action' => 'create_transaction',
            'category' => $this->determineCategory('create_transaction'),
            'details' => $details,
            'created_at' => now(),
            'ip_address' => request()->ip(),
            'role' => request()->user()?->role ?? 'member',
        ]);
    }

    /**
     * Log file upload.
     */
    public function logFileUpload(array $fileData): void
    {
        $this->log('file_uploaded', 'File uploaded', [
            'file_id' => $fileData['id'],
            'filename' => $fileData['original_filename'],
            'file_size' => $fileData['file_size']
        ]);
    }

    /**
     * Log photobooth session.
     */
    public function logPhotoboothSession(string $sessionId, ?int $userId = null): void
    {
        $details = [
            'description' => "Started photobooth session: $sessionId",
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'timestamp' => now()->toDateTimeString()
        ];

        UserLog::create([
            'user_id' => $userId ?? request()->user()?->id,
            'action' => 'start_photobooth_session',
            'category' => $this->determineCategory('start_photobooth_session'),
            'details' => $details,
            'created_at' => now(),
            'ip_address' => request()->ip(),
            'role' => request()->user()?->role ?? 'member',
        ]);
    }

    /**
     * Log expense creation.
     */
    public function logExpense(string $expenseId, ?int $userId = null): void
    {
        $details = [
            'description' => "Logged expense: $expenseId",
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'timestamp' => now()->toDateTimeString()
        ];

        UserLog::create([
            'user_id' => $userId ?? request()->user()?->id,
            'action' => 'log_expense',
            'category' => $this->determineCategory('log_expense'),
            'details' => $details,
            'created_at' => now(),
            'ip_address' => request()->ip(),
            'role' => request()->user()?->role ?? 'member',
        ]);
    }

    /**
     * Log user creation.
     */
    public function logUser(array $userData): void
    {
        $this->log('user_created', 'New user added', [
            'user_id' => $userData['id'] ?? null,
            'email' => $userData['email'] ?? null,
            'name' => $userData['name'] ?? null,
        ]);
    }

    /**
     * Determine the category for an action.
     */
    private function determineCategory(string $action): string
    {
        $categories = [
            'login' => 'Authentication',
            'logout' => 'Authentication',
            'create_transaction' => 'Sales',
            'upload_photo' => 'Photobooth',
            'view_reports' => 'Reports',
            'create_member' => 'Members',
            'update_inventory' => 'Inventory',
            'system_activity' => 'System',
        ];

        return $categories[$action] ?? 'General';
    }

    /**
     * Log file edit.
     */
    public function logEditFile(string $fileName, ?int $userId = null): void
    {
        $details = [
            'description' => "Edited file: $fileName",
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'timestamp' => now()->toDateTimeString()
        ];

        UserLog::create([
            'user_id' => $userId ?? request()->user()?->id,
            'action' => 'edit_file',
            'category' => $this->determineCategory('edit_file'),
            'details' => $details,
            'created_at' => now(),
            'ip_address' => request()->ip(),
            'role' => request()->user()?->role ?? 'member',
        ]);
    }

    /**
     * Log data update.
     */
    public function logUpdateData(string $dataType, ?int $userId = null): void
    {
        $details = [
            'description' => "Updated data: $dataType",
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'timestamp' => now()->toDateTimeString()
        ];

        UserLog::create([
            'user_id' => $userId ?? request()->user()?->id,
            'action' => 'update_data',
            'category' => $this->determineCategory('update_data'),
            'details' => $details,
            'created_at' => now(),
            'ip_address' => request()->ip(),
            'role' => request()->user()?->role ?? 'member',
        ]);
    }
}