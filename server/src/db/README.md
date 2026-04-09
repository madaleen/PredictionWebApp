# Database Architecture (SQLite + Drizzle)

This document provides a technical overview of the persistence layer for the Prediction Market application. We use **SQLite** for lightness and **Drizzle ORM** for type-safe schema management and migrations.

## Schema Visualization

```mermaid
erDiagram
    USERS ||--o{ MARKETS : "creates"
    USERS ||--o{ BETS : "places"
    MARKETS ||--o{ MARKET_OUTCOMES : "has"
    MARKETS ||--o{ BETS : "contains"
    MARKET_OUTCOMES ||--o{ BETS : "receives"
    MARKETS |o--|| MARKET_OUTCOMES : "resolved to"
    AUDIT_LOGS }o--|| USERS : "logged by"
```

## Core Entities

### `users`
The root of the identity system.
- **Identity**: `username` (unique), `email` (unique), `passwordHash`.
- **Financials**: `balance` (initial 1000) and `role` (user/admin).
- **Integrations**: `apiKey` for bot access.
- **Profile**: `avatarUrl` (base64 or link), `bio`.

### `markets`
The central prediction entity.
- **Metadata**: `title`, `description`, `category`.
- **Resolution**: `status` (active/resolved), `resolvedOutcomeId`, `resolvedAt`.
- **Timing**: `expiresAt` (closing time).
- **Asset**: `assetSymbol` for live price tracking integration.

### `market_outcomes`
The possible results for a market.
- **Title**: e.g., "Yes", "No", "Over 50%".
- **Ordering**: `position` for consistent frontend rendering.

### `bets`
The ledger for all user predictions.
- **Links**: Connects a `user` to a specific `outcome` in a `market`.
- **Amount**: The stake amount (deducted from user balance immediately).
- **Traceability**: Timestamped for real-time feed sorting.

### `audit_logs`
Low-level transaction and action logs for security and tracking.
- **Internal**: Tracks market creation, bet placement, and admin resolutions.

---

## Data Flow & Payout Logic

1. **Bet Placement**: 
   - Deducts `$amount` from `users.balance` atomically via SQL.
   - Creates a new `bets` record.
2. **Market Resolution**:
   - Updates `markets.status` to `resolved`.
   - Identifies all `bets` matching the `resolvedOutcomeId`.
   - Distributes the **total market pool** (sum of all bets) to winners **proportionally** based on their stake.
3. **Market Archiving**:
   - Refunds 100% of the stake back to all participants.

---

## Developer Commands

Run these from the `server` directory:

| Action | Command |
|---|---|
| Generate Migrations | `bun run db:generate` |
| Apply Migrations | `bun run db:migrate` |
| Seed Demo Data | `bun run db:seed` |
| Reset & Seed | `bun run db:reset` |
| Full Cleanup | `bun run db:delete` |

## Technical Implementation

- **Location**: `server/database.sqlite` (configurable via `.env`).
- **ORM Config**: `drizzle.config.ts`.
- **Schema Def**: `src/db/schema.ts`.
- **Relations**: Comprehensive bidirectional relations defined using Drizzle `relations`.
- **Persistence**: Optimized for local development and simple Docker volume mounts (`server_data`).
