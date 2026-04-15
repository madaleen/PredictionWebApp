import { useEffect, useLayoutEffect, useState, useCallback, useRef } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { api, Market, MarketOutcome, MarketStats } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Navbar } from "@/components/navbar";
import { LoadingScreen } from "@/components/loading-screen";
import { cn } from "@/lib/utils";
import { MARKET_CATEGORIES, CATEGORY_LABELS, type MarketCategory } from "@/lib/classify-category";
import {
  TrendingUp,
  Clock,
  Users,
  ArrowRight,
  BarChart2,
  AlertCircle,
  LayoutGrid,
  ArrowUpDown,
  Filter,
  Wallet,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type FeedSearch = {
  page: number;
  search: string;
  status: "active" | "resolved";
  sortBy: "createdAt" | "totalMarketBets" | "participantCount";
  order: "asc" | "desc";
  category: MarketCategory;
};

const PAGE_LIMIT = 20;

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): FeedSearch => {
    const validCategories = new Set(MARKET_CATEGORIES);
    return {
      page: typeof search.page === "number" ? search.page : Number(search.page) || 1,
      search: typeof search.search === "string" ? search.search : "",
      status: search.status === "resolved" ? "resolved" : "active",
      sortBy:
        search.sortBy === "totalMarketBets" || search.sortBy === "participantCount"
          ? search.sortBy
          : "createdAt",
      order: search.order === "asc" ? "asc" : "desc",
      category: typeof search.category === "string" && validCategories.has(search.category as MarketCategory)
        ? (search.category as MarketCategory)
        : "all",
    };
  },
  component: MarketsPage,
});

function MarketsPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const search = Route.useSearch();

  const [markets, setMarkets] = useState<Market[]>([]);
  const [marketStats, setMarketStats] = useState<MarketStats>({
    totalMarkets: 0,
    totalVolume: 0,
    totalParticipants: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_LIMIT, total: 0, hasMore: false });
  const betsGridRef = useRef<HTMLDivElement | null>(null);
  const shouldScrollToBetsRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);
  const pendingRestoreYRef = useRef<number | null>(null);
  const pendingRestoreRetriesRef = useRef(0);
  const [pageSlideDirection, setPageSlideDirection] = useState<"next" | "prev" | null>(null);
  // Only apply animation class on initial mount (navigation), not on theme change or re-render
  const [showPageAnimation, setShowPageAnimation] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowPageAnimation(false);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const page = Math.max(1, search.page);
  const searchQuery = search.search;
  const status = search.status;
  const sortBy = search.sortBy;
  const order = search.order;
  const category = search.category;

  useEffect(() => {
    const pending = sessionStorage.getItem("feed:restorePending");
    const savedY = Number(sessionStorage.getItem("feed:returnY") || "NaN");
    if (pending !== "1" || !Number.isFinite(savedY)) {
      pendingRestoreYRef.current = null;
      return;
    }

    pendingRestoreYRef.current = Math.max(0, savedY);
    pendingRestoreRetriesRef.current = 0;
  }, []);

  useLayoutEffect(() => {
    const targetY = pendingRestoreYRef.current;
    if (targetY === null) return;
    if (isLoading) return;

    const html = document.documentElement;
    const previousScrollBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, targetY);
    html.style.scrollBehavior = previousScrollBehavior;

    const diff = Math.abs(window.scrollY - targetY);
    if (diff > 12 && pendingRestoreRetriesRef.current < 1) {
      pendingRestoreRetriesRef.current += 1;
      window.requestAnimationFrame(() => {
        window.scrollTo(0, targetY);
      });
      return;
    }

    pendingRestoreYRef.current = null;
    sessionStorage.removeItem("feed:restorePending");
    sessionStorage.removeItem("feed:returnY");
  }, [isLoading, markets.length]);

  const updateSearchParams = (next: Partial<typeof search>) => {
    navigate({
      to: "/",
      resetScroll: false,
      search: (prev: FeedSearch) => ({
        page: next.page ?? prev.page ?? 1,
        search: next.search ?? prev.search ?? "",
        status: next.status ?? prev.status ?? "active",
        sortBy: next.sortBy ?? prev.sortBy ?? "createdAt",
        order: next.order ?? prev.order ?? "desc",
        category: next.category ?? prev.category ?? "all",
      }),
    });
  };

  const queueScrollToBetsTop = () => {
    shouldScrollToBetsRef.current = true;
  };

  const scrollToBetsTop = () => {
    const section = betsGridRef.current;
    if (!section) return;
    const y = Math.max(0, section.getBoundingClientRect().top + window.scrollY - 92);
    window.scrollTo({ top: y, behavior: "smooth" });
  };

  const loadData = useCallback(async () => {
    const isInitialLoad = !hasLoadedOnceRef.current;

    try {
      if (isInitialLoad) {
        setIsLoading(true);
      }

      const categoryParam = category !== "all" ? category : undefined;
      const [data, stats] = await Promise.all([
        api.listMarkets({
          page,
          limit: PAGE_LIMIT,
          search: searchQuery,
          status: status,
          sortBy: sortBy,
          order: order,
          category: categoryParam,
        }),
        api.getMarketStats({ category: categoryParam }),
      ]);

      setMarkets(data.markets);
      setPagination(data.pagination);
      setMarketStats(stats);
      hasLoadedOnceRef.current = true;
    } catch (err) {
      if (isInitialLoad) {
        setError(err instanceof Error ? err.message : "Failed to load markets. Please retry.");
      }
    } finally {
      if (isInitialLoad) {
        setIsLoading(false);
      }
    }
  }, [page, searchQuery, status, sortBy, order, category]);

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    }
  }, [isAuthenticated, page, searchQuery, status, sortBy, order, category]);

  useEffect(() => {
    if (!shouldScrollToBetsRef.current) return;
    shouldScrollToBetsRef.current = false;
    window.requestAnimationFrame(() => {
      scrollToBetsTop();
    });
  }, [page]);

  useEffect(() => {
    if (pageSlideDirection) {
      const timer = window.setTimeout(() => setPageSlideDirection(null), 400);
      return () => window.clearTimeout(timer);
    }
  }, [pageSlideDirection]);

  if (authLoading) {
    return <LoadingScreen />;
  }

  // ── Not authenticated ─────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="text-center max-w-md">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <TrendingUp size={28} className="text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-3">Predict the Future.</h1>
          <p className="text-muted-foreground text-[15px] mb-8 leading-relaxed">
            Create and participate in prediction markets. Place bets, track outcomes, earn winnings.
          </p>
          <div className="flex gap-3 justify-center">
            <Button
              className="rounded-xl h-10 px-6 font-semibold"
              onClick={() => navigate({ to: "/auth/login" })}
            >
              Sign In
            </Button>
            <Button
              variant="outline"
              className="rounded-xl h-10 px-6 font-semibold"
              onClick={() => navigate({ to: "/auth/register" })}
            >
              Create Account
            </Button>
          </div>
          <div className="mt-10 flex items-center justify-center gap-6 text-[11px] text-muted-foreground font-medium">
            <span>Free to Join</span>
            <span className="w-1 h-1 rounded-full bg-border" />
            <span>Real-time Odds</span>
            <span className="w-1 h-1 rounded-full bg-border" />
            <span>Instant Payouts</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "min-h-screen bg-background pb-20 transition-opacity duration-300",
        showPageAnimation ? "page-fade-zoom-in" : "",
      )}
    >
      <Navbar
        showSearch={true}
        searchQuery={searchQuery}
        setSearchQuery={(q) => updateSearchParams({ search: q, page: 1 })}
      />

      <main className="max-w-7xl mx-auto px-6 py-6 pb-28 md:pb-20 relative z-10 space-y-8 app-shell">
        {/* Section Header - Signature Style */}
        <div className="flex flex-col md:flex-row items-baseline justify-between gap-6 border-b border-border/40 pb-5 mb-8 md:mb-12">
          <div>
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight mb-4">Market Feed</h1>
            <p className="text-muted-foreground text-[15px] md:text-lg font-medium opacity-85 max-w-2xl">
              Explore and predict on global events in real-time. Join the intelligence network.
            </p>

            {user?.role !== "admin" && (
              <div className="mt-5 md:hidden inline-flex items-center gap-2 rounded-2xl border border-border/65 bg-card/80 px-4 py-2.5 shadow-sm">
                <div className="grid size-7 place-items-center rounded-xl bg-secondary/70 text-primary">
                  <Wallet size={14} />
                </div>
                <div className="leading-tight">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Wallet Balance
                  </p>
                  <p className="text-[14px] font-semibold tabular-nums text-foreground">
                    $
                    {Number(user?.balance || 0).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Stats row - Grand Scale Premium Architecture */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8 mb-10 md:mb-16">
          {[
            {
              label: "Total Markets",
              value: marketStats.totalMarkets.toLocaleString(),
              icon: BarChart2,
              color: "text-blue-500",
            },
            {
              label: "Total Volume",
              value: `$${marketStats.totalVolume.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
              icon: TrendingUp,
              color: "text-emerald-500",
            },
            {
              label: "Participants",
              value: marketStats.totalParticipants.toLocaleString(),
              icon: Users,
              color: "text-purple-500",
            },
          ].map(({ label, value, icon: Icon, color }) => (
            <div
              key={label}
              className="bg-card border border-border/60 shadow-xl shadow-black/5 rounded-[2rem] lg:rounded-[2.5rem] p-6 lg:p-10 transition-all hover:bg-secondary/15 group"
            >
              <div className="flex items-center gap-4 mb-4 md:mb-8">
                <div
                  className={`w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-secondary flex items-center justify-center group-hover:scale-110 transition-transform shadow-inner`}
                >
                  <Icon size={20} className={color} />
                </div>
                <p className="text-[12px] md:text-[14px] font-semibold uppercase tracking-[0.14em] text-muted-foreground opacity-65">
                  {label}
                </p>
              </div>
              <p className="text-3xl md:text-5xl font-semibold tracking-tight tabular-nums">
                {value}
              </p>
            </div>
          ))}
        </div>

        <div
          ref={betsGridRef}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-8"
        >
          <h2 className="text-2xl font-semibold tracking-tight flex items-center gap-3">
            <LayoutGrid className="text-primary/70" size={24} /> Market Inventory
          </h2>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 whitespace-nowrap">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.08em] sm:tracking-[0.12em] text-emerald-600 whitespace-nowrap">
                Real-time
              </span>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 mb-6 scrollbar-hide -mx-1 px-1">
          {MARKET_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => updateSearchParams({ category: cat, page: 1 })}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2.5 rounded-full text-[11px] font-bold uppercase tracking-[0.1em] whitespace-nowrap transition-all duration-200 border shrink-0",
                category === cat
                  ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                  : "bg-card/80 text-muted-foreground border-border/60 hover:bg-secondary/60 hover:text-foreground",
              )}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Unified Filters Bar */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-card/95 border border-border/60 p-4 rounded-[2rem] shadow-sm mb-8 backdrop-blur-sm">
          <div className="flex items-center gap-1 bg-secondary/40 p-1.5 rounded-full h-12 md:h-14 w-full md:w-auto shrink-0">
            {(["active", "resolved"] as const).map((s) => (
              <button
                key={s}
                onClick={() => updateSearchParams({ status: s, page: 1 })}
                className={cn(
                  "flex-1 md:flex-none px-8 h-full rounded-full text-[12px] font-bold uppercase tracking-[0.1em] transition-all",
                  status === s
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground opacity-60 hover:opacity-100",
                )}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Sort By Container */}
          <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
            <div className="hidden md:flex items-center justify-center gap-2 px-5 h-12 md:h-14 bg-secondary/15 rounded-full border border-border/10 text-muted-foreground shrink-0">
              <Filter size={14} />
              <span className="text-[11px] font-bold uppercase tracking-[0.1em] whitespace-nowrap opacity-70">
                Sort by
              </span>
            </div>

            <Select
              value={sortBy}
              onValueChange={(val: string) =>
                updateSearchParams({
                  sortBy: val as "createdAt" | "totalMarketBets" | "participantCount",
                  page: 1,
                })
              }
            >
              <SelectTrigger className="flex-1 md:w-[180px] md:flex-none h-12 md:h-14 rounded-full bg-background border-border/60 text-[12px] font-bold uppercase tracking-[0.05em] px-5 focus:ring-0 shadow-sm shrink-0">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-[1.5px] border-border/60 shadow-xl">
                <SelectItem
                  value="createdAt"
                  className="text-[11px] font-bold uppercase tracking-[0.09em]"
                >
                  Creation Date
                </SelectItem>
                <SelectItem
                  value="totalMarketBets"
                  className="text-[11px] font-bold uppercase tracking-[0.09em]"
                >
                  Bet Volume
                </SelectItem>
                <SelectItem
                  value="participantCount"
                  className="text-[11px] font-bold uppercase tracking-[0.09em]"
                >
                  Participants
                </SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="icon"
              className="h-12 w-12 md:h-14 md:w-14 rounded-full border border-border/60 bg-background hover:bg-secondary/40 shrink-0 shadow-sm items-center justify-center flex"
              onClick={() => updateSearchParams({ order: order === "desc" ? "asc" : "desc" })}
            >
              <ArrowUpDown
                size={16}
                className={cn("transition-transform", order === "asc" && "rotate-180")}
              />
            </Button>
          </div>
        </div>

        {/* Markets Grid */}
        <div
          key={`${page}-${pageSlideDirection ?? "idle"}`}
          className={cn(
            "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",
            pageSlideDirection === "next" && "paginate-slide-next",
            pageSlideDirection === "prev" && "paginate-slide-prev",
          )}
        >
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <Card
                key={i}
                className="h-[320px] rounded-[2rem] border-border/60 animate-pulse bg-secondary/20"
              />
            ))
          ) : error && markets.length === 0 ? (
            <div className="col-span-full py-20 text-center space-y-4">
              <AlertCircle size={48} className="mx-auto text-destructive/40 mb-4" />
              <p className="text-lg font-medium text-muted-foreground">
                Failed to load markets.
              </p>
              <p className="text-sm text-muted-foreground/60">{error}</p>
              <button
                onClick={() => loadData()}
                className="mt-2 text-[12px] font-bold uppercase tracking-widest text-primary hover:underline"
              >
                Try again
              </button>
            </div>
          ) : markets.length === 0 ? (
            <div className="col-span-full py-20 text-center">
              <AlertCircle size={48} className="mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-lg font-medium text-muted-foreground">
                No active markets matched your criteria.
              </p>
            </div>
          ) : (
            markets.map((market: Market) => (
              <Link
                key={market.id}
                to="/markets/$id"
                params={{ id: market.id.toString() }}
                search={{ from: "feed" }}
                className="group h-full rounded-[2rem] border-border/60 bg-card overflow-hidden shadow-sm hover:shadow-md hover:shadow-primary/5 hover:-translate-y-[1px] transition-all duration-200 ease-out cursor-pointer flex flex-col no-underline text-foreground"
                onClick={() => {
                  sessionStorage.setItem("feed:returnY", String(Math.round(window.scrollY)));
                }}
              >
                <CardHeader className="p-8 pb-4 space-y-4">
                  <div className="flex justify-between items-start gap-4">
                    <Badge
                      variant="secondary"
                      className="bg-primary/5 text-primary border-none text-[10px] font-semibold uppercase tracking-[0.12em] px-3 py-1 rounded-full"
                    >
                      {market.category}
                    </Badge>
                    <div className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground/60 tabular-nums">
                      <Clock size={12} />
                      {market.expiresAt ? new Date(market.expiresAt).toLocaleDateString() : "N/A"}
                    </div>
                  </div>
                  <CardTitle className="text-xl md:text-2xl font-semibold tracking-tight leading-tight group-hover:text-primary transition-colors min-h-[3.5rem] line-clamp-2">
                    {market.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-8 pt-0 flex-1 flex flex-col justify-between">
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">
                          Total Liquidity
                        </p>
                        <p className="text-3xl md:text-4xl font-black tabular-nums tracking-tight text-foreground">
                          ${market.totalMarketBets?.toLocaleString() || "0"}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <div className="flex -space-x-2">
                          {[1, 2, 3].map((i) => (
                            <div
                              key={i}
                              className="w-6 h-6 rounded-full border-2 border-background bg-secondary flex items-center justify-center text-[8px] font-bold text-muted-foreground"
                            >
                              {String.fromCharCode(64 + i)}
                            </div>
                          ))}
                        </div>
                        <p className="text-[10px] font-medium text-muted-foreground opacity-60">
                          Live Activity
                        </p>
                      </div>
                    </div>

                    <div className="mt-auto pt-8 md:pt-10 grid grid-cols-2 gap-3 md:gap-4">
                      {market.outcomes.slice(0, 2).map((o: MarketOutcome) => (
                        <div
                          key={o.id}
                          className="min-h-[108px] flex flex-col items-center justify-center gap-2 pt-3 text-center"
                        >
                          <div className="h-14 w-full rounded-2xl border border-border/80 bg-secondary/35 dark:bg-secondary/25 flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                            <span className="text-[16px] font-semibold tracking-tight text-foreground/80">
                              {o.title}
                            </span>
                          </div>
                          <span className="text-xl md:text-3xl leading-none font-semibold tabular-nums tracking-tight text-foreground">
                            {market.totalMarketBets > 0
                              ? Math.round((o.totalBets / market.totalMarketBets) * 100)
                              : 50}
                            %
                          </span>
                          <span className="text-[9px] font-bold uppercase tracking-[0.1em] text-muted-foreground opacity-50">
                            Win Prob.
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-border/40 flex items-center justify-between text-primary text-[10px] font-semibold uppercase tracking-[0.12em]">
                    <span>View Intelligence</span>
                    <ArrowRight size={14} className="stroke-[3]" />
                  </div>
                </CardContent>
              </Link>
            ))
          )}
        </div>

        {/* Pagination */}
        {pagination.total > PAGE_LIMIT && (
          <div className="flex justify-center items-center gap-6 mt-16 pt-8 border-t border-border/40">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => {
                setPageSlideDirection("prev");
                queueScrollToBetsTop();
                updateSearchParams({ page: page - 1 });
              }}
              className="h-11 px-7 rounded-full border border-border/70 bg-card/95 text-[12px] font-semibold tracking-[0.06em] text-foreground/85 shadow-[0_8px_20px_-16px_rgba(15,23,42,0.28)] hover:bg-secondary/65 hover:text-foreground"
            >
              Previous
            </Button>
            <span className="min-w-[64px] text-center text-[13px] font-semibold tabular-nums tracking-[0.04em] text-muted-foreground">
              {page} / {Math.ceil(pagination.total / PAGE_LIMIT)}
            </span>
            <Button
              variant="secondary"
              disabled={!pagination.hasMore}
              onClick={() => {
                setPageSlideDirection("next");
                queueScrollToBetsTop();
                updateSearchParams({ page: page + 1 });
              }}
              className="h-11 px-7 rounded-full border border-border/70 bg-card/95 text-[12px] font-semibold tracking-[0.06em] text-foreground/85 shadow-[0_8px_20px_-16px_rgba(15,23,42,0.28)] hover:bg-secondary/65 hover:text-foreground"
            >
              Next
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
