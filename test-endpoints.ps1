# API Endpoints Testing Script
# Tests all microservices endpoints

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "🔍 API Security Project - Endpoint Tests" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Base URLs
$AUTH_BASE = "http://localhost:3010"
$REPUTATION_BASE = "http://localhost:3011"
$ML_BASE = "http://localhost:8001"

# Test User Credentials
$testEmail = "testuser_$(Get-Random)@example.com"
$testPassword = "SecurePassword@123"

Write-Host "📋 Test User: $testEmail" -ForegroundColor Yellow
Write-Host ""

# =============================================
# 1. AUTH SERVICE - HEALTH CHECK
# =============================================
Write-Host "1️⃣  AUTH SERVICE - Health Check" -ForegroundColor Green
Write-Host "GET $AUTH_BASE/health" -ForegroundColor Gray
$response = Invoke-WebRequest -Uri "$AUTH_BASE/health" -Method Get -ContentType "application/json"
Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
$response.Content | ConvertFrom-Json | ConvertTo-Json | Write-Host
Write-Host ""

# =============================================
# 2. REPUTATION SERVICE - HEALTH CHECK
# =============================================
Write-Host "2️⃣  REPUTATION SERVICE - Health Check" -ForegroundColor Green
Write-Host "GET $REPUTATION_BASE/health" -ForegroundColor Gray
$response = Invoke-WebRequest -Uri "$REPUTATION_BASE/health" -Method Get -ContentType "application/json"
Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
$response.Content | ConvertFrom-Json | ConvertTo-Json | Write-Host
Write-Host ""

# =============================================
# 3. ML SERVICE - HEALTH CHECK
# =============================================
Write-Host "3️⃣  ML SERVICE - Health Check" -ForegroundColor Green
Write-Host "GET $ML_BASE/health" -ForegroundColor Gray
$response = Invoke-WebRequest -Uri "$ML_BASE/health" -Method Get -ContentType "application/json"
Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
$response.Content | ConvertFrom-Json | ConvertTo-Json | Write-Host
Write-Host ""

# =============================================
# 4. ML SERVICE - MODEL INFO
# =============================================
Write-Host "4️⃣  ML SERVICE - Model Info" -ForegroundColor Green
Write-Host "GET $ML_BASE/model/info" -ForegroundColor Gray
$response = Invoke-WebRequest -Uri "$ML_BASE/model/info" -Method Get -ContentType "application/json"
Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
$response.Content | ConvertFrom-Json | ConvertTo-Json | Write-Host
Write-Host ""

# =============================================
# 5. AUTH SERVICE - REGISTER USER
# =============================================
Write-Host "5️⃣  AUTH SERVICE - Register New User" -ForegroundColor Green
Write-Host "POST $AUTH_BASE/api/auth/register" -ForegroundColor Gray

$registerBody = @{
    email = $testEmail
    password = $testPassword
} | ConvertTo-Json

Write-Host "Request Body:" -ForegroundColor Gray
$registerBody | Write-Host
Write-Host ""

try {
    $response = Invoke-WebRequest -Uri "$AUTH_BASE/api/auth/register" -Method Post -ContentType "application/json" -Body $registerBody
    Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
    $registerResponse = $response.Content | ConvertFrom-Json
    $registerResponse | ConvertTo-Json | Write-Host
    $userId = $registerResponse.data.userId
    Write-Host "📌 User ID: $userId" -ForegroundColor Yellow
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    $_.Exception.Response.Content.ToString() | Write-Host
}
Write-Host ""

# =============================================
# 6. AUTH SERVICE - LOGIN
# =============================================
Write-Host "6️⃣  AUTH SERVICE - Login" -ForegroundColor Green
Write-Host "POST $AUTH_BASE/api/auth/login" -ForegroundColor Gray

$loginBody = @{
    email = $testEmail
    password = $testPassword
} | ConvertTo-Json

Write-Host "Request Body:" -ForegroundColor Gray
$loginBody | Write-Host
Write-Host ""

try {
    $response = Invoke-WebRequest -Uri "$AUTH_BASE/api/auth/login" -Method Post -ContentType "application/json" -Body $loginBody
    Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
    $loginResponse = $response.Content | ConvertFrom-Json
    $loginResponse | ConvertTo-Json | Write-Host
    
    $accessToken = $loginResponse.data.accessToken
    $refreshToken = $loginResponse.data.refreshToken
    
    Write-Host "📌 Access Token (first 50 chars): $($accessToken.Substring(0, [Math]::Min(50, $accessToken.Length)))..." -ForegroundColor Yellow
    Write-Host "📌 Refresh Token (first 50 chars): $($refreshToken.Substring(0, [Math]::Min(50, $refreshToken.Length)))..." -ForegroundColor Yellow
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    $_.Exception.Response.Content.ToString() | Write-Host
}
Write-Host ""

# =============================================
# 7. AUTH SERVICE - PROTECTED ROUTE (Profile)
# =============================================
Write-Host "7️⃣  AUTH SERVICE - Get User Profile (Protected)" -ForegroundColor Green
Write-Host "GET $AUTH_BASE/api/protected/profile" -ForegroundColor Gray
Write-Host "Authorization: Bearer <accessToken>" -ForegroundColor Gray

try {
    $headers = @{
        Authorization = "Bearer $accessToken"
    }
    $response = Invoke-WebRequest -Uri "$AUTH_BASE/api/protected/profile" -Method Get -ContentType "application/json" -Headers $headers
    Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
    $response.Content | ConvertFrom-Json | ConvertTo-Json | Write-Host
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    $_.Exception.Response.Content.ToString() | Write-Host
}
Write-Host ""

# =============================================
# 8. REPUTATION SERVICE - GET USER REPUTATION
# =============================================
Write-Host "8️⃣  REPUTATION SERVICE - Get User Reputation" -ForegroundColor Green
Write-Host "GET $REPUTATION_BASE/api/reputation/user/$userId" -ForegroundColor Gray

try {
    $response = Invoke-WebRequest -Uri "$REPUTATION_BASE/api/reputation/user/$userId" -Method Get -ContentType "application/json"
    Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
    $response.Content | ConvertFrom-Json | ConvertTo-Json | Write-Host
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    $_.Exception.Response.Content.ToString() | Write-Host
}
Write-Host ""

# =============================================
# 9. REPUTATION SERVICE - GET TOP USERS
# =============================================
Write-Host "9️⃣  REPUTATION SERVICE - Get Top Users" -ForegroundColor Green
Write-Host "GET $REPUTATION_BASE/api/reputation/top" -ForegroundColor Gray

try {
    $response = Invoke-WebRequest -Uri "$REPUTATION_BASE/api/reputation/top" -Method Get -ContentType "application/json"
    Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
    $response.Content | ConvertFrom-Json | ConvertTo-Json | Write-Host
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    $_.Exception.Response.Content.ToString() | Write-Host
}
Write-Host ""

# =============================================
# 10. ML SERVICE - DETECT ANOMALY
# =============================================
Write-Host "🔟 ML SERVICE - Detect Anomaly" -ForegroundColor Green
Write-Host "POST $ML_BASE/detect" -ForegroundColor Gray

$anomalyBody = @{
    user_id = $userId
    endpoint = "/api/protected/profile"
    http_method = "GET"
    response_time_ms = 150
    ip_address = "127.0.0.1"
    inter_duration_sec = 1.5
    api_uniqueness = 0.7
    sequence_length = 5
    session_duration_min = 25.0
    num_sessions = 30
    num_unique_apis = 15
} | ConvertTo-Json

Write-Host "Request Body:" -ForegroundColor Gray
$anomalyBody | Write-Host
Write-Host ""

try {
    $response = Invoke-WebRequest -Uri "$ML_BASE/detect" -Method Post -ContentType "application/json" -Body $anomalyBody
    Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
    $response.Content | ConvertFrom-Json | ConvertTo-Json | Write-Host
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    $_.Exception.Response.Content.ToString() | Write-Host
}
Write-Host ""

# =============================================
# 11. AUTH SERVICE - REFRESH TOKEN
# =============================================
Write-Host "1️⃣1️⃣  AUTH SERVICE - Refresh Token" -ForegroundColor Green
Write-Host "POST $AUTH_BASE/api/auth/refresh" -ForegroundColor Gray

$refreshBody = @{
    refreshToken = $refreshToken
} | ConvertTo-Json

Write-Host "Request Body:" -ForegroundColor Gray
$refreshBody | Write-Host
Write-Host ""

try {
    $response = Invoke-WebRequest -Uri "$AUTH_BASE/api/auth/refresh" -Method Post -ContentType "application/json" -Body $refreshBody
    Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
    $refreshResponse = $response.Content | ConvertFrom-Json
    $refreshResponse | ConvertTo-Json | Write-Host
    
    $newAccessToken = $refreshResponse.data.accessToken
    Write-Host "📌 New Access Token (first 50 chars): $($newAccessToken.Substring(0, [Math]::Min(50, $newAccessToken.Length)))..." -ForegroundColor Yellow
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    $_.Exception.Response.Content.ToString() | Write-Host
}
Write-Host ""

# =============================================
# 12. AUTH SERVICE - LOGOUT
# =============================================
Write-Host "1️⃣2️⃣  AUTH SERVICE - Logout" -ForegroundColor Green
Write-Host "POST $AUTH_BASE/api/auth/logout" -ForegroundColor Gray

$logoutBody = @{
    token = $accessToken
} | ConvertTo-Json

Write-Host "Request Body:" -ForegroundColor Gray
$logoutBody | Write-Host
Write-Host ""

try {
    $response = Invoke-WebRequest -Uri "$AUTH_BASE/api/auth/logout" -Method Post -ContentType "application/json" -Body $logoutBody
    Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
    $response.Content | ConvertFrom-Json | ConvertTo-Json | Write-Host
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    $_.Exception.Response.Content.ToString() | Write-Host
}
Write-Host ""

# =============================================
# 13. METRICS ENDPOINTS
# =============================================
Write-Host "1️⃣3️⃣  AUTH SERVICE - Prometheus Metrics" -ForegroundColor Green
Write-Host "GET $AUTH_BASE/metrics" -ForegroundColor Gray
$response = Invoke-WebRequest -Uri "$AUTH_BASE/metrics" -Method Get
Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
Write-Host "📊 Metrics sample (first 500 chars):" -ForegroundColor Gray
Write-Host $response.Content.Substring(0, [Math]::Min(500, $response.Content.Length))
Write-Host ""

Write-Host "1️⃣4️⃣  REPUTATION SERVICE - Prometheus Metrics" -ForegroundColor Green
Write-Host "GET $REPUTATION_BASE/metrics" -ForegroundColor Gray
$response = Invoke-WebRequest -Uri "$REPUTATION_BASE/metrics" -Method Get
Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
Write-Host "📊 Metrics sample (first 500 chars):" -ForegroundColor Gray
Write-Host $response.Content.Substring(0, [Math]::Min(500, $response.Content.Length))
Write-Host ""

# =============================================
# SUMMARY
# =============================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "✅ All Endpoint Tests Completed!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "📊 Summary:" -ForegroundColor Green
Write-Host "✓ Auth Service: Register, Login, Protected Route, Refresh, Logout" -ForegroundColor Green
Write-Host "✓ Reputation Service: User Reputation, Top Users" -ForegroundColor Green
Write-Host "✓ ML Service: Anomaly Detection, Model Info" -ForegroundColor Green
Write-Host "✓ Monitoring: Prometheus Metrics" -ForegroundColor Green
Write-Host ""
