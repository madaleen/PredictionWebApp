# Vertigo Prediction Markets - API Test Suite

This is a development smoke test tool for manually verifying the full API flow.

The tests validate the full lifecycle of the system:
- Authentication (admin login)
- Market creation (via API key)
- Betting flow
- Market resolution (admin only)
- Market archival
- User profile verification

---

## Files

- `api-test.sh` → Bash script (Linux / Mac / Git Bash)
- `api-test.ps1` → PowerShell script (Windows)

Both scripts execute the same test flow.

---

## Prerequisites

### Backend must be running:
http://localhost:4000

### Admin credentials (default):
Email: admin@vertigo.local  
Password: password123

---

## API Key

You will be prompted to enter your API key at runtime.

To generate it:
Login → Settings → Access Node → Generate API Key

---

## Run on Linux / Mac / Git Bash

Option 1 (recommended):

chmod +x api-test.sh  
./api-test.sh

Option 2:

bash api-test.sh

---

## Run on Windows (PowerShell)

./api-test.ps1

---

## What the tests do

The test suite runs the following flow:

1. Login as admin
2. Create a new market via API key
3. Place a bet on the market
4. Resolve the market (admin only)
5. Archive the market
6. Fetch user profile
7. Validate full E2E flow

---

## Notes

- Each test run creates a new market
- Data is not cleaned automatically
- Tests assume a running backend instance
- Market IDs are dynamically generated (no hardcoding)

---

## Design decisions

- No hardcoded market IDs (fully dynamic flow)
- Cross-platform support (bash + powershell)
- API key injected at runtime for security
- Fail-safe login validation
- Real E2E workflow (not mocked tests)

---

## Expected output

If successful:

Market created successfully  
Bet placed successfully  
Market resolved successfully  
Market archived successfully  
User profile returned  

Final message:
ALL TESTS COMPLETED

---

## Author note

This test suite is a lightweight E2E validation tool for development and demo purposes. 