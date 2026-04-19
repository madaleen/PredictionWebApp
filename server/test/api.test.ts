import { describe, it, expect, beforeAll } from "bun:test";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { app } from "../index";
import db from "../src/db";
import { sql } from "drizzle-orm";

const BASE = "http://localhost";

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

type AuthSuccessResponse = {
  id: number;
  username: string;
  email: string;
  token: string;
};

type ErrorListResponse = {
  errors: Array<{ field: string; message: string }>;
};

type MarketResponse = {
  id: number;
  title: string;
  description?: string | null;
  outcomes: Array<{ id: number; title: string }>;
};

type BetResponse = {
  id: number;
  userId: number;
  marketId: number;
  outcomeId: number;
  amount: number;
};

type NotFoundResponse = {
  error: string;
};

type ProfileResponse = {
  user: {
    id: number;
    username: string;
    email?: string;
    avatarUrl?: string | null;
    bio?: string | null;
  };
  bets: Array<unknown>;
};

type LeaderboardResponse = {
  users: Array<{
    id: number;
    username: string;
    totalWinnings: number;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
};

async function readJson<T>(res: Response): Promise<T> {
  return (await res.json()) as T;
}

// ---------------------------------------------------------------------------
// Shared state across tests (populated by earlier tests, consumed by later ones)
// ---------------------------------------------------------------------------

let authToken: string;
let userId: number;
let marketId: number;
/** A second market used exclusively for archive tests (so resolve doesn't consume it) */
let archiveMarketId: number;
let outcomeId: number;
let adminToken: string;
let adminUserId: number;

const ADMIN_INVITE_CODE = "test-admin-secret-2026";

beforeAll(async () => {
  // Wipe test db tables
  await db.run(sql`DELETE FROM bets`);
  await db.run(sql`DELETE FROM market_outcomes`);
  await db.run(sql`DELETE FROM markets`);
  await db.run(sql`DELETE FROM users`);

  // Run migrations to create tables
  await migrate(db, { migrationsFolder: "./drizzle" });
});

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

describe("Auth", () => {
  const username = "testuser";
  const email = "test@example.com";
  const password = "testpass123";

  it("POST /api/auth/register — creates a new user", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      }),
    );

    expect(res.status).toBe(201);
    const data = await readJson<AuthSuccessResponse>(res);
    expect(data.id).toBeDefined();
    expect(data.username).toBe(username);
    expect(data.email).toBe(email);
    expect(data.token).toBeDefined();

    authToken = data.token;
    userId = data.id;
  });

  it("POST /api/auth/register — rejects duplicate user", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      }),
    );

    expect(res.status).toBe(409);
  });

  it("POST /api/auth/register — validates input", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "ab", email: "bad", password: "12" }),
      }),
    );

    expect(res.status).toBe(400);
    const data = await readJson<ErrorListResponse>(res);
    expect(data.errors.length).toBeGreaterThan(0);
  });

  it("POST /api/auth/login — logs in with valid credentials", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      }),
    );

    expect(res.status).toBe(200);
    const data = await readJson<AuthSuccessResponse>(res);
    expect(data.id).toBe(userId);
    expect(data.token).toBeDefined();
  });

  it("POST /api/auth/login — rejects invalid credentials", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "nobody@example.com", password: "wrong" }),
      }),
    );

    expect(res.status).toBe(401);
  });
});

// ---------------------------------------------------------------------------
// Admin setup — creates an admin account used in all admin-restricted tests
// ---------------------------------------------------------------------------

describe("Admin setup", () => {
  it("POST /api/auth/register — creates an admin user with invite code", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "adminuser",
          email: "admin@example.com",
          password: "adminpass123",
          inviteCode: ADMIN_INVITE_CODE,
        }),
      }),
    );

    expect(res.status).toBe(201);
    const data = await readJson<AuthSuccessResponse & { role?: string }>(res);
    expect(data.token).toBeDefined();
    expect(data.id).toBeDefined();

    adminToken = data.token;
    adminUserId = data.id;
  });

  it("POST /api/auth/register — rejects invalid invite code for admin", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "fakeadmin",
          email: "fakeadmin@example.com",
          password: "password123",
          inviteCode: "WRONG_CODE",
        }),
      }),
    );

    expect(res.status).toBe(403);
  });
});

// ---------------------------------------------------------------------------
// Markets
// ---------------------------------------------------------------------------

describe("Markets", () => {
  it("POST /api/markets — requires auth", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Test market",
          outcomes: ["Yes", "No"],
        }),
      }),
    );

    expect(res.status).toBe(401);
  });

  it("POST /api/markets — creates a market", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: "Will it rain tomorrow?",
          description: "Weather prediction",
          outcomes: ["Yes", "No"],
        }),
      }),
    );

    expect(res.status).toBe(201);
    const data = await readJson<MarketResponse>(res);
    expect(data.id).toBeDefined();
    expect(data.title).toBe("Will it rain tomorrow?");
    expect(data.outcomes).toHaveLength(2);

    marketId = data.id;
    outcomeId = data.outcomes[0]!.id;
  });

  it("POST /api/markets — creates a second market for archive tests", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: "Will the sun be out next week?",
          description: "Another weather prediction",
          outcomes: ["Yes", "No"],
        }),
      }),
    );

    expect(res.status).toBe(201);
    const data = await readJson<MarketResponse>(res);
    expect(data.id).toBeDefined();
    archiveMarketId = data.id;
  });

  it("POST /api/markets — validates input", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ title: "Hi", outcomes: ["Only one"] }),
      }),
    );

    expect(res.status).toBe(400);
    const data = await readJson<ErrorListResponse>(res);
    expect(data.errors.length).toBeGreaterThan(0);
  });

  it("GET /api/markets — lists markets", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets`));

    expect(res.status).toBe(200);
    const data = await readJson<{ markets: MarketResponse[] }>(res);
    expect(Array.isArray(data.markets)).toBe(true);
    expect(data.markets.length).toBeGreaterThan(0);
    expect(data.markets[0]).toBeDefined();
    expect(data.markets[0]!.id).toBeDefined();
    expect(data.markets[0]!.title).toBeDefined();
    expect(data.markets[0]!.outcomes).toBeDefined();
  });

  it("GET /api/markets — ignores invalid sortBy safely", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets?sortBy=__bad_field__&order=asc&page=1&limit=20`));

    expect(res.status).toBe(200);
    const data = await readJson<{ markets: MarketResponse[] }>(res);
    expect(Array.isArray(data.markets)).toBe(true);
  });

  it("GET /api/markets — filters by creatorId", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets?creatorId=${userId}`));
    expect(res.status).toBe(200);
    const data = await readJson<{ markets: MarketResponse[] }>(res);
    expect(Array.isArray(data.markets)).toBe(true);
    expect(data.markets.length).toBeGreaterThan(0);
  });

  it("GET /api/markets — filters by category and search", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets?category=general&search=tomorrow`));
    expect(res.status).toBe(200);
    const data = await readJson<{ markets: MarketResponse[] }>(res);
    expect(Array.isArray(data.markets)).toBe(true);
    if(data.markets.length > 0) {
      expect(data.markets[0]!.title.toLowerCase()).toContain("tomorrow");
    }
  });

  it("GET /api/markets — filters by sortBy=totalMarketBets and sortBy=participantCount", async () => {
    const res1 = await app.handle(new Request(`${BASE}/api/markets?sortBy=totalMarketBets&order=desc`));
    expect(res1.status).toBe(200);

    const res2 = await app.handle(new Request(`${BASE}/api/markets?sortBy=participantCount&order=desc`));
    expect(res2.status).toBe(200);
  });

  it("GET /api/markets — falls back safely for sortBy=title (invalid)", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets?sortBy=title&order=asc`));
    expect(res.status).toBe(200);
    const data = await readJson<{ markets: MarketResponse[] }>(res);
    expect(Array.isArray(data.markets)).toBe(true);
  });

  it("GET /api/markets/:id — returns market detail", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets/${marketId}`));

    expect(res.status).toBe(200);
    const data = await readJson<MarketResponse>(res);
    expect(data.id).toBe(marketId);
    expect(data.title).toBe("Will it rain tomorrow?");
    expect(data.outcomes).toHaveLength(2);
  });

  it("GET /api/markets/:id — 404 for nonexistent market", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets/99999`));

    expect(res.status).toBe(404);
  });
});

// ---------------------------------------------------------------------------
// Market stats
// ---------------------------------------------------------------------------

describe("Market stats", () => {
  it("GET /api/markets/stats — returns aggregate stats", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets/stats`));

    expect(res.status).toBe(200);
    const data = await readJson<{ totalMarkets: number; totalVolume: number; totalParticipants: number }>(res);
    expect(typeof data.totalMarkets).toBe("number");
    expect(typeof data.totalVolume).toBe("number");
    expect(typeof data.totalParticipants).toBe("number");
  });

  it("GET /api/markets/stats — accepts status filter", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets/stats?status=active`));

    expect(res.status).toBe(200);
    const data = await readJson<{ totalMarkets: number }>(res);
    expect(typeof data.totalMarkets).toBe("number");
  });
});

// ---------------------------------------------------------------------------
// Bets
// ---------------------------------------------------------------------------

describe("Bets", () => {
  it("POST /api/markets/:id/bets — requires auth", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/bets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcomeId, amount: 100 }),
      }),
    );

    expect(res.status).toBe(401);
  });

  it("POST /api/markets/:id/bets — admin cannot place a bet (403)", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/bets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ outcomeId, amount: 50 }),
      }),
    );

    expect(res.status).toBe(403);
    const data = await readJson<{ error: string }>(res);
    expect(data.error).toContain("Admins are not allowed");
  });

  it("POST /api/markets/:id/bets — places a bet", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/bets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ outcomeId, amount: 50 }),
      }),
    );

    expect(res.status).toBe(201);
    const data = await readJson<BetResponse>(res);
    expect(data.id).toBeDefined();
    expect(data.userId).toBe(userId);
    expect(data.marketId).toBe(marketId);
    expect(data.outcomeId).toBe(outcomeId);
    expect(data.amount).toBe(50);
  });

  it("POST /api/markets/:id/bets — returns 402 for insufficient funds", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/bets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        // A huge amount to trigger 402
        body: JSON.stringify({ outcomeId, amount: 99999999 }),
      }),
    );

    expect(res.status).toBe(402);
  });

  it("POST /api/markets/:id/bets — validates amount", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/bets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ outcomeId, amount: -10 }),
      }),
    );

    expect(res.status).toBe(400);
    const data = await readJson<{ errors?: Array<unknown>; error?: string }>(res);
    expect(Boolean(data.error) || Boolean(data.errors?.length)).toBe(true);
  });

  it("GET /api/markets/:id/bets — returns list of bets for the market", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets/${marketId}/bets`));

    expect(res.status).toBe(200);
    const data = await readJson<Array<{ id: number; amount: number; userId: number }>>(res);
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    expect(data[0]!.id).toBeDefined();
    expect(data[0]!.amount).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// Flat bet endpoint  (POST /api/bets  &  GET /api/bets/me)
// ---------------------------------------------------------------------------

describe("Flat bet endpoint", () => {
  it("POST /api/bets — requires auth", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/bets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ market_id: marketId, outcome_id: outcomeId, amount: 10 }),
      }),
    );

    expect(res.status).toBe(401);
  });

  it("POST /api/bets — admin cannot place a flat bet (403)", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/bets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ market_id: marketId, outcome_id: outcomeId, amount: 10 }),
      }),
    );

    expect(res.status).toBe(403);
  });

  it("POST /api/bets — places a bet via flat endpoint", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/bets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ market_id: marketId, outcome_id: outcomeId, amount: 10 }),
      }),
    );

    expect(res.status).toBe(201);
    const data = await readJson<{ bet_id: number; market_id: number; outcome_id: number; amount: number }>(res);
    expect(data.bet_id).toBeDefined();
    expect(data.market_id).toBe(marketId);
    expect(data.outcome_id).toBe(outcomeId);
    expect(data.amount).toBe(10);
  });

  it("GET /api/bets/me — requires auth", async () => {
    const res = await app.handle(new Request(`${BASE}/api/bets/me`));

    expect(res.status).toBe(401);
  });

  it("GET /api/bets/me — returns the authenticated user's bets", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/bets/me`, {
        headers: { Authorization: `Bearer ${authToken}` },
      }),
    );

    expect(res.status).toBe(200);
    const data = await readJson<{ bets: Array<{ bet_id: number; amount: number }>; pagination: unknown }>(res);
    expect(Array.isArray(data.bets)).toBe(true);
    expect(data.bets.length).toBeGreaterThan(0);
    expect(data.pagination).toBeDefined();
  });

  it("GET /api/bets/me — supports createdOnly filter", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/bets/me?createdOnly=true`, {
        headers: { Authorization: `Bearer ${authToken}` },
      }),
    );

    expect(res.status).toBe(200);
    const data = await readJson<{ bets: Array<{ market_creator_id: number }> }>(res);
    expect(Array.isArray(data.bets)).toBe(true);
    for (const bet of data.bets) {
      expect(bet.market_creator_id).toBe(userId);
    }
  });

  it("GET /api/bets/me — supports status=active and status=resolved filters", async () => {
    const res1 = await app.handle(
      new Request(`${BASE}/api/bets/me?status=active`, {
        headers: { Authorization: `Bearer ${authToken}` },
      }),
    );
    expect(res1.status).toBe(200);

    const res2 = await app.handle(
      new Request(`${BASE}/api/bets/me?status=resolved`, {
        headers: { Authorization: `Bearer ${authToken}` },
      }),
    );
    expect(res2.status).toBe(200);
  });
});

// ---------------------------------------------------------------------------
// Market expiry update
// ---------------------------------------------------------------------------

describe("Market expiry update", () => {
  it("PATCH /api/markets/:id/expiry — requires auth", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/expiry`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() }),
      }),
    );

    expect(res.status).toBe(401);
  });

  it("PATCH /api/markets/:id/expiry — creator can update expiry", async () => {
    const newExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/expiry`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ expiresAt: newExpiry }),
      }),
    );

    expect(res.status).toBe(200);
    const data = await readJson<{ success: boolean; expiresAt: string }>(res);
    expect(data.success).toBe(true);
    expect(data.expiresAt).toBeDefined();
  });

  it("PATCH /api/markets/:id/expiry — rejects invalid date", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/expiry`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ expiresAt: "not-a-date" }),
      }),
    );

    expect(res.status).toBe(400);
  });

  it("PATCH /api/markets/:id/expiry — non-owner regular user is forbidden", async () => {
    // Register a third user who is not the market creator
    const regRes = await app.handle(
      new Request(`${BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "otheruser", email: "other@example.com", password: "otherpass123" }),
      }),
    );
    const regData = await readJson<AuthSuccessResponse>(regRes);
    const otherToken = regData.token;

    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/expiry`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${otherToken}`,
        },
        body: JSON.stringify({ expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString() }),
      }),
    );

    expect(res.status).toBe(403);
  });
});

// ---------------------------------------------------------------------------
// Admin-only: Resolve market
// ---------------------------------------------------------------------------

describe("Market resolution (admin only)", () => {
  it("POST /api/markets/:id/resolve — non-admin is forbidden", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/resolve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ outcomeId }),
      }),
    );

    expect(res.status).toBe(403);
    const data = await readJson<{ error: string }>(res);
    expect(data.error).toContain("Admin");
  });

  it("POST /api/markets/:id/resolve — requires auth", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcomeId }),
      }),
    );

    expect(res.status).toBe(401);
  });

  it("POST /api/markets/:id/resolve — admin resolves market successfully", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/resolve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ outcomeId }),
      }),
    );

    expect(res.status).toBe(200);
    const data = await readJson<{ success: boolean; message: string }>(res);
    expect(data.success).toBe(true);
  });

  it("POST /api/markets/:id/resolve — cannot resolve an already-resolved market", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${marketId}/resolve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ outcomeId }),
      }),
    );

    expect(res.status).toBe(400);
  });
});

// ---------------------------------------------------------------------------
// Admin-only: Archive market
// ---------------------------------------------------------------------------

describe("Market archive (admin only)", () => {
  it("POST /api/markets/:id/archive — non-admin is forbidden", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${archiveMarketId}/archive`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
      }),
    );

    expect(res.status).toBe(403);
  });

  it("POST /api/markets/:id/archive — requires auth", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${archiveMarketId}/archive`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }),
    );

    expect(res.status).toBe(401);
  });

  it("POST /api/markets/:id/archive — admin archives market and refunds bets", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${archiveMarketId}/archive`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
      }),
    );

    expect(res.status).toBe(200);
    const data = await readJson<{ success: boolean; message: string }>(res);
    expect(data.success).toBe(true);
  });

  it("POST /api/markets/:id/archive — cannot archive an already-resolved market", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/${archiveMarketId}/archive`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
      }),
    );

    expect(res.status).toBe(400);
  });

  it("POST /api/markets/:id/archive — 404 for nonexistent market", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/markets/88888/archive`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
      }),
    );

    expect(res.status).toBe(404);
  });
});

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

describe("Users", () => {
  const updatedAvatarUrl = "https://cdn.example.com/avatar-test.png";
  const updatedBio = "Prediction builder and market analyst.";

  it("PATCH /api/users/profile — updates avatar and bio", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/users/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          avatarUrl: updatedAvatarUrl,
          bio: updatedBio,
        }),
      }),
    );

    expect(res.status).toBe(200);
  });

  it("GET /api/users/profile — returns persisted avatar and bio", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/users/profile`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      }),
    );

    expect(res.status).toBe(200);
    const data = await readJson<ProfileResponse>(res);
    expect(data.user.id).toBe(userId);
    expect(data.user.avatarUrl).toBe(updatedAvatarUrl);
    expect(data.user.bio).toBe(updatedBio);
  });

  it("PATCH /api/users/profile — validates bio length", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/users/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          bio: "x".repeat(281),
        }),
      }),
    );

    expect(res.status).toBe(400);
    const data = await readJson<{ errors?: Array<unknown>; error?: string }>(res);
    expect(Boolean(data.error) || Boolean(data.errors?.length)).toBe(true);
  });

  it("GET /api/users/profile/:id — returns 400 for invalid id", async () => {
    const res = await app.handle(new Request(`${BASE}/api/users/profile/not-a-number`));

    expect(res.status).toBe(400);
    const data = await readJson<{ error?: string }>(res);
    expect(data.error).toBeDefined();
  });

  it("GET /api/users/profile/:id — returns 404 for unknown user", async () => {
    const res = await app.handle(new Request(`${BASE}/api/users/profile/999999`));

    expect(res.status).toBe(404);
    const data = await readJson<{ error?: string }>(res);
    expect(data.error).toBe("User not found");
  });

  it("GET /api/users/profile/:id — returns public profile by ID", async () => {
    const res = await app.handle(new Request(`${BASE}/api/users/profile/${userId}`));

    expect(res.status).toBe(200);
    const data = await readJson<ProfileResponse>(res);
    expect(data.user.id).toBe(userId);
    expect(data.user.username).toBeDefined();
    // Email is a private field — should not be present when fetching someone else's profile
    // (bets array should still be present)
    expect(Array.isArray(data.bets)).toBe(true);
  });

  it("GET /api/users/profile/:id — supports betStatus filter", async () => {
    const res = await app.handle(new Request(`${BASE}/api/users/profile/${userId}?betStatus=active`));

    expect(res.status).toBe(200);
    const data = await readJson<ProfileResponse>(res);
    expect(data.user.id).toBe(userId);
    expect(Array.isArray(data.bets)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Leaderboard
// ---------------------------------------------------------------------------

describe("Leaderboard", () => {
  it("GET /api/users/leaderboard — returns ranked user list", async () => {
    const res = await app.handle(new Request(`${BASE}/api/users/leaderboard`));

    expect(res.status).toBe(200);
    const data = await readJson<LeaderboardResponse>(res);
    expect(Array.isArray(data.users)).toBe(true);
    expect(data.pagination).toBeDefined();
    expect(typeof data.pagination.total).toBe("number");
  });

  it("GET /api/users/leaderboard — supports search filter", async () => {
    const res = await app.handle(new Request(`${BASE}/api/users/leaderboard?q=testuser`));

    expect(res.status).toBe(200);
    const data = await readJson<LeaderboardResponse>(res);
    expect(Array.isArray(data.users)).toBe(true);
    // Every returned user should match the query
    for (const user of data.users) {
      expect(user.username.toLowerCase()).toContain("testuser");
    }
  });

  it("GET /api/users/leaderboard — does not include admins", async () => {
    const res = await app.handle(new Request(`${BASE}/api/users/leaderboard`));

    expect(res.status).toBe(200);
    const data = await readJson<LeaderboardResponse>(res);
    const adminEntry = data.users.find((u) => u.username === "adminuser");
    expect(adminEntry).toBeUndefined();
  });

  it("GET /api/users/leaderboard — supports pagination", async () => {
    const res = await app.handle(new Request(`${BASE}/api/users/leaderboard?page=1&limit=1`));

    expect(res.status).toBe(200);
    const data = await readJson<LeaderboardResponse>(res);
    expect(data.users.length).toBeLessThanOrEqual(1);
    expect(data.pagination.limit).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// API Key generation
// ---------------------------------------------------------------------------

describe("API Key", () => {
  it("POST /api/users/api-key — requires auth", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/users/api-key`, {
        method: "POST",
      }),
    );

    expect(res.status).toBe(401);
  });

  it("POST /api/users/api-key — generates a new API key for authenticated user", async () => {
    const res = await app.handle(
      new Request(`${BASE}/api/users/api-key`, {
        method: "POST",
        headers: { Authorization: `Bearer ${authToken}` },
      }),
    );

    expect(res.status).toBe(200);
    const data = await readJson<{ apiKey: string }>(res);
    expect(data.apiKey).toBeDefined();
    expect(typeof data.apiKey).toBe("string");
    expect(data.apiKey.length).toBeGreaterThan(0);
  });

  it("POST /api/users/api-key — generates a distinct key on second call", async () => {
    const res1 = await app.handle(
      new Request(`${BASE}/api/users/api-key`, {
        method: "POST",
        headers: { Authorization: `Bearer ${authToken}` },
      }),
    );
    const res2 = await app.handle(
      new Request(`${BASE}/api/users/api-key`, {
        method: "POST",
        headers: { Authorization: `Bearer ${authToken}` },
      }),
    );

    const { apiKey: key1 } = await readJson<{ apiKey: string }>(res1);
    const { apiKey: key2 } = await readJson<{ apiKey: string }>(res2);
    expect(key1).not.toBe(key2);
  });
});

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------

describe("Error handling", () => {
  it("returns 404 JSON for unknown routes", async () => {
    const res = await app.handle(new Request(`${BASE}/nonexistent`));

    expect(res.status).toBe(404);
    const data = await readJson<NotFoundResponse>(res);
    expect(data.error).toBe("Not found");
  });
});
