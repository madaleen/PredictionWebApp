import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { Navbar } from "@/components/navbar";

export const Route = createFileRoute("/profile")({
  component: ProfileLayout,
});

function ProfileLayout() {
  const { location } = useRouterState();
  const searchParams = new URLSearchParams(location.search);
  const isPublicProfileFromLeaderboard =
    location.pathname.startsWith("/profile/") && searchParams.get("from") === "leaderboard";

  return (
    <div className="min-h-screen bg-background pb-20">
      {!isPublicProfileFromLeaderboard && (
        <Navbar showSearch={false} />
      )}
      <Outlet />
    </div>
  );
}
