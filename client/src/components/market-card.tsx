import { Market } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "@tanstack/react-router";
import { Clock, Users, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";

interface MarketCardProps {
  market: Market;
}

function useTimeLeft(expiresAt?: string): string {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    if (!expiresAt) return;

    const update = () => {
      const distance = new Date(expiresAt).getTime() - Date.now();
      if (distance <= 0) {
        setTimeLeft("Closed");
        return;
      }
      const d = Math.floor(distance / 86_400_000);
      const h = Math.floor((distance % 86_400_000) / 3_600_000);
      const m = Math.floor((distance % 3_600_000) / 60_000);
      if (d > 0) setTimeLeft(`${d}d ${h}h`);
      else if (h > 0) setTimeLeft(`${h}h ${m}m`);
      else setTimeLeft(`${m}m`);
    };

    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  return timeLeft;
}

export function MarketCard({ market }: MarketCardProps) {
  const navigate = useNavigate();
  const timeLeft = useTimeLeft(market.expiresAt);

  const leading = market.outcomes.reduce(
    (best, o) => (o.odds > best.odds ? o : best),
    market.outcomes[0] ?? { title: "—", odds: 0, totalBets: 0, id: 0 },
  );

  return (
    <article
      className="group bg-card border border-border/40 rounded-3xl overflow-hidden cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 active:scale-[0.98] ring-1 ring-black/5"
      onClick={() => navigate({ to: `/markets/${market.id}` })}
    >
      {/* Outcome bar - Slimmer on mobile for elegance */}
      <div className="flex h-1 md:h-1.5 w-full overflow-hidden opacity-90 group-hover:opacity-100 transition-opacity">
        {market.outcomes.map((o, i) => (
          <div
            key={o.id}
            className={`h-full transition-all duration-700 ${i === 0 ? "bg-primary" : i === 1 ? "bg-yes" : "bg-muted-foreground/40"}`}
            style={{ width: `${o.odds || 100 / market.outcomes.length}%` }}
          />
        ))}
      </div>

      <div className="p-6 md:p-7 space-y-5 md:space-y-6">
        {/* Title + status */}
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-bold text-lg md:text-xl leading-tight tracking-tight line-clamp-2 text-foreground group-hover:text-primary transition-colors">
            {market.title}
          </h3>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            {(market.isExpired || market.status === "resolved") && (
              <Badge
                variant="secondary"
                className="text-[9px] font-bold uppercase tracking-wider bg-secondary/50 text-muted-foreground border-none px-2 py-0.5"
              >
                {market.status === "resolved" ? "Resolved" : "Closed"}
              </Badge>
            )}
            {market.category &&
              market.category !== "general" &&
              !market.isExpired &&
              market.status === "active" && (
                <Badge
                  variant="outline"
                  className="text-[9px] font-bold uppercase tracking-wider text-primary border-primary/10 bg-primary/5 px-2 py-0.5"
                >
                  {market.category}
                </Badge>
              )}
          </div>
        </div>

        {/* Leading outcome - Balanced Typography */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] md:text-[11px] text-muted-foreground font-bold uppercase tracking-wider opacity-60 mb-1">
              Leading Outcome
            </p>
            <p className="text-[14px] md:text-[16px] font-bold text-foreground truncate max-w-[180px]">
              {leading.title}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] md:text-[11px] text-muted-foreground font-bold uppercase tracking-wider opacity-60 mb-1">
              Probability
            </p>
            <p className="text-2xl md:text-3xl font-black tracking-tighter text-primary leading-none tabular-nums">
              {leading.odds > 0 ? `${leading.odds}%` : "—"}
            </p>
          </div>
        </div>

        {/* Outcomes list - Refined for mobile */}
        {market.outcomes.length > 0 && (
          <div className="space-y-2 pt-1 md:pt-2">
            {market.outcomes.map((o, i) => {
              const pct = o.odds || 0;
              return (
                <div key={o.id} className="flex items-center gap-3">
                  <div
                    className="w-2 h-2 md:w-2.5 md:h-2.5 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor:
                        i === 0
                          ? "var(--color-primary)"
                          : i === 1
                            ? "var(--color-yes)"
                            : "var(--color-muted-foreground)",
                      opacity: i >= 2 ? 0.6 : 1,
                    }}
                  />
                  <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
                    <span className="text-[13px] md:text-[14px] font-bold text-foreground/80 truncate">
                      {o.title}
                    </span>
                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <div className="h-1 md:h-1.5 w-16 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary/30 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] md:text-[11px] font-bold text-muted-foreground w-10 text-right tabular-nums tracking-tight">
                        {pct}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer - Slightly tighter on mobile */}
      <div className="px-6 py-3 border-t border-border/40 bg-secondary/20 flex items-center justify-between text-[11px] md:text-[12px] text-muted-foreground font-medium">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <TrendingUp size={13} className="text-primary/70" />
            <span className="tabular-nums">
              ${market.totalMarketBets.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <Users size={13} className="opacity-50" />
            <span className="tabular-nums">{market.participantCount}</span>
          </span>
        </div>
        <span className="flex items-center gap-1.5 opacity-50">
          <Clock size={13} />
          {timeLeft ||
            (market.expiresAt ? new Date(market.expiresAt).toLocaleDateString() : "Open")}
        </span>
      </div>
    </article>
  );
}
