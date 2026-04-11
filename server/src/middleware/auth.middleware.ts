import { Elysia } from "elysia";
import { getUserByApiKey, getUserById, hashApiKey } from "../lib/auth";

type JwtVerifier = {
  verify: (token: string) => Promise<{ userId: number } | null | false | undefined>;
};

// ---------------------------------------------------------------------------
// In-memory sliding window rate limiter for API key requests.
// Limit: 100 requests per minute per hashed API key.
// NOTE: This state resets on server restart. For production use, replace
//       with a Redis-backed store (e.g. ioredis + sliding window script).
// JWT-authenticated requests are exempt from rate limiting.
// ---------------------------------------------------------------------------
const RATE_LIMIT_MAX = 100;
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute

const apiKeyRateLimiter = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(hashedKey: string): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  const entry = apiKeyRateLimiter.get(hashedKey);

  if (!entry || now >= entry.resetAt) {
    // Fresh window
    apiKeyRateLimiter.set(hashedKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterMs: 0 };
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return { allowed: false, retryAfterMs: entry.resetAt - now };
  }

  entry.count += 1;
  return { allowed: true, retryAfterMs: 0 };
}

// Periodically prune expired entries to prevent memory growth.
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of apiKeyRateLimiter.entries()) {
    if (now >= entry.resetAt) apiKeyRateLimiter.delete(key);
  }
}, RATE_LIMIT_WINDOW_MS);

export const authMiddleware = new Elysia({ name: "auth-middleware" })
  .derive(async (context) => {
    const headers = context.headers;
    const jwt = (context as { jwt?: JwtVerifier }).jwt;
    const set = (context as { set?: { status?: number | string; headers?: Record<string, string> } }).set;
    const authHeader = headers["authorization"];
    const apiKeyHeader = headers["x-api-key"] || headers["api-key"];

    try {
      // 1. Try Bearer Token (JWT or API Key fallback)
      const bearerMatch = authHeader?.match(/^[Bb]earer\s+(.+)$/);
      if (bearerMatch && bearerMatch[1]) {
        const token = bearerMatch[1].trim();

        // A. Try treating as JWT — JWT requests are exempt from rate limiting
        if (jwt) {
          try {
            const payload = await jwt.verify(token);
            if (payload && payload.userId) {
              const user = await getUserById(payload.userId);
              if (user) return { user };
            }
          } catch {
            // JWT verify failed, fall through to API key check
          }
        }

        // B. Try treating as API Key (SHA-256 Hashed Lookup) — rate limited
        const apiKeyHash = hashApiKey(token);
        const rateCheck = checkRateLimit(apiKeyHash);
        if (!rateCheck.allowed) {
          if (set) {
            set.status = 429;
            (set.headers as any)["Retry-After"] = String(Math.ceil(rateCheck.retryAfterMs / 1000));
          }
          return { user: null };
        }
        const user = await getUserByApiKey(apiKeyHash);
        return { user };
      }

      // 2. Try ApiKey Prefix — rate limited
      const apiKeyMatch = authHeader?.match(/^[Aa]pi[Kk]ey\s+(.+)$/);
      if (apiKeyMatch && apiKeyMatch[1]) {
        const apiKey = apiKeyMatch[1].trim();
        const apiKeyHash = hashApiKey(apiKey);
        const rateCheck = checkRateLimit(apiKeyHash);
        if (!rateCheck.allowed) {
          if (set) {
            set.status = 429;
            (set.headers as any)["Retry-After"] = String(Math.ceil(rateCheck.retryAfterMs / 1000));
          }
          return { user: null };
        }
        const user = await getUserByApiKey(apiKeyHash);
        return { user };
      }

      // 3. Try X-API-Key Header — rate limited
      if (typeof apiKeyHeader === "string" && apiKeyHeader.trim() !== "") {
        const apiKeyHash = hashApiKey(apiKeyHeader.trim());
        const rateCheck = checkRateLimit(apiKeyHash);
        if (!rateCheck.allowed) {
          if (set) {
            set.status = 429;
            (set.headers as any)["Retry-After"] = String(Math.ceil(rateCheck.retryAfterMs / 1000));
          }
          return { user: null };
        }
        const user = await getUserByApiKey(apiKeyHash);
        return { user };
      }
    } catch (error) {
      console.error("[Auth Middleware Error]", error);
      return { user: null };
    }

    return { user: null };
  })
  // @ts-expect-error Elysia supports plugin scope at runtime; current type defs only expose "global"/"scoped".
  .as("plugin");
