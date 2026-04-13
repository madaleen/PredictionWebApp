$API = "http://localhost:4000"
$ErrorActionPreference = "Stop"

# ==========================================
# INPUT
# ==========================================
$KEY = Read-Host "Enter API KEY"

$ADMIN_EMAIL = Read-Host "Admin email (default admin@vertigo.local)"
if (-not $ADMIN_EMAIL) { $ADMIN_EMAIL = "admin@vertigo.local" }

$ADMIN_PASSWORD = Read-Host "Admin password (default password123)"
if (-not $ADMIN_PASSWORD) { $ADMIN_PASSWORD = "password123" }

function Invoke-Api {
  param (
    [string]$Method,
    [string]$Uri,
    [hashtable]$Headers = @{},
    $Body = $null
  )

  try {
    if ($null -ne $Body) {
      return Invoke-RestMethod -Method $Method -Uri $Uri -Headers $Headers -Body ($Body | ConvertTo-Json -Depth 10)
    } else {
      return Invoke-RestMethod -Method $Method -Uri $Uri -Headers $Headers
    }
  } catch {
    Write-Host "API ERROR: $Uri" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
  }
}

# ==========================================
# LOGIN
# ==========================================
Write-Host "Logging in..." -ForegroundColor Cyan

$login = Invoke-Api -Method POST -Uri "$API/api/auth/login" -Body @{
  email = $ADMIN_EMAIL
  password = $ADMIN_PASSWORD
} -Headers @{"Content-Type"="application/json"}

$TOKEN = $login.token
if (-not $TOKEN) { throw "Login failed: no token returned" }

Write-Host "Logged in successfully" -ForegroundColor Green

# ==========================================
# CREATE MARKET
# ==========================================
Write-Host "Creating market..." -ForegroundColor Cyan

$market = Invoke-Api -Method POST -Uri "$API/api/markets" -Headers @{
  "Content-Type" = "application/json"
  "X-API-Key" = $KEY
} -Body @{
  title = "E2E Test Market"
  outcomes = @("Yes","No")
  expiresAt = "2026-05-01"
}

if (-not $market.outcomes -or $market.outcomes.Count -eq 0) {
  throw "Market creation failed: no outcomes returned"
}

$MARKET_ID = $market.id
$OUTCOME_ID = $market.outcomes[0].id

Write-Host "Market ID: $MARKET_ID" -ForegroundColor Green

# ==========================================
# PLACE BET
# ==========================================
Write-Host "Placing bet..." -ForegroundColor Cyan

Invoke-Api -Method POST -Uri "$API/api/markets/$MARKET_ID/bets" -Headers @{
  "Content-Type"="application/json"
  "X-API-Key"=$KEY
} -Body @{
  outcomeId = $OUTCOME_ID
  amount = 10
}

# ==========================================
# RESOLVE MARKET
# ==========================================
Write-Host "Resolving market..." -ForegroundColor Yellow

Invoke-Api -Method POST -Uri "$API/api/markets/$MARKET_ID/resolve" -Headers @{
  "Content-Type"="application/json"
  "Authorization"="Bearer $TOKEN"
} -Body @{
  outcomeId = $OUTCOME_ID
}

# ==========================================
# ARCHIVE MARKET
# ==========================================
Write-Host "Archiving market..." -ForegroundColor Yellow

Invoke-Api -Method POST -Uri "$API/api/markets/$MARKET_ID/archive" -Headers @{
  "Authorization"="Bearer $TOKEN"
}

# ==========================================
# PROFILE
# ==========================================
Write-Host "Fetching profile..." -ForegroundColor Cyan

Invoke-Api -Method GET -Uri "$API/api/users/profile" -Headers @{
  "Authorization"="Bearer $TOKEN"
}

Write-Host "ALL TESTS COMPLETED" -ForegroundColor Green