# Investigation: Quoted profileUser.id Bug

## Problem

- `profileUser.id` is sometimes a string with quotes (e.g., `"673"`), causing navigation/search bugs.
- This leads to URLs like `profileId=%22673%22` instead of `profileId=673`.

## Where profileUser is set

- In `profile-view.tsx`:
  ```ts
  setProfileUser(data.user);
  ```
- `data.user` comes from the API response of `getUserProfile`.

## Data Flow

1. **Frontend:**
   - Calls `api.getUserProfile(userId, ...)`.
   - Sets `profileUser` to `data.user` from the response.
2. **Client API (`api.ts`):**
   - Calls backend endpoint `/api/users/profile/:id`.
   - Returns `{ user: { id: targetUser.id, ... } }`.
3. **Backend (`handleGetUserProfile`):**
   - Loads user from DB: `targetUser.id` (integer).
   - Returns `{ user: { id: targetUser.id, ... } }`.
4. **DB Schema:**
   - `id` is an integer primary key.

## Where the bug is NOT

- The DB stores `id` as an integer.
- The backend returns `id` as a number.
- No JSON.stringify/parse issues found in backend or client API code.

## Where the bug MAY be

- The bug is likely in the client fetch/parse logic, or somewhere in the API response handling, where the `id` is being double-serialized or parsed incorrectly, resulting in a string with quotes.

## Temporary Fix (Bandaid)

- Before passing `profileUser.id` to navigation/search, strip quotes:
  ```ts
  profileId: !isMe ? String(profileUser?.id).replace(/"/g, "") : undefined
  ```

## Permanent Fix (Recommended)

- Find and fix the place in the client where the API response is parsed, ensuring `id` is always a number and never a quoted string.
- Audit any custom serialization/deserialization logic in the client.

## Debugging Tip

- Add a debug log before navigation:
  ```ts
  console.log("RAW profileUser.id:", JSON.stringify(profileUser?.id));
  ```
  - If you see `"673"`, the value is a string with quotes.

## Summary

- The root cause is not in the DB or backend, but in the client API response handling.
- Apply the bandaid fix for now, but investigate the client fetch/parse logic for a permanent solution.
