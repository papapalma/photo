# API Testing with Postman - Complete Guide

## Overview
Your Laravel API provides authentication and user management functionality. Here's how to test it using Postman.

## Base URL
```
http://127.0.0.1:8000/api
```

## Authentication Headers
For authenticated endpoints, include:
```
Authorization: Bearer {your_token_here}
Content-Type: application/json
Accept: application/json
```

---

## 📋 Postman Collection Setup

### 1. Create New Collection
1. Open Postman
2. Click "New" → "Collection"
3. Name it "WebSystem API"
4. Add description: "Authentication and user management API"

### 2. Collection Variables
Set these variables in your collection:
- `base_url`: `http://127.0.0.1:8000/api`
- `token`: (leave empty, will be set automatically)

---

## 🔐 Authentication Endpoints

### 1. Register User
**POST** `{{base_url}}/register`

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Accept": "application/json"
}
```

**Body (JSON):**
```json
{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "password": "Password123!",
  "password_confirmation": "Password123!"
}
```

**Expected Response (201):**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@example.com",
    "role": "member",
    "is_active": true,
    "created_at": "2025-11-08T...",
    "updated_at": "2025-11-08T..."
  },
  "token": "1|abcdef123456...",
  "message": "User registered successfully"
}
```

**Test Script (Tests tab):**
```javascript
if (pm.response.code === 201) {
    const response = pm.response.json();
    pm.collectionVariables.set("token", response.token);
    pm.test("Registration successful", function () {
        pm.expect(response.success).to.be.true;
        pm.expect(response.user.role).to.eql("member");
    });
}
```

---

### 2. Login User
**POST** `{{base_url}}/login`

**Headers:**
```json
{
  "Content-Type": "application/json",
  "Accept": "application/json"
}
```

**Body (JSON):**
```json
{
  "email": "john.doe@example.com",
  "password": "Password123!"
}
```

**Expected Response (200):**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@example.com",
    "role": "member",
    "is_active": true
  },
  "token": "2|xyz789...",
  "message": "Login successful"
}
```

**Test Script:**
```javascript
if (pm.response.code === 200) {
    const response = pm.response.json();
    pm.collectionVariables.set("token", response.token);
    pm.test("Login successful", function () {
        pm.expect(response.success).to.be.true;
        pm.expect(response.user).to.have.property("role");
    });
}
```

---

### 3. Get Current User
**GET** `{{base_url}}/user`

**Headers:**
```json
{
  "Authorization": "Bearer {{token}}",
  "Accept": "application/json"
}
```

**Expected Response (200):**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@example.com",
    "role": "member",
    "is_active": true
  }
}
```

---

### 4. Logout User
**POST** `{{base_url}}/logout`

**Headers:**
```json
{
  "Authorization": "Bearer {{token}}",
  "Accept": "application/json"
}
```

**Expected Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

**Test Script:**
```javascript
if (pm.response.code === 200) {
    pm.collectionVariables.unset("token");
    pm.test("Logout successful", function () {
        const response = pm.response.json();
        pm.expect(response.success).to.be.true;
    });
}
```

---

## ❌ Error Testing

### 1. Registration Validation Errors
**POST** `{{base_url}}/register`

**Test Cases:**

#### Empty Registration
```json
{}
```
**Expected (422):**
```json
{
  "message": "The name field is required. (and 2 more errors)",
  "errors": {
    "name": ["The name field is required."],
    "email": ["The email field is required."],
    "password": ["The password field is required."]
  }
}
```

#### Invalid Email
```json
{
  "name": "Test User",
  "email": "invalid-email",
  "password": "Password123!",
  "password_confirmation": "Password123!"
}
```

#### Short Name
```json
{
  "name": "A",
  "email": "test@example.com",
  "password": "Password123!",
  "password_confirmation": "Password123!"
}
```

#### Weak Password
```json
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "123",
  "password_confirmation": "123"
}
```

#### Password Mismatch
```json
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "Password123!",
  "password_confirmation": "DifferentPassword!"
}
```

### 2. Login Validation Errors

#### Empty Login
```json
{}
```

#### Invalid Email Format
```json
{
  "email": "invalid-email",
  "password": "password"
}
```

#### Wrong Credentials
```json
{
  "email": "nonexistent@example.com",
  "password": "wrongpassword"
}
```

---

## 🔧 Setup Instructions

### Step 1: Start Laravel Server
```bash
cd Backend
php artisan serve --port=8000
```

### Step 2: Import Collection to Postman
1. Create a new collection called "WebSystem API"
2. Add the base_url variable: `http://127.0.0.1:8000/api`
3. Create each endpoint as described above

### Step 3: Test Flow
1. **Register** a new user → Save token automatically
2. **Get current user** → Verify authentication works
3. **Logout** → Clear token
4. **Login** with same credentials → Get new token
5. Test **validation errors** with invalid data

### Step 4: Environment Variables
Create these in Postman:
- `base_url`: `http://127.0.0.1:8000/api`
- `test_email`: `test@example.com`
- `test_password`: `Password123!`
- `token`: (auto-managed by test scripts)

---

## 📝 Key Changes Made

### Backend Changes:
✅ **Registration**: Removed role dropdown - all users register as "member"
✅ **Login**: Removed role selection - role comes from database
✅ **Validation**: Simplified forms to only require essential fields
✅ **Response Format**: Consistent JSON structure across all endpoints

### Role Management:
- New users automatically get "member" role
- Admins can change roles via database or admin panel
- Login returns user's current role from database
- Role-based access control handled on backend

---

## 🧪 Testing Checklist

- [ ] Register new user successfully
- [ ] Login with registered credentials
- [ ] Get current user info
- [ ] Logout and verify token invalidation
- [ ] Test all validation error scenarios
- [ ] Verify role is always "member" for new registrations
- [ ] Test duplicate email registration (should fail)
- [ ] Test with malformed JSON
- [ ] Test without required headers

---

## 🔍 Troubleshooting

### Common Issues:
1. **Connection refused**: Make sure Laravel server is running on port 8000
2. **CORS errors**: Add `Accept: application/json` header
3. **401 Unauthorized**: Check token is valid and properly formatted
4. **422 Validation errors**: Check required fields and formats
5. **Token not saving**: Verify test scripts are running correctly

### Laravel Server Commands:
```bash
# Start server
php artisan serve --port=8000

# Check if server is running
netstat -an | findstr :8000

# Clear cache if needed
php artisan cache:clear
php artisan config:clear
```