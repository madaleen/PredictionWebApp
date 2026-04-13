type Pagination = {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

type Props = {
  pagination: Pagination;
  page: number;
  setParams: (next: { page: number }) => void;
};

export function MarketsPagination({ pagination, page, setParams }: Props) {
  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));

  const goPrev = () => {
    if (page > 1) {
      setParams({ page: page - 1 });
    }
  };

  const goNext = () => {
    if (pagination.hasMore) {
      setParams({ page: page + 1 });
    }
  };

  return (
    <div className="flex items-center justify-center gap-4 p-4 border-t border-border/40 mt-8">
      <button
        onClick={goPrev}
        disabled={page <= 1}
        className="px-4 py-2 rounded-full border border-border/60 bg-card text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-secondary/40 transition"
      >
        Previous
      </button>

      <div className="text-sm text-muted-foreground font-medium tabular-nums">
        Page <span className="text-foreground">{page}</span> / {totalPages}
      </div>

      <button
        onClick={goNext}
        disabled={!pagination.hasMore}
        className="px-4 py-2 rounded-full border border-border/60 bg-card text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-secondary/40 transition"
      >
        Next
      </button>
    </div>
  );
}