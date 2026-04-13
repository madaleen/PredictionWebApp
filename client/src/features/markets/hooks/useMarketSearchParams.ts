import { useNavigate } from "@tanstack/react-router";
import { Route } from '@/routes/index';
import { useCallback } from 'react';
import type { FeedSearch } from '../types';

const DEFAULTS: FeedSearch = {
  page: 1,
  search: '',
  status: 'active',
};

export function useMarketSearchParams(): { search: FeedSearch; setParams: (next: Partial<FeedSearch>) => void } {
  const urlSearch = Route.useSearch();
  const navigate = useNavigate();

  // Always normalize to canonical FeedSearch shape
  const search: FeedSearch = {
    page: Number(urlSearch.page ?? DEFAULTS.page),
    search: typeof urlSearch.search === 'string' ? urlSearch.search : DEFAULTS.search,
    status: urlSearch.status === 'resolved' ? 'resolved' : DEFAULTS.status,
  };

  const setParams = useCallback((next: Partial<FeedSearch>) => {
    navigate({
      to: '/',
      resetScroll: false,
      search: (prev: FeedSearch) => ({ ...search, ...next }),
    });
  }, [navigate, search]);

  return { search, setParams };
}
