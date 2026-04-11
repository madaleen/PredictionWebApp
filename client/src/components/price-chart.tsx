import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { priceApi, PricePoint } from "@/lib/price-api";
import { TrendingUp, TrendingDown, Activity } from "lucide-react";

interface PriceChartProps {
  symbol: string;
}

export function PriceChart({ symbol }: PriceChartProps) {
  const [data, setData] = useState<PricePoint[]>([]);
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      const history = await priceApi.getHistory(symbol);
      const current = await priceApi.getCurrentPrice(symbol);

      setData(history);
      setCurrentPrice(current);
      setIsLoading(false);
    };

    fetchData();
    // Refresh current price every 10 seconds for real-time feel
    const interval = setInterval(async () => {
      const current = await priceApi.getCurrentPrice(symbol);
      setCurrentPrice(current);
    }, 10000);

    return () => clearInterval(interval);
  }, [symbol]);

  const firstPrice = data.length > 0 ? data[0].price : 0;
  const lastPrice = currentPrice || (data.length > 0 ? data[data.length - 1].price : 0);
  const percentageChange = firstPrice > 0 ? ((lastPrice - firstPrice) / firstPrice) * 100 : 0;
  const isPositive = percentageChange >= 0;

  if (isLoading) {
    return (
      <div className="h-[200px] sm:h-[250px] md:h-[300px] w-full flex flex-col items-center justify-center bg-secondary/5 rounded-3xl animate-pulse border border-border/50">
        <Activity className="text-primary/20 animate-spin mb-4" size={28} />
        <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">
          fetching real-world depth...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Price HUD */}
      <div className="flex items-end justify-between px-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest leading-none">
              Live {symbol} / USDT
            </span>
            <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-yes/10 text-yes border border-yes/20">
              <div className="w-1 h-1 rounded-full bg-yes animate-pulse" />
              <span className="text-[8px] font-black uppercase tracking-tighter">Live Ticker</span>
            </div>
          </div>
          <div className="flex items-baseline gap-3">
            <p className="text-4xl font-black tracking-tighter text-primary">
              ${currentPrice?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
            <div
              className={`flex items-center gap-1 font-black text-xs ${isPositive ? "text-yes" : "text-no"}`}
            >
              {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {isPositive ? "+" : ""}
              {percentageChange.toFixed(2)}%
              <span className="text-[10px] text-muted-foreground/60 ml-1">(24h)</span>
            </div>
          </div>
        </div>

        <div className="hidden md:block text-right">
          <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest opacity-60">
            TradingView Verified
          </p>
          <p className="text-xs font-bold text-primary/40 uppercase tracking-tighter">
            Aggregated Binance Feed
          </p>
        </div>
      </div>

      {/* Chart Area */}
      <div className="h-[200px] sm:h-[250px] md:h-[300px] w-full relative group">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor={isPositive ? "var(--yes)" : "var(--no)"}
                  stopOpacity={0.2}
                />
                <stop
                  offset="95%"
                  stopColor={isPositive ? "var(--yes)" : "var(--no)"}
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.03)" />
            <XAxis dataKey="time" hide={true} />
            <YAxis domain={["auto", "auto"]} hide={true} />
            <Tooltip
              contentStyle={{
                borderRadius: "16px",
                border: "1px solid var(--color-border)",
                boxShadow: "0 10px 30px -10px rgba(0,0,0,0.2)",
                backgroundColor: "var(--color-card)",
                backdropFilter: "blur(12px)",
                fontFamily: "inherit",
                fontWeight: "bold",
                fontSize: "12px",
              }}
              itemStyle={{ color: "var(--color-primary)", padding: 0 }}
              labelStyle={{ display: "none" }}
              cursor={{
                stroke: isPositive ? "var(--yes)" : "var(--no)",
                strokeWidth: 2,
                strokeDasharray: "4 4",
              }}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke={isPositive ? "var(--yes)" : "var(--no)"}
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorPrice)"
              animationDuration={1500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
