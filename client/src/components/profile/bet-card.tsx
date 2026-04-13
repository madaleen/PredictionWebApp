import { Link } from "@tanstack/react-router";
import { Bet } from "@/lib/api";
import { cn } from "@/lib/utils";
import { runPageLeaveTransition } from "@/lib/page-transition";
import { useNavigate } from "@tanstack/react-router";

interface BetCardProps {
  bet: Bet;
  isMe: boolean;
  profileUserId?: string;
}

export function BetCard({ bet, isMe, profileUserId }: BetCardProps) {
  const navigate = useNavigate();
  const isBetActive = bet.status === "pending";

  const getEstimatedPayout = (bet: Bet) => Number(bet.potentialPayout ?? bet.amount ?? 0);
  const getCurrentOdds = (bet: Bet) => Number(bet.currentOdds ?? 0);

  return (
    <Link
      to="/markets/$id"
      params={{ id: bet.marketId.toString() }}
      search={{ from: "profile" }}
      className="w-full text-left rounded-2xl bg-background/85 hover:bg-secondary/60 p-3.5 transition-colors no-underline text-foreground block"
      onClick={(e) => {
        e.preventDefault();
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
  );
}
