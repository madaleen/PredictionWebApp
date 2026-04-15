# Forecast — Prediction Markets

## Real-time Prediction Market App

A full-stack web application where users can create markets, place bets, and track outcomes in real time.

**Tech Stack**
React 19 · TanStack Router · Tailwind CSS 4 · Bun · SQLite · Docker

**Features**

* Real-time market updates
* Mobile-first responsive UI
* Fast API with lightweight backend
* Fully containerized setup

---

## Demo

*  Video & Screenshots: https://drive.google.com/drive/folders/1scHGu43U6nHQvlsK4eb-hdAhuv5VwLjm?usp=drive_link


<p align="center">
	<img src="demo_picture.png" alt="Demo Picture" width="600"/>
</p>

<!-- Dacă nu se vede, încearcă și varianta din submission: -->
<!-- ![Demo Picture](submission/demo_picture.png) -->


## How to Run

**Recommended (Docker):**

```bash
docker compose up --build
```

Frontend: http://localhost:3000
API: http://localhost:4000

---

**Manual Setup:**

```bash
cd server && bun install && bun run db:reset && bun run dev
cd client && bun install && bun run dev
```

---

## Overview

Forecast is a real-time prediction market platform where users can create events, place bets, and see outcomes update instantly. The focus is on responsiveness, simplicity, and a production-like user experience.

---

## UI & UX

* Clean and modern interface with smooth interactions
* Mobile-first layout with sticky bottom navigation
* Inputs always visible (keyboard-safe design)
* Lightweight styling for consistent performance

[Demo Picture](submission/demo_picture.png)

## Technical Challenges

**SQLite concurrency issues**
→ Fixed using SQL transactions for safe payouts under load

**Docker + Bun compatibility**
→ Resolved by aligning runtime versions and adjusting container setup

**Frontend animation performance (Linux)**
→ Replaced heavy effects with optimized transitions

**Mobile keyboard overlap**
→ Implemented viewport-aware layout handling

**API key lookup performance**
→ Switched to SHA-256 hashed keys for fast validation

---

## Notes

This project was built with a focus on real-world usability, performance, and clean architecture within a simple full-stack setup.
