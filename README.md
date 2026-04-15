
# Forecast — Prediction Markets

## Demo

- [Demo Video & Screenshots (Google Drive)](https://drive.google.com/drive/folders/1scHGu43U6nHQvlsK4eb-hdAhuv5VwLjm?usp=drive_link)


This is my take on a real-time prediction market app. You can create markets, place bets, and see outcomes update live. I built both the backend and frontend, and made sure it works well on mobile too.

## What’s This?

A web app where anyone can bet on future events. It’s fast, simple, and tries to feel like a real product, not a school project.

## How It Looks & Feels

- The frontend uses React 19, TanStack Router, and Tailwind CSS 4.
- I focused on smooth animations and a clean, modern look.
- On mobile, there’s a sticky bottom nav for your thumb, and the UI never gets hidden by the keyboard.
- I avoided heavy CSS effects to keep things fast, especially on Linux.

## How to Run

- Easiest:  
	`docker compose up --build`  
	(Frontend: http://localhost:3000, API: http://localhost:4000)

- Manual:
	1. `cd server && bun install && bun run db:reset && bun run dev`
	2. `cd client && bun install && bun run dev`

## Stuff That Broke (and How I Fixed It)

- **Docker**: Bun wouldn’t install right at first, so I had to tweak the Dockerfile a few times and make sure the right version was used.
- **Animations & Style**: Some CSS animations were laggy, especially on Linux. I ended up redoing the frontend a couple of times to get the look and feel right—swapping out heavy effects for lighter ones, and polishing the style until it felt smooth.
- **Frontend Polish**: Honestly, I rebuilt the frontend more than once. Each time I learned something new about layout, responsiveness, and what makes a UI feel "real" instead of clunky.
- **Backend API**: SQLite locked up when running lots of bets at once. I fixed this by wrapping payouts in SQL transactions to keep things safe.
- **Mobile UI**: The keyboard sometimes covered inputs. I added a viewport listener so things scroll into view and nothing gets hidden.
- **API Keys**: Lookups were slow at first. I switched to SHA-256 hashed keys for instant checks.

## Thanks

If you’re reading this, thanks for checking out my project! I learned a lot, fixed a bunch of bugs along the way, and honestly just tried to make the best I could with the resources I had.
