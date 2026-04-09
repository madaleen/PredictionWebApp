# Forecast API Engine (Bun + Elysia + SQLite)

This is the high-performance backend serving the Forecast prediction market. Built with **Bun** for maximum throughput and **Elysia** for type-safe routing.

## 🚀 Architectural Highlights

- **Real-Time Data Streams**: Leverages Server-Sent Events (SSE) to broadcast bet placements, market updates, and resolutions instantly to all connected clients.
- **Drizzle Typed Persistence**: Full type-safety from database schema to API response via Drizzle ORM and SQLite.
- **Fast Hashed Auth**: Implements SHA-256 hashed API key lookups, ensuring O(1) performance and sub-millisecond authentication overhead.
- **Atomic Transactions**: Payout distributions and balance deductions are wrapped in SQL transactions to ensure data integrity.
- **Clean REST Interface**: Optimized for bots with a flattened route structure on port 3000.

---

## 🛠️ Setup & Dev

### Prerequisites
- [Bun](https://bun.sh) (v1.3+ recommended)

### Installation
```bash
bun install
cp .env.example .env
```

### Commands
| Command | Result |
|---|---|
| `bun run dev` | Start server with hot-reload (`http://localhost:3000`) |
| `bun run lint` | Static analysis check |
| `bun run format` | Code formatting |
| `bun test` | Run internal logic tests |

---

## 📊 Database Management

Forecast manages migrations and data state using Drizzle scripts defined in `package.json`.

- **Initialize**: `bun run db:generate` followed by `bun run db:migrate`.
- **Demo State**: `bun run db:seed` to populate users and active markets.
- **Factory Reset**: `bun run db:reset` clears all data and refreshes the seed (Clean SHA-256 state).

*See [src/db/README.md](src/db/README.md) for full schema details and Entity Relationship Diagrams (ERD).*

---

## 🔌 API Reference (Clean REST)

We provide a flattened, high-performance API at the root level for bot accessibility:

### Public & Market Data
- `GET /markets` - List active/resolved markets (paginated).
- `GET /markets/:id` - Detailed market stats and odds.
- `GET /leaderboard` - High-score winnings rankings.

### Trading (Auth Required)
- `POST /bets` - Place a bet on a market (Supports flat JSON: `market_id`, `outcome_id`, `amount`).
- `GET /bets/me` - Personal betting history and realized PnL.

### Internal Engine (Legacy Support)
- `GET /api/markets` - Legacy prefixed routes for web client compatibility.

---

## 🧪 Real-Time Integration (SSE)

Clients can subscribe to `GET /realtime/events`. The server broadcasts:
- `market_updated` - Odds or status changes.
- `bet_placed` - New liquidity added to a market.
- `market_resolved` - Settlement confirmation.
