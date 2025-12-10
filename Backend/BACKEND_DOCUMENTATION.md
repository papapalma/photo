# 📚 Complete Backend Documentation

## 1. Technology Stack

### Core Framework
- **Laravel 12.x** (PHP 8.2+)
- **MySQL 8.0** for database
- **Laravel Sanctum 4.0** for authentication

### Required PHP Extensions
```bash
# Core Extensions
php-mysql
php-pdo
php-mbstring
php-xml
php-curl
php-zip
php-gd
php-bcmath
php-intl
php-json
php-openssl
php-tokenizer
php-fileinfo
```

### Composer Packages
```json
{
  "require": {
    "php": "^8.2",
    "laravel/framework": "^12.0",
    "laravel/sanctum": "^4.0",
    "laravel/tinker": "^2.10.1",
    "intervention/image": "^3.0",
    "spatie/laravel-activitylog": "^4.7",
    "barryvdh/laravel-cors": "^3.0"
  },
  "require-dev": {
    "fakerphp/faker": "^1.23",
    "laravel/pint": "^1.24",
    "laravel/sail": "^1.41",
    "mockery/mockery": "^1.6",
    "nunomaduro/collision": "^8.6",
    "phpunit/phpunit": "^11.5.3"
  }
}
```

### Development Tools
- **Composer** for dependency management
- **Node.js 18+** and **npm** for asset compilation
- **Vite** for frontend build tool
- **Laravel Pint** for code formatting
- **PHPUnit** for testing

## 2. Database Schema (10 Tables)

### 2.1 Users Table
**Purpose**: Authentication and user management
```sql
CREATE TABLE users (
    id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    email_verified_at TIMESTAMP NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'treasurer', 'secretary', 'user') DEFAULT 'user',
    avatar VARCHAR(255) NULL,
    is_active BOOLEAN DEFAULT TRUE,
    remember_token VARCHAR(100) NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL
);
```

### 2.2 Photobooth Sessions Table
**Purpose**: Tracks each photo session
```sql
CREATE TABLE photobooth_sessions (
    id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    session_code VARCHAR(20) UNIQUE NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    event_name VARCHAR(255) NULL,
    total_photos INT DEFAULT 0,
    session_duration INT NULL, -- in minutes
    status ENUM('active', 'completed', 'cancelled') DEFAULT 'active',
    started_at TIMESTAMP NOT NULL,
    completed_at TIMESTAMP NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### 2.3 Photos Table
**Purpose**: Stores captured image references
```sql
CREATE TABLE photos (
    id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    session_id BIGINT UNSIGNED NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    thumbnail_path VARCHAR(500) NULL,
    original_filename VARCHAR(255) NOT NULL,
    file_size INT NOT NULL, -- in bytes
    mime_type VARCHAR(100) NOT NULL,
    width INT NULL,
    height INT NULL,
    is_favorite BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    FOREIGN KEY (session_id) REFERENCES photobooth_sessions(id) ON DELETE CASCADE
);
```

### 2.4 Products Table
**Purpose**: Manages inventory items
```sql
CREATE TABLE products (
    id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    description TEXT NULL,
    sku VARCHAR(100) UNIQUE NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    cost DECIMAL(10,2) NULL,
    quantity_in_stock INT DEFAULT 0,
    min_stock_level INT DEFAULT 0,
    category VARCHAR(100) NULL,
    image_path VARCHAR(500) NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL
);
```

### 2.5 Transactions Table
**Purpose**: Sales records
```sql
CREATE TABLE transactions (
    id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    transaction_number VARCHAR(20) UNIQUE NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    customer_name VARCHAR(255) NULL,
    customer_email VARCHAR(255) NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM('cash', 'card', 'bank_transfer', 'other') NOT NULL,
    payment_status ENUM('pending', 'paid', 'refunded', 'cancelled') DEFAULT 'pending',
    notes TEXT NULL,
    transaction_date TIMESTAMP NOT NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT
);
```

### 2.6 Transaction Items Table
**Purpose**: Line items per sale
```sql
CREATE TABLE transaction_items (
    id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    transaction_id BIGINT UNSIGNED NOT NULL,
    product_id BIGINT UNSIGNED NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
);
```

### 2.7 Expenses Table
**Purpose**: Expense tracking
```sql
CREATE TABLE expenses (
    id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    receipt_path VARCHAR(500) NULL,
    vendor VARCHAR(255) NULL,
    expense_date DATE NOT NULL,
    is_reimbursable BOOLEAN DEFAULT FALSE,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    approved_by BIGINT UNSIGNED NULL,
    approved_at TIMESTAMP NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
);
```

### 2.8 Files Table
**Purpose**: Document management
```sql
CREATE TABLE files (
    id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    category VARCHAR(100) NULL,
    description TEXT NULL,
    is_public BOOLEAN DEFAULT FALSE,
    download_count INT DEFAULT 0,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### 2.9 User Logs Table
**Purpose**: Activity monitoring
```sql
CREATE TABLE user_logs (
    id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NULL,
    action VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    properties JSON NULL,
    created_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
```

### 2.10 Members Table
**Purpose**: Extended member information
```sql
CREATE TABLE members (
    id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    member_id VARCHAR(20) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NULL,
    phone VARCHAR(20) NULL,
    address TEXT NULL,
    date_of_birth DATE NULL,
    membership_type ENUM('regular', 'premium', 'honorary') DEFAULT 'regular',
    membership_status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
    joined_date DATE NOT NULL,
    emergency_contact_name VARCHAR(255) NULL,
    emergency_contact_phone VARCHAR(20) NULL,
    notes TEXT NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL
);
```

## 3. Complete API Documentation

### 3.1 Authentication Endpoints

#### Register
```http
POST /api/auth/register
Content-Type: application/json

{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123",
    "password_confirmation": "password123",
    "role": "user"
}
```

**Response (201):**
```json
{
    "success": true,
    "data": {
        "user": {
            "id": 1,
            "name": "John Doe",
            "email": "john@example.com",
            "role": "user",
            "created_at": "2025-11-07T10:00:00.000000Z"
        },
        "token": "1|abc123def456..."
    },
    "message": "User registered successfully"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
    "email": "john@example.com",
    "password": "password123"
}
```

**Response (200):**
```json
{
    "success": true,
    "data": {
        "user": {
            "id": 1,
            "name": "John Doe",
            "email": "john@example.com",
            "role": "user"
        },
        "token": "2|xyz789abc123..."
    },
    "message": "Login successful"
}
```

#### Logout
```http
POST /api/auth/logout
Authorization: Bearer {token}
```

**Response (200):**
```json
{
    "success": true,
    "message": "Logged out successfully"
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer {token}
```

**Response (200):**
```json
{
    "success": true,
    "data": {
        "id": 1,
        "name": "John Doe",
        "email": "john@example.com",
        "role": "user",
        "avatar": null,
        "is_active": true
    }
}
```

### 3.2 Photobooth Endpoints

#### Start Session
```http
POST /api/photobooth/sessions
Authorization: Bearer {token}
Content-Type: application/json

{
    "event_name": "Birthday Party"
}
```

**Response (201):**
```json
{
    "success": true,
    "data": {
        "id": 1,
        "session_code": "PB2025110701",
        "event_name": "Birthday Party",
        "status": "active",
        "started_at": "2025-11-07T10:00:00.000000Z"
    }
}
```

#### Upload Photo
```http
POST /api/photobooth/sessions/{session_id}/photos
Authorization: Bearer {token}
Content-Type: multipart/form-data

photo: [file]
```

**Response (201):**
```json
{
    "success": true,
    "data": {
        "id": 1,
        "session_id": 1,
        "file_path": "/storage/photos/2025/11/07/photo_001.jpg",
        "thumbnail_path": "/storage/thumbnails/2025/11/07/photo_001_thumb.jpg",
        "original_filename": "IMG_001.jpg",
        "file_size": 2048576,
        "created_at": "2025-11-07T10:05:00.000000Z"
    }
}
```

#### Complete Session
```http
POST /api/photobooth/sessions/{session_id}/complete
Authorization: Bearer {token}
```

**Response (200):**
```json
{
    "success": true,
    "data": {
        "id": 1,
        "session_code": "PB2025110701",
        "total_photos": 15,
        "session_duration": 30,
        "status": "completed",
        "completed_at": "2025-11-07T10:30:00.000000Z"
    }
}
```

### 3.3 Products & Inventory Endpoints

#### List Products
```http
GET /api/products?page=1&per_page=15&search=camera&category=electronics
Authorization: Bearer {token}
```

**Response (200):**
```json
{
    "success": true,
    "data": {
        "data": [
            {
                "id": 1,
                "name": "Digital Camera",
                "sku": "CAM001",
                "price": 299.99,
                "quantity_in_stock": 10,
                "category": "electronics",
                "is_active": true
            }
        ],
        "current_page": 1,
        "per_page": 15,
        "total": 1
    }
}
```

#### Create Product
```http
POST /api/products
Authorization: Bearer {token}
Content-Type: application/json

{
    "name": "Digital Camera",
    "description": "High-quality digital camera",
    "sku": "CAM001",
    "price": 299.99,
    "cost": 199.99,
    "quantity_in_stock": 10,
    "min_stock_level": 2,
    "category": "electronics"
}
```

### 3.4 Transaction Endpoints

#### Create Transaction
```http
POST /api/transactions
Authorization: Bearer {token}
Content-Type: application/json

{
    "customer_name": "Jane Smith",
    "customer_email": "jane@example.com",
    "payment_method": "cash",
    "items": [
        {
            "product_id": 1,
            "quantity": 2,
            "unit_price": 299.99
        }
    ],
    "tax_amount": 60.00,
    "discount_amount": 0
}
```

**Response (201):**
```json
{
    "success": true,
    "data": {
        "id": 1,
        "transaction_number": "TXN2025110701",
        "customer_name": "Jane Smith",
        "subtotal": 599.98,
        "tax_amount": 60.00,
        "total_amount": 659.98,
        "payment_status": "paid",
        "transaction_date": "2025-11-07T10:00:00.000000Z"
    }
}
```

### 3.5 Expenses Endpoints

#### Create Expense
```http
POST /api/expenses
Authorization: Bearer {token}
Content-Type: multipart/form-data

category: office_supplies
description: Printer paper and ink cartridges
amount: 85.50
vendor: Office Depot
expense_date: 2025-11-07
receipt: [file]
```

#### List Expenses
```http
GET /api/expenses?start_date=2025-11-01&end_date=2025-11-30&category=office_supplies
Authorization: Bearer {token}
```

### 3.6 Members Endpoints

#### List Members
```http
GET /api/members?search=john&membership_type=regular&status=active
Authorization: Bearer {token}
```

#### Create Member
```http
POST /api/members
Authorization: Bearer {token}
Content-Type: application/json

{
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "membership_type": "regular",
    "joined_date": "2025-11-07"
}
```

### 3.7 Files Endpoints

#### Upload File
```http
POST /api/files
Authorization: Bearer {token}
Content-Type: multipart/form-data

file: [file]
name: Meeting Minutes
category: documents
description: November board meeting minutes
is_public: false
```

#### Download File
```http
GET /api/files/{file_id}/download
Authorization: Bearer {token}
```

### 3.8 Reports Endpoints

#### Dashboard Stats
```http
GET /api/reports/dashboard
Authorization: Bearer {token}
```

**Response (200):**
```json
{
    "success": true,
    "data": {
        "total_sales": 15750.00,
        "total_expenses": 2340.50,
        "total_members": 150,
        "active_sessions": 3,
        "recent_transactions": [...],
        "monthly_sales": [...]
    }
}
```

#### Financial Report
```http
GET /api/reports/financial?start_date=2025-11-01&end_date=2025-11-30
Authorization: Bearer {token}
```

## 4. Authentication & Authorization

### 4.1 Laravel Sanctum Configuration

**config/sanctum.php:**
```php
<?php

return [
    'stateful' => explode(',', env('SANCTUM_STATEFUL_DOMAINS', sprintf(
        '%s%s',
        'localhost,localhost:3000,127.0.0.1,127.0.0.1:8000,::1',
        Sanctum::currentApplicationUrlWithPort()
    ))),

    'guard' => ['web'],

    'expiration' => null,

    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', ''),

    'middleware' => [
        'authenticate_session' => Laravel\Sanctum\Http\Middleware\AuthenticateSession::class,
        'encrypt_cookies' => App\Http\Middleware\EncryptCookies::class,
        'validate_csrf_token' => App\Http\Middleware\VerifyCsrfToken::class,
    ],
];
```

### 4.2 Role-Based Middleware

**app/Http/Middleware/CheckRole.php:**
```php
<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class CheckRole
{
    public function handle(Request $request, Closure $next, ...$roles)
    {
        if (!$request->user()) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        if (!in_array($request->user()->role, $roles)) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return $next($request);
    }
}
```

### 4.3 Route Protection by Role

```php
// Admin routes - Full access
Route::middleware(['auth:sanctum', 'role:admin'])->group(function () {
    Route::apiResource('users', UserController::class);
    Route::get('reports/system', [ReportController::class, 'systemReport']);
});

// Treasurer routes - Sales, Expenses, Reports
Route::middleware(['auth:sanctum', 'role:admin,treasurer'])->group(function () {
    Route::apiResource('products', ProductController::class);
    Route::apiResource('transactions', TransactionController::class);
    Route::apiResource('expenses', ExpenseController::class);
    Route::get('reports/financial', [ReportController::class, 'financial']);
    Route::get('reports/dashboard', [ReportController::class, 'dashboard']);
});

// Secretary routes - Members, Files, Photobooth
Route::middleware(['auth:sanctum', 'role:admin,secretary'])->group(function () {
    Route::apiResource('members', MemberController::class);
    Route::apiResource('files', FileController::class);
    Route::apiResource('photobooth/sessions', PhotoboothSessionController::class);
});

// User routes - Photobooth and Files only
Route::middleware(['auth:sanctum', 'role:admin,secretary,user'])->group(function () {
    Route::post('photobooth/sessions/{session}/photos', [PhotoboothController::class, 'uploadPhoto']);
    Route::get('files/public', [FileController::class, 'publicFiles']);
});
```

## 5. File Storage

### 5.1 Local Storage Setup

**config/filesystems.php:**
```php
'disks' => [
    'local' => [
        'driver' => 'local',
        'root' => storage_path('app'),
        'throw' => false,
    ],

    'public' => [
        'driver' => 'local',
        'root' => storage_path('app/public'),
        'url' => env('APP_URL').'/storage',
        'visibility' => 'public',
        'throw' => false,
    ],

    'photos' => [
        'driver' => 'local',
        'root' => storage_path('app/public/photos'),
        'url' => env('APP_URL').'/storage/photos',
        'visibility' => 'public',
    ],

    'files' => [
        'driver' => 'local',
        'root' => storage_path('app/private/files'),
        'visibility' => 'private',
    ],
],
```

### 5.2 AWS S3 Configuration (Optional)

```php
's3' => [
    'driver' => 's3',
    'key' => env('AWS_ACCESS_KEY_ID'),
    'secret' => env('AWS_SECRET_ACCESS_KEY'),
    'region' => env('AWS_DEFAULT_REGION'),
    'bucket' => env('AWS_BUCKET'),
    'url' => env('AWS_URL'),
    'endpoint' => env('AWS_ENDPOINT'),
    'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', false),
    'throw' => false,
],
```

### 5.3 Image Processing Service

**app/Services/ImageProcessingService.php:**
```php
<?php

namespace App\Services;

use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver;

class ImageProcessingService
{
    private ImageManager $manager;

    public function __construct()
    {
        $this->manager = new ImageManager(new Driver());
    }

    public function createThumbnail($imagePath, $thumbnailPath, $width = 300, $height = 300)
    {
        $image = $this->manager->read($imagePath);
        $image->scale(width: $width, height: $height);
        $image->save($thumbnailPath);
        
        return $thumbnailPath;
    }

    public function optimizeImage($imagePath, $quality = 80)
    {
        $image = $this->manager->read($imagePath);
        $image->save($imagePath, quality: $quality);
        
        return $imagePath;
    }
}
```

### 5.4 File Validation

**app/Http/Requests/FileUploadRequest.php:**
```php
<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class FileUploadRequest extends FormRequest
{
    public function rules()
    {
        return [
            'file' => [
                'required',
                'file',
                'max:10240', // 10MB
                'mimes:jpg,jpeg,png,pdf,doc,docx,xls,xlsx'
            ],
            'name' => 'required|string|max:255',
            'category' => 'nullable|string|max:100',
            'description' => 'nullable|string|max:1000',
            'is_public' => 'boolean'
        ];
    }
}
```

## 6. Application Flow Diagrams

### 6.1 User Registration & Login Flow

```mermaid
flowchart TD
    A[User visits registration page] --> B[Fill registration form]
    B --> C[Submit form data]
    C --> D{Validation passed?}
    D -->|No| E[Show validation errors]
    E --> B
    D -->|Yes| F[Create user account]
    F --> G[Generate Sanctum token]
    G --> H[Return user data + token]
    H --> I[Store token in frontend]
    I --> J[Redirect to dashboard]
    
    K[User visits login page] --> L[Enter credentials]
    L --> M[Submit login form]
    M --> N{Credentials valid?}
    N -->|No| O[Show error message]
    O --> L
    N -->|Yes| P[Generate Sanctum token]
    P --> Q[Return user data + token]
    Q --> R[Store token in frontend]
    R --> S[Redirect to dashboard]
```

### 6.2 Photobooth Session Lifecycle

```mermaid
flowchart TD
    A[User starts photobooth] --> B[Create new session]
    B --> C[Generate session code]
    C --> D[Session status: active]
    D --> E[User takes photo]
    E --> F[Upload photo to server]
    F --> G[Process & create thumbnail]
    G --> H[Save photo record]
    H --> I{More photos?}
    I -->|Yes| E
    I -->|No| J[User ends session]
    J --> K[Calculate session duration]
    K --> L[Update total photo count]
    L --> M[Session status: completed]
    M --> N[Generate session summary]
```

### 6.3 Transaction Creation Process

```mermaid
flowchart TD
    A[Cashier starts new sale] --> B[Scan/add products]
    B --> C[Calculate subtotal]
    C --> D[Apply tax & discounts]
    D --> E[Calculate total amount]
    E --> F[Select payment method]
    F --> G[Process payment]
    G --> H{Payment successful?}
    H -->|No| I[Show payment error]
    I --> F
    H -->|Yes| J[Generate transaction number]
    J --> K[Create transaction record]
    K --> L[Create transaction items]
    L --> M[Update product stock]
    M --> N[Generate receipt]
    N --> O[Log transaction activity]
```

### 6.4 File Upload Process

```mermaid
flowchart TD
    A[User selects file] --> B[Validate file type & size]
    B --> C{Validation passed?}
    C -->|No| D[Show error message]
    D --> A
    C -->|Yes| E[Generate unique filename]
    E --> F[Upload to storage]
    F --> G{File is image?}
    G -->|Yes| H[Create thumbnail]
    G -->|No| I[Skip thumbnail]
    H --> J[Save file record to DB]
    I --> J
    J --> K[Log upload activity]
    K --> L[Return file details]
```

### 6.5 Report Generation Flow

```mermaid
flowchart TD
    A[User requests report] --> B[Validate user permissions]
    B --> C{Access granted?}
    C -->|No| D[Return 403 Forbidden]
    C -->|Yes| E[Parse date range & filters]
    E --> F[Query database]
    F --> G[Aggregate data]
    G --> H[Format results]
    H --> I[Apply business logic]
    I --> J[Cache results]
    J --> K[Return formatted data]
```

## 7. Security Considerations

### 7.1 Input Validation Examples

**Form Request Validation:**
```php
<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CreateTransactionRequest extends FormRequest
{
    public function rules()
    {
        return [
            'customer_name' => 'required|string|max:255|regex:/^[a-zA-Z\s]+$/',
            'customer_email' => 'nullable|email|max:255',
            'payment_method' => 'required|in:cash,card,bank_transfer,other',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1|max:1000',
            'items.*.unit_price' => 'required|numeric|min:0|max:999999.99',
            'tax_amount' => 'nullable|numeric|min:0|max:999999.99',
            'discount_amount' => 'nullable|numeric|min:0|max:999999.99'
        ];
    }

    public function messages()
    {
        return [
            'customer_name.regex' => 'Customer name can only contain letters and spaces.',
            'items.*.product_id.exists' => 'Selected product does not exist.',
            'items.*.quantity.max' => 'Quantity cannot exceed 1000 items.'
        ];
    }
}
```

### 7.2 SQL Injection & XSS Prevention

**Using Eloquent ORM (prevents SQL injection):**
```php
// Safe - uses parameter binding
$users = User::where('email', $request->email)
            ->where('role', $request->role)
            ->get();

// Safe - using query builder with bindings
$transactions = DB::table('transactions')
                ->whereBetween('transaction_date', [$startDate, $endDate])
                ->where('user_id', auth()->id())
                ->get();
```

**XSS Prevention with Blade Templates:**
```blade
{{-- Escaped output (safe) --}}
<h1>{{ $user->name }}</h1>

{{-- Raw output (use with caution) --}}
<div>{!! $trustedHtmlContent !!}</div>

{{-- JSON encoding for JavaScript --}}
<script>
    const userData = @json($user);
</script>
```

### 7.3 CSRF Protection

**Middleware Configuration:**
```php
// app/Http/Kernel.php
protected $middlewareGroups = [
    'web' => [
        \App\Http\Middleware\EncryptCookies::class,
        \Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse::class,
        \Illuminate\Session\Middleware\StartSession::class,
        \Illuminate\View\Middleware\ShareErrorsFromSession::class,
        \App\Http\Middleware\VerifyCsrfToken::class,
        \Illuminate\Routing\Middleware\SubstituteBindings::class,
    ],
];
```

### 7.4 File Upload Security

**Secure File Upload Handler:**
```php
<?php

namespace App\Services;

class SecureFileUploadService
{
    private array $allowedMimeTypes = [
        'image/jpeg', 'image/png', 'image/gif',
        'application/pdf', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    private array $allowedExtensions = [
        'jpg', 'jpeg', 'png', 'gif', 'pdf', 'doc', 'docx'
    ];

    public function validateFile($file): bool
    {
        // Check file size (max 10MB)
        if ($file->getSize() > 10 * 1024 * 1024) {
            return false;
        }

        // Check MIME type
        if (!in_array($file->getMimeType(), $this->allowedMimeTypes)) {
            return false;
        }

        // Check file extension
        $extension = strtolower($file->getClientOriginalExtension());
        if (!in_array($extension, $this->allowedExtensions)) {
            return false;
        }

        // Additional security checks
        if ($this->containsMaliciousContent($file)) {
            return false;
        }

        return true;
    }

    private function containsMaliciousContent($file): bool
    {
        // Check for PHP tags in uploaded files
        $content = file_get_contents($file->getPathname());
        if (strpos($content, '<?php') !== false || strpos($content, '<?=') !== false) {
            return true;
        }

        // Check for script tags
        if (strpos(strtolower($content), '<script') !== false) {
            return true;
        }

        return false;
    }
}
```

### 7.5 API Rate Limiting

**routes/api.php:**
```php
Route::middleware(['auth:sanctum', 'throttle:60,1'])->group(function () {
    // Standard API routes - 60 requests per minute
    Route::apiResource('products', ProductController::class);
    Route::apiResource('members', MemberController::class);
});

Route::middleware(['auth:sanctum', 'throttle:10,1'])->group(function () {
    // File upload routes - 10 requests per minute
    Route::post('files', [FileController::class, 'store']);
    Route::post('photobooth/sessions/{session}/photos', [PhotoboothController::class, 'uploadPhoto']);
});

Route::middleware(['throttle:5,1'])->group(function () {
    // Authentication routes - 5 requests per minute
    Route::post('auth/login', [AuthController::class, 'login']);
    Route::post('auth/register', [AuthController::class, 'register']);
});
```

### 7.6 Activity Logging System

**Service Implementation:**
```php
<?php

namespace App\Services;

use App\Models\UserLog;
use Illuminate\Http\Request;

class ActivityLogService
{
    public function log(string $action, string $description, array $properties = null): void
    {
        UserLog::create([
            'user_id' => auth()->id(),
            'action' => $action,
            'description' => $description,
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'properties' => $properties ? json_encode($properties) : null,
        ]);
    }

    public function logLogin(Request $request): void
    {
        $this->log('login', 'User logged in', [
            'email' => $request->email,
            'timestamp' => now()->toDateTimeString()
        ]);
    }

    public function logTransaction(array $transactionData): void
    {
        $this->log('transaction_created', 'New transaction created', [
            'transaction_id' => $transactionData['id'],
            'amount' => $transactionData['total_amount'],
            'payment_method' => $transactionData['payment_method']
        ]);
    }

    public function logFileUpload(array $fileData): void
    {
        $this->log('file_uploaded', 'File uploaded', [
            'file_id' => $fileData['id'],
            'filename' => $fileData['original_filename'],
            'file_size' => $fileData['file_size']
        ]);
    }
}
```

**Usage in Controllers:**
```php
<?php

namespace App\Http\Controllers\Api;

use App\Services\ActivityLogService;

class AuthController extends Controller
{
    private ActivityLogService $activityLog;

    public function __construct(ActivityLogService $activityLog)
    {
        $this->activityLog = $activityLog;
    }

    public function login(LoginRequest $request)
    {
        if (Auth::attempt($request->validated())) {
            $user = Auth::user();
            $token = $user->createToken('auth_token')->plainTextToken;
            
            $this->activityLog->logLogin($request);
            
            return response()->json([
                'success' => true,
                'data' => [
                    'user' => $user,
                    'token' => $token
                ]
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Invalid credentials'
        ], 401);
    }
}
```

## 8. Installation & Setup

### 8.1 Environment Setup

```bash
# Clone repository
git clone <repository-url>
cd WebSystem/Backend

# Install dependencies
composer install
npm install

# Environment configuration
cp .env.example .env
php artisan key:generate

# Database setup
php artisan migrate
php artisan db:seed

# Storage links
php artisan storage:link

# Build assets
npm run build
```

### 8.2 Database Configuration

**.env file:**
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=websystem_db
DB_USERNAME=root
DB_PASSWORD=your_password

SANCTUM_STATEFUL_DOMAINS=localhost:3000,127.0.0.1:3000
SESSION_DRIVER=database
```

### 8.3 Production Deployment

```bash
# Optimize for production
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

# Set proper permissions
chmod -R 755 storage
chmod -R 755 bootstrap/cache

# Schedule setup (add to crontab)
* * * * * cd /path/to/project && php artisan schedule:run >> /dev/null 2>&1
```

This documentation provides a complete overview of the Laravel backend system including all technical specifications, implementation details, and security considerations required for the WebSystem project.