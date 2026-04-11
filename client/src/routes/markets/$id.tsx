import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { api, Market } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ShieldCheck, Target, History, Info, CheckCheck, Undo2 } from "lucide-react";
import { LoadingScreen } from "@/components/loading-screen";
import { BackButton } from "@/components/back-button";
import { Navbar } from "@/components/navbar";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";

type MarketDetailSearch = {
  from?: string;
  outcomeId?: number;
  profileId?: string;
};

function MarketDetailPage() {
  const [isClient, setIsClient] = useState(false);
  // Local navigation guard to prevent double navigation
  const [isNavigatingBack, setIsNavigatingBack] = useState(false);
  useEffect(() => setIsClient(true), []);

  const { id: marketId } = Route.useParams();
  const routeSearch = Route.useSearch();
  const { user, isAuthenticated, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [market, setMarket] = useState<Market | null>(null);
  const [bets, setBets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [betAmountInput, setBetAmountInput] = useState("");
  const [selectedOutcomeId, setSelectedOutcomeId] = useState<number | null>(
    routeSearch.outcomeId || null,
  );
  const [selectedResolutionOutcomeId, setSelectedResolutionOutcomeId] = useState<number | null>(
    null,
  );
  const [isBetting, setIsBetting] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const outcomeSelectorRef = useRef<HTMLDivElement | null>(null);
  const bettingCardRef = useRef<HTMLDivElement | null>(null);
  const stakeInputRef = useRef<HTMLInputElement | null>(null);

  const isAdmin = user?.role === "admin";

  const loadMarket = async () => {
    try {
      const idNum = parseInt(marketId);
      const data = await api.getMarket(idNum);
      setMarket(data);

      const betsData = await api.getMarketBets(idNum);
      setBets(betsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load market");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMarket();
  }, [marketId]);

  useEffect(() => {
    if (routeSearch.outcomeId) {
      setSelectedOutcomeId(routeSearch.outcomeId);
    }
  }, [routeSearch.outcomeId]);

  useEffect(() => {
    if ((!routeSearch.outcomeId && routeSearch.from !== "feed") || isLoading || !market) return;

    // Small delay to ensure the DOM is settled after loading
    const timer = window.setTimeout(() => {
      bettingCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });

      // Focus the input specifically if it was an outcome click
      if (routeSearch.outcomeId) {
        window.setTimeout(() => {
          stakeInputRef.current?.focus();
        }, 500);
      }
    }, 100);

    return () => window.clearTimeout(timer);
  }, [isLoading, market, routeSearch.outcomeId, routeSearch.from]);

  useEffect(() => {
    if (!selectedOutcomeId) return;

    const handleClickOutsideBettingCard = (event: MouseEvent) => {
      const target = event.target as Node | null;
      const card = bettingCardRef.current;
      if (!target || !card) return;
      if (card.contains(target)) return;
      setSelectedOutcomeId(null);
    };

    document.addEventListener("click", handleClickOutsideBettingCard);
    return () => {
      document.removeEventListener("click", handleClickOutsideBettingCard);
    };
  }, [selectedOutcomeId]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (marketId && isAuthenticated) {
        loadMarket();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [marketId, isAuthenticated]);

  const handlePlaceBet = async () => {
    if (!isAuthenticated) return navigate({ to: "/auth/login" });
    if (!selectedOutcomeId) return;
    if (walletBalance <= 0) {
      setError("Insufficient balance. Add funds before placing a bet.");
      return;
    }
    if (!isBetAmountValid) {
      setError("Enter a valid amount greater than 0 and within your balance.");
      return;
    }

    const outcome = market?.outcomes.find((o) => o.id === selectedOutcomeId);
    const confirmed = window.confirm(
      `Place $${parsedBetAmount.toFixed(2)} on "${outcome?.title ?? "this outcome"}"?\n\nThis will deduct from your balance immediately.`,
    );
    if (!confirmed) return;

    try {
      setIsBetting(true);
      setError(null);
      await api.placeBet(parseInt(marketId), selectedOutcomeId, parsedBetAmount);
      await loadMarket();
      await refreshUser();
      setSelectedOutcomeId(null);
      setBetAmountInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to place bet");
    } finally {
      setIsBetting(false);
    }
  };

  const handleAdminResolve = async () => {
    if (!selectedResolutionOutcomeId) return;
    const outcome = market?.outcomes.find((o) => o.id === selectedResolutionOutcomeId);
    if (!outcome) return;

    if (
      !window.confirm(
        `Resolve this market as "${outcome.title}"? Winnings will be distributed immediately.`,
      )
    )
      return;
    try {
      setIsResolving(true);
      setError(null);
      await api.resolveMarket(parseInt(marketId), selectedResolutionOutcomeId);
      await loadMarket();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resolve market");
    } finally {
      setIsResolving(false);
    }
  };

  const handleAdminArchive = async () => {
    if (!window.confirm("Archive this market? All bets will be refunded.")) return;
    try {
      setIsArchiving(true);
      setError(null);
      await api.archiveMarket(parseInt(marketId));
      await loadMarket();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to archive market");
    } finally {
      setIsArchiving(false);
    }
  };

  const handleExtendExpiry = async () => {
    try {
      setIsLoading(true);
      const newExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      await api.updateMarketExpiry(parseInt(marketId), newExpiry);
      await loadMarket();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to extend market");
    } finally {
      setIsLoading(false);
    }
  };

  const chartData = useMemo(() => {
    if (!market) return [];
    return market.outcomes.map((o, i) => ({
      name: o.title,
      amount: o.totalBets,
      fill:
        i === 0
          ? "var(--color-primary)"
          : i === 1
            ? "var(--color-yes)"
            : `hsl(${200 + i * 45}, 60%, 55%)`,
    }));
  }, [market]);

  const walletBalance = Number(user?.balance || 0);
  const parsedBetAmount = betAmountInput.trim() === "" ? NaN : Number(betAmountInput);
  const isBetAmountValid =
    Number.isFinite(parsedBetAmount) && parsedBetAmount > 0 && parsedBetAmount <= walletBalance;
  const hasAmountPreview = Number.isFinite(parsedBetAmount) && parsedBetAmount > 0;
  const futureBalance = hasAmountPreview
    ? Math.max(0, walletBalance - parsedBetAmount)
    : walletBalance;
  const isOverBalance = Number.isFinite(parsedBetAmount) && parsedBetAmount > walletBalance;

  const { potentialWin, multiplier } = useMemo(() => {
    if (!market || !selectedOutcomeId || !hasAmountPreview) {
      return { potentialWin: 0, multiplier: 0 };
    }

    const outcome = market.outcomes.find((o) => o.id === selectedOutcomeId);
    if (!outcome) return { potentialWin: 0, multiplier: 0 };

    const x = parsedBetAmount;
    const totalPool = market.totalMarketBets + x;
    const totalOutcomeBets = outcome.totalBets + x;

    const payout = (x / totalOutcomeBets) * totalPool;
    const multi = payout / x;

    return { potentialWin: payout, multiplier: multi };
  }, [market, selectedOutcomeId, parsedBetAmount, hasAmountPreview]);

  const handleBetAmountChange = (value: string) => {
    const normalizedValue = value.replace(/,/g, ".");

    // Allow empty string so deleting content doesn't force "0".
    if (normalizedValue === "") {
      setBetAmountInput("");
      return;
    }

    // Currency-like input with up to 2 decimals.
    if (!/^\d*(\.\d{0,2})?$/.test(normalizedValue)) {
      return;
    }

    const withoutLeadingZeros = normalizedValue.replace(/^0+(?=\d)/, "");
    setBetAmountInput(withoutLeadingZeros);
  };

  const normalizeBetAmountOnBlur = () => {
    if (betAmountInput.trim() === "") return;

    const value = Number(betAmountInput);
    if (!Number.isFinite(value) || value <= 0) {
      setBetAmountInput("");
      return;
    }

    const clamped = Math.min(value, walletBalance);
    setBetAmountInput(Number(clamped.toFixed(2)).toString());
  };

  const [showPageAnimation, setShowPageAnimation] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShowPageAnimation(false), 400);
    return () => clearTimeout(timer);
  }, []);

  if (!isClient) return null;
  if (isLoading) return <LoadingScreen />;
  if (error && !market)
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center space-y-4 max-w-md">
          <div className="w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto">
            <Info size={28} className="text-destructive" />
          </div>
          <h2 className="text-xl font-bold">Failed to load market</h2>
          <p className="text-muted-foreground text-sm">{error}</p>
          <Button onClick={() => window.history.back()} variant="outline" className="rounded-xl">
            Go Back
          </Button>
        </div>
      </div>
    );
  if (!market)
    return (
      <div className="p-20 text-center">
        <p className="text-muted-foreground">Market not found</p>
      </div>
    );



  // Wrapped back button handler with guard
  const handleBackButtonClick =
    routeSearch.from === "profile"
      ? () => {
          if (isNavigatingBack) return;
          setIsNavigatingBack(true);
          window.history.back();
        }
      : routeSearch.from === "feed"
        ? () => {
            sessionStorage.setItem("feed:restorePending", "1");
            window.history.back();
          }
        : undefined;

  return (
    <div
      className={cn("min-h-[100dvh] bg-background pb-10", showPageAnimation && "page-fade-zoom-in")}
    >
      <Navbar showSearch={false} />
      <main
        className="max-w-7xl mx-auto px-6 pb-48 md:pb-32 relative z-10 space-y-6 app-shell"
        style={{ paddingTop: "var(--app-main-pt)" }}
      >
        <div className="mb-4">
          <BackButton
            label={
              routeSearch.from === "profile"
                ? "Back to Profile"
                : routeSearch.from === "feed"
                  ? "Back to Feed"
                  : "Back to Markets"
            }
            onClick={handleBackButtonClick}
          />
        </div>

        <div className="max-w-4xl mx-auto w-full space-y-12">
          {/* Header - Signature Style */}
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row items-baseline justify-between gap-6 border-b border-border/40 pb-5 mb-5">
              <div className="flex items-center gap-3">
                {market.category && market.category !== "general" && (
                  <span className="text-[10px] md:text-[11px] font-black uppercase tracking-widest text-primary px-3 py-1 bg-primary/10 rounded-full">
                    {market.category}
                  </span>
                )}
                <span
                  className={cn(
                    "text-[9px] md:text-[10px] font-black uppercase tracking-[0.15em] px-3 py-1 rounded-full border shadow-sm",
                    market.status === "active"
                      ? "bg-emerald-500 text-white border-emerald-400"
                      : "bg-primary text-white border-primary/50",
                  )}
                >
                  {market.status === "active" ? "Open" : "Resolved"}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl md:text-6xl font-black tracking-tighter leading-[1.05] text-foreground">
                {market.title}
              </h1>
              {market.description && (
                <p className="text-[15px] md:text-xl font-medium text-muted-foreground opacity-85 leading-relaxed max-w-3xl">
                  {market.description}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            {/* Left: Stats & Interaction */}
            <div className="space-y-8">
              <div className="grid grid-cols-2 gap-4">
                <div
                  className="transition-transform duration-200 ease-out bg-card border border-border/40 rounded-3xl p-6 shadow-sm will-change-transform hover:scale-[1.025]"
                  style={{ "--index": 1 } as React.CSSProperties}
                >
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60 mb-2">
                    Pool Strength
                  </p>
                  <p className="text-2xl font-black tabular-nums tracking-tight">
                    ${market.totalMarketBets.toLocaleString()}
                  </p>
                </div>
                <div
                  className="transition-transform duration-200 ease-out bg-card border border-border/40 rounded-3xl p-6 shadow-sm will-change-transform hover:scale-[1.025]"
                  style={{ "--index": 2 } as React.CSSProperties}
                >
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60 mb-2">
                    Participants
                  </p>
                  <p className="text-2xl font-black tabular-nums tracking-tight">{bets.length}</p>
                </div>
              </div>

              {market.status === "active" ? (
                <div className="space-y-6">
                  {!isAdmin && (
                    <div ref={bettingCardRef}>
                      <Card className="rounded-[2.5rem] border border-border/70 bg-gradient-to-b from-secondary/45 to-secondary/20 shadow-xl overflow-hidden">
                        <CardHeader className="p-8 pb-4">
                          <CardTitle className="text-xl font-black tracking-tight flex items-center gap-2">
                            <Target size={20} className="text-primary" /> Cast Prediction
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 pt-0 space-y-8">
                          <div ref={outcomeSelectorRef} className="grid grid-cols-2 gap-3">
                            {market.outcomes.map((o, i) => (
                              <Button
                                key={o.id}
                                variant="ghost"
                                onClick={!isAdmin ? () => setSelectedOutcomeId(o.id) : undefined}
                                className={cn(
                                  "h-16 rounded-2xl border text-[16px] font-semibold tracking-tight transition-all duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] justify-between px-6 will-change-transform hover:scale-[1.03] focus:scale-[1.04]",
                                  selectedOutcomeId === o.id
                                    ? "border-border/80 bg-secondary/70 text-foreground/95 font-black shadow-md"
                                    : "border-border/85 bg-secondary/35 text-muted-foreground/80 hover:bg-secondary/50 hover:text-foreground/90 hover:font-black hover:ring-1 hover:ring-border/35 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]",
                                  isAdmin &&
                                    "cursor-default hover:bg-secondary/35 hover:text-muted-foreground/80 hover:font-semibold hover:ring-0",
                                )}
                                style={{ "--index": i + 3 } as React.CSSProperties}
                              >
                                <span>{o.title}</span>
                                <span className="text-[13px] opacity-60 tabular-nums font-black">
                                  {market.totalMarketBets > 0
                                    ? Math.round((o.totalBets / market.totalMarketBets) * 100)
                                    : 50}
                                  %
                                </span>
                              </Button>
                            ))}
                          </div>

                          {!isAdmin && (
                            <>
                              <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                    Stake Amount
                                  </span>
                                  <div className="text-right">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/65">
                                      {hasAmountPreview ? "Your Future Balance" : "Your Balance"}
                                    </p>
                                    {hasAmountPreview ? (
                                      <div>
                                        {!isOverBalance && (
                                          <p className="text-[13px] font-semibold tabular-nums text-foreground/90">
                                            $
                                            {futureBalance.toLocaleString(undefined, {
                                              minimumFractionDigits: 2,
                                              maximumFractionDigits: 2,
                                            })}
                                          </p>
                                        )}
                                        {isOverBalance && (
                                          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-destructive">
                                            Insufficient funds
                                          </p>
                                        )}
                                      </div>
                                    ) : (
                                      <p className="text-[13px] font-semibold tabular-nums text-foreground/85">
                                        $
                                        {walletBalance.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        })}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="rounded-2xl bg-secondary/28 px-4 py-3">
                                  <label className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground/75">
                                      Amount
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span className="text-[15px] font-semibold text-muted-foreground/70">
                                        $
                                      </span>
                                      <input
                                        ref={stakeInputRef}
                                        type="text"
                                        inputMode="decimal"
                                        value={betAmountInput}
                                        onChange={(e) => handleBetAmountChange(e.target.value)}
                                        onBlur={normalizeBetAmountOnBlur}
                                        placeholder="Enter"
                                        className="w-28 bg-transparent text-right text-[28px] leading-none font-semibold tabular-nums tracking-tight text-foreground outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                      />
                                    </div>
                                  </label>
                                </div>

                                {selectedOutcomeId && isBetAmountValid && (
                                  <div className="flex items-center justify-between px-2 pt-2 transition-all duration-200 ease-[cubic-bezier(.4,0,.2,1)] opacity-100 translate-y-0">
                                    <div className="space-y-0.5">
                                      <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500/80">
                                        Est. Payout
                                      </p>
                                      <p className="text-xl font-black tabular-nums tracking-tight text-emerald-500">
                                        $
                                        {potentialWin.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        })}
                                      </p>
                                    </div>
                                    <div className="text-right space-y-0.5">
                                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
                                        Multiplier
                                      </p>
                                      <p className="text-[15px] font-black tabular-nums text-foreground/90">
                                        {multiplier.toFixed(2)}x
                                      </p>
                                    </div>
                                  </div>
                                )}
                              </div>

                              <Button
                                onClick={handlePlaceBet}
                                disabled={!selectedOutcomeId || isBetting || !isBetAmountValid}
                                className={cn(
                                  "w-full h-16 rounded-2xl text-base font-semibold tracking-[0.04em] transition-transform duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform",
                                  isBetAmountValid
                                    ? "bg-primary text-primary-foreground shadow-[0_16px_34px_-18px_rgba(37,99,235,0.7)] ring-1 ring-primary/35 hover:brightness-110 hover:scale-[1.03] disabled:opacity-100"
                                    : "bg-primary/72 text-primary-foreground/88 shadow-[0_10px_22px_-18px_rgba(37,99,235,0.35)]",
                                )}
                              >
                                {isBetting ? "Confirming..." : "Publish Bet"}
                              </Button>
                            </>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {isAdmin && (
                    <Card className="rounded-[2.5rem] border border-border/70 bg-gradient-to-b from-secondary/30 to-secondary/10 shadow-xl overflow-hidden">
                      <CardHeader className="p-8 pb-4">
                        <CardTitle className="text-xl font-black tracking-tight flex items-center gap-2">
                          <ShieldCheck size={20} className="text-primary" strokeWidth={2.5} />{" "}
                          Resolution Node
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-8 pt-0 space-y-6">
                        <div className="grid grid-cols-2 gap-3">
                          {market.outcomes.map((o) => (
                            <Button
                              key={o.id}
                              variant="ghost"
                              onClick={() => setSelectedResolutionOutcomeId(o.id)}
                              className={cn(
                                "h-16 rounded-2xl border text-[13px] font-black uppercase tracking-widest transition-all duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform hover:scale-[1.03]",
                                selectedResolutionOutcomeId === o.id
                                  ? "border-border/80 bg-secondary/80 text-white font-black shadow-[0_0_15px_-3px_rgba(255,255,255,0.15)]"
                                  : "border-border/85 bg-secondary/35 text-muted-foreground/80 hover:bg-secondary/50 hover:text-foreground/90 hover:font-black hover:ring-1 hover:ring-border/35 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]",
                              )}
                            >
                              {o.title}
                            </Button>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-3 pt-6 border-t border-border/40 mt-auto">
                          <Button
                            variant="ghost"
                            onClick={handleAdminResolve}
                            disabled={!selectedResolutionOutcomeId || isResolving}
                            className={cn(
                              "h-14 md:h-[3.75rem] rounded-2xl text-[12px] md:text-[13px] font-bold uppercase tracking-[0.15em] transition-all gap-2",
                              selectedResolutionOutcomeId
                                ? "!bg-blue-800 text-blue-100 border border-blue-500/40 shadow-[0_0_20px_-5px_rgba(29,78,216,0.3)] !hover:bg-blue-700 hover:text-white hover:brightness-110 active:scale-[0.98] disabled:opacity-100"
                                : "!bg-blue-900/30 text-blue-200/40 border border-blue-500/10 cursor-not-allowed",
                            )}
                          >
                            <CheckCheck
                              size={18}
                              strokeWidth={2.5}
                              className={cn(!selectedResolutionOutcomeId && "opacity-50")}
                            />
                            {isResolving ? "Resolving..." : "Resolve"}
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={handleAdminArchive}
                            disabled={isArchiving}
                            className="h-14 md:h-[3.75rem] rounded-2xl text-[12px] md:text-[13px] font-bold uppercase tracking-[0.15em] !bg-red-900 text-red-100 border border-red-500/40 shadow-[0_0_20px_-5px_rgba(185,28,28,0.3)] !hover:bg-red-800 hover:text-white hover:brightness-110 active:scale-[0.98] transition-all gap-2 disabled:opacity-60"
                          >
                            <Undo2 size={18} strokeWidth={2.5} />
                            {isArchiving ? "Refunding..." : "Refund"}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : (
                <div className="bg-yes/5 border border-yes/20 rounded-[2.5rem] p-8 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-yes/10 flex items-center justify-center mx-auto">
                    <ShieldCheck size={24} className="text-yes" />
                  </div>
                  <h3 className="text-xl font-bold uppercase tracking-tighter">Market Concluded</h3>
                  <p className="text-[13px] font-medium text-muted-foreground opacity-70 italic">
                    Final Result:{" "}
                    {market.outcomes.find((o) => o.id === market.resolvedOutcomeId)?.title}
                  </p>
                </div>
              )}
            </div>

            {/* Right: Charts & History */}
            <div className="space-y-8">
              <div className="bg-card border border-border/40 rounded-[2.5rem] p-8 min-h-[300px] flex flex-col items-center justify-center relative">
                <p className="absolute top-6 left-8 text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-50">
                  Market Distribution
                </p>
                <div className="w-full h-[300px] min-h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={5}
                        dataKey="amount"
                      >
                        {chartData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} stroke="transparent" />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        contentStyle={{
                          borderRadius: "1rem",
                          border: "none",
                          boxShadow: "0 10px 30px -5px rgba(0,0,0,0.1)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap justify-center gap-4 mt-2">
                  {chartData.map((d: any, i: number) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.fill }} />
                      <span className="text-[11px] font-bold text-muted-foreground uppercase">
                        {d.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4 px-2">
                <h4 className="text-[14px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                  <History size={14} /> Recent Intel
                </h4>
                <div className="space-y-3">
                  {bets.length === 0 ? (
                    <div className="py-8 text-center">
                      <p className="text-[12px] font-semibold text-muted-foreground/50 uppercase tracking-widest">
                        No bets placed yet on this market.
                      </p>
                    </div>
                  ) : (
                    bets.slice(0, 5).map((bet, idx) => {
                    const targetId = bet.userId || bet.profile_id || bet.user_id || (bet.user && bet.user.id);
                    const safeId = targetId ? String(targetId) : null;

                    if (!safeId) {
                      return (
                        <div
                          key={bet.id}
                          className="flex items-center justify-between p-4 rounded-2xl bg-secondary/10 border border-border/5 opacity-60 cursor-not-allowed"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-secondary/30 flex items-center justify-center">
                              <ShieldCheck size={14} className="text-muted-foreground" />
                            </div>
                            <span className="font-medium text-sm">{bet.username || "Anonymous"}</span>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-sm">${bet.amount}</div>
                            <div className="text-[10px] uppercase text-muted-foreground">{bet.outcome}</div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <Link
                        key={bet.id}
                        to={"/profile/$id"}
                        params={{ id: safeId }}
                        search={{ from: `/markets/${marketId}`, page: 1, q: "" }}
                        className="flex items-center justify-between p-4 rounded-2xl bg-secondary/15 border border-border/10 transition-all duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform hover:scale-[1.02] hover:bg-secondary/40 cursor-pointer group active:scale-[0.97] no-underline text-foreground block"
                        style={{ "--index": idx + 5 } as React.CSSProperties}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-[10px] font-bold group-hover:bg-primary/20 transition-colors">
                            {bet.username?.[0] || "U"}
                          </div>
                          <span className="text-[13px] font-bold group-hover:text-primary transition-colors">
                            {bet.username}
                          </span>
                        </div>
                        <div className="text-right">
                          <p className="text-[13px] font-black text-foreground">
                            ${bet.amount.toLocaleString()}
                          </p>
                          <p className="text-[9px] font-bold uppercase text-muted-foreground opacity-50">
                            {bet.outcome}
                          </p>
                        </div>
                      </Link>
                    );
                  })
                  )}
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-5 rounded-2xl bg-destructive/10 text-destructive text-[13px] font-black uppercase tracking-widest flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <Info size={20} /> {error}
              </div>
              
              {error.toLowerCase().includes("expired") && Number(user?.id) === market.creatorId && (
                <Button 
                  onClick={handleExtendExpiry}
                  disabled={isLoading}
                  className="bg-destructive text-white border-none h-12 rounded-xl text-[12px] font-black uppercase tracking-widest hover:bg-destructive/80"
                >
                  {isLoading ? "Extending..." : "Extend Market (+24h)"}
                </Button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export const Route = createFileRoute("/markets/$id")({
  validateSearch: (search: Record<string, unknown>): MarketDetailSearch => {
    return {
      from: (search.from as string) || undefined,
      outcomeId:
        typeof search.outcomeId === "number"
          ? search.outcomeId
          : Number(search.outcomeId) || undefined,
      profileId: (search.profileId as string) || undefined,
    };
  },
  component: MarketDetailPage,
});
