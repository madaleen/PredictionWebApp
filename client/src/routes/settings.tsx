import { useCallback, useEffect, useMemo, useState, useRef, type ChangeEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { User as UserIcon, Camera, AlertCircle, CheckCircle2, Sun, Moon, Palette, LogOut, Key } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { LoadingScreen } from "@/components/loading-screen";
import { BackButton } from "@/components/back-button";
import { Navbar } from "@/components/navbar";
import { cn } from "@/lib/utils";

type SettingsSearch = {
  from?: string;
};

const MAX_USERNAME_LENGTH = 18;

export const Route = createFileRoute("/settings")({
  validateSearch: (search: Record<string, unknown>): SettingsSearch => {
    return {
      from: (search.from as string) || undefined,
    };
  },
  component: SettingsPage,
});

function SettingsPage() {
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
  const [isExiting, setIsExiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);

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

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setIsExiting(false);
    setIsSubmitting(true);

    try {
      await api.updateUserSettings({ username: username.trim(), avatarUrl, bio });
      await refreshUser();
      setSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      handleBlur(); // Restore scroll la submit
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setIsSubmitting(false);
    }
  }, [avatarUrl, bio, canSubmit, refreshUser, username]);

  const handleLogout = useCallback(() => {
    logout();
    navigate({ to: "/auth/login" });
  }, [logout, navigate]);

  const [freshApiKey, setFreshApiKey] = useState<string | null>(null);
  const handleGenerateApiKey = useCallback(async () => {
    try {
      const res = await api.generateApiKey();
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

  // Scroll restore hook
  const { handleFocus, handleBlur } = useRestoreScrollOnBlur();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className={cn("min-h-screen bg-background relative overflow-hidden pb-20", showPageAnimation && "page-fade-zoom-in")}> 
      {routeSearch.from !== "profile" && <Navbar showSearch={false} />}

      {/* Background Orbs */}
      <div className="pointer-events-none absolute -top-48 -right-48 h-[600px] w-[600px] rounded-full bg-primary/5 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-48 -left-48 h-[600px] w-[600px] rounded-full bg-yes/5 blur-[120px]" />

      <main className="max-w-7xl mx-auto px-6 py-8 md:py-16 relative z-10 space-y-12 pb-32">
        {routeSearch.from === "profile" && (
          <BackButton label="Back to Profile" className="-ml-1" minimal />
        )}

        {/* Section Header - Signature Style */}
        <div className="flex flex-col md:flex-row items-baseline justify-between gap-6 border-b border-border/40 pb-5 mb-8 md:mb-12">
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
          <div className={cn(
            "fixed top-24 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-4 transition-all duration-500 ease-out",
            success && !isExiting ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-8 pointer-events-none"
          )}>
            <div className="bg-emerald-500/90 dark:bg-emerald-500/80 backdrop-blur-xl text-white border border-white/20 p-4 rounded-[1.25rem] shadow-[0_20px_40px_-15px_rgba(16,185,129,0.3)] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <CheckCircle2 size={18} className="text-white animate-bounce" />
                </div>
                <span className="text-[13px] font-bold tracking-tight">Profile updated successfully</span>
              </div>
              <button
                onClick={() => {
                  setIsExiting(true);
                  setTimeout(() => {
                    setSuccess(false);
                    setIsExiting(false);
                  }, 500);
                }}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-4 h-4">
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
              <h3 className="text-lg md:text-xl font-black tracking-tight text-foreground">Appearance</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={(e) => setTheme("light", e)}
                className={cn(
                  "group relative p-5 md:p-6 rounded-[1.25rem] border transition-all duration-300 text-left overflow-hidden min-h-[120px]",
                  !isDark
                    ? "bg-primary/5 border-primary/20 ring-1 ring-primary/20 shadow-lg shadow-primary/5"
                    : "bg-background/50 border-border/40 hover:border-primary/20"
                )}
              >
                {!isDark && <div className="absolute top-3 right-3"><CheckCircle2 size={16} className="text-primary" /></div>}
                <Sun className={cn("mb-3 transition-colors", !isDark ? "text-primary" : "text-muted-foreground")} size={24} />
                <p className={cn("text-[12px] md:text-[13px] font-black uppercase tracking-widest leading-none", !isDark ? "text-foreground" : "text-muted-foreground")}>Light Mode</p>
                <p className="text-[10px] md:text-[11px] font-medium opacity-60 mt-2 leading-snug">Clean & crisp display for daylight productivity</p>
              </button>

              <button
                type="button"
                onClick={(e) => setTheme("dark", e)}
                className={cn(
                  "group relative p-5 md:p-6 rounded-[1.25rem] border transition-all duration-300 text-left overflow-hidden min-h-[120px]",
                  isDark
                    ? "bg-white/[0.03] border-primary/30 ring-1 ring-primary/10 shadow-lg shadow-black/20"
                    : "bg-background/50 border-border/40 hover:border-primary/20"
                )}
              >
                {isDark && <div className="absolute top-3 right-3"><CheckCircle2 size={16} className="text-primary" /></div>}
                <Moon className={cn("mb-3 transition-colors", isDark ? "text-primary" : "text-muted-foreground")} size={24} />
                <p className={cn("text-[12px] md:text-[13px] font-black uppercase tracking-widest leading-none", isDark ? "text-foreground" : "text-muted-foreground")}>Dark Mode</p>
                <p className="text-[10px] md:text-[11px] font-medium opacity-40 mt-2 leading-snug">Calm & focused display for night owls</p>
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
                <h3 className="text-lg md:text-xl font-black tracking-tight text-foreground">Identity & Profile</h3>
              </div>

              <div className="flex flex-col md:flex-row items-center gap-8">
                <div className="relative w-32 h-32 shrink-0">
                  <div className="w-32 h-32 rounded-full border-4 p-1 border-border/40 overflow-hidden flex items-center justify-center transition-all bg-secondary/20 shadow-lg">
                    <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-transparent">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <UserIcon size={40} className="text-muted-foreground/20" />
                      )}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="absolute -bottom-1 -right-1 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center shadow-lg ring-4 ring-background hover:scale-110 transition-transform z-10 border-2 border-background"
                        tabIndex={0}
                        aria-label="Change profile picture"
                      >
                        <Camera size={18} strokeWidth={2.5} />
                      </button>
                    </DropdownMenuTrigger>
                    {/* Responsive dropdown: right on desktop, top on mobile */}
                    <DropdownMenuContent
                      side={typeof window !== 'undefined' && window.innerWidth < 640 ? 'top' : 'right'}
                      sideOffset={8}
                      className="min-w-40 sm:min-w-40 w-full max-w-xs sm:w-auto sm:max-w-none"
                      style={{ maxWidth: '95vw' }}
                    >
                      <DropdownMenuItem
                        onSelect={() => {
                          fileInputRef.current?.click();
                        }}
                      >
                        Select from gallery
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => setAvatarUrl("")}
                        disabled={!avatarUrl}
                        variant="destructive"
                      >
                        Remove profile picture
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Input
                    type="file"
                    accept="image/*"
                    id="avatarUpload"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                </div>
                <div className="space-y-4 flex-1 w-full text-center md:text-left">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-primary">Profile Photo</p>
                    <p className="text-[13px] font-medium text-muted-foreground leading-relaxed max-w-sm">Customize how others see you on the platform. High-resolution images work best.</p>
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
                  <Label htmlFor="username" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 ml-1">Username</Label>
                  <Input
                    id="username"
                    value={username}
                    onChange={e => setUsername(e.target.value.slice(0, MAX_USERNAME_LENGTH))}
                    placeholder="Predictor2024"
                    maxLength={MAX_USERNAME_LENGTH}
                    className="h-12 md:h-13 rounded-2xl border-border bg-secondary/5 px-5 font-bold focus:ring-primary/10 transition-all text-[14px] md:text-[15px]"
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                  />
                </div>

                <div className="space-y-3">
                  <Label htmlFor="bio" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 ml-1">Bio</Label>
                  <Textarea
                    id="bio"
                    value={bio}
                    onChange={e => {
                      setBio(e.target.value);
                      e.target.style.height = 'auto';
                      e.target.style.height = e.target.scrollHeight + 'px';
                    }}
                    onFocus={e => {
                      handleFocus();
                      setTimeout(() => {
                        const rect = e.target.getBoundingClientRect();
                        // Înălțimea minimă vizibilă sub heading (ex: 120px = topbar+heading)
                        const minTop = 120;
                        // Înălțimea rezervată pentru tastatură (mai mare pentru siguranță)
                        const keyboardHeight = 300;
                        // Dacă textarea-ul e prea sus, scroll down ca să fie la minTop
                        if (rect.top < minTop) {
                          window.scrollBy({
                            top: rect.top - minTop,
                            behavior: "smooth"
                          });
                        }
                        // Dacă textarea-ul e prea jos (sub zona vizibilă peste tastatură), scroll up ca să fie vizibilă deasupra tastaturii
                        else if (rect.bottom > window.innerHeight - keyboardHeight) {
                          window.scrollBy({
                            top: rect.bottom - (window.innerHeight - keyboardHeight),
                            behavior: "smooth"
                          });
                        }
                      }, 250);
                      e.target.style.height = 'auto';
                      e.target.style.height = e.target.scrollHeight + 'px';
                    }}
                    onBlur={handleBlur}
                    placeholder="The future belongs to those who predict it."
                    maxLength={280}
                    className="min-h-[48px] md:min-h-[52px] rounded-2xl border-border bg-secondary/5 p-4 md:p-5 font-bold focus:ring-primary/10 transition-all resize-none leading-relaxed text-[14px] md:text-[15px] overflow-hidden"
                  />
                  <div className="flex justify-between items-center px-1">
                    <p className="text-[10px] font-medium text-muted-foreground opacity-50">
                      Brief summary of your expertise or philosophy.
                    </p>
                    <p className={cn(
                      "text-[10px] font-bold tracking-tight",
                      bio.length >= 280 ? "text-destructive" : "text-muted-foreground/40"
                    )}>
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
                      <CheckCircle2 size={18} className="group-hover:scale-125 group-hover:rotate-12 transition-all duration-500 text-primary" />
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
              <h3 className="text-lg md:text-xl font-black tracking-tight text-foreground">Access Node</h3>
            </div>

            <div className="space-y-4">
              <p className="text-[12px] md:text-[13px] font-medium text-muted-foreground leading-relaxed max-w-2xl">
                Manage personal API credentials for automated market research or bot access. Keep your key secret.
              </p>

              <div className="space-y-3">
                {freshApiKey ? (
                  <div className="bg-secondary/35 rounded-2xl px-5 py-3 font-mono text-[11px] md:text-[12px] break-all select-all border border-border/10 text-foreground/80 font-bold tracking-tight shadow-inner">
                    {freshApiKey}
                  </div>
                ) : hasApiKey ? (
                  <div className="flex items-center gap-3 bg-secondary/20 rounded-2xl px-5 py-3 border border-border/20">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    <p className="text-[12px] font-semibold text-muted-foreground">
                      API key active — regenerate to reveal a new key.
                    </p>
                  </div>
                ) : (
                  <div className="bg-secondary/10 rounded-2xl p-5 text-center border border-dashed border-border/20">
                    <p className="text-[11px] text-muted-foreground/60 font-semibold">Generate a key to enable programmatic access.</p>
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
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground opacity-60">Session Protection</p>
                <p className="text-xl md:text-2xl font-black text-foreground tracking-tight">Sign out of this device.</p>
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

// Hook pentru restaurarea scroll-ului la blur/save
function useRestoreScrollOnBlur() {
  const scrollPos = useRef<number>(0);
  const handleFocus = () => {
    scrollPos.current = window.scrollY;
  };
  const handleBlur = () => {
    window.scrollTo({ top: scrollPos.current, behavior: "smooth" });
  };
  return { handleFocus, handleBlur };
}
