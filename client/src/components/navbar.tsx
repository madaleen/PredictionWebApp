import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { runPageLeaveTransition } from "@/lib/page-transition";
import { Button } from "@/components/ui/button";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  Plus,
  Trophy,
  User as UserIcon,
  LogOut,
  Settings,
  BarChart2,
  ShieldCheck,
  Sun,
  Moon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NavbarProps {
  searchQuery?: string;
  setSearchQuery?: (query: string) => void;
  showSearch?: boolean;
}

export function Navbar({ searchQuery, setSearchQuery, showSearch = true }: NavbarProps) {
  const navigate = useNavigate();
  const { location } = useRouterState();
  const { user, logout, isAuthenticated } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();

  const pathname = location.pathname;

  const isDark = resolvedTheme === "dark";
  const breakpoint = useBreakpoint();

  if (!isAuthenticated) return null;

  return (
    <>
      {/* Mobile Top Panel - Sticky */}
      <nav className="sticky top-0 z-50 md:hidden w-full border-b border-border/40 bg-background/80 backdrop-blur-xl px-6 h-16 flex items-center justify-between">
        <span
          className="text-[22px] font-black tracking-tighter cursor-pointer"
          onClick={() =>
            runPageLeaveTransition(
              () =>
                navigate({
                  to: "/",
                  search: { page: 1, search: "", status: "active", sortBy: "createdAt", order: "desc" },
                }),
              {
              className: "page-leaving-dissolve",
              duration: 120,
            })
          }
        >
          Forecast
        </span>
        <Badge
          variant="default"
          className="bg-primary text-primary-foreground border-none font-black uppercase tracking-[0.15em] text-[10px] px-3.5 py-1.5 shadow-md shadow-primary/20"
        >
          {pathname === "/"
            ? "Markets"
            : pathname === "/leaderboard"
              ? "Rank"
              : pathname.startsWith("/profile")
                ? "User"
                : pathname === "/settings"
                  ? "System"
                  : pathname.startsWith("/markets/")
                    ? "Bets"
                    : "Forecast"}
        </Badge>
      </nav>

      {/* Desktop Navigation - Sticky */}
      <nav className="sticky top-0 z-50 hidden md:flex w-full border-b border-border/40 bg-background/50 backdrop-blur-3xl h-20 items-center overflow-hidden">
        <div className="w-full max-w-7xl mx-auto px-6 h-20 flex items-center justify-between gap-6">
          {/* Brand */}
          <div className="flex items-center gap-6">
            <button
              type="button"
              className="text-[26px] font-black text-foreground tracking-tighter cursor-pointer hover:text-primary transition-colors"
              onClick={() =>
                pathname === "/"
                  ? window.scrollTo({ top: 0, behavior: "smooth" })
                  : runPageLeaveTransition(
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
                      {
                        className: "page-leaving-dissolve",
                        duration: 120,
                      },
                    )
              }
            >
              Forecast
            </button>

            {/* Navigation Links */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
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
                    {
                      className: "page-leaving-dissolve",
                      duration: 120,
                    },
                  )
                }
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-[16px] font-black transition-all ${
                  pathname === "/"
                    ? "bg-primary/10 text-primary shadow-sm"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <BarChart2 size={20} strokeWidth={2.5} />
                <span>Markets</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ to: "/leaderboard", search: { page: 1, q: "" } })}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-[16px] font-black transition-all ${
                  pathname === "/leaderboard"
                    ? "bg-primary/10 text-primary shadow-sm"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <Trophy size={20} strokeWidth={2.5} />
                <span>Leaderboard</span>
              </button>
            </div>
          </div>

          {/* Search Bar - Next to Links */}
          {showSearch && setSearchQuery && (
            <div className="flex-1 max-w-md hidden md:block relative animate-in fade-in slide-in-from-left-4 duration-500">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/50 pointer-events-none"
                size={18}
              />
              <Input
                className="w-full pl-11 h-12 text-[14px] font-bold bg-secondary/40 border-transparent focus-visible:bg-secondary/60 focus-visible:border-primary/20 rounded-full shadow-none transition-all placeholder:text-muted-foreground/40"
                placeholder="Find markets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3">
            {/* Theme toggle */}
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={(e) => setTheme(isDark ? "light" : "dark", e)}
              className="h-12 w-12 flex items-center justify-center rounded-2xl text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all border border-transparent hover:border-primary/20"
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {/* Create / Admin */}
            {user?.role !== "admin" ? (
              <>
                {breakpoint === "lg" && (
                  <Button
                    size="lg"
                    className="h-12 rounded-[1.25rem] px-6 text-[15px] font-black gap-2.5 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all"
                    onClick={() =>
                      runPageLeaveTransition(() => navigate({ to: "/markets/new" }), {
                        className: "page-leaving-dissolve",
                        duration: 120,
                      })
                    }
                  >
                    <Plus size={20} strokeWidth={3} /> New Market
                  </Button>
                )}
                {breakpoint === "md" && (
                  <Button
                    size="icon"
                    className="h-12 w-12 rounded-full shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all"
                    aria-label="New Market"
                    onClick={() =>
                      runPageLeaveTransition(() => navigate({ to: "/markets/new" }), {
                        className: "page-leaving-dissolve",
                        duration: 120,
                      })
                    }
                  >
                    <Plus size={24} strokeWidth={3} />
                  </Button>
                )}
              </>
            ) : (
              <Button
                variant="outline"
                size="lg"
                className="hidden sm:flex h-12 rounded-[1.25rem] px-6 text-[15px] font-black gap-2.5 border-primary/20 text-primary hover:bg-primary/5 transition-all"
                onClick={() =>
                  navigate({
                    to: "/",
                    search: { page: 1, search: "", status: "active", sortBy: "createdAt", order: "desc" },
                  })
                }
              >
                <ShieldCheck size={20} strokeWidth={2.5} /> Admin
              </Button>
            )}

            {/* Balance near profile (desktop) */}
            {user?.role !== "admin" && (
              <div className="hidden lg:flex items-center gap-2 h-12 px-4 rounded-2xl bg-secondary/55 border border-border/65 shadow-sm">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Balance
                </span>
                <span className="text-[15px] font-black text-foreground tabular-nums tracking-tight">
                  $
                  {user?.balance?.toLocaleString(undefined, {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                </span>
              </div>
            )}

            {/* User menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center justify-center h-12 w-12 rounded-full border border-border/60 bg-card hover:border-primary/30 hover:bg-secondary/50 transition-all shadow-sm cursor-pointer group p-0"
                  aria-label="User menu"
                >
                  <div className="w-10 h-10 rounded-full bg-secondary border border-border flex items-center justify-center overflow-hidden flex-shrink-0 group-hover:border-primary/20 transition-colors">
                    {user?.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.username}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserIcon size={20} className="text-muted-foreground" />
                    )}
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-64 mt-3 p-2 rounded-[1.75rem] border border-border/60 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.5)] bg-card/96 backdrop-blur-xl data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 duration-150 will-change-[transform,opacity]"
              >
                <DropdownMenuLabel className="px-4 py-3.5">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/15 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-inner">
                      {user?.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.username}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <UserIcon size={20} className="text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="text-[15px] font-black tracking-tight leading-none mb-1.5">
                        {user?.username}
                      </p>
                      {user?.role !== "admin" ? (
                        <p className="text-[13px] text-primary font-black tabular-nums">
                          ${user?.balance?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                      ) : (
                        <p className="text-[12px] text-muted-foreground font-bold italic">
                          Administrator
                        </p>
                      )}
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="mx-2 my-1 bg-border/50" />
                <DropdownMenuItem
                  className="px-4 py-3 rounded-2xl text-[15px] font-bold gap-3 cursor-pointer transition-all duration-200 focus:bg-primary/5 focus:text-primary group"
                  onClick={() =>
                    runPageLeaveTransition(() => navigate({ to: "/profile" }), {
                      className: "page-leaving-dissolve",
                    })
                  }
                >
                  <UserIcon
                    size={18}
                    className="text-muted-foreground group-focus:text-primary transition-colors"
                  />{" "}
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="px-4 py-3 rounded-2xl text-[15px] font-bold gap-3 cursor-pointer transition-all duration-200 focus:bg-primary/5 focus:text-primary group"
                  onClick={() => navigate({ to: "/settings", search: { from: "settings" } })}
                >
                  <Settings
                    size={18}
                    className="text-muted-foreground group-focus:text-primary transition-colors"
                  />{" "}
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator className="mx-2 my-1 bg-border/50" />
                <DropdownMenuItem
                  className="px-4 py-3 rounded-2xl text-[15px] font-bold gap-3 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/5 transition-all duration-200 group"
                  onClick={() => logout()}
                >
                  <LogOut
                    size={18}
                    className="group-focus:rotate-12 group-hover:translate-y-1 transition-transform"
                  />{" "}
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </nav>
    </>
  );
}
