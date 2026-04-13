import { Bet } from "@/lib/api";
import { cn } from "@/lib/utils";
import { runPageLeaveTransition } from "@/lib/page-transition";
import { useNavigate } from "@tanstack/react-router";

interface ResolvedBetCardProps {
  bet: Bet;
  isMe: boolean;
  profileUserId?: string;
}

export function ResolvedBetCard({ bet, isMe, profileUserId }: ResolvedBetCardProps) {
  const navigate = useNavigate();
  const pnl = bet.realizedPnL || 0;
  const isWon = pnl > 0;
  const isLost = pnl < 0;
  const resultText = isWon ? "WON" : isLost ? "LOST" : "REFUNDED";
  const resultColor = isWon
    ? "text-emerald-500"
    : isLost
      ? "text-destructive"
      : "text-muted-foreground";

  const pnlTextClass = (value: number) =>
    value > 0
      ? "text-green-600 dark:text-green-400"
      : value < 0
        ? "text-red-600 dark:text-red-400"
        : "text-muted-foreground";

  return (
    <div
      key={bet.id}
      className="rounded-2xl bg-background/85 p-3.5 hover:bg-secondary/60 transition-colors cursor-pointer"
      onClick={() => {
        runPageLeaveTransition(
          () =>
            navigate({
              to: "/markets/$id",
              params: { id: bet.marketId.toString() },
              search: {
                from: "profile",
                profileId: !isMe ? profileUserId : undefined,
                outcomeId: bet.outcomeId,
              },
            }),
          { className: "page-leaving" },
        );
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[14px] md:text-[15px] font-semibold truncate pr-2">
          {bet.market?.title || "Market"}
        </p>
        <div className="flex items-center gap-2 shrink-0">
          {isMe ? (
            <div className="text-right shrink-0">
              <span className={cn("text-[11px] md:text-[12px] font-black uppercase tracking-[0.1em]", resultColor)}>
                {resultText}
              </span>
            </div>
          ) : (
            <span className={cn("text-[13px] md:text-sm font-black tabular-nums", pnlTextClass(pnl))}>
              {pnl > 0 ? "+" : ""}${pnl.toFixed(2)}
            </span>
          )}
        </div>
      </div>

      {isMe && (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] md:text-[12px]">
          <div>
            <span className="text-muted-foreground opacity-60 uppercase tracking-[0.1em] text-[9px] font-semibold block mb-0.5">
              Invested
            </span>
            <span className="font-semibold text-foreground">
              ${bet.amount.toLocaleString(undefined, { minimumFractionDigits: 0 })}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground opacity-60 uppercase tracking-[0.1em] text-[9px] font-semibold block mb-0.5">
              Return
            </span>
            <span className={cn("font-semibold", pnlTextClass(pnl))}>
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
}
