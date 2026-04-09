import { Card } from "@/components/ui/card";

export function MarketCardSkeleton() {
  return (
    <Card className="rounded-[2.25rem] border-none ring-1 ring-border/50 shadow-[0_12px_36px_-24px_rgba(15,23,42,0.12)] bg-card/60 overflow-hidden animate-pulse flex flex-col h-full">
      <div className="flex-1 p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-secondary/80" />
          <div className="h-3 w-20 bg-secondary/80 rounded-full" />
        </div>
        
        <div className="space-y-3">
          <div className="h-6 w-full bg-secondary/80 rounded-lg" />
          <div className="h-6 w-3/4 bg-secondary/80 rounded-lg" />
        </div>

        <div className="space-y-3 pt-4">
          <div className="h-10 w-full bg-secondary/50 rounded-xl" />
          <div className="h-10 w-full bg-secondary/50 rounded-xl" />
        </div>
      </div>

      <div className="p-6 border-t border-border/10 flex items-center justify-between">
        <div className="h-3 w-24 bg-secondary/80 rounded-full" />
        <div className="w-8 h-8 rounded-full bg-secondary/80" />
      </div>
    </Card>
  );
}
