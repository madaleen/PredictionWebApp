# Forecast REST API Specification

Welcome to the Forecast Prediction Market API. This interface is optimized for high-frequency trading bots and programmatic market management.

**Base URL**: `http://localhost:3000`

---

## 🛡️ Authentication

All programmatic operations require an API Key. 
1. Navigate to the **Profile** page in the web UI.
2. Click **Initialize Link** or **Generate API Key**. 
3. Your key will follow the `mk_` prefix format (e.g., `mk_7d590699...`).

### The Protocol
Pass the key in the `Authorization` header as a Bearer token. 

```http
Authorization: Bearer mk_your_api_key_goes_here
```

> [!NOTE]
> Our middleware is case-insensitive and uses robust regex-based parsing (`/^[Bb]earer\s+(.+)$/`). You can also use the `X-API-Key` header if preferred.

---

## 1. List Markets
`GET /markets`

Returns a paginated list of available prediction markets.

### Query Parameters
| Parameter | Type | Description |
| :--- | :--- | :--- |
| `page` | number | Page number (default: 1) |
| `limit` | number | Items per page (default: 20) |
| `status` | string | `active`, `resolved`, or `all` |
| `sort_by` | string | `createdAt`, `totalMarketBets`, `participantCount` |
| `order` | string | `asc` or `desc` |

### Request Example
```bash
curl "http://localhost:3000/markets?status=active&sort_by=totalMarketBets&order=desc"
```

### Response Schema
```json
{
  "markets": [
    {
      "id": 101,
      "title": "Will Bitcoin reach $100k in 2026?",
      "status": "active",
      "total_market_bets": 5420.50,
      "outcomes": [
        { "id": 1, "title": "Yes", "odds": 65.2 },
        { "id": 2, "title": "No", "odds": 34.8 }
      ]
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "has_more": true
  }
}
```

---

## 2. Get Market Details
`GET /markets/:id`

### Request Example
```bash
curl http://localhost:3000/markets/101
```

### Response Schema
```json
{
  "id": 101,
  "title": "Will Bitcoin reach $100k in 2026?",
  "description": "Settles based on Binance BTC/USDT price...",
  "status": "active",
  "total_market_bets": 5420.50,
  "participant_count": 124,
  "outcomes": [
    { "id": 1, "title": "Yes", "odds": 65.2 },
    { "id": 2, "title": "No", "odds": 34.8 }
  ]
}
```

---

## 3. Create Market
`POST /markets`

Requires Auth.

### Request Body
```json
{
  "title": "Future of Mars Landing",
  "description": "Will SpaceX land humans on Mars before 2030?",
  "outcomes": ["Yes", "No"],
  "category": "Science"
}
```

### Request Example
```bash
curl -X POST http://localhost:3000/markets \
  -H "Authorization: Bearer mk_7d590699..." \
  -H "Content-Type: application/json" \
  -d '{"title": "Mars", "outcomes": ["Yes", "No"]}'
```

---

## 4. Place Bet
`POST /bets`

Stake balance on an outcome. Requires Auth.

### Request Body
```json
{
  "market_id": 101,
  "outcome_id": 1,
  "amount": 50.0
}
```

### Request Example
```bash
curl -X POST http://localhost:3000/bets \
  -H "Authorization: Bearer mk_7d590699..." \
  -H "Content-Type: application/json" \
  -d '{"market_id": 101, "outcome_id": 1, "amount": 50}'
```

---

## 5. My History (Portfolio)
`GET /bets/me`

Requires Auth.

### Request Example
```bash
curl -H "Authorization: Bearer mk_7d590699..." "http://localhost:3000/bets/me"
```

### Response Schema
```json
{
  "bets": [
    {
      "bet_id": 5021,
      "market_title": "Bitcoin $100k",
      "outcome_title": "Yes",
      "amount": 50,
      "status": "won",
      "realized_pnl": 35.50,
      "created_at": "2026-10-12T08:30:00Z"
    }
  ],
  "pagination": { "page": 1, "total": 12, "has_more": false }
}
```

---

## 6. Leaderboard
`GET /leaderboard`

### Request Example
```bash
curl "http://localhost:3000/leaderboard?page=1"
```

---

## 🧪 Technical Notes

- **O(1) Authentication**: We use **SHA-256 hashing** for API key storage. Verification is non-iterative and extremely fast (~0.2ms overhead).
- **Snake Case**: All API responses use `snake_case` keys for consistency with standard REST conventions.
- **Port 3000**: The API now operates on a clean root level on port 3000, separating bot traffic from the web client (Port 3001).
