import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { Navbar } from "@/components/navbar";
import { useState, useEffect } from "react";

export const Route = createFileRoute("/profile")({
  component: ProfileLayout,
});

function ProfileLayout() {
  const { location } = useRouterState();
  const isPublicProfileFromLeaderboard =
    location.pathname.startsWith("/profile/") && (location.search as any).from === "leaderboard";

  const [showPageAnimation, setShowPageAnimation] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowPageAnimation(false);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={
        showPageAnimation
          ? "min-h-screen bg-background pb-20 page-fade-zoom-in"
          : "min-h-screen bg-background pb-20"
      }
    >
      {!isPublicProfileFromLeaderboard && <Navbar showSearch={false} />}
      <div className="app-shell">
        <Outlet />
      </div>
    </div>
  );
}
