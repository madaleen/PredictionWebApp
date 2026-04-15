const isServer = typeof window === "undefined";
const API_BASE_URL = isServer
  ? (process.env.VITE_API_URL || "http://server:4000")
  : ((import.meta as any).env?.VITE_API_URL || "http://localhost:4000");

// Types
export interface Market {
  id: number;
  title: string;
  description?: string;
  status: "active" | "resolved";
  creatorId?: number;
  creator?: string;
  createdAt: string;
  expiresAt?: string;
  isExpired?: boolean;
  outcomes: MarketOutcome[];
  totalMarketBets: number;
  participantCount: number;
  assetSymbol?: string;
  category?: string;
  resolvedOutcomeId?: number;
}

export interface MarketOutcome {
  id: number;
  title: string;
  odds: number;
  totalBets: number;
  likelihood?: number;
}

export interface BetMarketOutcome {
  id: number;
  title: string;
  odds: number;
  totalBets: number;
}

export interface User {
  id: number;
  username: string;
  email?: string;
  token?: string;
  balance: number;
  role: "user" | "admin";
  /** True if the user has an API key set. Plain key is only available immediately after generation. */
  hasApiKey?: boolean;
  avatarUrl?: string;
  bio?: string;
}

export interface Bet {
  id: number;
  userId: number;
  marketId: number;
  outcomeId: number;
  amount: number;
  createdAt: string;
  market?: {
    id: number;
    title: string;
    status: string;
    creatorId?: number;
    totalMarketBets?: number;
    outcomes?: BetMarketOutcome[];
  };
  outcome?: string;
  isResolved?: boolean;
  isWinner?: boolean;
  isRefunded?: boolean;
  payout?: number;
  realizedPnL?: number;
  potentialPayout?: number;
  currentOdds?: number;
  status: "pending" | "won" | "lost" | "refunded";
}

export interface ProfileData {
  user: User;
  bets: Bet[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

type RawProfileBet = Bet & {
  bet_id?: number;
  market_id?: number;
  market_title?: string;
  market_creator_id?: number;
  outcome_id?: number;
  outcome_title?: string;
  created_at?: string;
  realized_pnl?: number;
  potential_payout?: number;
  current_odds?: number;
};

function normalizeProfileBet(raw: RawProfileBet): Bet {
  return {
    id: raw.id ?? raw.bet_id ?? 0,
    userId: raw.userId ?? 0,
    marketId: raw.marketId ?? raw.market_id ?? 0,
    outcomeId: raw.outcomeId ?? raw.outcome_id ?? 0,
    amount: Number(raw.amount ?? 0),
    createdAt: raw.createdAt ?? raw.created_at ?? new Date(0).toISOString(),
    market:
      raw.market ??
      (raw.market_id
        ? {
            id: raw.market_id,
            title: raw.market_title ?? "Market",
            status: "active",
            creatorId: raw.market_creator_id,
          }
        : undefined),
    outcome: raw.outcome ?? raw.outcome_title,
    isResolved: raw.isResolved,
    isWinner: raw.isWinner,
    isRefunded: raw.isRefunded,
    payout: raw.payout,
    realizedPnL: raw.realizedPnL ?? raw.realized_pnl,
    potentialPayout: raw.potentialPayout ?? raw.potential_payout,
    currentOdds: raw.currentOdds ?? raw.current_odds,
    status: raw.status ?? "pending",
  };
}

export interface LeaderboardUser {
  id: number;
  username: string;
  avatarUrl?: string;
  totalWinnings: number;
}

export interface MarketStats {
  totalMarkets: number;
  totalVolume: number;
  totalParticipants: number;
}

export interface ListMarketsResponse {
  markets: Market[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

// API Client
class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private getAuthHeader(): Record<string, string> {
    if (typeof localStorage === "undefined") return {};
    const token = localStorage.getItem("auth_token");
    if (!token) return {};
    return { Authorization: `Bearer ${token}` };
  }

  private getApiKeyHeader(apiKey?: string): Record<string, string> {
    if (!apiKey) return {};
    return { Authorization: `ApiKey ${apiKey}` };
  }

  private clearSessionAndNotify() {
    if (typeof window === "undefined") return;
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
    window.dispatchEvent(new Event("auth:unauthorized"));
  }

  private async request<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      "Content-Type": "application/json",
      ...this.getAuthHeader(),
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 204) return null as T;

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json()
      : { error: await response.text() };

    if (
      response.status === 401 &&
      endpoint !== "/api/auth/login" &&
      endpoint !== "/api/auth/register"
    ) {
      this.clearSessionAndNotify();
    }

    if (!response.ok) {
      // If there are validation errors, throw them
      if (data.errors && Array.isArray(data.errors)) {
        const errorMessage = data.errors
          .map((e: { field: string; message: string }) => `${e.field}: ${e.message}`)
          .join(", ");
        throw new Error(errorMessage);
      }
      throw new Error(data.error || `API Error: ${response.status}`);
    }

    return (data ?? {}) as T;
  }

  private async requestWithApiKey<T = unknown>(
    endpoint: string,
    apiKey: string,
    options: RequestInit = {},
  ): Promise<T> {
    const headers = {
      "Content-Type": "application/json",
      ...this.getApiKeyHeader(apiKey),
      ...options.headers,
    };

    return this.request<T>(endpoint, {
      ...options,
      headers,
    });
  }

  // Auth endpoints
  async register(
    username: string,
    email: string,
    password: string,
    inviteCode?: string,
  ): Promise<User> {
    return this.request<User>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, email, password, inviteCode }),
    });
  }

  async login(email: string, password: string): Promise<User> {
    return this.request<User>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }

  // Markets endpoints
  async listMarkets(
    params: {
      status?: string;
      category?: string;
      search?: string;
      sortBy?: string;
      order?: string;
      page?: number;
      limit?: number;
      creatorId?: number;
    } = {},
  ): Promise<ListMarketsResponse> {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.category) query.set("category", params.category);
    if (params.search) query.set("search", params.search);
    if (params.sortBy) query.set("sortBy", params.sortBy);
    if (params.order) query.set("order", params.order);
    if (params.page) query.set("page", params.page.toString());
    if (params.limit) query.set("limit", params.limit.toString());
    if (params.creatorId) query.set("creatorId", params.creatorId.toString());

    return this.request<ListMarketsResponse>(`/api/markets?${query.toString()}`);
  }

  async getMarket(id: number): Promise<Market> {
    return this.request<Market>(`/api/markets/${id}`);
  }

  async getMarketStats(
    params: { status?: string; category?: string; search?: string } = {},
  ): Promise<MarketStats> {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.category) query.set("category", params.category);
    if (params.search) query.set("search", params.search);

    return this.request<MarketStats>(`/api/markets/stats?${query.toString()}`);
  }

  async createMarket(
    title: string,
    description: string,
    outcomes: string[],
    expiresAt?: string,
    apiKey?: string,
    category?: string,
  ): Promise<Market> {
    if (apiKey) {
      return this.requestWithApiKey<Market>("/api/markets", apiKey, {
        method: "POST",
        body: JSON.stringify({ title, description, outcomes, expiresAt, category }),
      });
    }

    return this.request<Market>("/api/markets", {
      method: "POST",
      body: JSON.stringify({ title, description, outcomes, expiresAt, category }),
    });
  }

  async getMarketBets(id: number): Promise<unknown[]> {
    return this.request<unknown[]>(`/api/markets/${id}/bets`);
  }

  // Bets endpoints
  async placeBet(
    marketId: number,
    outcomeId: number,
    amount: number,
    apiKey?: string,
  ): Promise<Bet & { newBalance: number }> {
    if (apiKey) {
      return this.requestWithApiKey<Bet & { newBalance: number }>(`/api/markets/${marketId}/bets`, apiKey, {
        method: "POST",
        body: JSON.stringify({ outcomeId, amount }),
      });
    }

    return this.request<Bet & { newBalance: number }>(`/api/markets/${marketId}/bets`, {
      method: "POST",
      body: JSON.stringify({ outcomeId, amount }),
    });
  }

  async getMyBets(
    page = 1,
    status: "active" | "resolved" | "all" = "all",
    createdOnly = false,
  ): Promise<{
    bets: Bet[];
    pagination: { page: number; limit: number; total: number; hasMore: boolean };
  }> {
    const query = new URLSearchParams();
    query.set("page", page.toString());
    query.set("status", status);
    if (createdOnly) query.set("createdOnly", "true");

    type BetsResponse = { bets: RawProfileBet[]; pagination: { page: number; limit: number; total: number; hasMore: boolean } };
    const data = await this.request<BetsResponse>(`/api/bets/me?${query.toString()}`);
    const bets = Array.isArray(data?.bets)
      ? data.bets.map((bet) => normalizeProfileBet(bet))
      : [];

    return {
      bets,
      pagination: {
        page: Number(data?.pagination?.page ?? page),
        limit: Number(data?.pagination?.limit ?? 20),
        total: Number(data?.pagination?.total ?? bets.length),
        hasMore: Boolean(data?.pagination?.hasMore ?? false),
      },
    };
  }

  // User endpoints
  async getUserProfile(
    id?: string,
    page = 1,
    limit = 20,
    betStatus?: "active" | "resolved" | "all",
  ): Promise<ProfileData> {
    const query = new URLSearchParams();
    query.set("page", page.toString());
    query.set("limit", limit.toString());
    if (betStatus) query.set("betStatus", betStatus);

    const endpoint = id
      ? `/api/users/profile/${id}?${query.toString()}`
      : `/api/users/profile?${query.toString()}`;
    type ProfileResponse = { user: User; bets: RawProfileBet[]; pagination?: { page: number; limit: number; total: number; hasMore: boolean } };
    const data = await this.request<ProfileResponse>(endpoint);

    return {
      ...data,
      bets: Array.isArray(data?.bets)
        ? data.bets.map((bet) => normalizeProfileBet(bet))
        : [],
    };
  }

  async updateUserSettings(data: {
    username?: string;
    avatarUrl?: string;
    bio?: string;
  }): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>("/api/users/profile", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async getLeaderboard(
    page = 1,
    limit = 20,
    q?: string,
  ): Promise<{
    users: LeaderboardUser[];
    pagination: { page: number; limit: number; total: number; hasMore: boolean };
  }> {
    const query = new URLSearchParams();
    query.set("page", page.toString());
    query.set("limit", limit.toString());
    if (q) query.set("q", q);
    type LeaderboardResponse = {
      users: LeaderboardUser[];
      pagination: { page: number; limit: number; total: number; hasMore: boolean };
    };
    return this.request<LeaderboardResponse>(`/api/users/leaderboard?${query.toString()}`);
  }

  async generateApiKey(): Promise<{ apiKey: string }> {
    return this.request<{ apiKey: string }>("/api/users/api-key", { method: "POST" });
  }

  // Admin endpoints
  async resolveMarket(marketId: number, outcomeId: number): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/api/markets/${marketId}/resolve`, {
      method: "POST",
      body: JSON.stringify({ outcomeId }),
    });
  }

  async archiveMarket(marketId: number): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/api/markets/${marketId}/archive`, {
      method: "POST",
    });
  }

  async updateMarketExpiry(
    marketId: number,
    expiresAt?: string | null,
  ): Promise<{ success: boolean; id: number; expiresAt?: string | null }> {
    return this.request<{ success: boolean; id: number; expiresAt?: string | null }>(`/api/markets/${marketId}/expiry`, {
      method: "PATCH",
      body: JSON.stringify({ expiresAt: expiresAt ?? null }),
    });
  }
}

export const api = new ApiClient(API_BASE_URL);
