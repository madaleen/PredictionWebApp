# API and Route Data Fetching Code

## client/src/lib/api.ts (excerpt)

```ts
const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || "http://localhost:3000";

// Types
export interface Market { /* ... */ }
export interface MarketOutcome { /* ... */ }
export interface BetMarketOutcome { /* ... */ }
export interface User { /* ... */ }
export interface Bet { /* ... */ }
export interface ProfileData { /* ... */ }
// ... (other types)

// (Full implementation of ApiClient and its methods is in your codebase)
```

## client/src/routes/index.tsx (excerpt)

```tsx
import { useEffect, useLayoutEffect, useState, useMemo, useRef } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { api, Market, MarketStats } from "@/lib/api";
// ... (other imports)

type FeedSearch = {
  page: number;
  search: string;
  status: "active" | "resolved";
  sortBy: "createdAt" | "totalMarketBets" | "participantCount";
  order: "asc" | "desc";
};

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): FeedSearch => {
    return {
      page: typeof search.page === "number" ? search.page : Number(search.page) || 1,
      search: typeof search.search === "string" ? search.search : "",
      status: search.status === "resolved" ? "resolved" : "active",
      sortBy:
        search.sortBy === "totalMarketBets" || search.sortBy === "participantCount"
          ? search.sortBy
          : "createdAt",
      order: search.order === "asc" ? "asc" : "desc",
    };
  },
  component: MarketsPage,
});

function MarketsPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const search = Route.useSearch();

  const [markets, setMarkets] = useState<Market[]>([]);
  const [marketStats, setMarketStats] = useState<MarketStats>({
    totalMarkets: 0,
    totalVolume: 0,
    totalParticipants: 0,
  });
  // ... (other state and logic)
}
```

## client/src/routes/leaderboard.tsx (excerpt)

```tsx
import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { api, LeaderboardUser } from "@/lib/api";
// ... (other imports)

function LeaderboardPage() {
  const navigate = useNavigate();
  const routeSearch = Route.useSearch();
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  // ... (other state)

  const loadLeaderboard = async (p: number) => {
    setIsLoading(true);
    try {
      const data = await api.getLeaderboard(p);
      setUsers(data.users);
      setHasMore(data.pagination.hasMore);
      setTotal(data.pagination.total);
    } catch {
      // silently fail
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard(page);
  }, [page]);
}
```

## client/src/routes/profile.$id.tsx (excerpt)

```tsx
import { createFileRoute } from "@tanstack/react-router";
import { ProfileView } from "@/components/profile-view";

export const Route = createFileRoute("/profile/$id")({
  validateSearch: (search: Record<string, unknown>) => ({
    from: typeof search.from === "string" ? search.from : "",
    page: typeof search.page === "number" ? search.page : Number(search.page) || 1,
    q: typeof search.q === "string" ? search.q : "",
  }),
  component: PublicProfilePage,
});

function PublicProfilePage() {
  const { id } = Route.useParams();
  const search = Route.useSearch();

  let onBack: import("@/components/profile-view").ProfileBackTarget | undefined = undefined;
  if (search.from === "leaderboard") {
    onBack = {
      to: "/leaderboard" as "/leaderboard",
      search: {
        page: typeof search.page === "number" ? search.page : Number(search.page) || 1,
        q: typeof search.q === "string" ? search.q : "",
      },
    };
  }
  return (
    <ProfileView
      userId={id}
      onBack={onBack}
    />
  );
}
```

---

If you need the full implementation of any file, let me know which one and I can generate the complete code for you.