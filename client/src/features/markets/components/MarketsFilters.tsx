
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useIsFetching } from "@tanstack/react-query";

export function MarketsFilters({ search, setParams }: { search: { search: string; status: string }; setParams: (next: any) => void }) {
  // Local state for controlled input
  const [input, setInput] = useState(search.search);
  const isFetching = useIsFetching();

  // Sync local input with URL state (e.g., on back/forward navigation)
  useEffect(() => {
    setInput(search.search);
  }, [search.search]);

  // Debounce input changes before updating URL/search params
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (input !== search.search) setParams({ search: input, page: 1 });
    }, 300);
    return () => clearTimeout(timeout);
  }, [input]);

  return (
    <div className="p-4 flex gap-4 items-center">
      <Input
        value={input}
        onChange={e => setInput(e.target.value)}
        placeholder="Search markets…"
        disabled={isFetching > 0}
        aria-label="Search markets"
      />
      <Button
        onClick={() => setParams({ status: search.status === "active" ? "resolved" : "active", page: 1 })}
        disabled={isFetching > 0}
        variant={search.status === "active" ? "default" : "outline"}
      >
        {search.status === "active" ? "Show Resolved" : "Show Active"}
      </Button>
      {isFetching > 0 && <span className="ml-2 animate-spin">⏳</span>}
    </div>
  );
}
