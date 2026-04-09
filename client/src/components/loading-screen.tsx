export function LoadingScreen() {
  return (
    <div className="min-h-screen bg-background px-6 py-8 md:py-12 animate-pulse space-y-12">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-3">
        <div className="h-6 w-6 rounded-lg bg-secondary/60" />
        <div className="h-4 w-32 rounded bg-secondary/50" />
      </div>

      <main className="max-w-7xl mx-auto space-y-10">
        <div className="space-y-4">
          <div className="h-12 w-3/4 max-w-lg rounded-2xl bg-secondary/50" />
          <div className="h-5 w-1/2 max-w-md rounded-xl bg-secondary/40" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-[2.5rem] border border-border/40 bg-card/60" />
          ))}
        </div>
      </main>
    </div>
  );
}
