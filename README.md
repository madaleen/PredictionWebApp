# Forecast — Unified Prediction Markets Platform

A full-stack, real-time prediction market engine. Speculate on everything from global finance to hyper-local events with instant settlement and automated bot support.

![Forecast Dashboard Mockup](./assets/demo.png)

## 🚀 Key Features

- **Dynamic Market Discovery**: Real-time dashboard with search, category filtering, and advanced sorting (Volume, Participants, Ending Soon).
- **Proportional Payout Engine**: Fair, stake-based distribution of the entire betting pool to winners.
- **Unified Auth & Bot Support**: Seamless JWT-based user sessions + High-performance API Key authentication for programmatic trading.
- **High-Performance Architecture**: Scalable Bun backend with Server-Sent Events (SSE) for sub-second updates without page refreshes.
- **Executive Admin Controls**: Dedicated tools for market resolution, audits, and refunds.
- **SHA-256 Security**: Advanced API key security with fast, non-reversible hashed lookups (sub-millisecond auth latency).

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TanStack Router, Tailwind CSS 4, shadcn/ui |
| **Backend** | Bun Runtime, Elysia Framework, Drizzle ORM |
| **Database** | SQLite (optimized local + Docker persistence) |
| **Realtime** | Server-Sent Events (SSE) |
| **Security** | SHA-256 (API Keys), Bcrypt (Passwords) |

---

## ⚡ Quick Start

### Option A: Via Docker Compose (Recommended)
```bash
docker compose up --build
```
- **Web App**: `http://localhost:3001`
- **API Root**: `http://localhost:3000` (Now using clean root routes)

### Option B: Local Development
1. **Server Setup**:
   ```bash
   cd server
   bun install
   bun run db:reset  # Initialize & Seed database (Clean SHA-256 state)
   bun run dev       # Starts on Port 3000
   ```
2. **Client Setup**:
   ```bash
   cd client
   bun install
   bun run dev       # Starts on Port 3001
   ```

---

## 📦 Repository Structure

- `client/` - React 19 frontend application.
- `server/` - Bun + Elysia REST API and real-time engine.
- `API.md` - Technical specification for bot developers & programmatic access.
- `CHALLENGE.md` - Original internship challenge brief.
- `MIGRATION.md` - Documentation on the recent security & architecture refactor.

---

## 🤖 API & Bot Usage

Forecast is built for both humans and machines. Users can generate an **API Key** from their profile settings (`/profile`) to:
- Programmatically create new markets.
- Place high-frequency bets using a flat, optimized REST structure.
- Access live market liquidity and odds in real-time.

> [!TIP]
> All programmatic keys now follow the `mk_` prefix format and are hashed via SHA-256 for maximum security and performance.

See [API.md](./API.md) for the full technical specification.

---

## 🧪 Testing

```bash
cd client && bun test       # Component & Logic tests
cd client && bun run e2e    # Full end-to-end flows (Playwright)
```

## 🛡️ Security Architecture

Our API authentication uses a **double-layer validation system**:
1. **Hashing**: API keys are generated as 256-bit cryptographically secure strings (`mk_...`) and stored in the database as SHA-256 hex digests.
2. **Regex Parsing**: Middleware uses optimized regex (`/^[Bb]earer\s+(.+)$/`) to handle token extraction, ensuring high compatibility across PowerShell, Curl, and Postman.
3. **Lookup Performance**: By using non-iterative SHA-256, we maintain **O(1) authentication latency**, critical for high-frequency trading bots.
