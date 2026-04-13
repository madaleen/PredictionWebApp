#!/bin/bash
set -euo pipefail

API="http://localhost:4000"

# ==========================================
# INPUT
# ==========================================
read -p "Enter API KEY: " KEY

read -p "Admin email (default admin@vertigo.local): " ADMIN_EMAIL
ADMIN_EMAIL=${ADMIN_EMAIL:-admin@vertigo.local}

read -s -p "Admin password (default password123): " ADMIN_PASSWORD
echo
ADMIN_PASSWORD=${ADMIN_PASSWORD:-password123}

api_call () {
  local method=$1
  local url=$2
  local data=${3:-}
  local headers=${4:-}

  if [ -n "$data" ]; then
    curl -sS -X "$method" "$url" \
      -H "Content-Type: application/json" \
      $headers \
      -d "$data"
  else
    curl -sS -X "$method" "$url" \
      $headers
  fi
}

echo "Logging in..."

LOGIN=$(api_call POST "$API/api/auth/login" \
  "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")

TOKEN=$(echo "$LOGIN" | jq -r '.token')

if [ -z "$TOKEN" ] || [ "$TOKEN" = "null" ]; then
  echo "LOGIN FAILED"
  exit 1
fi

echo "Logged in successfully"

# ==========================================
# CREATE MARKET
# ==========================================
echo "Creating market..."

MARKET=$(api_call POST "$API/api/markets" \
  '{"title":"E2E Test Market","outcomes":["Yes","No"],"expiresAt":"2026-05-01"}' \
  "-H 'X-API-Key: $KEY'")

MARKET_ID=$(echo "$MARKET" | jq -r '.id')
OUTCOME_ID=$(echo "$MARKET" | jq -r '.outcomes[0].id')

if [ -z "$MARKET_ID" ] || [ "$MARKET_ID" = "null" ]; then
  echo "FAILED TO CREATE MARKET"
  exit 1
fi

echo "Market ID: $MARKET_ID"

# ==========================================
# PLACE BET
# ==========================================
echo "Placing bet..."

api_call POST "$API/api/markets/$MARKET_ID/bets" \
  "{\"outcomeId\":$OUTCOME_ID,\"amount\":10}" \
  "-H 'X-API-Key: $KEY'"

# ==========================================
# RESOLVE MARKET
# ==========================================
echo "Resolving market..."

api_call POST "$API/api/markets/$MARKET_ID/resolve" \
  "{\"outcomeId\":$OUTCOME_ID}" \
  "-H \"Authorization: Bearer $TOKEN\""

# ==========================================
# ARCHIVE MARKET
# ==========================================
echo "Archiving market..."

api_call POST "$API/api/markets/$MARKET_ID/archive" \
  "" \
  "-H \"Authorization: Bearer $TOKEN\""

# ==========================================
# PROFILE
# ==========================================
echo "Fetching profile..."

api_call GET "$API/api/users/profile" "" \
  "-H \"Authorization: Bearer $TOKEN\""

echo "ALL TESTS COMPLETED"