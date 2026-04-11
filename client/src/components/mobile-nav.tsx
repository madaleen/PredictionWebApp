import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { Plus, Home, Trophy, User as UserIcon, Settings, ShieldCheck } from "lucide-react";
import { runPageLeaveTransition } from "@/lib/page-transition";

export function MobileNav() {
  const navigate = useNavigate();
  const routerState = useRouterState();
  const { isAuthenticated, user, isLoading } = useAuth();

  const pathname = routerState.location.pathname;

  if (isLoading || !isAuthenticated || pathname.startsWith("/auth")) return null;

  const isActive = (path: string) => pathname === path || (path === "/" && pathname === "/");

  const handleGoHome = () => {
    if (pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    runPageLeaveTransition(
      () =>
        navigate({
          to: "/",
          search: {
            page: 1,
            search: "",
            status: "active",
            sortBy: "createdAt",
            order: "desc",
          },
        }),
      { className: "page-leaving-dissolve", duration: 120 },
    );
  };

  const handleGoLeaderboard = () => {
    if (pathname === "/leaderboard") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    runPageLeaveTransition(
      () =>
        navigate({
          to: "/leaderboard",
          search: (prev) => ({
            page: prev.page ?? 1,
            q: prev.q ?? "",
          }),
        }),
      { className: "page-leaving-dissolve" },
    );
  };

  const handleGoProfile = () => {
    if (pathname === "/profile") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    runPageLeaveTransition(() => navigate({ to: "/profile" }), {
      className: "page-leaving-dissolve",
    });
  };

  const handleGoSettings = () => {
    if (pathname === "/settings") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    runPageLeaveTransition(() => navigate({ to: "/settings", search: { from: "settings" } }), {
      className: "page-leaving-dissolve",
    });
  };

  return (
    <>
      {/* Mobile Bottom Navigation - Ethereal Floating Glass */}
      <div className="md:hidden fixed bottom-4 left-3 right-3 z-50 flex justify-center pointer-events-none mobile-floating-nav">
        <nav className="pointer-events-auto h-14 w-full max-w-[480px] rounded-full border border-white/10 dark:border-white/5 ring-1 ring-black/5 bg-background/25 backdrop-blur-3xl flex items-center justify-around px-2 shadow-[0_12px_44px_-16px_rgba(0,0,0,0.3)] transition-all duration-500 animate-in fade-in slide-in-from-bottom-2">
          {/* Home */}
          <button
            onClick={handleGoHome}
            className={`relative flex flex-col items-center justify-center w-12 h-12 transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.94] group ${
              isActive("/") ? "text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
            aria-label="Home"
          >
            {isActive("/") && (
              <div className="absolute inset-0 bg-primary/15 rounded-full scale-110 animate-in fade-in zoom-in-75" />
            )}
            <Home size={22} strokeWidth={isActive("/") ? 2.5 : 2} className="relative z-10" />
          </button>

          {/* Leaderboard */}
          <button
            onClick={handleGoLeaderboard}
            className={`relative flex flex-col items-center justify-center w-12 h-12 transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.94] group ${
              isActive("/leaderboard")
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
            aria-label="Leaderboard"
          >
            {isActive("/leaderboard") && (
              <div className="absolute inset-0 bg-primary/15 rounded-full scale-110 animate-in fade-in zoom-in-75" />
            )}
            <Trophy
              size={22}
              strokeWidth={isActive("/leaderboard") ? 2.5 : 2}
              className="relative z-10"
            />
          </button>

          {/* Center Action - Slightly Elevated */}
          <div className="relative -mt-8 flex flex-col items-center">
            <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full scale-150 animate-pulse duration-[4000ms]" />
            {user?.role !== "admin" ? (
              <button
                onClick={() =>
                  runPageLeaveTransition(() => navigate({ to: "/markets/new" }), {
                    className: "page-leaving-dissolve",
                    duration: 120,
                  })
                }
                className="relative flex items-center justify-center w-14 h-14 rounded-full bg-primary text-white shadow-[0_12px_32px_-8px_rgba(37,99,235,0.45)] hover:scale-[1.03] active:scale-[0.94] transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] border-[4px] border-background/30 backdrop-blur-3xl"
                aria-label="Create Market"
              >
                <Plus size={34} strokeWidth={3} />
              </button>
            ) : (
              <button
                onClick={() =>
                  navigate({
                    to: "/",
                    search: (prev) => ({
                      page: prev.page ?? 1,
                      search: prev.search ?? "",
                      status: prev.status ?? "active",
                      sortBy: prev.sortBy ?? "createdAt",
                      order: prev.order ?? "desc",
                    }),
                  })
                }
                className="relative flex items-center justify-center w-14 h-14 rounded-full bg-secondary text-foreground shadow-xl hover:scale-[1.03] active:scale-[0.94] transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] border-[4px] border-background/30 backdrop-blur-3xl"
                aria-label="Admin Mode"
              >
                <ShieldCheck size={30} strokeWidth={2.5} />
              </button>
            )}
          </div>

          {/* Profile */}
          <button
            onClick={handleGoProfile}
            className={`relative flex flex-col items-center justify-center w-12 h-12 transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.94] group ${
              isActive("/profile") ? "text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
            aria-label="Profile"
          >
            {isActive("/profile") && (
              <div className="absolute inset-0 bg-primary/15 rounded-full scale-110 animate-in fade-in zoom-in-75" />
            )}
            {user?.avatarUrl ? (
              <div
                className={`relative z-10 w-9 h-9 rounded-full overflow-hidden border-2 transition-all ${isActive("/profile") ? "border-primary scale-110 shadow-lg" : "border-white/10 opacity-90 shadow-sm"}`}
              >
                <img
                  src={user.avatarUrl}
                  alt={user.username}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <UserIcon
                size={24}
                strokeWidth={isActive("/profile") ? 2.5 : 2}
                className="relative z-10"
              />
            )}
          </button>

          {/* Settings */}
          <button
            onClick={handleGoSettings}
            className={`relative flex flex-col items-center justify-center w-12 h-12 transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.94] group ${
              isActive("/settings") ? "text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
            aria-label="Settings"
          >
            {isActive("/settings") && (
              <div className="absolute inset-0 bg-primary/15 rounded-full scale-110 animate-in fade-in zoom-in-75" />
            )}
            <Settings
              size={22}
              strokeWidth={isActive("/settings") ? 2.5 : 2}
              className="relative z-10"
            />
          </button>
        </nav>
      </div>
    </>
  );
}
