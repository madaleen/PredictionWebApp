# Forecast Frontend UI (React + TanStack Router)

Prediction Market web application built with **React 19**, **TanStack Router**, and **Tailwind CSS 4**. Designed for a premium, real-time experience inspired by modern financial dashboards.

## ✨ Key Features

- **File-Based Routing**: Fast, type-safe navigation powered by TanStack Router (`src/routes`).
- **Real-Time Dashboards**: Sub-second UI updates for market odds and bets via Server-Sent Events (SSE).
- **Pro Trading Interface**: Programmatic access support with an integrated API Key management system in the user profile.
- **Paginated Insights**: High-performance pagination for markets and leaderboards to handle large data sets gracefully.
- **Premium UX/UI**: Mobile-first, responsive design using Tailwind CSS 4, shadcn/ui, and interactive Recharts visualizations.

---

## 🛠️ Stack Components

| Layer       | Technology                                      |
| ----------- | ----------------------------------------------- |
| **Core**    | React 19 (Hooks/Context)                        |
| **Routing** | TanStack Router (File-based)                    |
| **Styling** | Tailwind CSS 4, shadcn/ui, Radix Primitives     |
| **State**   | TanStack Query, AuthContext, ThemeContext       |
| **Testing** | Vitest, React Testing Library, Playwright (E2E) |

---

## ⚡ Setup & Dev

### Prerequisites

- [Bun](https://bun.sh) (v1.3+ recommended)

### Installation

```bash
bun install
```

### Dev Server

```bash
bun run dev
```

Default app URL: `http://localhost:3001` (Note: Modern backend runs on **Port 3000**).

### Scripts

| Command            | Result                              |
| ------------------ | ----------------------------------- |
| `bun run build`    | Compile for production              |
| `bun run lint`     | ESLint static analysis              |
| `bun run format`   | Code formatting                     |
| `bun test`         | Unit and integration tests (Vitest) |
| `bun run test:e2e` | Browser automation (Playwright)     |

---

## 📂 Project Structure

- `src/routes/` - All pages including dynamic market details (`$id.tsx`) and the paginated leaderboard.
- `src/components/` - Reusable UI elements (`ui/`) and feature-specific components like `MarketList`.
- `src/lib/api.ts` - Centralized API client using Fetch API and environment-aware base URLs.
- `src/lib/auth-context.tsx` - Robust JWT session management and user state.

---

## 🧪 Testing Coverage

### Unit & Integration (Vitest)

```bash
bun test
```

Tests component rendering, form validation, and complex PnL calculation logic.


### End-to-End (Playwright)

```bash
bun run test:e2e
```

_Note: Ensure both server (Port 3000) and client (Port 3001) are running before starting E2E tests._

---

## 🖼️ How it looks and feels

![Demo Picture](./demo_picture.png)

> Imagine demo pentru aplicație.

Adaugă aici o scurtă descriere a imaginii dacă vrei.
