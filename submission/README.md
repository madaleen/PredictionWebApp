# Prediction Exchange: Junior Software Developer Internship 2026 Submission

## 🚀 Overview
A high-performance, real-time prediction market platform built with a focus on information density, executive aesthetics (Signature Design), and robust administrative oversight.

## ✨ Key Features
- **Signature Design Language**: A minimalist, high-density UI inspired by premium trading terminals, featuring a unified vertical rhythm and "Grand Scale" typography.
- **Global Intelligence Feed**: Active markets with real-time odds calculation and liquidity tracking.
- **Real-time Engine**: Powered by Server-Sent Events (SSE) to ensure odds and balances update instantly without page refreshes.
- **Role-Based Integrity**: 
    - **Users**: Can create markets, predict outcomes, and track portfolios.
    - **Admins**: restricted to platform integrity (Market Resolution/Archiving/Refunds). No trading/market creation power to avoid conflicts of interest.
- **Native API Support**: Integrated API key management for programmatic betting and bot development (Bonus Task).
- **Responsive Architecture**: Edge-to-edge layouts that scale perfectly from standard desktops to ultra-wide displays.

## 🛠️ Tech Stack
- **Frontend**: React 19, TanStack Router (File-based), Tailwind CSS 4, Recharts.
- **Backend**: Bun Shell, Elysia, SQLite (bun:sqlite).
- **Icons**: Lucide React.

## 📦 How to Run
### 1. Backend
```bash
cd server
bun install
bun run dev
```
*Server runs on `http://localhost:4001`*

### 2. Frontend
```bash
cd client
bun install
bun run dev
```
*Application accessible at `http://localhost:3000`*

## 📝 Design Choices & Challenges
- **The "Signature" Approach**: I moved away from generic card grids to a more "edge-to-edge" professional look. By removing redundant borders and using `space-y-6` containers, the focus remains entirely on the data.
- **Administrative Ethical Guardrails**: One of the biggest design choices was strictly disabling financial features for admins. An admin who can create markets or trade on them is a liability; in this platform, admins are purely judges.
- **SSE vs WebSockets**: I chose SSE for its simplicity and robustness over standard HTTP, providing near-instant updates for a betting environment where odds change by the second.

## 📂 Submission Files
- **Demo Video/Images**: Located in `./submission/assets/`
- **Write-up**: This README and the accompanying project structure.

---
*Created with passion for the Themeisle 2026 Internship Challenge.*