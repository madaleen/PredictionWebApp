import { useCallback, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "./ui/button";
import { runPageLeaveTransition } from "@/lib/page-transition";

export function BackButton({
  label = "Back",
  className = "",
  onClick,
}: {
  label?: string;
  className?: string;
  onClick?: () => void;
}) {
  const [isNavigating, setIsNavigating] = useState(false);

  const handleBack = useCallback(() => {
    if (isNavigating) return;

    const runNavigation = onClick || (() => window.history.back());

    setIsNavigating(true);
    runPageLeaveTransition(runNavigation, { 
      className: "page-leaving-backward",
      durationMs: 140,
      cleanupDelayMs: 160 
    });
    window.setTimeout(() => {
      setIsNavigating(false);
    }, 200);
  }, [isNavigating, onClick]);

  return (
    <Button
      variant="ghost"
      onClick={handleBack}
      disabled={isNavigating}
      className={`group flex items-center gap-2 px-0 h-auto hover:bg-transparent text-foreground hover:text-foreground/80 transition-all duration-300 font-bold text-[15px] md:text-[16px] tracking-tight -ml-6 ${isNavigating ? "opacity-75" : ""} ${className}`}
    >
      <ChevronLeft size={18} strokeWidth={3} className={`transition-transform ${isNavigating ? "-translate-x-1.5" : "group-hover:-translate-x-1"}`} />
      <span>{label}</span>
    </Button>
  );
}
