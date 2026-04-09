import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
import { authRoutes } from "./src/api/auth.routes";
import { marketRoutes } from "./src/api/markets.routes";
import { userRoutes } from "./src/api/user.routes";
import { betRoutes } from "./src/api/bet.routes";
import { realtimeRoutes } from "./src/api/realtime.routes";
import { jwtPlugin } from "./src/plugins/jwt";
import { 
  handleGetLeaderboard 
} from "./src/api/handlers";

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

export const app = new Elysia({ bodyLimit: 10 * 1024 * 1024 })
  .get("/", () => ({
    name: "forecast-api",
    status: "ok",
    version: "1.0.0",
  }))
  .get("/health", () => ({
    status: "ok",
  }))
  .use(
    cors({
      origin: "*",
      allowedHeaders: ["Content-Type", "Authorization", "X-API-Key", "Api-Key"],
    }),
  )
  .use(jwtPlugin)
  .onError(({ code, set, error }) => {
    console.error(`[Server Error] Code: ${code}`, error);

    if (code === "NOT_FOUND") {
      set.status = 404;
      return { error: "Not found" };
    }
    if (code === "VALIDATION") {
      set.status = 400;
      return { error: "Invalid request validation" };
    }
    if (code === "PARSE") {
      set.status = 400;
      return { error: "Failed to parse request body. Please check for invalid data types." };
    }
    // Prinde ORICE altă eroare neașteptată
    set.status = 500;
    return { error: "Internal server error" };
  })
  // Existing API routes (versioned/prefixed)
  .use(authRoutes)
  .use(marketRoutes)
  .use(userRoutes)
  .use(realtimeRoutes)
  .use(betRoutes);

if (import.meta.main) {
  app.listen({
    port: PORT,
    hostname: HOST,
  });
  console.log(`🚀 Forecast API is ready at http://${HOST}:${PORT}`);
}
