
# Forecast — Engineering Write-up

## Reflections & Process
When I first saw the challenge, it looked pretty overwhelming—lots of features, real-time updates, and a full-stack setup. But I broke it down into smaller pieces and tackled them one by one, thinking like an engineer, not just a coder. I tried to always keep the user’s experience in mind, not just “does it work?” but “does it feel good to use?”

## Bugs & Challenges
- **Docker/Bun Issues:** Bun didn’t always play nice with Docker, so I had to experiment with different versions and Dockerfile tweaks until everything installed and ran reliably.
- **Frontend Polish:** I rebuilt the frontend more than once. Animations were laggy on Linux, so I swapped out heavy effects for lighter ones and focused on smooth, responsive layouts.
- **Database Locks:** When lots of bets came in at once, SQLite would sometimes lock up. I fixed this by wrapping payouts and refunds in SQL transactions.
- **Mobile UI:** The keyboard would cover inputs on mobile. I added viewport listeners and scroll logic so nothing gets hidden.
- **API Keys:** Lookup was slow at first. Switching to SHA-256 hashes made it instant.
- **Hydration/SSR:** React hydration mismatches caused warnings—solved with suppressHydrationWarning and careful client/server code separation.
- **Edge Cases:** I hit bugs with undefined balances, empty usernames, and missing data. I added lots of guards and defaults so the app never crashes, even with weird data.

## Engineering Mindset
I approached this like a real product, not just a coding exercise. I spent time on polish, error handling, and making sure the UI feels “real.” I also tried to anticipate what users (and reviewers) might do, and made sure the app handles it gracefully.

## AI Usage
I used AI tools for code generation, math checks (like payout formulas), and to help review for bugs and consistency. But all the key decisions, fixes, and polish were my own.

## Demo
See the Google Drive links in the README section for the demonstration video and photos.

## Final Thoughts
The challenge seemed hard at first, but breaking it down and thinking like an engineer (and a user) made it doable—and fun. Thanks for the opportunity!
