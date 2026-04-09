type PageLeaveOptions = {
  className?: string;
  durationMs?: number;
  cleanupDelayMs?: number;
};

export function runPageLeaveTransition(action: () => void, options?: PageLeaveOptions) {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) {
    action();
    return;
  }

  const className = options?.className ?? "page-leaving";
  const durationMs = options?.durationMs ?? 64;
  const cleanupDelayMs = options?.cleanupDelayMs ?? 80;

  const root = document.documentElement;
  root.classList.add(className);

  window.setTimeout(() => {
    try {
      action();
    } catch (err) {
      console.error("Navigation action failed during transition:", err);
    } finally {
      window.setTimeout(() => {
        root.classList.remove(className);
      }, cleanupDelayMs);
    }
  }, durationMs);
}
