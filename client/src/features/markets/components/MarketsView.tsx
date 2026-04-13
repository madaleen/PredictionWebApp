import { useRef } from "react";

import { useMarketSearchParams } from "../hooks/useMarketSearchParams";
import { useMarketsFeed } from "../hooks/useMarketsFeed";
import { useScrollRestoration } from "../hooks/useScrollRestoration";

import { Navbar } from "@/components/navbar";
import { MarketsHeader } from "./MarketsHeader";
import { MarketsFilters } from "./MarketsFilters";
import { MarketsGrid } from "./MarketsGrid";
import { MarketsPagination } from "./MarketsPagination";

type FeedSearch = {
  page: number;
  search: string;
  status: "active" | "resolved";
};

export function MarketsView() {
  const { search, setParams } = useMarketSearchParams() as {
    search: FeedSearch;
    setParams: (next: Partial<FeedSearch>) => void;
  };

  const { markets, stats, loading, error, pagination } =
    useMarketsFeed(search);

  const gridRef = useRef<HTMLDivElement>(null);
  useScrollRestoration(gridRef, !loading);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <MarketsHeader stats={stats} />

      <MarketsFilters search={search} setParams={setParams} />

      <MarketsGrid
        ref={gridRef}
        markets={markets}
        loading={loading}
        error={error}
      />

      <MarketsPagination
        pagination={pagination ?? {
          page: 1,
          limit: 20,
          total: 0,
          hasMore: false,
        }}
        page={search.page}
        setParams={setParams}
      />
    </div>
  );
}