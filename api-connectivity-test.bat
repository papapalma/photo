@echo off
REM WebSystem API Connectivity Test Script for Windows
REM Comprehensive curl-based testing for Laravel Backend API

setlocal EnableDelayedExpansion

REM Configuration
set BASE_URL=http://127.0.0.1:8000/api
set FRONTEND_URL=http://localhost:3000
set TEST_EMAIL=apitest@example.com
set TEST_PASSWORD=password123
set TEST_NAME=API Test User

REM Test result tracking
set TESTS_PASSED=0
set TESTS_FAILED=0
set AUTH_TOKEN=
set USER_ID=

echo ==========================================
echo WebSystem API Connectivity Test Suite
echo ==========================================
echo.
echo Base URL: %BASE_URL%
echo Frontend URL: %FRONTEND_URL%
echo.

REM Test 1: Server Availability
echo [INFO] Testing server availability...
curl -s --connect-timeout 5 --max-time 10 "http://127.0.0.1:8000" >nul 2>&1
if !errorlevel! equ 0 (
    echo [PASS] Server is reachable
    set /a TESTS_PASSED+=1
) else (
    echo [FAIL] Server is not reachable
    set /a TESTS_FAILED+=1
)

REM Test 2: CORS Preflight
echo [INFO] Testing CORS preflight...
curl -s -I -X OPTIONS -H "Origin: %FRONTEND_URL%" -H "Access-Control-Request-Method: POST" -H "Access-Control-Request-Headers: Content-Type, Authorization" "%BASE_URL%/login" > cors_response.tmp 2>nul
findstr /i "access-control-allow-origin.*localhost:3000" cors_response.tmp >nul 2>&1
if !errorlevel! equ 0 (
    echo [PASS] CORS preflight allows frontend origin
    set /a TESTS_PASSED+=1
) else (
    echo [FAIL] CORS preflight failed for frontend origin
    set /a TESTS_FAILED+=1
)

findstr /i "access-control-allow-credentials.*true" cors_response.tmp >nul 2>&1
if !errorlevel! equ 0 (
    echo [PASS] CORS allows credentials
    set /a TESTS_PASSED+=1
) else (
    echo [FAIL] CORS does not allow credentials
    set /a TESTS_FAILED+=1
)
del cors_response.tmp >nul 2>&1

REM Test 3: Health Endpoint
echo [INFO] Testing health endpoint...
curl -s -w "%%{http_code}" -o health_response.tmp "%BASE_URL%/health" >health_code.tmp 2>nul
set /p HTTP_CODE=<health_code.tmp
if "!HTTP_CODE!"=="200" (
    echo [PASS] Health endpoint responding with 200
    set /a TESTS_PASSED+=1
) else (
    echo [FAIL] Health endpoint failed with status: !HTTP_CODE!
    set /a TESTS_FAILED+=1
)
del health_response.tmp health_code.tmp >nul 2>&1

REM Test 4: User Registration
echo [INFO] Testing user registration...
curl -s -w "%%{http_code}" -X POST -H "Content-Type: application/json" -H "Accept: application/json" -d "{\"name\": \"%TEST_NAME%\", \"email\": \"%TEST_EMAIL%\", \"password\": \"%TEST_PASSWORD%\", \"password_confirmation\": \"%TEST_PASSWORD%\"}" "%BASE_URL%/register" -o register_response.tmp >register_code.tmp 2>nul
set /p HTTP_CODE=<register_code.tmp
if "!HTTP_CODE!"=="201" (
    echo [PASS] User registration successful
    set /a TESTS_PASSED+=1
    
    REM Extract token (simplified - in production use proper JSON parsing)
    for /f "tokens=4 delims=:," %%a in ('findstr "token" register_response.tmp') do (
        set AUTH_TOKEN=%%a
        set AUTH_TOKEN=!AUTH_TOKEN:"=!
    )
    
    if not "!AUTH_TOKEN!"=="" (
        echo [PASS] Authentication token received
        set /a TESTS_PASSED+=1
    ) else (
        echo [WARN] No authentication token in registration response
    )
) else if "!HTTP_CODE!"=="200" (
    echo [PASS] User registration successful ^(already exists^)
    set /a TESTS_PASSED+=1
) else (
    echo [FAIL] User registration failed with status: !HTTP_CODE!
    set /a TESTS_FAILED+=1
    type register_response.tmp 2>nul
)
del register_response.tmp register_code.tmp >nul 2>&1

REM Test 5: User Login
echo [INFO] Testing user login...
curl -s -w "%%{http_code}" -X POST -H "Content-Type: application/json" -H "Accept: application/json" -d "{\"email\": \"%TEST_EMAIL%\", \"password\": \"%TEST_PASSWORD%\"}" "%BASE_URL%/login" -o login_response.tmp >login_code.tmp 2>nul
set /p HTTP_CODE=<login_code.tmp
if "!HTTP_CODE!"=="200" (
    echo [PASS] User login successful
    set /a TESTS_PASSED+=1
    
    REM Extract token
    for /f "tokens=4 delims=:," %%a in ('findstr "token" login_response.tmp') do (
        set AUTH_TOKEN=%%a
        set AUTH_TOKEN=!AUTH_TOKEN:"=!
    )
    
    if not "!AUTH_TOKEN!"=="" (
        echo [PASS] Authentication token updated
        set /a TESTS_PASSED+=1
    )
) else (
    echo [FAIL] User login failed with status: !HTTP_CODE!
    set /a TESTS_FAILED+=1
    type login_response.tmp 2>nul
)
del login_response.tmp login_code.tmp >nul 2>&1

REM Test 6: Authenticated User Endpoint
if not "!AUTH_TOKEN!"=="" (
    echo [INFO] Testing authenticated user endpoint...
    curl -s -w "%%{http_code}" -H "Authorization: Bearer !AUTH_TOKEN!" -H "Accept: application/json" "%BASE_URL%/user" -o user_response.tmp >user_code.tmp 2>nul
    set /p HTTP_CODE=<user_code.tmp
    if "!HTTP_CODE!"=="200" (
        echo [PASS] Authenticated user endpoint working
        set /a TESTS_PASSED+=1
        
        findstr "email" user_response.tmp >nul 2>&1
        if !errorlevel! equ 0 (
            echo [PASS] User data contains email field
            set /a TESTS_PASSED+=1
        ) else (
            echo [WARN] User data missing expected email field
        )
    ) else (
        echo [FAIL] Authenticated user endpoint failed with status: !HTTP_CODE!
        set /a TESTS_FAILED+=1
        type user_response.tmp 2>nul
    )
    del user_response.tmp user_code.tmp >nul 2>&1
) else (
    echo [FAIL] No authentication token available for testing
    set /a TESTS_FAILED+=1
)

REM Test 7: Unauthorized Access
echo [INFO] Testing unauthorized access handling...
curl -s -w "%%{http_code}" -H "Accept: application/json" "%BASE_URL%/user" >unauth_code.tmp 2>nul
set /p HTTP_CODE=<unauth_code.tmp
if "!HTTP_CODE!"=="401" (
    echo [PASS] Unauthorized access properly rejected
    set /a TESTS_PASSED+=1
) else (
    echo [FAIL] Unauthorized access not properly handled ^(expected 401, got !HTTP_CODE!^)
    set /a TESTS_FAILED+=1
)
del unauth_code.tmp >nul 2>&1

REM Test 8: Invalid Login
echo [INFO] Testing invalid login handling...
curl -s -w "%%{http_code}" -X POST -H "Content-Type: application/json" -H "Accept: application/json" -d "{\"email\": \"nonexistent@example.com\", \"password\": \"wrongpassword\"}" "%BASE_URL%/login" >invalid_code.tmp 2>nul
set /p HTTP_CODE=<invalid_code.tmp
if "!HTTP_CODE!"=="401" (
    echo [PASS] Invalid login properly rejected
    set /a TESTS_PASSED+=1
) else if "!HTTP_CODE!"=="422" (
    echo [PASS] Invalid login properly rejected ^(validation error^)
    set /a TESTS_PASSED+=1
) else (
    echo [FAIL] Invalid login not properly handled ^(expected 401/422, got !HTTP_CODE!^)
    set /a TESTS_FAILED+=1
)
del invalid_code.tmp >nul 2>&1

REM Test 9: Protected Resources
if not "!AUTH_TOKEN!"=="" (
    echo [INFO] Testing protected resource access...
    curl -s -w "%%{http_code}" -H "Authorization: Bearer !AUTH_TOKEN!" -H "Accept: application/json" "%BASE_URL%/photobooth/sessions" >protected_code.tmp 2>nul
    set /p HTTP_CODE=<protected_code.tmp
    if "!HTTP_CODE!"=="200" (
        echo [PASS] Protected endpoint responding appropriately ^(status: !HTTP_CODE!^)
        set /a TESTS_PASSED+=1
    ) else if "!HTTP_CODE!"=="403" (
        echo [PASS] Protected endpoint responding appropriately ^(status: !HTTP_CODE!^)
        set /a TESTS_PASSED+=1
    ) else (
        echo [FAIL] Protected endpoint unexpected response ^(status: !HTTP_CODE!^)
        set /a TESTS_FAILED+=1
    )
    del protected_code.tmp >nul 2>&1
) else (
    echo [WARN] No authentication token available for protected resource testing
)

REM Test 10: User Logout
if not "!AUTH_TOKEN!"=="" (
    echo [INFO] Testing user logout...
    curl -s -w "%%{http_code}" -X POST -H "Authorization: Bearer !AUTH_TOKEN!" -H "Accept: application/json" "%BASE_URL%/logout" >logout_code.tmp 2>nul
    set /p HTTP_CODE=<logout_code.tmp
    if "!HTTP_CODE!"=="200" (
        echo [PASS] User logout successful
        set /a TESTS_PASSED+=1
        set AUTH_TOKEN=
    ) else (
        echo [FAIL] User logout failed with status: !HTTP_CODE!
        set /a TESTS_FAILED+=1
    )
    del logout_code.tmp >nul 2>&1
) else (
    echo [WARN] No authentication token available for logout testing
)

REM Results Summary
echo.
echo ==========================================
echo Test Results Summary
echo ==========================================
echo Tests Passed: %TESTS_PASSED%
echo Tests Failed: %TESTS_FAILED%

if %TESTS_FAILED% equ 0 (
    echo.
    echo All tests passed! API connectivity verified.
    exit /b 0
) else (
    echo.
    echo Some tests failed. Please review the output above.
    exit /b 1
)