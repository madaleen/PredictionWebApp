
# Test Scripts for Forecast API

This folder contains scripts for manually testing the Forecast prediction market API.

## Scripts

- `api-test.ps1` — PowerShell script for Windows
- `api-test.sh` — Bash script for Linux/Mac

Both scripts:
- Prompt for API key and admin credentials
- Create a new market (with custom title and outcomes)
- Place a bet
- Resolve and archive the market
- Fetch the user profile

You can specify the market title and 2-3 outcomes interactively. The scripts will stop if you enter fewer than 2 or more than 3 outcomes.

## Usage

**Windows:**
```
cd submission/tests
./api-test.ps1
```

**Linux/Mac:**
```
cd submission/tests
bash api-test.sh
```

Make sure the backend is running at http://localhost:4000 before running the tests.