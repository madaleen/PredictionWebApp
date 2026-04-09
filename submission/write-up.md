# Prediction Market Platform - Internship Challenge Submission

## Overview
This platform is a prediction market web application built using a modern **Bun/Elysia** backend with SQLite, and a **React 19 / Vite** frontend powered by **TanStack Router**. The application leverages real-time updates via **Server-Sent Events (SSE)** to provide an instant, fluid user experience similar to major modern financial platforms.

## Core Features Implemented
1. **Real-time Main Dashboard**: Instant updates of market odds and liquidity without page refresh. Modern pagination and filtering systems are fully integrated.
2. **Interactive Market Hub**: Users can open markets, review deep intelligence regarding expected outcomes, and securely cast bets against specific market resolutions.
3. **Comprehensive User Profiles**: Detailed tracking of active bets, resolved outcomes (with real-time PnL), and leaderboards to compare platform standings.
4. **Role-based Authentication & Admin Rights**: Admin capabilities to resolve specific market outcomes or archive/refund cancelled markets, alongside secure user JWT and API Key provisioning.
5. **Programmatic Trading API**: Secure API token generation allowing automated bots to seamlessly interact with platform endpoints without compromising UI session state.

## Design Choices

### Architecture
- **Monorepo Structure**: By keeping the client and server within a tight monorepo utilizing Bun workspaces, code sharing and dependency management were significantly smoothed out.
- **SQLite over Complex NoSQL/PostgreSQL**: For this specific use case, leveraging `bun:sqlite` provided the lowest latency and simplified local setup without necessitating external Docker containers, while maintaining ACID compliance for financial tracking.
- **Server-Sent Events (SSE)**: Instead of maintaining heavyweight WebSocket connections, SSE was selected for real-time market updates. It provides excellent one-way synchronization from server to client with minimal overhead, automatically reconnecting dropped clients.

### User Interface & Experience
- **"Grand Scale" Premium Aesthetics**: The goal was not just to build a functional app, but an engaging experience. A tailored deep-space dark mode, vibrant outcome accents (iOS blue, dynamic greens/reds for PnL), and glassmorphism elements were used to give the app a tangible, premium feel. 
- **Transitions and Flow**: Page transitions and element micro-interactions were rigorously guarded. Navigation features a subtle custom exit transition, ensuring the user feels a connected journey across the application rather than abrupt layout shifts.
- **Deep Linking / Context Preservation**: Actions like selecting an outcome on the main feed deeply link the user to the market page with the outcome automatically pre-selected, accompanied by smooth auto-scrolling to the prediction card.

## Challenges Faced
1. **Handling Server-Side Rendering (SSR) Hiccups**: Balancing dynamic UI state (like `window.scrollY` preservation or immediate CSS animations) with modern SSR compilation rules (TanStack Start) proved challenging. There were instances where client-only code initially leaked into Node context processes, throwing compilation or unhandled `HTTPError` exceptions. These were resolved by carefully isolating client effects and guarding `window` object calls.
2. **Real-Time State Synchronization**: Integrating real-time updates alongside Server-Sent Events meant carefully managing component-level state boundaries. To prevent race conditions, the UI listens primarily to the SSE stream and triggers debounced data reloads (180ms delay), rather than indiscriminately invalidating all state.
3. **Complex Type Safety**: Aligning the Drizzle ORM schemas with TanStack router URL search parameter validations required strict typing to prevent navigation failures when dealing with heavily nested data (like resolved market odds calculated server-side vs client-side).

---

## What Was Fixed (Pre-Submission Audit)

The following issues were identified and resolved during the final audit pass:

### 1. Hydration Mismatch (`suppressHydrationWarning`)
**Problem**: The inline `<script>` in `__root.tsx` applies a dark/light class to `<html>` before React hydrates, which is intentional but causes a React hydration warning because the server-rendered HTML has no class on `<html>`.  
**Fix**: Added `suppressHydrationWarning` to the `<html>` element. This is the official React pattern for server/client theme-script mismatches.

### 2. Optional Chaining Guards (White-Screen Prevention)
**Problem**: Two crash vectors were found:
- `profileUser.balance.toLocaleString()` — `balance` can arrive as `undefined` from the API response if the user shape is not perfectly aligned, causing a white screen.
- `u.username[0].toUpperCase()` in the leaderboard — crashes if `username` is an empty string.  
**Fix**: Added `Number(profileUser?.balance ?? 0)` and `u.username?.[0]?.toUpperCase() ?? "?"` guards respectively.

### 3. Missing `@keyframes page-leave-dissolve`
**Problem**: The CSS class `.page-leaving-dissolve` (used during Settings navigation) applied an animation named `page-leave-dissolve`, but **no keyframe with that name existed anywhere in the codebase**. The Settings page transition was silently failing non-stop.  
**Fix**: Added the `@keyframes page-leave-dissolve` definition with a subtle scale + blur dissolve that matches the project's motion language.

### 4. Haptic Feedback Scale Correction (`0.97` → `0.96`)
**Problem**: The global `button:active` scale was set to `0.97`, while the Apple Human Interface Guidelines and the project's own design spec call for `0.96`.  
**Fix**: Updated the global haptic rule to `scale(0.96)`.

### 5. Animation Easing Standardization
**Problem**: The market detail page (`$id.tsx`) used the Material Design easing curve `cubic-bezier(.4,0,.2,1)` on outcome buttons, the place-bet button, and recent bet rows. This was inconsistent with the rest of the app, which uses the Apple "Emphasized" curve `cubic-bezier(0.32,0.72,0,1)`.  
**Fix**: Replaced all 4 occurrences with the project-standard `cubic-bezier(0.32,0.72,0,1)`.

### 6. Payout & Archive Math Verification
**Result:** ✅ Verified correct. The resolution handler uses the proportional formula:
```
payout_i = totalPool × (stake_i / totalWinningPool)
```
The archive handler iterates **all bets** (not just winners) and refunds each user's full stake. Both are atomic database transactions.

---

## AI Usage Disclosure

AI tools were used throughout this project for:
- **Code generation** of UI components, routing boilerplate, and API handler scaffolding
- **Mathematical integrity checks** — the proportional payout formula was validated against test scenarios using AI to confirm that `Σ payouts = totalPool` holds in all edge cases (single winner, equal stakes, multiple winners)
- **Animation system design** — the Apple "Emphasized" `cubic-bezier(0.32,0.72,0,1)` curve and the `page-leave-dissolve` keyframe were implemented with AI assistance to achieve a premium, non-bouncy feel
- **Pre-submission audit** — a full codebase review was performed with AI to identify stability risks, missing guards, and inconsistencies before submission

As encouraged by Themeisle, AI was used as a quality multiplier — not for copy-paste, but to ensure mathematical correctness, consistent motion design, and defensive programming across the entire surface area of the app.

---

## Demo Video Flow (Recommended Sequence)
1. **Leaderboard** (first frame) — shows it's not a blank screen and real users with winnings are ranked
2. **Dashboard / Market Feed** — browse active markets, observe real-time "Live Activity" indicator
3. **Place a Bet** — select an outcome, enter an amount, confirm — watch balance update in navbar
4. **User Profile** — verify bet appears in "Active Bets" with live odds and estimated payout
5. **Admin: Resolve Market** — log in as admin, select winning outcome, confirm — watch user balance increase
6. **Admin: Archive Market** — demonstrate full refund to all participants
7. **Settings: Generate API Key** — show the Access Node card with the generated key

---

## Quick Start
```bash
# Start the Backend (Port 3000)
cd server && bun install && bun run dev

# Start the Frontend (Port 3001)
cd client && bun install && bun run dev
```
