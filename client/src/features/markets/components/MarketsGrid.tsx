import { forwardRef } from 'react';

export const MarketsGrid = forwardRef<HTMLDivElement, { markets: any[]; loading: boolean; error: string | null }>(
  function MarketsGrid({ markets, loading, error }, ref) {
    if (loading) return <div>Loading markets…</div>;
    if (error) return <div>Error: {error}</div>;
    return (
      <div ref={ref} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
        {markets.map(market => (
          <div key={market.id} className="bg-card p-4 rounded shadow">{market.name}</div>
        ))}
      </div>
    );
  }
);
