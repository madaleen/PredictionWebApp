# Forecast — Prediction Markets (Submission)

## What is This?
A real-time prediction market web app where you can create markets, place bets, and see outcomes update live. Built with a focus on speed, mobile usability, and a polished, modern UI.

## Demo
- [Demo Video (Google Drive)](https://your-demo-video-link)
- [Screenshots (Google Drive)](https://your-screenshots-link)

## Tech Stack
- **Frontend:** React 19, TanStack Router, Tailwind CSS 4
- **Backend:** Bun, SQLite, REST API
- **Mobile:** Sticky bottom nav, keyboard-aware UI

## How to Run
- **Docker (recommended):**
  ```sh
  docker compose up --build
  ```
  - Frontend: http://localhost:3000
  - API: http://localhost:4000

- **Manual:**
  1. `cd server && bun install && bun run db:reset && bun run dev`
  2. `cd client && bun install && bun run dev`

## Notable Challenges & Fixes
- Docker + Bun install issues (fixed by tweaking Dockerfile)
- CSS animation lag on Linux (switched to lighter effects)
- Mobile keyboard covering inputs (added viewport listener)
- SQLite locking on heavy bets (used SQL transactions)
- API key lookup speed (now uses SHA-256 hashes)

## Thanks
Thanks for reviewing my submission! I learned a lot and worked hard to make this feel like a real product.