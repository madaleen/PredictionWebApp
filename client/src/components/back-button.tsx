import { useCallback, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "./ui/button";
import { runPageLeaveTransition } from "@/lib/page-transition";

export function BackButton({
  label = "Back",
  className = "",
  onClick,
  minimal = false,
}: {
  label?: string;
  className?: string;
  onClick?: () => void;
  minimal?: boolean;
}) {
  const [isNavigating, setIsNavigating] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const handleBack = useCallback(() => {
    if (isNavigating) return;
    setIsNavigating(true);
    const runNavigation = onClick || (() => window.history.back());
    runPageLeaveTransition(runNavigation, {
      className: "page-leaving-backward",
      duration: 120,
    }).finally(() => {
      setIsNavigating(false);
    });
    // Fallback: reset state if navigation is interrupted
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      setIsNavigating(false);
    }, 350);
  }, [isNavigating, onClick]);

  return (
    <Button
      variant="ghost"
      onClick={handleBack}
      disabled={isNavigating}
      className={`group flex items-center gap-2 px-0 h-auto hover:bg-transparent text-foreground hover:text-foreground/80 ${minimal ? "transition-none duration-0" : "transition-all duration-200"} font-bold text-[15px] md:text-[16px] tracking-tight -ml-6 ${isNavigating ? "opacity-60 pointer-events-none" : ""} ${className}`}
    >
      <ChevronLeft size={18} strokeWidth={3} className={`${minimal ? "" : "transition-transform duration-150 ease-[cubic-bezier(.4,0,.2,1)]"} ${isNavigating ? "-translate-x-2" : (!minimal ? "group-hover:-translate-x-1" : "")}`} />
      <span>{label}</span>
    </Button>
  );
}
