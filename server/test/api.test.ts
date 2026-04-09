import { describe, it, expect, beforeAll } from "bun:test";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { app } from "../index";
import db from "../src/db";

const BASE = "http://localhost";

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

async function readJson<T>(res: Response): Promise<T> {
  return (await res.json()) as T;
}

// Shared state across tests (populated by earlier tests, consumed by later ones)
let authToken: string;
let userId: number;
let marketId: number;
let outcomeId: number;

beforeAll(async () => {
  // Run migrations to create tables on the in-memory DB
  await migrate(db, { migrationsFolder: "./drizzle" });
});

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
    const data = await readJson<MarketResponse[]>(res);
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    expect(data[0]).toBeDefined();
    expect(data[0]!.id).toBeDefined();
    expect(data[0]!.title).toBeDefined();
    expect(data[0]!.outcomes).toBeDefined();
  });

  it("GET /api/markets — ignores invalid sortBy safely", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets?sortBy=__bad_field__&order=asc&page=1&limit=20`));

    expect(res.status).toBe(200);
    const data = await readJson<MarketResponse[]>(res);
    expect(Array.isArray(data)).toBe(true);
  });

  it("GET /api/markets/:id — returns market detail", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets/${marketId}`));

    expect(res.status).toBe(200);
    const data = await readJson<MarketResponse>(res);
    expect(data.id).toBe(marketId);
    expect(data.title).toBe("Will it rain tomorrow?");
    expect(data.description).toBe("Weather prediction");
    expect(data.outcomes).toHaveLength(2);
  });

  it("GET /api/markets/:id — 404 for nonexistent market", async () => {
    const res = await app.handle(new Request(`${BASE}/api/markets/99999`));

    expect(res.status).toBe(404);
  });
});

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
});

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
});

describe("Error handling", () => {
  it("returns 404 JSON for unknown routes", async () => {
    const res = await app.handle(new Request(`${BASE}/nonexistent`));

    expect(res.status).toBe(404);
    const data = await readJson<NotFoundResponse>(res);
    expect(data.error).toBe("Not found");
  });
});
