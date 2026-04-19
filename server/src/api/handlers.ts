// Utility: Pagination
function getPagination(query: { page?: number; limit?: number }) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

// Utility: Odds calculation
function calculateOdds(outcomeBets: number, totalMarketBets: number) {
  return totalMarketBets > 0 ? Number(((outcomeBets / totalMarketBets) * 100).toFixed(2)) : 0;
}

import { eq, and, inArray, sql, ne } from "drizzle-orm";
import db from "../db";
import { usersTable, marketsTable, marketOutcomesTable, betsTable } from "../db/schema";
import { hashPassword, verifyPassword, generateSecureApiKey, hashApiKey, type AuthTokenPayload } from "../lib/auth";
import { classifyMarketCategory, normalizeMarketCategory } from "../lib/categorization";
import {
  validateRegistration,
  validateLogin,
  validateMarketCreation,
  validateBet,
  validateProfileUpdate,
} from "../lib/validation";
import { broadcastBetPlacement, broadcastMarketResolution, broadcastMarketUpdate } from "../lib/events";
import { logAuditEvent } from "../lib/audit";

type JwtSigner = {
  sign: (payload: AuthTokenPayload) => Promise<string>;
};

export async function handleRegister({
  body,
  jwt,
  set,
}: {
  body: { username: string; email: string; password: string; inviteCode?: string };
  jwt?: JwtSigner;
  set: { status?: number | string };
}) {
  const username = body.username.trim();
  const email = body.email.trim().toLowerCase();
  const password = body.password;
  const inviteCode = body.inviteCode?.trim();
  const errors = validateRegistration(username, email, password);

  if (errors.length > 0) {
    set.status = 400;
    return { errors };
  }

  const existingUser = await db.query.usersTable.findFirst({
    where: (users, { or, eq }) => or(eq(users.email, email), eq(users.username, username)),
  });

  if (existingUser) {
    set.status = 409;
    return { errors: [{ field: "email", message: "User already exists" }] };
  }

  if (!jwt) {
    set.status = 500;
    return { error: "Authentication service unavailable" };
  }

  // Validate invite code BEFORE creating the user
  const adminInviteCode = process.env.ADMIN_INVITE_CODE?.trim();
  const isAdmin = Boolean(adminInviteCode) && Boolean(inviteCode) && inviteCode === adminInviteCode;

  if (inviteCode && !isAdmin) {
    set.status = 403;
    return { error: "Invalid admin invite code" };
  }

  const passwordHash = await hashPassword(password);

  const newUser = await db.insert(usersTable).values({ username, email, passwordHash }).returning();
  const createdUser = newUser[0];

  if (!createdUser) {
    set.status = 500;
    return { error: "Failed to create user" };
  }

  if (isAdmin) {
    await db.update(usersTable).set({ role: "admin" }).where(eq(usersTable.id, createdUser.id));
  }

  const token = await jwt.sign({ userId: createdUser.id });

  set.status = 201;
  return {
    id: createdUser.id,
    username: createdUser.username,
    email: createdUser.email,
    role: isAdmin ? "admin" : createdUser.role,
    token,
  };
}

export async function handleLogin({
  body,
  jwt,
  set,
}: {
  body: { email: string; password: string };
  jwt?: JwtSigner;
  set: { status?: number | string };
}) {
  const { email, password } = body;
  const errors = validateLogin(email, password);

  if (errors.length > 0) {
    set.status = 400;
    return { errors };
  }

  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, email),
  });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    set.status = 401;
    return { error: "Invalid email or password" };
  }

  if (!jwt) {
    set.status = 500;
    return { error: "Authentication service unavailable" };
  }

  const token = await jwt.sign({ userId: user.id });

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    token,
  };
}

export async function handleCreateMarket({
  body,
  set,
  user,
}: {
  body: { title: string; description?: string; outcomes: string[]; expiresAt?: string; category?: string };
  set: { status?: number | string };
  user: typeof usersTable.$inferSelect | null;
}) {
  if (!user) {
    set.status = 401;
    return { error: "Unauthorized" };
  }

  const title = body.title.trim();
  const description = body.description?.trim() || "";
  const outcomes = body.outcomes.map((outcome) => outcome.trim());
  const expiresAt = body.expiresAt?.trim();
  const category = body.category?.trim();

  const errors = validateMarketCreation(title, description, outcomes);

  if (errors.length > 0) {
    set.status = 400;
    return { errors };
  }

  let parsedExpiry: Date | null = null;
  if (expiresAt) {
    const candidate = new Date(expiresAt);
    if (Number.isNaN(candidate.getTime())) {
      set.status = 400;
      return {
        errors: [
          {
            field: "expiresAt",
            message: "Invalid expiration date format",
          },
        ],
      };
    }
    parsedExpiry = candidate;
  } else {
    // Default to +30 days if not provided
    parsedExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  }

  try {
    const resolvedCategory =
      category && category.length > 0
        ? normalizeMarketCategory(category)
        : classifyMarketCategory(title, description);

    const result = await db.transaction(async (tx) => {
      const marketRows = await tx
        .insert(marketsTable)
        .values({
          title,
          description: description || null,
          createdBy: user.id,
          expiresAt: parsedExpiry,
          category: resolvedCategory,
        })
        .returning();

      const market = marketRows[0];
      if (!market) {
        throw new Error("Failed to create market row");
      }

      const outcomesRows = await tx
        .insert(marketOutcomesTable)
        .values(
          outcomes.map((outcomeTitle: string, index: number) => ({
            marketId: market.id,
            title: outcomeTitle,
            position: index,
          })),
        )
        .returning();

      return { market, outcomesRows };
    });

    set.status = 201;
    void logAuditEvent({
      actorUserId: user.id,
      action: "market.create",
      entityType: "market",
      entityId: result.market.id,
      metadata: {
        outcomeCount: result.outcomesRows.length,
        category: result.market.category,
      },
    });
    return {
      id: result.market.id,
      title: result.market.title,
      description: result.market.description,
      status: result.market.status,
      expiresAt: result.market.expiresAt,
      category: result.market.category,
      outcomes: result.outcomesRows,
    };
  } catch (error) {
    console.error("Failed to create market:", error);
    set.status = 500;
    const details = error instanceof Error ? error.message : String(error);
    const isProduction = process.env.NODE_ENV === "production";
    return {
      error: isProduction ? "Failed to create market" : `Failed to create market: ${details}`,
    };
  }
}

export async function handleListMarkets({
  query,
}: {
  query: {
    status?: string;
    category?: string;
    search?: string;
    sortBy?: string;
    order?: string;
    page?: number;
    limit?: number;
    creatorId?: number;
  };
}) {
  // --- Optimized: handleListMarkets ---
  const allowedSortBy = new Set([
    "createdAt",
    "expiresAt",
    "title",
    "totalMarketBets",
    "participantCount",
  ]);

  const statusFilter = query.status || (query.creatorId ? "all" : "active");
  const creatorIdFilter = query.creatorId ? Number(query.creatorId) : null;
  const categoryFilter = query.category?.trim().toLowerCase();
  const searchFilter = query.search?.trim().toLowerCase();
  const sortBy = allowedSortBy.has(query.sortBy || "") ? (query.sortBy as string) : "createdAt";
  const order = query.order || "desc";
  const { page, limit, offset } = getPagination(query);
  const requiresDerivedSort = sortBy === "totalMarketBets" || sortBy === "participantCount";
  const dbSortBy = ["totalMarketBets", "participantCount"].includes(sortBy) ? "createdAt" : sortBy;

  const whereConditions = statusFilter === "all" ? [] : [eq(marketsTable.status, statusFilter as any)];
  if (categoryFilter && categoryFilter !== "all" && categoryFilter !== "general") {
    whereConditions.push(eq(marketsTable.category, categoryFilter as any));
  }
  if (searchFilter) {
    whereConditions.push(sql`lower(${marketsTable.title}) like ${`%${searchFilter}%`}`);
  }
  if (creatorIdFilter) {
    whereConditions.push(eq(marketsTable.createdBy, creatorIdFilter));
  }
  const whereClause = and(...whereConditions);

  // Efficient SQL count for pagination
  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(marketsTable)
    .where(whereClause);
  const total = countResult[0]?.count ?? 0;

  const markets = await db.query.marketsTable.findMany({
    where: whereClause,
    ...(requiresDerivedSort ? {} : { limit, offset }),
    with: {
      creator: { columns: { username: true } },
      outcomes: { orderBy: (outcomes, { asc }) => asc(outcomes.position) },
      bets: true,
    },
    orderBy: (markets, { asc, desc }) =>
      order === "asc" ? asc((markets as any)[dbSortBy]) : desc((markets as any)[dbSortBy]),
  });

  const enrichedMarkets = markets.map((market) => {
    const betsPerOutcome = market.outcomes.map((outcome) => {
      const totalAmount = market.bets
        .filter((b) => b.outcomeId === outcome.id)
        .reduce((sum: number, b) => sum + b.amount, 0);
      return { outcomeId: outcome.id, totalBets: totalAmount };
    });
    const totalMarketBets = betsPerOutcome.reduce((sum: number, b) => sum + b.totalBets, 0);
    const participantCount = new Set(market.bets.map((b) => b.userId)).size;
    return {
      id: market.id,
      title: market.title,
      status: market.status,
      creator: market.creator?.username,
      createdAt: market.createdAt,
      expiresAt: market.expiresAt,
      isExpired: market.expiresAt ? new Date() > new Date(market.expiresAt) : false,
      outcomes: market.outcomes.map((outcome) => {
        const outcomeBets = betsPerOutcome.find((b) => b.outcomeId === outcome.id)?.totalBets || 0;
        const odds = calculateOdds(outcomeBets, totalMarketBets);
        const participantsForOutcome = new Set(market.bets.filter(b => b.outcomeId === outcome.id).map(b => b.userId)).size;
        const sentiment = totalMarketBets > 0
          ? Number((odds * 0.8 + (participantsForOutcome / Math.max(1, participantCount)) * 20).toFixed(2))
          : 50;
        return {
          id: outcome.id,
          title: outcome.title,
          odds,
          totalBets: outcomeBets,
          likelihood: sentiment,
        };
      }),
      totalMarketBets,
      participantCount,
      assetSymbol: market.assetSymbol,
      category: market.category,
      resolvedOutcomeId: market.resolvedOutcomeId,
    };
  });

  if (sortBy === "totalMarketBets") {
    enrichedMarkets.sort((a, b) =>
      order === "asc" ? a.totalMarketBets - b.totalMarketBets : b.totalMarketBets - a.totalMarketBets,
    );
  } else if (sortBy === "participantCount") {
    enrichedMarkets.sort((a, b) =>
      order === "asc" ? a.participantCount - b.participantCount : b.participantCount - a.participantCount,
    );
  }

  const paginatedMarkets = requiresDerivedSort ? enrichedMarkets.slice(offset, offset + limit) : enrichedMarkets;

  return {
    markets: paginatedMarkets,
    pagination: {
      page,
      limit,
      total,
      hasMore: offset + limit < total,
    },
  };
}

export async function handleGetMarketStats({
  query,
}: {
  query: {
    status?: string;
    category?: string;
    search?: string;
  };
}) {
  const statusFilter = query.status || "active";
    const categoryFilter = query.category?.trim().toLowerCase();
    const searchFilter = query.search?.trim().toLowerCase();

    const whereConditions = [eq(marketsTable.status, statusFilter as any)];

    if (categoryFilter && categoryFilter !== "all" && categoryFilter !== "general") {
      whereConditions.push(eq(marketsTable.category, categoryFilter as any));
    }

    if (searchFilter) {
      whereConditions.push(sql`lower(${marketsTable.title}) like ${`%${searchFilter}%`}`);
    }

    const whereClause = and(...whereConditions);

    const filteredMarkets = await db.query.marketsTable.findMany({
      where: whereClause,
      columns: {
        id: true,
      },
    });

    const marketIds = filteredMarkets.map((market) => market.id);

    if (marketIds.length === 0) {
      return {
        totalMarkets: 0,
        totalVolume: 0,
        totalParticipants: 0,
      };
    }

    const marketBets = await db.query.betsTable.findMany({
      where: inArray(betsTable.marketId, marketIds),
      columns: {
        amount: true,
        userId: true,
      },
    });

    const totalVolume = marketBets.reduce((sum, bet) => sum + bet.amount, 0);
    const totalParticipants = new Set(marketBets.map((bet) => bet.userId)).size;

    return {
      totalMarkets: marketIds.length,
      totalVolume: Number(totalVolume.toFixed(2)),
      totalParticipants,
    };
}

export async function handleGetMarket({
  params,
  set,
}: {
  params: { id: number };
  set: { status?: number | string };
}) {
  try {
    const market = await db.query.marketsTable.findFirst({
      where: eq(marketsTable.id, params.id),
      with: {
        creator: {
          columns: { username: true },
        },
        outcomes: {
          orderBy: (outcomes, { asc }) => asc(outcomes.position),
        },
        bets: {
          with: {
            user: {
              columns: { id: true, username: true },
            },
          },
        },
      },
    });

    if (!market) {
      set.status = 404;
      return { error: "Market not found" };
    }

    const betsPerOutcome = market.outcomes.map((outcome) => {
      const totalAmount = market.bets
        .filter((b) => b.outcomeId === outcome.id)
        .reduce((sum: number, b) => sum + b.amount, 0);
      return { outcomeId: outcome.id, totalBets: totalAmount };
    });

    const totalMarketBets = betsPerOutcome.reduce((sum: number, b) => sum + b.totalBets, 0);
    const participantCount = new Set(market.bets.map((b) => b.userId)).size;

    return {
      id: market.id,
      title: market.title,
      description: market.description,
      status: market.status,
      expiresAt: market.expiresAt,
      isExpired: market.expiresAt ? new Date() > new Date(market.expiresAt) : false,
      creatorId: market.createdBy,
      creator: market.creator?.username,
      assetSymbol: market.assetSymbol,
      category: market.category,
      resolvedOutcomeId: market.resolvedOutcomeId,
      participantCount,
      outcomes: market.outcomes.map((outcome) => {
        const outcomeBets = betsPerOutcome.find((b) => b.outcomeId === outcome.id)?.totalBets || 0;
        const odds =
          totalMarketBets > 0 ? Number(((outcomeBets / totalMarketBets) * 100).toFixed(2)) : 0;

        return {
          id: outcome.id,
          title: outcome.title,
          odds,
          totalBets: outcomeBets,
        };
      }),
      totalMarketBets,
    };
  } catch (error) {
    console.error("Critical error in handleGetMarket:", error);
    set.status = 500;
    return { error: "Failed to load market data" };
  }
}

export async function handleUpdateMarketExpiry({
  params,
  body,
  set,
  user,
}: {
  params: { id: number };
  body: { expiresAt?: string | null };
  set: { status?: number | string };
  user: typeof usersTable.$inferSelect | null;
}) {
  if (!user) {
    set.status = 401;
    return { error: "Unauthorized" };
  }

  const market = await db.query.marketsTable.findFirst({
    where: eq(marketsTable.id, params.id),
  });

  if (!market) {
    set.status = 404;
    return { error: "Market not found" };
  }

  if (market.status !== "active") {
    set.status = 400;
    return { error: "Only active markets can be updated" };
  }

  const canEdit = user.role === "admin" || market.createdBy === user.id;
  if (!canEdit) {
    set.status = 403;
    return { error: "Forbidden: Only the market creator or admin can update the closing date" };
  }

  const rawExpiresAt = body.expiresAt;
  let parsedExpiry: Date | null = null;
  if (typeof rawExpiresAt === "string" && rawExpiresAt.trim() !== "") {
    const candidate = new Date(rawExpiresAt.trim());
    if (Number.isNaN(candidate.getTime())) {
      set.status = 400;
      return {
        errors: [
          {
            field: "expiresAt",
            message: "Invalid expiration date format",
          },
        ],
      };
    }
    parsedExpiry = candidate;
  }

  const [updated] = await db
    .update(marketsTable)
    .set({ expiresAt: parsedExpiry })
    .where(eq(marketsTable.id, params.id))
    .returning({ id: marketsTable.id, expiresAt: marketsTable.expiresAt });

  return {
    success: true,
    id: updated?.id ?? params.id,
    expiresAt: updated?.expiresAt ?? parsedExpiry,
  };
}

export async function handlePlaceBet({
  params,
  body,
  set,
  user,
}: {
  params: { id: number };
  body: { outcomeId: number; amount: number };
  set: { status?: number | string };
  user: typeof usersTable.$inferSelect | null;
}) {
  if (!user) {
    set.status = 401;
    return { error: "Unauthorized" };
  }

  if (user.role === "admin") {
    set.status = 403;
    return { error: "Admins are not allowed to place bets" };
  }

  const marketId = params.id;
  const { outcomeId, amount } = body;
  const amountValue = Number(amount);
  const errors = validateBet(amount);

  if (errors.length > 0) {
    set.status = 400;
    return { errors };
  }

  // Defensive guard: never allow zero or negative bets even if upstream validation changes.
  if (!Number.isFinite(amountValue) || amountValue <= 0) {
    set.status = 400;
    return { error: "Bet amount must be greater than 0" };
  }

  const market = await db.query.marketsTable.findFirst({
    where: eq(marketsTable.id, marketId),
  });

  if (!market) {
    set.status = 404;
    return { error: "Market not found" };
  }

  if (market.status !== "active") {
    set.status = 400;
    return { error: "Market is not active" };
  }

  if (market.expiresAt && new Date() > new Date(market.expiresAt)) {
    set.status = 400;
    return { error: "Market has expired and is closed for betting" };
  }

  const outcome = await db.query.marketOutcomesTable.findFirst({
    where: and(eq(marketOutcomesTable.id, outcomeId), eq(marketOutcomesTable.marketId, marketId)),
  });

  if (!outcome) {
    set.status = 404;
    return { error: "Outcome not found" };
  }

  const result = await db.transaction(async (tx) => {
    const updatedUsers = await tx
      .update(usersTable)
      .set({
        balance: sql`${usersTable.balance} - ${amountValue}`,
      })
      .where(and(eq(usersTable.id, user.id), sql`${usersTable.balance} >= ${amountValue}`))
      .returning({
        balance: usersTable.balance,
      });

    if (updatedUsers.length === 0) {
      return { error: "insufficient_balance" };
    }

    const betRows = await tx
      .insert(betsTable)
      .values({
        userId: user.id,
        marketId,
        outcomeId,
        amount: amountValue,
      })
      .returning();

    const bet = betRows[0];
    if (!bet) {
      throw new Error("create_failed");
    }

    return {
      bet,
      newBalance: updatedUsers[0]!.balance,
    };
  });

  if ("error" in result && result.error === "insufficient_balance") {
    set.status = 402;
    return { error: "Insufficient balance to place this bet" };
  }

  if ("error" in result || !result.bet) {
    set.status = 500;
    return { error: "Failed to place bet" };
  }

  const bet = result.bet;

  // Fetch market title and outcome title for the SSE event
  const marketForBroadcast = await db.query.marketsTable.findFirst({
    where: eq(marketsTable.id, marketId),
    columns: { title: true },
  });
  const outcomeForBroadcast = await db.query.marketOutcomesTable.findFirst({
    where: eq(marketOutcomesTable.id, outcomeId),
    columns: { title: true },
  });
  broadcastBetPlacement({
    marketId,
    outcomeId,
    amount: bet.amount,
    marketTitle: marketForBroadcast?.title ?? `Market #${marketId}`,
    outcomeTitle: outcomeForBroadcast?.title ?? `Outcome #${outcomeId}`,
    username: user.username,
  });
  broadcastMarketUpdate(marketId);

  set.status = 201;
  void logAuditEvent({
    actorUserId: user.id,
    action: "bet.place",
    entityType: "bet",
    entityId: bet.id,
    metadata: {
      marketId,
      outcomeId,
      amount: bet.amount,
    },
  });
  return {
    id: bet.id,
    userId: bet.userId,
    marketId: bet.marketId,
    outcomeId: bet.outcomeId,
    amount: bet.amount,
    newBalance: result.newBalance,
  };
}

export async function handleGetUserProfile({
  user: authUser,
  query,
  params,
  set,
}: {
  user: typeof usersTable.$inferSelect | null;
  query: { page?: number; limit?: number; betStatus?: string };
  params?: { id?: string };
  set?: { status?: number | string };
}) {
  try {
    const targetUserId = params?.id ? Number(params.id) : authUser?.id;

    if (params?.id && isNaN(Number(params.id))) {
      if (set) set.status = 400;
      return { error: "Invalid user ID formulation" };
    }

    if (!targetUserId || isNaN(targetUserId)) {
      if (set) set.status = 401;
      return { error: "authentication_required" };
    }


  const targetUser = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, targetUserId),
  });

  if (!targetUser) {
    if (set) set.status = 404;
    return { error: "User not found", success: false };
  }

  // FIX: Declare isOwner immediately after targetUser is loaded
  const isOwner = authUser?.id === targetUser.id;

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const offset = (page - 1) * limit;
  const betStatus = query.betStatus || "all";

  const allBets = await db.query.betsTable.findMany({
    where: eq(betsTable.userId, targetUser.id),
    orderBy: (bets, { desc }) => desc(bets.createdAt),
    with: {
      market: {
        with: {
          outcomes: true,
          resolvedOutcome: true,
          bets: true,
        },
      },
      outcome: true,
    },
  });

  const isAdminTarget = targetUser.role === "admin";

  const filteredBets = (isAdminTarget && !isOwner ? [] : allBets).filter((bet) => {
    const isExpired = bet.market.expiresAt && new Date() > new Date(bet.market.expiresAt);
    const showsAsActive = bet.market.status === "active" && !isExpired;
    
    if (betStatus === "active") return showsAsActive;
    if (betStatus === "resolved") return bet.market.status === "resolved" || isExpired;
    return true;
  });

  const total = filteredBets.length;
  const bets = filteredBets.slice(offset, offset + limit);

  const enrichedBets = bets.map((bet) => {
    const isResolved = bet.market.status === "resolved";
    const isRefunded = isResolved && bet.market.resolvedOutcomeId == null;
    const isWinner = isResolved && !isRefunded && bet.outcomeId === bet.market.resolvedOutcomeId;
    
    const totalMarketBets = bet.market.bets.reduce((acc, b) => acc + Number(b.amount), 0);
    const outcomePool = bet.market.bets
      .filter((b) => b.outcomeId === bet.outcomeId)
      .reduce((acc, b) => acc + Number(b.amount), 0);
    
    const winningPool = isResolved && bet.market.resolvedOutcomeId
      ? bet.market.bets
          .filter((b) => b.outcomeId === bet.market.resolvedOutcomeId)
          .reduce((acc, b) => acc + Number(b.amount), 0)
      : 0;
            
    const payout = isResolved
      ? isRefunded
        ? bet.amount
        : isWinner && winningPool > 0
          ? Number((totalMarketBets * (Number(bet.amount) / winningPool)).toFixed(2))
          : 0
      : undefined;
      
    const realizedPnL = isResolved
      ? isRefunded
        ? 0
        : Number(((payout || 0) - Number(bet.amount)).toFixed(2))
      : undefined;
      
    const outcomes = bet.market.outcomes.map((outcome: any) => {
      const outcomeTotal = bet.market.bets
        .filter((b) => b.outcomeId === outcome.id)
        .reduce((acc, b) => acc + Number(b.amount), 0);
      const odds = totalMarketBets > 0 ? Number(((outcomeTotal / totalMarketBets) * 100).toFixed(2)) : 0;

      return {
        id: outcome.id,
        title: outcome.title,
        odds,
        totalBets: outcomeTotal,
      };
    });

    return {
      id: bet.id,
      amount: bet.amount,
      createdAt: bet.createdAt,
      marketId: bet.marketId,
      outcomeId: bet.outcomeId,
      market: {
        id: bet.marketId,
        title: bet.market.title,
        status: bet.market.status,
        totalMarketBets,
        outcomes,
      },
      outcome: bet.outcome.title,
      isResolved,
      isWinner,
      isRefunded,
      payout,
      realizedPnL,
      status: isResolved ? (isRefunded ? "refunded" : isWinner ? "won" : "lost") : "pending",
      potentialPayout: !isResolved ? (() => {
        if (outcomePool <= 0) return Number(bet.amount);
        const payoutVal = (Number(bet.amount) / outcomePool) * totalMarketBets;
        return Number(payoutVal.toFixed(2));
      })() : 0,
      currentOdds: !isResolved ? (() => {
        if (outcomePool <= 0) return 2.0;
        return Number((totalMarketBets / outcomePool).toFixed(2));
      })() : 1.0,
    };
  });

    return {
      user: {
        id: targetUser.id,
        username: targetUser.username,
        balance: isAdminTarget ? 0 : targetUser.balance,
        role: targetUser.role,
        avatarUrl: targetUser.avatarUrl,
        bio: targetUser.bio,
        // Sensitive fields only for owner.
        // NOTE: apiKey in the DB is the SHA-256 hash — never expose it.
        // hasApiKey tells the client whether a key exists without revealing the hash.
        ...(isOwner ? { email: targetUser.email, hasApiKey: Boolean(targetUser.apiKey) } : {}),
      },
      bets: enrichedBets,
      pagination: {
        page,
        limit,
        total,
        hasMore: offset + limit < total,
      },
    };
  } catch (error) {
    console.error("Critical error in handleGetUserProfile:", error);
    if (set) set.status = 500;
    return { error: "Failed to load user profile" };
  }
}

export async function handleUpdateUser({
  user,
  body,
  set,
}: {
  user: typeof usersTable.$inferSelect | null;
  body: { username?: string; avatarUrl?: string; bio?: string };
  set: { status?: number | string };
}) {
  if (!user) {
    set.status = 401;
    return { error: "Unauthorized" };
  }

  const { username, avatarUrl, bio } = body;
  const normalizedUsername = username !== undefined ? username.trim() : undefined;
  const normalizedAvatarUrl = avatarUrl !== undefined ? avatarUrl.trim() : undefined;
  const normalizedBio = bio !== undefined ? bio.trim() : undefined;

  const errors = validateProfileUpdate(normalizedUsername, normalizedAvatarUrl, normalizedBio);
  if (errors.length > 0) {
    set.status = 400;
    return { errors };
  }

  try {
    await db
      .update(usersTable)
      .set({
        ...(normalizedUsername ? { username: normalizedUsername } : {}),
        ...(normalizedAvatarUrl !== undefined ? { avatarUrl: normalizedAvatarUrl } : {}),
        ...(normalizedBio !== undefined ? { bio: normalizedBio } : {}),
        updatedAt: new Date(),
      })
      .where(eq(usersTable.id, user.id));

    void logAuditEvent({
      actorUserId: user.id,
      action: "user.profile.update",
      entityType: "user",
      entityId: user.id,
      metadata: {
        usernameUpdated: normalizedUsername !== undefined,
        avatarUpdated: normalizedAvatarUrl !== undefined,
        bioUpdated: normalizedBio !== undefined,
      },
    });

    return { success: true };
  } catch (err: any) {
    console.error("Critical error in handleUpdateUser:", err);
    if (err.message.includes("UNIQUE constraint failed: users.username")) {
      set.status = 400;
      return { error: "Username already taken" };
    }
    set.status = 500;
    const isProduction = process.env.NODE_ENV === "production";
    return {
      error: isProduction ? "Failed to update profile" : `Failed to update profile: ${err.message || "unknown error"}`,
    };
  }
}

export async function handleGetLeaderboard({
  query,
  set,
}: {
  query: { page?: number; limit?: number; q?: string };
  set: { status?: number | string };
}) {
  try {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const offset = (page - 1) * limit;
    const search = (query.q || "").trim().toLowerCase();

    const users = await db.query.usersTable.findMany({
      where: ne(usersTable.role, "admin"),
      columns: { id: true, username: true, avatarUrl: true },
    });

    const resolvedMarkets = await db.query.marketsTable.findMany({
      where: eq(marketsTable.status, "resolved"),
      with: { bets: { columns: { userId: true, outcomeId: true, amount: true } } },
      columns: { id: true, resolvedOutcomeId: true },
    });

    // Aggregate winnings per user in JS — efficient enough for demo scale
    const winningsByUser = new Map<number, number>();
    for (const market of resolvedMarkets) {
      if (market.resolvedOutcomeId == null) continue;
      const winningBets = market.bets.filter((b) => b.outcomeId === market.resolvedOutcomeId);
      const totalPool = market.bets.reduce((sum, b) => sum + b.amount, 0);
      const totalWinningBets = winningBets.reduce((sum, b) => sum + b.amount, 0);
      if (totalWinningBets <= 0) continue;
      for (const bet of winningBets) {
        const payout = totalPool * (bet.amount / totalWinningBets);
        winningsByUser.set(bet.userId, (winningsByUser.get(bet.userId) ?? 0) + payout);
      }
    }

    const ranked = users
      .map((u) => ({
        id: u.id,
        username: u.username,
        avatarUrl: u.avatarUrl,
        totalWinnings: Number((winningsByUser.get(u.id) ?? 0).toFixed(2)),
      }))
      .sort((a, b) => b.totalWinnings - a.totalWinnings || a.username.localeCompare(b.username));

    const filtered = search ? ranked.filter((u) => u.username.toLowerCase().includes(search)) : ranked;

    return {
      users: filtered.slice(offset, offset + limit),
      pagination: { page, limit, total: filtered.length, hasMore: offset + limit < filtered.length },
    };
  } catch (error) {
    console.error("Critical error in handleGetLeaderboard:", error);
    if (set) set.status = 500;
    return { error: "Failed to load leaderboard" };
  }
}

export async function handleGenerateApiKey({
  user,
  set,
}: {
  user: typeof usersTable.$inferSelect | null;
  set: { status?: number | string };
}) {
  if (!user) {
    set.status = 401;
    return { error: "Unauthorized" };
  }
  const plainKey = generateSecureApiKey();
  const apiKeyHash = hashApiKey(plainKey);
  await db.update(usersTable).set({ apiKey: apiKeyHash }).where(eq(usersTable.id, user.id));
  void logAuditEvent({
    actorUserId: user.id,
    action: "user.api_key.generate",
    entityType: "user",
    entityId: user.id,
  });
  return { apiKey: plainKey };
}

export async function handleResolveMarket({
  params,
  body,
  set,
  user,
}: {
  params: { id: number };
  body: { outcomeId: number };
  set: { status?: number | string };
  user: typeof usersTable.$inferSelect | null;
}) {
  if (!user) {
    set.status = 401;
    return { error: "Unauthorized" };
  }
  if (user.role !== "admin") {
    set.status = 403;
    return { error: "Forbidden: Admin only" };
  }

  const marketId = params.id;
  const { outcomeId } = body;

  try {
    const market = await db.query.marketsTable.findFirst({
      where: eq(marketsTable.id, marketId),
      with: {
        outcomes: true,
        bets: true,
      },
    });

    if (!market) {
      set.status = 404;
      return { error: "Market not found" };
    }

    if (market.status !== "active") {
      set.status = 400;
      return { error: "Market is already resolved" };
    }

    const winningOutcome = market.outcomes.find((o) => o.id === outcomeId);
    if (!winningOutcome) {
      set.status = 400;
      return { error: "Invalid outcome ID" };
    }

    const totalPool = market.bets.reduce((sum: number, b) => sum + b.amount, 0);
    const winningBets = market.bets.filter((b) => b.outcomeId === outcomeId);
    const totalWinningBets = winningBets.reduce((sum: number, b) => sum + b.amount, 0);

    await db.transaction(async (tx) => {
      // 1. Mark market as resolved
      await tx
        .update(marketsTable)
        .set({
          status: "resolved",
          resolvedOutcomeId: outcomeId,
          resolvedAt: new Date(),
          resolvedBy: user.id,
        })
        .where(eq(marketsTable.id, marketId));

      // 2. Distribute payouts
      if (totalWinningBets > 0) {
        // Aggregate payouts by user to minimize database writes
        const userPayoutsRaw = new Map<number, number>();
        
        for (const bet of winningBets) {
          const share = bet.amount / totalWinningBets;
          const payout = totalPool * share;
          userPayoutsRaw.set(bet.userId, (userPayoutsRaw.get(bet.userId) || 0) + payout);
        }

        // Apply "Cent Guard" (Financial Rounding)
        // We round to 2 decimal places to match real-world currency units
        const userPayoutsRounded = new Map<number, number>();
        let totalDistributedCents = 0;
        const targetTotalCents = Math.round(totalPool * 100);

        for (const [userId, rawPayout] of userPayoutsRaw.entries()) {
          const roundedPayout = Math.round(rawPayout * 100) / 100;
          userPayoutsRounded.set(userId, roundedPayout);
          totalDistributedCents += Math.round(roundedPayout * 100);
        }

        // 3. Dust Distribution (Rounding Residuals)
        // If there's a 1-2 cent discrepancy due to rounding, give it to the largest winner
        const dustCents = targetTotalCents - totalDistributedCents;
        if (dustCents !== 0) {
          let largestPayoutId = -1;
          let maxPayout = -1;
          for (const [userId, payout] of userPayoutsRounded.entries()) {
            if (payout > maxPayout) {
              maxPayout = payout;
              largestPayoutId = userId;
            }
          }
          
          if (largestPayoutId !== -1) {
            const current = userPayoutsRounded.get(largestPayoutId) || 0;
            userPayoutsRounded.set(largestPayoutId, current + (dustCents / 100));
          }
        }

        // Perform one update per unique winning user
        for (const [userId, payout] of userPayoutsRounded.entries()) {
          await tx
            .update(usersTable)
            .set({
              balance: sql`balance + ${payout}`,
            })
            .where(eq(usersTable.id, userId));
        }
      }
    });

    broadcastMarketResolution(marketId, outcomeId);
    broadcastMarketUpdate(marketId);

    void logAuditEvent({
      actorUserId: user.id,
      action: "market.resolve",
      entityType: "market",
      entityId: marketId,
      metadata: {
        outcomeId,
        totalPool,
        winnerCount: winningBets.length,
      },
    });

    return { success: true, message: "Market resolved and payouts distributed" };
  } catch (error) {
    console.error("Critical error in handleResolveMarket:", error);
    set.status = 500;
    return { error: "Failed to resolve market. Please check server logs." };
  }
}

export async function handleArchiveMarket({
  params,
  set,
  user,
}: {
  params: { id: number };
  set: { status?: number | string };
  user: typeof usersTable.$inferSelect | null;
}) {
  if (!user) {
    set.status = 401;
    return { error: "Unauthorized" };
  }
  if (user.role !== "admin") {
    set.status = 403;
    return { error: "Forbidden: Admin only" };
  }

  const marketId = params.id;

  try {
    const market = await db.query.marketsTable.findFirst({
      where: eq(marketsTable.id, marketId),
      with: {
        bets: true,
      },
    });

    if (!market) {
      set.status = 404;
      return { error: "Market not found" };
    }

    if (market.status !== "active") {
      set.status = 400;
      return { error: "Only active markets can be archived" };
    }

    await db.transaction(async (tx) => {
      // 1. Mark as resolved (no winner)
      await tx
        .update(marketsTable)
        .set({
          status: "resolved",
          resolvedAt: new Date(),
        })
        .where(eq(marketsTable.id, marketId));

      // 2. Refund all bets
      // Aggregate refunds by user to minimize database writes
      const userRefunds = new Map<number, number>();
      
      for (const bet of market.bets) {
        // Strict rounding for refunds too
        const refund = Math.round(bet.amount * 100) / 100;
        userRefunds.set(bet.userId, (userRefunds.get(bet.userId) || 0) + refund);
      }

      // Perform one update per unique participant
      for (const [userId, refundAmount] of userRefunds.entries()) {
        await tx
          .update(usersTable)
          .set({
            balance: sql`balance + ${refundAmount}`,
          })
          .where(eq(usersTable.id, userId));
      }
    });

    broadcastMarketResolution(marketId, -1);
    broadcastMarketUpdate(marketId);

    void logAuditEvent({
      actorUserId: user.id,
      action: "market.archive",
      entityType: "market",
      entityId: marketId,
      metadata: {
        refundedBets: market.bets.length,
      },
    });

    return { success: true, message: "Market archived and funds refunded" };
  } catch (error) {
    console.error("Critical error in handleArchiveMarket:", error);
    set.status = 500;
    return { error: "Failed to archive market and process refunds." };
  }
}

export async function handleGetMarketBets({
  params,
}: {
  params: { id: number };
}) {
  const bets = await db.query.betsTable.findMany({
    where: eq(betsTable.marketId, params.id),
    orderBy: (bets, { desc }) => desc(bets.createdAt),
    with: {
      user: {
        columns: { id: true, username: true },
      },
      outcome: true,
      market: {
        columns: { status: true, resolvedOutcomeId: true },
        with: {
          bets: true,
        },
      },
    },
  });

  return bets.map((bet) => {
    const isResolved = bet.market.status === "resolved";
    const isRefunded = isResolved && bet.market.resolvedOutcomeId == null;
    const isWinner = isResolved && !isRefunded && bet.outcomeId === bet.market.resolvedOutcomeId;
    const totalMarketBets = bet.market.bets.reduce((acc, b) => acc + Number(b.amount), 0);
    const winningPool = isResolved && bet.market.resolvedOutcomeId ?
      bet.market.bets.filter(b => b.outcomeId === bet.market.resolvedOutcomeId).reduce((acc, b) => acc + Number(b.amount), 0) : 0;
    const payout = isResolved ? (isRefunded ? Number(bet.amount) : (isWinner && winningPool > 0 ? (totalMarketBets * (Number(bet.amount) / winningPool)) : 0)) : 0;
    const status = isResolved ? (isRefunded ? "refunded" : isWinner ? "won" : "lost") : "pending";
    return {
      id: bet.id,
      userId: bet.userId || bet.user?.id,
      profile_id: bet.userId || bet.user?.id,
      username: bet.user?.username || `User #${bet.userId || "Unknown"}`,
      outcome: bet.outcome?.title || "Unknown",
      amount: Number(bet.amount),
      createdAt: bet.createdAt,
      status,
      isWinner,
      isRefunded,
      payout,
    };
  });
}

export async function handleGetMyBets({
  query,
  user,
  set,
}: {
  query: { page?: number; status?: string; createdOnly?: string };
  user: typeof usersTable.$inferSelect | null;
  set: { status?: number | string };
}) {
  if (!user) {
    set.status = 401;
    return { error: "Unauthorized" };
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = 20;
  const offset = (page - 1) * limit;
  const statusFilter = query.status || "all";
  const createdOnly = query.createdOnly === "true";

  const bets = await db.query.betsTable.findMany({
    where: (bets, { eq }) => eq(bets.userId, user.id),
    orderBy: (bets, { desc }) => desc(bets.createdAt),
    with: {
      market: {
        with: {
          bets: true,
        },
      },
      outcome: true,
    },
  });

  const sourceBets = createdOnly
    ? bets.filter((bet) => bet.market.createdBy === user.id)
    : bets;

  const enrichedBets = sourceBets.map((bet) => {
    const isResolved = bet.market.status === "resolved";
    const isRefunded = isResolved && bet.market.resolvedOutcomeId == null;
    const isWinner = isResolved && !isRefunded && bet.outcomeId === bet.market.resolvedOutcomeId;
    
    const totalMarketBets = bet.market.bets.reduce((acc, b) => acc + b.amount, 0);
    const winningPool = isResolved && bet.market.resolvedOutcomeId ? 
      bet.market.bets.filter(b => b.outcomeId === bet.market.resolvedOutcomeId).reduce((acc, b) => acc + b.amount, 0) : 0;
    
    const payout = isResolved ? (isRefunded ? bet.amount : (isWinner && winningPool > 0 ? (totalMarketBets * (bet.amount / winningPool)) : 0)) : 0;
    const realizedPnL = isResolved ? Number((payout - bet.amount).toFixed(2)) : 0;
    const status = isResolved ? (isRefunded ? "refunded" : isWinner ? "won" : "lost") : "pending";

    return {
      id: bet.id,
      bet_id: bet.id,
      market_id: bet.marketId,
      market_title: bet.market.title,
      market_creator_id: bet.market.createdBy,
      outcome_id: bet.outcomeId,
      outcome_title: bet.outcome.title,
      amount: bet.amount,
      status,
      realized_pnl: realizedPnL,
      potential_payout: !isResolved ? (totalMarketBets > 0 ? (() => {
          const outcomeBets = bet.market.bets.filter(b => b.outcomeId === bet.outcomeId).reduce((acc, b) => acc + b.amount, 0);
          return (bet.amount / outcomeBets) * totalMarketBets;
      })() : bet.amount) : 0,
      current_odds: !isResolved ? (totalMarketBets > 0 ? (() => {
          const outcomeBets = bet.market.bets.filter(b => b.outcomeId === bet.outcomeId).reduce((acc, b) => acc + b.amount, 0);
          return totalMarketBets / outcomeBets;
      })() : 2.0) : 1.0,
      created_at: bet.createdAt,
    };
  });

  const filtered = enrichedBets.filter((bet) => {
    const market = bets.find(b => b.id === bet.id)?.market;
    const isExpired = market?.expiresAt && new Date() > new Date(market.expiresAt);
    const showsAsActive = bet.status === "pending" && !isExpired;

    if (statusFilter === "active") return showsAsActive;
    if (statusFilter === "resolved") return bet.status !== "pending" || isExpired;
    return true;
  });

  const total = filtered.length;
  const paginated = filtered.slice(offset, offset + limit);

  return {
    bets: paginated,
    pagination: {
      page,
      limit,
      total,
      hasMore: offset + limit < total,
    },
  };
}

export async function handlePlaceBetFlat({
  body,
  set,
  user,
}: {
  body: { market_id: number; outcome_id: number; amount: number };
  set: { status?: number | string };
  user: typeof usersTable.$inferSelect | null;
}) {
  if (!user) {
    set.status = 401;
    return { error: "Unauthorized" };
  }

  // Map to the existing nested-logic handler
  const result: any = await handlePlaceBet({
    params: { id: body.market_id },
    body: { outcomeId: body.outcome_id, amount: body.amount },
    set,
    user,
  });

  if (result.error) return result;

  return {
    bet_id: result.id,
    market_id: result.marketId,
    outcome_id: result.outcomeId,
    amount: result.amount,
    new_balance: result.newBalance,
  };
}



