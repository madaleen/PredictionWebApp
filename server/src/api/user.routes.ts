import { Elysia, t } from "elysia";
import { authMiddleware } from "../middleware/auth.middleware";
import { handleGetUserProfile, handleGetLeaderboard, handleGenerateApiKey, handleUpdateUser } from "./handlers";

export const userRoutes = new Elysia({ prefix: "/api/users" })
  .use(authMiddleware)
  .get("/leaderboard", handleGetLeaderboard, {
    query: t.Object({
      page: t.Optional(t.Numeric()),
      limit: t.Optional(t.Numeric()),
      q: t.Optional(t.String()),
    }),
  })
  .get("/profile/:id", handleGetUserProfile, {
    params: t.Object({
      id: t.String(),
    }),
    query: t.Object({
      page: t.Optional(t.Numeric()),
      limit: t.Optional(t.Numeric()),
      betStatus: t.Optional(t.String()),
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
        .get("/profile", handleGetUserProfile, {
          query: t.Object({
            page: t.Optional(t.Numeric()),
            limit: t.Optional(t.Numeric()),
            betStatus: t.Optional(t.String()),
          }),
        })
        .patch("/profile", handleUpdateUser, {
          body: t.Object({
            username: t.Optional(t.String({ minLength: 3, maxLength: 30 })),
            avatarUrl: t.Optional(t.String({ maxLength: 1000000 })),
            bio: t.Optional(t.String({ maxLength: 280 })),
          }),
        })
        .post("/api-key", handleGenerateApiKey),
  );
