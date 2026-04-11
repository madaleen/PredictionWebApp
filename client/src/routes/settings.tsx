import { useCallback, useEffect, useMemo, useState, useRef, type ChangeEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  User as UserIcon,
  Camera,
  AlertCircle,
  CheckCircle2,
  Sun,
  Moon,
  Palette,
  LogOut,
  Key,
} from "lucide-react";
import { LoadingScreen } from "@/components/loading-screen";
import { BackButton } from "@/components/back-button";
import { Navbar } from "@/components/navbar";
import { cn } from "@/lib/utils";

type SettingsSearch = {
  from?: string;
  profileId?: string;
};

const MAX_USERNAME_LENGTH = 18;

export const Route = createFileRoute("/settings")({
  validateSearch: (search: Record<string, unknown>): SettingsSearch => {
    return {
      from: (search.from as string) || undefined,
      profileId: (search.profileId as string) || undefined,
    };
  },
  component: SettingsPage,
});

function SettingsPage() {
  const bioRef = useRef<HTMLTextAreaElement>(null);
  const { user, isAuthenticated, isLoading, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const routeSearch = Route.useSearch();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const [username, setUsername] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  // Ref to store scroll position before submit
  const scrollPositionRef = useRef<number | null>(null);
  const [isExiting, setIsExiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  /** True when the profile says a key exists (hash stored in DB). */
  const [hasApiKey, setHasApiKey] = useState(false);
  /** The plain-text key returned exactly once after generation. Cleared on refresh. */
  const [freshApiKey, setFreshApiKey] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setUsername(user.username || "");
      setAvatarUrl(user.avatarUrl || "");
      setBio(user.bio || "");
      setHasApiKey(Boolean(user.hasApiKey));
    }
  }, [user]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate({ to: "/auth/login" });
    }
  }, [isAuthenticated, isLoading, navigate]);

  const canSubmit = useMemo(() => {
    if (!user) {
      return false;
    }

    const normalizedUsername = username.trim();
    if (!normalizedUsername) {
      return false;
    }

    return (
      normalizedUsername !== (user.username || "") ||
      avatarUrl !== (user.avatarUrl || "") ||
      bio !== (user.bio || "")
    );
  }, [avatarUrl, bio, user, username]);

  const handleAvatarUpload = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarUrl(String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setSuccess(false);
      setIsExiting(false);
      // Save scroll position before submitting
      scrollPositionRef.current = window.scrollY;
      setIsSubmitting(true);

      try {
        await api.updateUserSettings({ username: username.trim(), avatarUrl, bio });
        await refreshUser();
        setSuccess(true);

        // Auto-dismiss after 3s with exit animation
        setTimeout(() => {
          setIsExiting(true);
          setTimeout(() => {
            setSuccess(false);
            setIsExiting(false);
          }, 500);
        }, 3000);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to update profile");
      } finally {
        setIsSubmitting(false);
      }
    },
    [avatarUrl, bio, canSubmit, refreshUser, username],
  );

  // Restore scroll position after submit completes
  useEffect(() => {
    if (!isSubmitting && scrollPositionRef.current !== null) {
      window.scrollTo({ top: scrollPositionRef.current });
      scrollPositionRef.current = null;
    }
  }, [isSubmitting]);

  const handleLogout = useCallback(() => {
    logout();
    navigate({ to: "/auth/login" });
  }, [logout, navigate]);

  const handleGenerateApiKey = useCallback(async () => {
    try {
      const res = await api.generateApiKey();
      // Store the plain key in local state — only visible until page refresh.
      setFreshApiKey(res.apiKey);
      setHasApiKey(true);
      await refreshUser();
    } catch {
      setError("Failed to generate API key");
    }
  }, [refreshUser]);

  const [showPageAnimation, setShowPageAnimation] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowPageAnimation(false);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  // Dynamically resize textarea as user types (grow and shrink)
  useEffect(() => {
    const el = bioRef.current;
    if (!el) return;
    const minHeight = 104;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, minHeight)}px`;
  }, [bio]);

  // Remove broken scrollY logic (not needed)
  // const prevBioRef = useRef("");
  // useEffect(() => {
  //   if (prevBioRef.current !== "" && prevBioRef.current !== bio) {
  //     window.scrollTo({ top: prevBioRef.current.scrollY || window.scrollY });
  //   }
  //   prevBioRef.current = bio;
  // }, [bio]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div
      className={cn(
        "min-h-screen bg-background relative overflow-hidden pb-20",
        showPageAnimation && "page-fade-zoom-in",
      )}
    >
      <Navbar showSearch={false} />

      {/* Background Orbs */}
      <div className="pointer-events-none absolute -top-48 -right-48 h-[600px] w-[600px] rounded-full bg-primary/5 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-48 -left-48 h-[600px] w-[600px] rounded-full bg-yes/5 blur-[120px]" />

      <main
        className="max-w-7xl mx-auto px-6 pb-32 relative z-10 space-y-12 app-shell"
        style={{ paddingTop: 'var(--app-main-pt)', scrollPaddingTop: '3rem' }}
      >
        <div className="mb-2 mt-2 md:mt-3 sticky top-0 z-30">
          <BackButton
            label={routeSearch.from === "profile" ? "Back to Profile" : "Back"}
            className="-ml-1"
            minimal
            onClick={() => {
              if (routeSearch.from === "leaderboard") {
                navigate({ to: "/leaderboard", search: { page: 1, q: "" } });
              } else if (routeSearch.from === "feed") {
                navigate({ to: "/", search: { page: 1, search: "", status: "active", sortBy: "createdAt", order: "desc" } });
              } else {
                window.history.back();
              }
            }}
          />
        </div>

        {/* Section Header - Signature Style */}
        <div className="flex flex-col md:flex-row items-baseline justify-between gap-6 border-b border-border/40 pb-8 mt-4 md:mt-8 mb-8 md:mb-12">
          <div>
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight mb-4">Settings</h1>
            <p className="text-muted-foreground text-[15px] md:text-lg font-medium opacity-85 max-w-2xl">
              Update your identity, appearance, and access preferences in one place.
            </p>
          </div>
        </div>

        <div className="space-y-8 pt-2 md:pt-4">
          {error && (
            <div className="flex items-center gap-3 p-5 rounded-2xl bg-destructive/10 text-destructive text-[13px] font-black uppercase tracking-widest animate-in slide-in-from-top-2">
              <AlertCircle size={20} /> {error}
            </div>
          )}
          {/* Floating Success Notification (Toast style) */}
          <div
            className={cn(
              "pointer-events-none fixed left-1/2 top-32 md:top-44 -translate-x-1/2 z-[100] w-full max-w-md px-4 transition-all duration-500 ease-out",
              success && !isExiting
                ? "opacity-100 translate-y-0"
                : "opacity-0 -translate-y-8",
              "slide-down-toast"
            )}
            aria-live="polite"
          >
            <div className="pointer-events-auto bg-emerald-500/90 dark:bg-emerald-500/80 backdrop-blur-xl text-white border border-white/20 p-4 rounded-[1.25rem] shadow-[0_20px_40px_-15px_rgba(16,185,129,0.3)] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <CheckCircle2 size={18} className="text-white animate-bounce" />
                </div>
                <span className="text-[13px] font-bold tracking-tight">
                  Profile updated successfully
                </span>
              </div>
              <button
                onClick={() => {
                  setIsExiting(true);
                  setTimeout(() => {
                    setSuccess(false);
                    setIsExiting(false);
                  }, 500);
                }}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors pointer-events-auto"
                tabIndex={0}
              >
                <svg
                  width={16}
                  height={16}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="w-4 h-4"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Theme Selection - Card Style */}
          <section className="rounded-[1.5rem] bg-card/70 p-6 md:p-8 space-y-6 shadow-sm border border-border/40">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <Palette size={18} />
              </div>
              <h3 className="text-lg md:text-xl font-black tracking-tight text-foreground">
                Appearance
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={(e) => setTheme("light", e)}
                className={cn(
                  "group relative p-5 md:p-6 rounded-[1.25rem] border transition-all duration-300 text-left overflow-hidden min-h-[120px]",
                  !isDark
                    ? "bg-primary/5 border-primary/20 ring-1 ring-primary/20 shadow-lg shadow-primary/5"
                    : "bg-background/50 border-border/40 hover:border-primary/20",
                )}
              >
                {!isDark && (
                  <div className="absolute top-3 right-3">
                    <CheckCircle2 size={16} className="text-primary" />
                  </div>
                )}
                <Sun
                  className={cn(
                    "mb-3 transition-colors",
                    !isDark ? "text-primary" : "text-muted-foreground",
                  )}
                  size={24}
                />
                <p
                  className={cn(
                    "text-[12px] md:text-[13px] font-black uppercase tracking-widest leading-none",
                    !isDark ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  Light Mode
                </p>
                <p className="text-[10px] md:text-[11px] font-medium opacity-60 mt-2 leading-snug">
                  Clean & crisp display for daylight productivity
                </p>
              </button>

              <button
                type="button"
                onClick={(e) => setTheme("dark", e)}
                className={cn(
                  "group relative p-5 md:p-6 rounded-[1.25rem] border transition-all duration-300 text-left overflow-hidden min-h-[120px]",
                  isDark
                    ? "bg-white/[0.03] border-primary/30 ring-1 ring-primary/10 shadow-lg shadow-black/20"
                    : "bg-background/50 border-border/40 hover:border-primary/20",
                )}
              >
                {isDark && (
                  <div className="absolute top-3 right-3">
                    <CheckCircle2 size={16} className="text-primary" />
                  </div>
                )}
                <Moon
                  className={cn(
                    "mb-3 transition-colors",
                    isDark ? "text-primary" : "text-muted-foreground",
                  )}
                  size={24}
                />
                <p
                  className={cn(
                    "text-[12px] md:text-[13px] font-black uppercase tracking-widest leading-none",
                    isDark ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  Dark Mode
                </p>
                <p className="text-[10px] md:text-[11px] font-medium opacity-40 mt-2 leading-snug">
                  Calm & focused display for night owls
                </p>
              </button>
            </div>
          </section>

          {/* Identity Update Form */}
          <form onSubmit={handleSubmit} className="space-y-8">
            <section className="rounded-[1.5rem] bg-card/70 p-6 md:p-8 space-y-8 shadow-sm border border-border/40">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <UserIcon size={18} />
                </div>
                <h3 className="text-lg md:text-xl font-black tracking-tight text-foreground">
                  Identity & Profile
                </h3>
              </div>

              <div className="flex flex-col md:flex-row items-center gap-8">
                <label
                  htmlFor="avatarUpload"
                  className="relative group cursor-pointer block shrink-0"
                >
                  <div className="w-32 h-32 rounded-full border-4 p-1 border-border/40 overflow-hidden flex items-center justify-center transition-all bg-secondary/20 shadow-lg group-hover:border-primary/50">
                    <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-transparent">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <UserIcon size={40} className="text-muted-foreground/20" />
                      )}
                    </div>
                  </div>
                  <div className="absolute bottom-1 right-1 w-10 h-10 bg-primary text-white rounded-2xl flex items-center justify-center shadow-lg ring-4 ring-background group-hover:scale-110 transition-transform">
                    <Camera size={18} strokeWidth={2.5} />
                  </div>
                </label>
                <div className="space-y-4 flex-1 w-full text-center md:text-left">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-primary">
                      Profile Photo
                    </p>
                    <p className="text-[13px] font-medium text-muted-foreground leading-relaxed max-w-sm">
                      Customize how others see you on the platform. High-resolution images work
                      best.
                    </p>
                  </div>
                  <Input
                    type="file"
                    accept="image/*"
                    id="avatarUpload"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                </div>
              </div>

              <div className="space-y-8 pt-4 border-t border-border/40">
                <div className="space-y-3">
                  <Label
                    htmlFor="username"
                    className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 ml-1"
                  >
                    Username
                  </Label>
                  <Input
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.slice(0, MAX_USERNAME_LENGTH))}
                    placeholder="Predictor2024"
                    maxLength={MAX_USERNAME_LENGTH}
                    className="h-12 md:h-13 rounded-2xl border-border bg-secondary/5 px-5 font-bold focus:ring-primary/10 transition-all text-[14px] md:text-[15px]"
                  />
                </div>

                <div className="space-y-3">
                  <Label
                    htmlFor="bio"
                    className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 ml-1"
                  >
                    Bio
                  </Label>
                  <Textarea
                    id="bio"
                    ref={bioRef}
                    value={bio}
                    // No need for focus/blur handlers
                    onChange={(e) => {
                      // Enforce character limit (280)
                      if (e.target.value.length <= 280) setBio(e.target.value);
                    }}
                    placeholder="The future belongs to those who predict it."
                    maxLength={280}
                    className="min-h-[104px] rounded-2xl border-border bg-secondary/5 p-4 md:p-5 font-bold focus:ring-primary/10 transition-all resize-none leading-relaxed text-[14px] md:text-[15px] overflow-hidden"
                    style={{ resize: "none", minHeight: 104, boxSizing: "border-box" }}
                  />
                  <div className="flex justify-between items-center px-1">
                    <p className="text-[10px] font-medium text-muted-foreground opacity-50">
                      Brief summary of your expertise or philosophy.
                    </p>
                    <p
                      className={cn(
                        "text-[10px] font-bold tracking-tight",
                        bio.length >= 280 ? "text-destructive" : "text-muted-foreground/40",
                      )}
                    >
                      {bio.length}/280
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Footer within Section */}
              <div className="mt-8 pt-6 border-t border-border/40 flex justify-center md:justify-end">
                <Button
                  type="submit"
                  disabled={isSubmitting || !canSubmit}
                  variant="ghost"
                  className="px-6 py-3 h-auto rounded-2xl text-[15px] font-bold gap-3 cursor-pointer text-primary hover:bg-primary/10 transition-all duration-300 group disabled:opacity-40 active:scale-95"
                >
                  {isSubmitting ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent mx-auto"></div>
                  ) : (
                    <>
                      <CheckCircle2
                        size={18}
                        className="group-hover:scale-125 group-hover:rotate-12 transition-all duration-500 text-primary"
                      />
                      <span>Save Changes</span>
                    </>
                  )}
                </Button>
              </div>
            </section>
          </form>

          {/* Developer Access Node - Card Style */}
          <section className="rounded-[1.5rem] bg-card/70 p-6 md:p-8 space-y-6 shadow-sm border border-border/40">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <Key size={18} />
              </div>
              <h3 className="text-lg md:text-xl font-black tracking-tight text-foreground">
                Access Node
              </h3>
            </div>

            <div className="space-y-4">
              <p className="text-[12px] md:text-[13px] font-medium text-muted-foreground leading-relaxed max-w-2xl">
                Manage personal API credentials for automated market research or bot access. Keep
                your key secret.
              </p>

              <div className="space-y-3">
                {freshApiKey ? (
                  // Just generated — show the plain key with a warning
                  <div className="space-y-2">
                    <div className="bg-secondary/35 rounded-2xl px-5 py-3 font-mono text-[11px] md:text-[12px] break-all select-all border border-border/10 text-foreground/80 font-bold tracking-tight shadow-inner">
                      {freshApiKey}
                    </div>
                    <div className="flex items-center gap-2 px-1">
                      <AlertCircle size={12} className="text-amber-500 shrink-0" />
                      <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">
                        Save this key now — it will not be shown again after you leave this page.
                      </p>
                    </div>
                  </div>
                ) : hasApiKey ? (
                  // Key exists but we can't show it (hash is in DB, not the plain key)
                  <div className="flex items-center gap-3 bg-secondary/20 rounded-2xl px-5 py-3 border border-border/20">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    <p className="text-[12px] font-semibold text-muted-foreground">
                      API key active — regenerate to reveal a new key.
                    </p>
                  </div>
                ) : (
                  // No key set
                  <div className="bg-secondary/10 rounded-2xl p-5 text-center border border-dashed border-border/20">
                    <p className="text-[11px] text-muted-foreground/60 font-semibold">
                      Generate a key to enable programmatic access.
                    </p>
                  </div>
                )}

                <Button
                  type="button"
                  onClick={handleGenerateApiKey}
                  variant="secondary"
                  className="h-10 px-7 rounded-full text-[11px] font-black uppercase tracking-widest shadow-sm hover:bg-secondary/80 transition-all active:scale-[0.98] bg-secondary text-secondary-foreground"
                >
                  {hasApiKey ? "Regenerate Key" : "Generate API Key"}
                </Button>
              </div>
            </div>
          </section>

          {/* Security & Logout - Premium Card */}
          <section className="rounded-[1.5rem] bg-card/70 p-6 md:p-8 space-y-6 shadow-sm border border-border/40">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-1.5 text-center md:text-left">
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground opacity-60">
                  Session Protection
                </p>
                <p className="text-xl md:text-2xl font-black text-foreground tracking-tight">
                  Sign out of this device.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                onClick={handleLogout}
                className="px-4 py-3 h-auto rounded-2xl text-[15px] font-bold gap-3 cursor-pointer text-destructive hover:bg-destructive/5 transition-all duration-200 group"
              >
                <LogOut size={18} className="group-hover:rotate-12 transition-transform" />
                <span>Sign Out</span>
              </Button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
