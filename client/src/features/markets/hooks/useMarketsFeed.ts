import { useState, useCallback, useEffect } from 'react';
import { api } from '@/lib/api';

export function useMarketsFeed(params: any) {
  const [state, setState] = useState({
    markets: [],
    stats: null,
    loading: true,
    error: null,
    pagination: null,
  });

  const load = useCallback(async () => {
    try {
      setState(s => ({ ...s, loading: true }));
      const [marketsRes, stats] = await Promise.all([
        api.listMarkets(params),
        api.getMarketStats(),
      ]);
      setState({
        markets: marketsRes.markets,
        stats,
        pagination: marketsRes.pagination,
        loading: false,
        error: null,
      });
    } catch (e: any) {
      setState(s => ({
        ...s,
        loading: false,
        error: e.message,
      }));
    }
  }, [params]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

  return { ...state, refetch: load };
}
