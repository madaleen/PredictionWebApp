import { Elysia, t } from "elysia";
import { authMiddleware } from "../middleware/auth.middleware";
import { handleCreateMarket, handleListMarkets, handleGetMarketStats, handleGetMarket, handlePlaceBet, handleResolveMarket, handleArchiveMarket, handleGetMarketBets, handleUpdateMarketExpiry } from "./handlers";

export const marketRoutes = new Elysia({ prefix: "/api/markets" })
  .use(authMiddleware)
  .get("/", handleListMarkets, {
    query: t.Object({
      status: t.Optional(t.String()),
      category: t.Optional(t.String()),
      search: t.Optional(t.String()),
      sortBy: t.Optional(t.String()),
      order: t.Optional(t.String()),
      page: t.Optional(t.Numeric()),
      limit: t.Optional(t.Numeric()),
      creatorId: t.Optional(t.Numeric()),
    }),
  })
  .get("/stats", handleGetMarketStats, {
    query: t.Object({
      status: t.Optional(t.String()),
      category: t.Optional(t.String()),
      search: t.Optional(t.String()),
    }),
  })
  .get("/:id", handleGetMarket, {
    params: t.Object({
      id: t.Numeric(),
    }),
  })
  .get("/:id/bets", handleGetMarketBets, {
    params: t.Object({
      id: t.Numeric(),
    }),
  })
  .guard(
    {
      beforeHandle({ user, set }) {
        if (!user) {
          set.status = 401;
          return { error: "Unauthorized" };
        }
      },
    },
    (app) =>
      app
        .post("/", handleCreateMarket, {
          body: t.Object({
            title: t.String(),
            description: t.Optional(t.String()),
            outcomes: t.Array(t.String()),
            expiresAt: t.Optional(t.String()),
            category: t.Optional(t.String()),
          }),
        })
        .post("/:id/bets", handlePlaceBet, {
          params: t.Object({
            id: t.Numeric(),
          }),
          body: t.Object({
            outcomeId: t.Numeric(),
            amount: t.Numeric(),
          }),
        })
        .post("/:id/resolve", handleResolveMarket, {
          params: t.Object({
            id: t.Numeric(),
          }),
          body: t.Object({
            outcomeId: t.Number(),
          }),
        })
        .post("/:id/archive", handleArchiveMarket, {
          params: t.Object({
            id: t.Numeric(),
          }),
        })
        .patch("/:id/expiry", handleUpdateMarketExpiry, {
          params: t.Object({
            id: t.Numeric(),
          }),
          body: t.Object({
            expiresAt: t.Optional(t.Nullable(t.String())),
          }),
        }),
  );
