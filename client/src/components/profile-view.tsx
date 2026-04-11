import { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { History, TrendingUp, User as UserIcon, Palette, AlertCircle } from "lucide-react";
import { api, Bet, Market, User as UserType } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { BackButton } from "@/components/back-button";
import { runPageLeaveTransition } from "@/lib/page-transition";
import { cn } from "@/lib/utils";

export type ProfileBackTarget = {
  to: "/leaderboard";
  search?: {
    page?: number;
    q?: string;
  };
};

export function ProfileView({ userId, onBack }: { userId?: string; onBack?: ProfileBackTarget }) {
  const [isClient, setIsClient] = useState(false);
  useEffect(() => setIsClient(true), []);

  // Only apply animation class on initial mount (navigation), not on theme change or re-render
  const didFirstMountRef = useRef(true);
  const [showPageAnimation, setShowPageAnimation] = useState(() => didFirstMountRef.current);
  const myBetsFirstMount = didFirstMountRef.current;
  useEffect(() => {
    if (showPageAnimation) setShowPageAnimation(false);
    didFirstMountRef.current = false;
  }, [showPageAnimation]);

  // Declare these state variables before using them in refs
  const [activePage, setActivePage] = useState(1);
  const [resolvedPage, setResolvedPage] = useState(1);
  // Restore scroll-to-top only on explicit pagination
  const prevActivePage = useRef(activePage);
  const prevResolvedPage = useRef(resolvedPage);
  useEffect(() => {
    let shouldScroll = false;
    if (prevActivePage.current !== activePage) {
      shouldScroll = true;
      prevActivePage.current = activePage;
    }
    if (prevResolvedPage.current !== resolvedPage) {
      shouldScroll = true;
      prevResolvedPage.current = resolvedPage;
    }
    if (shouldScroll && didFirstMountRef.current === false) {
      window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    }
  }, [activePage, resolvedPage]);
  const { user: authUser, isAuthenticated, updateUser } = useAuth();
  const navigate = useNavigate();
  const runNavigation = (to: any, search?: any) => {
    runPageLeaveTransition(() => navigate({ to, search }));
  };

  const [profileUser, setProfileUser] = useState<UserType | null>(null);
  const [activeBets, setActiveBets] = useState<Bet[]>([]);
  const [resolvedBets, setResolvedBets] = useState<Bet[]>([]);
  const [activePagination, setActivePagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    hasMore: false,
  });
  const [resolvedPagination, setResolvedPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    hasMore: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [activeLoading, setActiveLoading] = useState(true);
  const [resolvedLoading, setResolvedLoading] = useState(true);
  const [myBets, setMyBets] = useState<Bet[]>([]);
  const [myBetsLoading, setMyBetsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [activeSlideDir, setActiveSlideDir] = useState<"next" | "prev" | null>(null);
  const [resolvedSlideDir, setResolvedSlideDir] = useState<"next" | "prev" | null>(null);
  const [createdMarkets, setCreatedMarkets] = useState<Market[]>([]);
  const [, setCreatedMarketsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  
  const createdMarketsLoadRequestRef = useRef(0);
  const isFetchingRef = useRef(false);

  const didMountPageRef = useRef(false);
  const activeLoadRequestRef = useRef(0);
  const resolvedLoadRequestRef = useRef(0);
  const myBetsLoadRequestRef = useRef(0);

  const isMe = !userId || (authUser && authUser.id.toString() === userId);
  const isAdminProfile = profileUser?.role === "admin";

  const loadProfileSection = async (status: "active" | "resolved", page: number) => {
    const requestRef = status === "active" ? activeLoadRequestRef : resolvedLoadRequestRef;
    const requestId = ++requestRef.current;

    if (status === "active") setActiveLoading(true);
    else setResolvedLoading(true);

    try {
      const data = await api.getUserProfile(userId, page, 20, status);
      setProfileUser(data.user);

      if (isMe) {
        updateUser({
          username: data.user.username,
          balance: data.user.role === "admin" ? 0 : data.user.balance,
          role: data.user.role,
          avatarUrl: data.user.avatarUrl,
          bio: data.user.bio,
          email: data.user.email,
        });
      }

      const normalizedBets = (data.user.role === "admin" && !isMe) ? [] : data.bets;
      const paginationFallback = {
        page,
        limit: 20,
        total: normalizedBets.length,
        hasMore: normalizedBets.length === 20,
      };
      const pagination =
        data.user.role === "admin"
          ? { page, limit: 20, total: 0, hasMore: false }
          : data.pagination || paginationFallback;

      if (status === "active") {
        if (requestId !== activeLoadRequestRef.current) return;
        setActiveBets(normalizedBets);
        setActivePagination(pagination);
      } else {
        if (requestId !== resolvedLoadRequestRef.current) return;
        setResolvedBets(normalizedBets);
        setResolvedPagination(pagination);
      }
    } catch (err) {
      const isStale =
        status === "active"
          ? requestId !== activeLoadRequestRef.current
          : requestId !== resolvedLoadRequestRef.current;
      if (!isStale) {
        setError(err instanceof Error ? err.message : "Failed to load profile");
        if (err instanceof Error && (err as any).status === 404) {
          setIsNotFound(true);
          setError("Profile not found.");
        }
      }
    } finally {
      const isStaleFinally =
        status === "active"
          ? requestId !== activeLoadRequestRef.current
          : requestId !== resolvedLoadRequestRef.current;

      if (!isStaleFinally) {
        if (status === "active") setActiveLoading(false);
        else setResolvedLoading(false);
      }
    }
  };

  const loadCreatedMarketsSection = async () => {
    const requestId = ++createdMarketsLoadRequestRef.current;
    setCreatedMarketsLoading(true);

    try {
      const targetId = userId ? Number(userId) : authUser?.id;
      if (!targetId) return;

      const data = await api.listMarkets({
        creatorId: targetId,
        limit: 10,
        status: "all",
      });

      if (requestId !== createdMarketsLoadRequestRef.current) return;
      setCreatedMarkets(data.markets);
    } catch (err) {
      if (requestId !== createdMarketsLoadRequestRef.current) return;
      console.error("Failed to load created markets", err);
    } finally {
      if (requestId === createdMarketsLoadRequestRef.current) {
        setCreatedMarketsLoading(false);
      }
    }
  };

  const loadMyBetsSection = async () => {
    const requestId = ++myBetsLoadRequestRef.current;
    setMyBetsLoading(true);

    try {
      const data = await api.getMyBets(1, "all", false);
      if (requestId !== myBetsLoadRequestRef.current) return;
      setMyBets(data.bets.slice(0, 8));
    } catch (err) {
      if (requestId !== myBetsLoadRequestRef.current) return;
      setError(err instanceof Error ? err.message : "Failed to load my bets");
    } finally {
      if (requestId === myBetsLoadRequestRef.current) {
        setMyBetsLoading(false);
      }
    }
  };

  useEffect(() => {
    setProfileUser(null);
    setActiveBets([]);
    setResolvedBets([]);
    setMyBets([]);
    setCreatedMarkets([]);
    setActivePage(1);
    setResolvedPage(1);
  }, [userId]);

  useEffect(() => {
    if (!isAuthenticated || isNotFound) return;
    if (isFetchingRef.current) return;
    
    setError(null);
    if (!profileUser) setIsLoading(true);
    isFetchingRef.current = true;

    const loaders: Promise<void>[] = [
      loadProfileSection("active", activePage),
      loadProfileSection("resolved", resolvedPage),
      loadCreatedMarketsSection(),
    ];

    if (isMe) {
      loaders.push(loadMyBetsSection());
    }

    Promise.all(loaders).finally(() => {
      setIsLoading(false);
      isFetchingRef.current = false;
    });
  }, [userId, isAuthenticated, activePage, resolvedPage, refreshTick]);

  useEffect(() => {
    if (!didMountPageRef.current) {
      didMountPageRef.current = true;
      return;
    }

    window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  }, [activePage, resolvedPage]);

  // Smart Polling (Bulletproof Real-time Synchronization)
  useEffect(() => {
    if (!isAuthenticated || isNotFound) return;

    // Refresh profile and bets every 5 seconds for demo stability
    const interval = setInterval(() => {
      setRefreshTick((v) => v + 1);
    }, 5000);

    return () => clearInterval(interval);
  }, [isAuthenticated, isNotFound]);

  useEffect(() => {
    if (activeSlideDir) {
      const timer = window.setTimeout(() => setActiveSlideDir(null), 400);
      return () => window.clearTimeout(timer);
    }
  }, [activeSlideDir]);

  useEffect(() => {
    if (resolvedSlideDir) {
      const timer = window.setTimeout(() => setResolvedSlideDir(null), 400);
      return () => window.clearTimeout(timer);
    }
  }, [resolvedSlideDir]);

  if (!isClient) return null;

  if (isNotFound) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 p-6">
        <div className="size-20 rounded-[2rem] bg-secondary/50 flex items-center justify-center">
          <AlertCircle size={32} className="text-muted-foreground" />
        </div>
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-black">Profile Not Found</h2>
          <p className="text-sm text-muted-foreground max-w-xs mx-auto">
            The requested user profile does not exist or has been removed from the network.
          </p>
        </div>
        <button
          onClick={() => runNavigation("/")}
          className="px-8 h-12 rounded-full bg-primary text-primary-foreground font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] transition-all"
        >
          Return to Feed
        </button>
      </div>
    );
  }

  if (isLoading && !profileUser) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-8 md:py-12 space-y-12 animate-pulse">
        <div className="h-12 w-64 rounded-2xl bg-secondary/50 mb-8" />
        <div className="h-48 rounded-[1.5rem] bg-secondary/40" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-96 rounded-[1.35rem] bg-secondary/30" />
          <div className="h-96 rounded-[1.35rem] bg-secondary/30" />
        </div>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Profile not found.</p>
      </div>
    );
  }

  const totalBets = activePagination.total + resolvedPagination.total;
  const totalInPlay = activeBets.reduce((acc, bet) => acc + bet.amount, 0);
  const resolvedPageCount = Math.max(1, Math.ceil(resolvedPagination.total / 20));
  const activePageCount = Math.max(1, Math.ceil(activePagination.total / 20));
  const pnlTextClass = (value: number) =>
    value > 0
      ? "text-green-600 dark:text-green-400"
      : value < 0
        ? "text-red-600 dark:text-red-400"
        : "text-muted-foreground";

  const getEstimatedPayout = (bet: Bet) => Number(bet.potentialPayout ?? bet.amount ?? 0);
  const getCurrentOdds = (bet: Bet) => Number(bet.currentOdds ?? 0);

  return (
    <main
      className={cn(
        "max-w-7xl mx-auto px-6 pb-32 relative z-10 space-y-12",
        showPageAnimation && "page-fade-zoom-in",
      )}
      style={{ paddingTop: "var(--app-main-pt)" }}
    >
      <BackButton
        label={onBack && onBack.to === "/leaderboard" ? "Back" : "Back"}
        className="-ml-1"
        onClick={() => {
          if (onBack?.to === "/leaderboard") {
            navigate({ to: "/leaderboard", search: { page: 1, q: "" } });
          } else {
            window.history.back();
          }
        }}
      />

      <div className="flex flex-col md:flex-row items-baseline justify-between gap-6 border-b border-border/40 pb-5 mb-8 md:mb-12">
        <div>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight mb-4">User Profile</h1>
          <p className="text-muted-foreground text-[15px] md:text-lg font-medium opacity-85 max-w-2xl">
            Track your positions, balance, and performance in real time.
          </p>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-[1.5rem] bg-card/90 pb-3 px-3 md:pb-4 md:px-4 shadow-sm">
        <div className="absolute -top-20 right-[-3rem] h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3 min-w-0">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div className="size-14 md:size-16 rounded-full overflow-hidden bg-secondary flex items-center justify-center shrink-0 relative group">
                {profileUser.avatarUrl ? (
                  <img
                    src={profileUser.avatarUrl}
                    alt={profileUser.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserIcon size={22} className="text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-xl md:text-2xl font-semibold tracking-tight truncate">
                  {profileUser.username}
                </h1>
                {profileUser.email && (
                  <p className="text-[12px] md:text-[13px] text-muted-foreground truncate mt-1">
                    {profileUser.email}
                  </p>
                )}
              </div>
            </div>

            {isMe && (
              <button
                type="button"
                className="group shrink-0 h-9 px-4 rounded-full border border-border/60 bg-background/80 backdrop-blur-md hover:bg-primary hover:text-primary-foreground hover:border-primary active:scale-[0.96] text-[12px] font-bold transition-all duration-300 shadow-sm flex items-center gap-2"
                onClick={() =>
                  runPageLeaveTransition(
                    () => navigate({ to: "/settings", search: { from: "profile" } }),
                    { className: "page-leaving-dissolve", duration: 120 },
                  )
                }
              >
                <Palette
                  size={14}
                  className="transition-transform group-hover:rotate-90 duration-500"
                />
                <span>Edit Profile</span>
              </button>
            )}
          </div>

          <div className="space-y-0.5 pl-0 md:pl-[4.25rem]">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-muted-foreground/70">
              Bio
            </p>
            {profileUser.bio ? (
              <p className="text-[12px] md:text-[13px] text-foreground/78 leading-relaxed max-w-2xl">
                {profileUser.bio}
              </p>
            ) : (
              <p className="text-[12px] md:text-[13px] text-muted-foreground italic">No bio yet.</p>
            )}
          </div>
        </div>

        {!isAdminProfile && (
          <div className="relative grid grid-cols-3 gap-2.5 sm:gap-3 mt-4.5 md:mt-5 pl-0 md:pl-[4.25rem]">
            <div className="text-center min-w-0 px-0.5">
              <p className="text-[clamp(1.5rem,7vw,2.35rem)] md:text-5xl font-semibold tracking-tight tabular-nums leading-none text-foreground whitespace-nowrap">
                $
                {Number(profileUser?.balance ?? 0).toLocaleString(undefined, {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </p>
              <p className="mt-1 text-[9px] md:text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Balance
              </p>
            </div>
            <div className="text-center min-w-0 px-0.5">
              <p className="text-[clamp(1.5rem,7vw,2.35rem)] md:text-5xl font-semibold tracking-tight tabular-nums leading-none text-foreground whitespace-nowrap">
                $
                {totalInPlay.toLocaleString(undefined, {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </p>
              <p className="mt-1 text-[9px] md:text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                In Play
              </p>
            </div>
            <div className="text-center min-w-0 px-0.5">
              <p className="text-[clamp(1.5rem,7vw,2.35rem)] md:text-5xl font-semibold tracking-tight tabular-nums leading-none text-foreground whitespace-nowrap">
                {totalBets}
              </p>
              <p className="mt-1 text-[9px] md:text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Total Bets
              </p>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {isAdminProfile ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
          <p className="text-lg font-semibold">Admin profile</p>
          <p className="text-sm text-muted-foreground mt-2">
            Trading and personal positions are disabled for administrator accounts.
          </p>
        </div>
      ) : (
        <div className="space-y-4 md:space-y-5">
          {isMe && (
            <section className="rounded-[1.35rem] bg-card/70 p-4 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base md:text-lg font-black">My Bets</h2>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  Latest {myBets.length}
                </span>
              </div>

              {myBetsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 rounded-2xl bg-secondary/20 animate-pulse" />
                  ))}
                </div>
              ) : myBets.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">No bets yet.</p>
              ) : (
                <div className="space-y-3">
                  {myBets.map((bet, idx) => {
                    const isBetActive = bet.status === "pending";

                    return (
                      <div
                        key={`my-${bet.id}`}
                        className={cn(
                          myBetsFirstMount && "animate-stagger",
                          "rounded-2xl bg-background/85 p-3.5 hover:bg-secondary/60 transition-colors cursor-pointer",
                        )}
                        style={{ "--index": idx } as React.CSSProperties}
                        onClick={() => {
                          console.log("profileUser:", JSON.stringify(profileUser));
                          runPageLeaveTransition(
                            () =>
                              navigate({
                                to: "/markets/$id",
                                params: { id: bet.marketId.toString() },
                                search: {
                                  from: "profile",
                                  profileId: !isMe ? profileUser?.id.toString() : undefined,
                                  outcomeId: bet.outcomeId,
                                },
                              }),
                            { className: "page-leaving-dissolve", duration: 120 },
                          );
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[14px] md:text-[15px] font-semibold truncate pr-2">
                            {bet.market?.title || "Market"}
                          </p>
                          <span
                            className={cn(
                              "text-[10px] md:text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full",
                              isBetActive
                                ? "bg-primary/15 text-primary"
                                : "bg-secondary text-muted-foreground",
                            )}
                          >
                            {isBetActive ? "active" : "resolved"}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-3">
                          <p className="text-[11px] md:text-xs text-muted-foreground">
                            Outcome: {bet.outcome}
                          </p>
                          <span className="text-[13px] md:text-sm font-black text-primary tabular-nums">
                            ${bet.amount.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {createdMarkets.length > 0 && (
            <section className="rounded-[1.35rem] bg-card/70 p-4 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base md:text-lg font-black">Created Markets</h2>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  Latest {createdMarkets.length}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {createdMarkets.map((market) => (
                  <div
                    key={`created-${market.id}`}
                    className="rounded-2xl bg-background/85 p-3.5 hover:bg-secondary/60 transition-colors cursor-pointer"
                    onClick={() => {
                      runPageLeaveTransition(
                        () =>
                          navigate({
                            to: "/markets/$id",
                            params: { id: market.id.toString() },
                            search: { from: "profile" },
                          }),
                        { className: "page-leaving-dissolve", duration: 120 },
                      );
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[13px] md:text-[14px] font-semibold truncate pr-2">
                        {market.title}
                      </p>
                      <span
                        className={cn(
                          "text-[9px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full shrink-0",
                          market.status === "active"
                            ? "bg-emerald-500/15 text-emerald-500"
                            : "bg-secondary text-muted-foreground",
                        )}
                      >
                        {market.status}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div>
                          <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-bold mb-0.5">
                            Volume
                          </p>
                          <p className="text-[12px] font-black tabular-nums">
                            $
                            {Number(market.totalMarketBets || 0).toLocaleString(undefined, {
                              minimumFractionDigits: 0,
                            })}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-bold mb-0.5">
                            Users
                          </p>
                          <p className="text-[12px] font-black tabular-nums">
                            {market.participantCount || 0}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-bold mb-0.5">
                          Created
                        </p>
                        <p className="text-[11px] font-medium opacity-70">
                          {new Date(market.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-5">
            <section className="rounded-[1.35rem] bg-card/70 p-4 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp size={18} className="text-primary" />
                  <h2 className="text-base md:text-lg font-black">Active Bets</h2>
                </div>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  Page {activePagination.page}/{activePageCount}
                </span>
              </div>

              {activeLoading && activeBets.length === 0 ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 rounded-2xl bg-secondary/20 animate-pulse" />
                  ))}
                </div>
              ) : activeBets.length === 0 ? (
                <p className="text-sm text-muted-foreground py-10 text-center">No active bets.</p>
              ) : (
                <div
                  key={`active-${activePage}-${activeSlideDir ?? "idle"}`}
                  className={cn(
                    "space-y-3",
                    activeSlideDir === "next" && "paginate-slide-next",
                    activeSlideDir === "prev" && "paginate-slide-prev",
                  )}
                >
                  {activeBets.map((bet) => (
                    <Link
                      key={bet.id}
                      to="/markets/$id"
                      params={{ id: bet.marketId.toString() }}
                      search={{ from: "profile" }}
                      className="w-full text-left rounded-2xl bg-background/85 hover:bg-secondary/60 p-3.5 transition-colors no-underline text-foreground block"
                      onClick={(e) => {
                        e.preventDefault();
                        runPageLeaveTransition(
                          () => {
                            console.log("profileUser:", JSON.stringify(profileUser));
                            navigate({
                              to: "/markets/$id",
                              params: { id: bet.marketId.toString() },
                              search: {
                                from: "profile",
                                profileId: !isMe ? profileUser?.id.toString() : undefined,
                                outcomeId: bet.outcomeId,
                              },
                            });
                          },
                          { className: "page-leaving" },
                        );
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-[14px] md:text-[15px] font-semibold truncate pr-2">
                          {bet.market?.title || "Market"}
                        </p>
                        <span className="text-[13px] md:text-sm font-black text-primary tabular-nums">
                          ${bet.amount.toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] md:text-xs text-muted-foreground">
                            Outcome: {bet.outcome}
                          </p>
                          <p className="text-[10px] font-bold text-muted-foreground/60 mt-0.5">
                            Odds: {getCurrentOdds(bet).toFixed(2)}x
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500/80">
                            Est. Payout
                          </p>
                          <p className="text-[13px] font-black tabular-nums text-emerald-500">
                            $
                            {getEstimatedPayout(bet).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-muted-foreground">{activePagination.total} positions</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="h-8 px-3 rounded-full bg-background/90 hover:bg-secondary text-[12px] font-semibold disabled:opacity-50 transition-colors"
                    disabled={activePagination.page <= 1 || activeLoading}
                    onClick={() => {
                      setActiveSlideDir("prev");
                      setActivePage((p) => Math.max(1, p - 1));
                    }}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="h-8 px-3 rounded-full bg-background/90 hover:bg-secondary text-[12px] font-semibold disabled:opacity-50 transition-colors"
                    disabled={!activePagination.hasMore || activeLoading}
                    onClick={() => {
                      setActiveSlideDir("next");
                      setActivePage((p) => p + 1);
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>

            <section className="rounded-[1.35rem] bg-card/70 p-4 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History size={18} className="text-muted-foreground" />
                  <h2 className="text-base md:text-lg font-black">Resolved Bets</h2>
                </div>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  Page {resolvedPagination.page}/{resolvedPageCount}
                </span>
              </div>

              {resolvedLoading && resolvedBets.length === 0 ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 rounded-2xl bg-secondary/20 animate-pulse" />
                  ))}
                </div>
              ) : resolvedBets.length === 0 ? (
                <p className="text-sm text-muted-foreground py-10 text-center">No resolved bets.</p>
              ) : (
                <div
                  key={`resolved-${resolvedPage}-${resolvedSlideDir ?? "idle"}`}
                  className={cn(
                    "space-y-3",
                    resolvedSlideDir === "next" && "paginate-slide-next",
                    resolvedSlideDir === "prev" && "paginate-slide-prev",
                  )}
                >
                  {resolvedBets.map((bet) => {
                    const pnl = bet.realizedPnL || 0;
                    const isWon = pnl > 0;
                    const isLost = pnl < 0;
                    const resultText = isWon ? "WON" : isLost ? "LOST" : "REFUNDED";
                    const resultColor = isWon
                      ? "text-emerald-500"
                      : isLost
                        ? "text-destructive"
                        : "text-muted-foreground";

                    return (
                      <div
                        key={bet.id}
                        className="rounded-2xl bg-background/85 p-3.5 hover:bg-secondary/60 transition-colors cursor-pointer"
                        onClick={() => {
                          runPageLeaveTransition(
                            () => {
                              console.log("profileUser:", JSON.stringify(profileUser));
                              navigate({
                                to: "/markets/$id",
                                params: { id: bet.marketId.toString() },
                                search: {
                                  profileId: !isMe ? profileUser?.id.toString() : undefined,
                                  outcomeId: bet.outcomeId,
                                },
                              });
                            },
                            { className: "page-leaving" },
                          );
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[14px] md:text-[15px] font-semibold truncate pr-2">
                            {bet.market?.title || "Market"}
                          </p>
                          {isMe ? (
                            <div className="text-right shrink-0">
                              <span
                                className={cn(
                                  "text-[11px] md:text-[12px] font-black uppercase tracking-[0.1em]",
                                  resultColor,
                                )}
                              >
                                {resultText}
                              </span>
                            </div>
                          ) : (
                            <span
                              className={`text-[13px] md:text-sm font-black tabular-nums ${pnlTextClass(pnl)}`}
                            >
                              {pnl > 0 ? "+" : ""}${pnl.toFixed(2)}
                            </span>
                          )}
                        </div>

                        {isMe && (
                          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] md:text-[12px]">
                            <div>
                              <span className="text-muted-foreground opacity-60 uppercase tracking-[0.1em] text-[9px] font-semibold block mb-0.5">
                                Invested
                              </span>
                              <span className="font-semibold text-foreground">
                                $
                                {bet.amount.toLocaleString(undefined, { minimumFractionDigits: 0 })}
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-foreground opacity-60 uppercase tracking-[0.1em] text-[9px] font-semibold block mb-0.5">
                                Return
                              </span>
                              <span className={`font-semibold ${pnlTextClass(pnl)}`}>
                                {pnl > 0 ? "+" : ""}$
                                {pnl.toLocaleString(undefined, {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </span>
                            </div>
                            {isWon && (
                              <div className="pl-4 ml-auto text-right">
                                <span className="text-muted-foreground opacity-60 uppercase tracking-[0.1em] text-[9px] font-semibold block mb-0.5">
                                  Total Payout
                                </span>
                                <span className="font-black text-emerald-500">
                                  $
                                  {(bet.amount + pnl).toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-3 pt-3 border-t border-border/40">
                          <p className="text-[11px] md:text-xs text-muted-foreground font-medium">
                            Outcome: <span className="text-foreground/80">{bet.outcome}</span>
                          </p>
                          {!isMe && (
                            <span className="text-[10px] md:text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              {bet.status}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-muted-foreground">{resolvedPagination.total} results</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="h-8 px-3 rounded-full bg-background/90 hover:bg-secondary text-[12px] font-semibold disabled:opacity-50 transition-colors"
                    disabled={resolvedPagination.page <= 1 || resolvedLoading}
                    onClick={() => {
                      setResolvedSlideDir("prev");
                      setResolvedPage((p) => Math.max(1, p - 1));
                    }}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="h-8 px-3 rounded-full bg-background/90 hover:bg-secondary text-[12px] font-semibold disabled:opacity-50 transition-colors"
                    disabled={!resolvedPagination.hasMore || resolvedLoading}
                    onClick={() => {
                      setResolvedSlideDir("next");
                      setResolvedPage((p) => p + 1);
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </main>
  );
}
