import { useEffect, useRef, useState, useCallback } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { api, LeaderboardUser } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TrendingUp, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Navbar } from "@/components/navbar";

function LeaderboardPage() {
  const navigate = useNavigate();
  const routeSearch = Route.useSearch();
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const leaderboardSectionRef = useRef<HTMLDivElement | null>(null);
  const shouldScrollToLeaderboardRef = useRef(false);
  const [pageSlideDirection, setPageSlideDirection] = useState<"next" | "prev" | null>(null);
  const page = Math.max(1, routeSearch.page);
  const searchText = routeSearch.q;
  // Local input state so typing is instant; navigation is debounced 300ms
  const [inputValue, setInputValue] = useState(searchText);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateSearchParams = (next: Partial<typeof routeSearch>) => {
    navigate({
      to: "/leaderboard",
      search: { ...routeSearch, ...next },
    });
  };

  const scrollToLeaderboardTop = () => {
    const section = leaderboardSectionRef.current;
    if (!section) return;
    const y = Math.max(0, section.getBoundingClientRect().top + window.scrollY - 92);
    window.scrollTo({ top: y, behavior: "smooth" });
  };

  const queueScrollToLeaderboardTop = () => {
    shouldScrollToLeaderboardRef.current = true;
  };

  const loadLeaderboard = useCallback(async (p: number, q: string) => {
    setIsLoading(true);
    try {
      const data = await api.getLeaderboard(p, 20, q);
      setUsers(data.users);
      setHasMore(data.pagination.hasMore);
      setTotal(data.pagination.total);
    } catch {
      // silently fail
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard(page, searchText);
  }, [page, searchText]);

  useEffect(() => {
    if (!shouldScrollToLeaderboardRef.current) return;
    shouldScrollToLeaderboardRef.current = false;
    window.requestAnimationFrame(() => {
      scrollToLeaderboardTop();
    });
  }, [page]);

  useEffect(() => {
    if (pageSlideDirection) {
      const timer = window.setTimeout(() => setPageSlideDirection(null), 400);
      return () => window.clearTimeout(timer);
    }
  }, [pageSlideDirection]);

  // Calculate rank offset for paginated display
  const rankOffset = (page - 1) * 20;

  return (
    <div className="min-h-screen bg-background pb-20">
      <Navbar />
      <main className="max-w-7xl mx-auto px-6 py-8 md:py-12 space-y-12 pb-24 md:pb-12">
        <div className="flex flex-col md:flex-row items-baseline justify-between gap-6 border-b border-border/40 pb-5 mb-5">
          <div>
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">Leaderboard</h1>
            <p className="text-muted-foreground text-[15px] md:text-lg font-medium opacity-85 max-w-2xl mt-2">
              Top predictors by total profit and accuracy. Join the elite.
            </p>
          </div>
        </div>

        <div className="relative mb-10 group">
          <Search
            size={18}
            className="absolute left-5 top-1/2 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-primary pointer-events-none"
          />
          <Input
            value={inputValue}
            onChange={(e) => {
              const val = e.target.value;
              setInputValue(val);
              if (debounceRef.current) clearTimeout(debounceRef.current);
              debounceRef.current = setTimeout(() => {
                updateSearchParams({ q: val, page: 1 });
              }, 300);
            }}
            placeholder="Search by username..."
            className="pl-14 h-14 rounded-2xl text-[15px] font-medium bg-card border-border/60 focus-visible:border-primary/20 shadow-sm transition-all"
          />
        </div>

        <div ref={leaderboardSectionRef} />
        {isLoading ? (
          <div className="bg-card rounded-3xl border border-border shadow-sm overflow-hidden divide-y divide-border/60">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-6 px-6 py-5 animate-pulse">
                <div className="w-14 h-14 rounded-2xl bg-secondary" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-secondary rounded w-32" />
                  <div className="h-3 bg-secondary rounded w-20" />
                </div>
                <div className="h-6 bg-secondary rounded w-24" />
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card px-6 py-20 text-center">
            <p className="text-muted-foreground text-[15px] font-medium font-sans">
              No users found match your search.
            </p>
          </div>
        ) : (
          <div
            key={`${page}-${pageSlideDirection ?? "idle"}`}
            className={`bg-card rounded-3xl border border-border shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden divide-y divide-border/60 ${
              pageSlideDirection === "next"
                ? "paginate-slide-next"
                : pageSlideDirection === "prev"
                  ? "paginate-slide-prev"
                  : ""
            }`}
          >
            {users.map((u, i) => {
              const globalRank = rankOffset + i + 1;
              const isTop = globalRank <= 3;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() =>
                    navigate({
                      to: `/profile/${u.id}`,
                      search: {
                        from: "leaderboard",
                        page,
                        q: searchText,
                      },
                    })
                  }
                  className={`w-full flex items-center gap-6 px-6 py-5 text-left hover:bg-secondary/35 transition-all active:scale-[0.995] ${isTop ? "bg-primary/[0.02]" : ""}`}
                >
                  <div className="flex items-center gap-3 md:gap-5 flex-1 min-w-0">
                    {/* Compact Rank & Avatar */}
                    <div className="relative flex-shrink-0">
                      <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-primary/10 border border-primary/5 flex items-center justify-center shadow-inner overflow-hidden">
                        {u.avatarUrl ? (
                          <img
                            src={u.avatarUrl}
                            alt={u.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-primary text-xl font-black">
                            {u.username?.[0]?.toUpperCase() ?? "?"}
                          </span>
                        )}
                      </div>
                      <div className="absolute -top-2 -left-2 w-6 h-6 md:w-7 md:h-7 rounded-lg bg-[#0f172a] text-white flex items-center justify-center text-[10px] md:text-[12px] font-black shadow-lg ring-2 ring-background">
                        {globalRank}
                      </div>
                    </div>

                    {/* Name */}
                    <div className="min-w-0 flex-1">
                      <span className="text-[15px] md:text-xl font-semibold text-foreground group-hover:text-primary transition-colors block leading-tight truncate max-w-[180px] md:max-w-none">
                        {u.username}
                      </span>
                      <p className="text-[9px] md:text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.12em] opacity-55">
                        Verified Predictor
                      </p>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="text-right flex-shrink-0 ml-4">
                    <div className="flex items-center justify-end gap-1.5 md:gap-2 text-primary">
                      <TrendingUp size={14} className="md:w-4 md:h-4" />
                      <span className="text-sm md:text-2xl font-semibold tabular-nums">
                        ${u.totalWinnings.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[8px] md:text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.1em] opacity-60">
                      Total Winnings
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-col items-center justify-center mt-16 pb-12 gap-6">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => {
                setPageSlideDirection("prev");
                queueScrollToLeaderboardTop();
                updateSearchParams({ page: Math.max(1, page - 1) });
              }}
              className="h-11 px-7 rounded-full gap-2 text-[12px] font-semibold tracking-[0.06em] border-border/70 bg-card/95 shadow-[0_8px_20px_-16px_rgba(15,23,42,0.28)] hover:bg-secondary/65 transition-all active:scale-[0.985]"
            >
              <ChevronLeft size={16} strokeWidth={3} /> Previous
            </Button>
            <div className="w-11 h-11 flex items-center justify-center rounded-full bg-primary/6 border border-primary/10 shadow-inner">
              <span className="text-[13px] font-semibold text-primary tabular-nums">{page}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={!hasMore}
              onClick={() => {
                setPageSlideDirection("next");
                queueScrollToLeaderboardTop();
                updateSearchParams({ page: page + 1 });
              }}
              className="h-11 px-7 rounded-full gap-2 text-[12px] font-semibold tracking-[0.06em] border-border/70 bg-card/95 shadow-[0_8px_20px_-16px_rgba(15,23,42,0.28)] hover:bg-secondary/65 transition-all active:scale-[0.985]"
            >
              Next <ChevronRight size={16} strokeWidth={3} />
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-[0.12em] opacity-45">
            {total > 0 ? `${total} predictors ranked` : "End of rankings"}
          </p>
        </div>
      </main>
    </div>
  );
}

export const Route = createFileRoute("/leaderboard")({
  validateSearch: (search: Record<string, unknown>) => ({
    page: typeof search.page === "number" ? search.page : Number(search.page) || 1,
    q: typeof search.q === "string" ? search.q : "",
  }),
  component: LeaderboardPage,
});
