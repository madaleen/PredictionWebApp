import { Elysia } from "elysia";
import { getUserByApiKey, getUserById, hashApiKey } from "../lib/auth";

type JwtVerifier = {
  verify: (token: string) => Promise<{ userId: number } | null | false | undefined>;
};

export const authMiddleware = new Elysia({ name: "auth-middleware" })
  .derive(async (context) => {
    const headers = context.headers;
    const jwt = (context as { jwt?: JwtVerifier }).jwt;
    const authHeader = headers["authorization"];
    const apiKeyHeader = headers["x-api-key"] || headers["api-key"];

    try {
      // 1. Try Bearer Token (JWT or API Key fallback)
      const bearerMatch = authHeader?.match(/^[Bb]earer\s+(.+)$/);
      if (bearerMatch && bearerMatch[1]) {
        const token = bearerMatch[1].trim();
        
        // A. Try treating as JWT
        if (jwt) {
          try {
            const payload = await jwt.verify(token);
            if (payload && payload.userId) {
              const user = await getUserById(payload.userId);
              if (user) return { user };
            }
          } catch {
            // JWT verify failed, continue to API key check
          }
        }

        // B. Try treating as API Key (SHA-256 Hashed Lookup)
        const apiKeyHash = hashApiKey(token);
        const user = await getUserByApiKey(apiKeyHash);
        return { user };
      }

      // 2. Try ApiKey Prefix
      const apiKeyMatch = authHeader?.match(/^[Aa]pi[Kk]ey\s+(.+)$/);
      if (apiKeyMatch && apiKeyMatch[1]) {
        const apiKey = apiKeyMatch[1].trim();
        const apiKeyHash = hashApiKey(apiKey);
        const user = await getUserByApiKey(apiKeyHash);
        return { user };
      }

      // 3. Try X-API-Key Header
      if (typeof apiKeyHeader === "string" && apiKeyHeader.trim() !== "") {
        const apiKeyHash = hashApiKey(apiKeyHeader.trim());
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
