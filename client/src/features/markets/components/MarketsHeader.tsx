type Stats = {
  total: number;
  active: number;
} | null;

type Props = {
  stats: Stats;
};

export function MarketsHeader({ stats }: Props) {
  return (
    <div className="p-4">
      <h1 className="text-xl font-bold">Markets</h1>

      <div className="text-sm text-gray-600">
        Total: {stats?.total ?? 0} | Active: {stats?.active ?? 0}
      </div>
    </div>
  );
}