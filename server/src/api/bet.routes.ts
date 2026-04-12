import { Elysia, t } from "elysia";
import { authMiddleware } from "../middleware/auth.middleware";
import { handleGetMyBets, handlePlaceBetFlat } from "./handlers";

export const betRoutes = new Elysia({ prefix: "/api/bets" })
  .use(authMiddleware)
  .post("/", handlePlaceBetFlat, {
    body: t.Object({
      market_id: t.Numeric(),
      outcome_id: t.Numeric(),
      amount: t.Numeric(),
    }),
  })
  .get("/me", handleGetMyBets, {
    query: t.Object({
      page: t.Optional(t.Numeric()),
      status: t.Optional(t.String()),
      createdOnly: t.Optional(t.String()),
    }),
  });
