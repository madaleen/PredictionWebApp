# Validare: minim 2, maxim 3 outcome-uri
OUTCOMES_COUNT=$(echo "$OUTCOME_ARRAY" | wc -w)
if [ $OUTCOMES_COUNT -lt 2 ] || [ $OUTCOMES_COUNT -gt 3 ]; then
  echo "You must provide between 2 and 3 outcomes (comma separated)."
  exit 1
fi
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

# Permite introducerea titlului și outcome-urilor de la tastatură
read -p "Market title (default: E2E Test Market $(date +%Y%m%d%H%M%S)): " TITLE
if [ -z "$TITLE" ]; then
  TITLE="E2E Test Market $(date +%Y%m%d%H%M%S)"
fi

read -p "Outcomes (comma separated, default: Yes,No): " OUTCOMES_INPUT
if [ -z "$OUTCOMES_INPUT" ]; then
  OUTCOMES_INPUT="Yes,No"
fi
# Transformă outcome-urile într-un array JSON
IFS=',' read -ra OUTCOME_ARRAY <<< "$OUTCOMES_INPUT"
OUTCOMES_JSON="["
for i in "${!OUTCOME_ARRAY[@]}"; do
  OUTCOME_TRIMMED=$(echo "${OUTCOME_ARRAY[$i]}" | xargs)
  OUTCOMES_JSON="$OUTCOMES_JSON\"$OUTCOME_TRIMMED\""
  if [ $i -lt $((${#OUTCOME_ARRAY[@]}-1)) ]; then
    OUTCOMES_JSON="$OUTCOMES_JSON,"
  fi
done
OUTCOMES_JSON="$OUTCOMES_JSON]"

echo "Creating market: $TITLE with outcomes: $OUTCOMES_JSON"

MARKET=$(api_call POST "$API/api/markets" \
  "{\"title\":\"$TITLE\",\"outcomes\":$OUTCOMES_JSON,\"expiresAt\":\"2026-05-01\"}" \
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