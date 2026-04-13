import { Market } from "@/lib/api";
import { cn } from "@/lib/utils";
import { runPageLeaveTransition } from "@/lib/page-transition";
import { useNavigate } from "@tanstack/react-router";

interface CreatedMarketCardProps {
  market: Market;
}

export function CreatedMarketCard({ market }: CreatedMarketCardProps) {
  const navigate = useNavigate();

  return (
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
  );
}
