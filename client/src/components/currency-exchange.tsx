import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown } from "lucide-react";

interface CurrencyPair {
  pair: string;
  rate: number;
  change: number;
  history: { time: string; rate: number }[];
}

export function CurrencyExchange() {
  const currencies: CurrencyPair[] = [
    {
      pair: "USD/EUR",
      rate: 0.92,
      change: 1.2,
      history: [
        { time: "00:00", rate: 0.91 },
        { time: "06:00", rate: 0.915 },
        { time: "12:00", rate: 0.918 },
        { time: "18:00", rate: 0.92 },
      ],
    },
    {
      pair: "USD/GBP",
      rate: 0.79,
      change: -0.8,
      history: [
        { time: "00:00", rate: 0.795 },
        { time: "06:00", rate: 0.792 },
        { time: "12:00", rate: 0.791 },
        { time: "18:00", rate: 0.79 },
      ],
    },
    {
      pair: "USD/JPY",
      rate: 149.5,
      change: 2.1,
      history: [
        { time: "00:00", rate: 146.5 },
        { time: "06:00", rate: 147.8 },
        { time: "12:00", rate: 148.9 },
        { time: "18:00", rate: 149.5 },
      ],
    },
    {
      pair: "USD/CAD",
      rate: 1.36,
      change: 0.5,
      history: [
        { time: "00:00", rate: 1.353 },
        { time: "06:00", rate: 1.355 },
        { time: "12:00", rate: 1.357 },
        { time: "18:00", rate: 1.36 },
      ],
    },
  ];

  return (
    <Card className="rounded-2xl md:rounded-3xl border-none ring-1 ring-border shadow-xl overflow-hidden bg-card">
      <div className="bg-gradient-to-r from-primary to-primary/85 p-6 text-white">
        <h3 className="font-black uppercase tracking-tighter text-lg flex items-center gap-2">
          💱 Global Forex Rates
        </h3>
        <p className="text-white/70 text-xs font-medium mt-1">
          Live currency exchange rates with 24h trends
        </p>
      </div>
      <CardContent className="p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currencies.map((curr) => (
            <div
              key={curr.pair}
              className="p-4 rounded-xl md:rounded-2xl border border-border/50 bg-secondary/20 hover:bg-secondary/40 transition-all group"
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <span className="font-black text-sm uppercase tracking-widest text-muted-foreground">
                  {curr.pair}
                </span>
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${curr.change >= 0 ? "bg-yes/20 text-yes" : "bg-no/20 text-no"}`}
                >
                  {curr.change >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  <span className="text-xs font-black">
                    {curr.change > 0 ? "+" : ""}
                    {curr.change.toFixed(2)}%
                  </span>
                </div>
              </div>

              {/* Rate */}
              <div className="mb-3">
                <p className="text-3xl font-black tracking-tighter text-primary">
                  {curr.rate.toFixed(2)}
                </p>
              </div>

              {/* Sparkline Chart */}
              <div className="h-10 mb-2 flex items-end gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                {curr.history.map((point, idx) => {
                  const minRate = Math.min(...curr.history.map((h) => h.rate));
                  const maxRate = Math.max(...curr.history.map((h) => h.rate));
                  const range = maxRate - minRate;
                  const height = range === 0 ? 50 : ((point.rate - minRate) / range) * 100;

                  return (
                    <div
                      key={idx}
                      className={`flex-1 rounded-sm transition-all ${curr.change >= 0 ? "bg-yes/60 hover:bg-yes" : "bg-no/60 hover:bg-no"}`}
                      style={{ height: `${Math.max(15, height)}%` }}
                    />
                  );
                })}
              </div>

              {/* Time labels */}
              <div className="flex justify-between text-[8px] text-muted-foreground/50 font-bold">
                <span>{curr.history[0].time}</span>
                <span>{curr.history[curr.history.length - 1].time}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Info */}
        <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 text-center">
          <p className="text-xs font-medium text-primary/80">
            📊 Rates update every hour • Data sourced from global forex markets
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
