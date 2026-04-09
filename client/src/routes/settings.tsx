import { useCallback, useEffect, useMemo, useState, useRef, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { User as UserIcon, Camera, AlertCircle, CheckCircle2, Sun, Moon, Palette, LogOut, Save, Key } from "lucide-react";
import { LoadingScreen } from "@/components/loading-screen";
import { BackButton } from "@/components/back-button";
import { Badge } from "@/components/ui/badge";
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
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [apiKey, setApiKey] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setUsername(user.username || "");
      setAvatarUrl(user.avatarUrl || "");
      setBio(user.bio || "");
      setApiKey(user.apiKey || null);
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

  const handleSubmit = useCallback(async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) {
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      await api.updateUserSettings({ username: username.trim(), avatarUrl, bio });
      await refreshUser();
      setSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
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

  const handleGenerateApiKey = useCallback(async () => {
    try {
      const res = await api.generateApiKey();
      setApiKey(res.apiKey);
      await refreshUser();
    } catch {
      setError("Failed to generate API key");
    }
  }, [refreshUser]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return null; 
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden pb-20">
      {routeSearch.from === "settings" && <Navbar showSearch={false} />}

      {/* Background Orbs */}
      <div className="pointer-events-none absolute -top-48 -right-48 h-[600px] w-[600px] rounded-full bg-primary/5 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-48 -left-48 h-[600px] w-[600px] rounded-full bg-yes/5 blur-[120px]" />
      
      <main className="max-w-4xl mx-auto px-6 py-8 md:py-12 relative z-10 space-y-12 pb-32">
        {routeSearch.from === "profile" && (
          <BackButton label="Back to Profile" className="-ml-1" />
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

        <div className="max-w-3xl mx-auto space-y-8 pt-2 md:pt-4">

          {error && (
            <div className="flex items-center gap-3 p-5 rounded-2xl bg-destructive/10 text-destructive text-[13px] font-black uppercase tracking-widest animate-in slide-in-from-top-2">
              <AlertCircle size={20} /> {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-3 p-5 rounded-2xl bg-yes/10 text-yes text-[13px] font-black uppercase tracking-widest animate-in slide-in-from-top-2">
              <CheckCircle2 size={20} /> Profile updated successfully!
            </div>
          )}

          {/* Theme Selection - Edge to Edge */}
          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-lg bg-primary/5 flex items-center justify-center text-primary/70">
                <Palette size={16} />
              </div>
              <h3 className="text-[14px] md:text-[15px] font-black tracking-tight text-foreground">Appearance</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={(e) => setTheme("light", e)}
                className={cn(
                  "group relative p-3.5 md:p-4 rounded-[1.25rem] border transition-all duration-300 text-left overflow-hidden min-h-[104px] md:min-h-[112px]",
                  !isDark 
                    ? "bg-primary/5 border-primary/20 ring-1 ring-primary/20 shadow-lg shadow-primary/5" 
                    : "bg-card border-border/40 hover:border-border/60"
                )}
              >
                {!isDark && <div className="absolute top-2.5 right-2.5"><CheckCircle2 size={14} className="text-primary" /></div>}
                <Sun className={cn("mb-2.5 transition-colors", !isDark ? "text-primary" : "text-muted-foreground")} size={20} />
                <p className={cn("text-[11px] md:text-[12px] font-black uppercase tracking-widest leading-none", !isDark ? "text-foreground" : "text-muted-foreground")}>Light Mode</p>
                <p className="text-[9px] md:text-[10px] font-medium opacity-60 mt-1 leading-snug">Clean & crisp display</p>
              </button>

              <button
                type="button"
                onClick={(e) => setTheme("dark", e)}
                className={cn(
                  "group relative p-3.5 md:p-4 rounded-[1.25rem] border transition-all duration-300 text-left overflow-hidden min-h-[104px] md:min-h-[112px]",
                  isDark 
                    ? "bg-white/[0.03] border-white/20 ring-1 ring-white/10 shadow-lg shadow-black/20" 
                    : "bg-card border-border/40 hover:border-border/60"
                )}
              >
                {isDark && <div className="absolute top-2.5 right-2.5"><CheckCircle2 size={14} className="text-white" /></div>}
                <Moon className={cn("mb-2.5 transition-colors", isDark ? "text-white" : "text-muted-foreground")} size={20} />
                <p className={cn("text-[11px] md:text-[12px] font-black uppercase tracking-widest leading-none", isDark ? "text-white" : "text-muted-foreground")}>Dark Mode</p>
                <p className="text-[9px] md:text-[10px] font-medium opacity-40 mt-1 leading-snug">Soft on the eyes</p>
              </button>
            </div>
          </section>

          {/* Identity Update Form */}
          <form onSubmit={handleSubmit} className="space-y-8">
            <section className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-primary/5 flex items-center justify-center text-primary/70">
                  <UserIcon size={17} />
                </div>
                <h3 className="text-[15px] md:text-[16px] font-black tracking-tight text-foreground">Identity & Profile</h3>
              </div>

              <div className="flex flex-col md:flex-row items-center gap-6 pb-2">
                <label htmlFor="avatarUpload" className="relative group cursor-pointer block shrink-0">
                  <div className="w-28 h-28 md:w-32 md:h-32 rounded-full border-2 p-1 border-border/40 overflow-hidden flex items-center justify-center transition-all bg-secondary/20 shadow-lg group-hover:border-primary/50">
                    <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-transparent">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <UserIcon size={36} className="text-muted-foreground/20" />
                      )}
                    </div>
                  </div>
                  <div className="absolute bottom-1 right-1 w-9 h-9 bg-primary text-white rounded-xl flex items-center justify-center shadow-lg ring-4 ring-background group-hover:scale-110 transition-transform">
                    <Camera size={16} strokeWidth={2.5} />
                  </div>
                </label>
                <div className="space-y-4 flex-1 w-full text-center md:text-left">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-primary opacity-80">Profile Photo</p>
                    <p className="text-[12px] md:text-[13px] font-medium text-muted-foreground leading-relaxed">Customize how others see you on the platform. High-resolution images work best.</p>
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

              <div className="space-y-8 border-t border-border/40 pt-8">
                <div className="space-y-3">
                  <Label htmlFor="username" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Universal Handle</Label>
                  <Input 
                    id="username" 
                    value={username} 
                    onChange={e => setUsername(e.target.value.slice(0, MAX_USERNAME_LENGTH))}
                    placeholder="Predictor2024"
                    maxLength={MAX_USERNAME_LENGTH}
                    className="h-12 md:h-14 rounded-2xl border-border bg-secondary/5 px-5 font-bold focus:ring-primary/10 transition-all text-[15px] md:text-[16px]"
                  />
                </div>

                <div className="space-y-3">
                  <Label htmlFor="bio" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Personal Thesis (Bio)</Label>
                  <Textarea 
                    id="bio" 
                    value={bio} 
                    onChange={e => setBio(e.target.value)}
                    placeholder="The future belongs to those who predict it."
                    className="min-h-[120px] md:min-h-[150px] rounded-2xl border-border bg-secondary/5 p-5 font-bold focus:ring-primary/10 transition-all resize-none leading-relaxed text-[15px] md:text-[16px]"
                  />
                </div>
              </div>
            </section>

            <Button 
              type="submit" 
              disabled={isSubmitting || !canSubmit}
              className="w-full h-14 rounded-[1.35rem] text-[14px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/10 hover:shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all"
            >
              {isSubmitting ? (
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent mx-auto"></div>
              ) : (
                <span className="flex items-center justify-center gap-4"><Save size={20} strokeWidth={3} /> Save Profile Changes</span>
              )}
            </Button>
          </form>

          {/* Developer Access Node - Edge to Edge */}
          <section className="pt-6 border-t border-border/40 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-primary/5 flex items-center justify-center text-primary/70">
                <Key size={17} />
              </div>
              <h3 className="text-[15px] md:text-[16px] font-black tracking-tight text-foreground">Access Node</h3>
            </div>
            
            <div className="space-y-4">
              <p className="text-[12px] md:text-[13px] font-medium text-muted-foreground leading-relaxed max-w-2xl">
                Manage personal API credentials for automated market research or bot access. Keep your key secret.
              </p>
              
              <div className="space-y-3">
                {apiKey ? (
                  <div className="bg-secondary/35 rounded-2xl px-5 py-3 font-mono text-[11px] md:text-[12px] break-all select-all border border-border/10 text-foreground/80 font-bold tracking-tight shadow-inner">
                    {apiKey}
                  </div>
                ) : (
                  <div className="bg-secondary/10 rounded-2xl p-5 text-center border border-dashed border-border/20">
                    <p className="text-[12px] text-muted-foreground/60 font-semibold">Generate a security key to enable Link access.</p>
                  </div>
                )}
                
                <Button
                  type="button"
                  onClick={handleGenerateApiKey}
                  variant="secondary"
                  className="w-full md:w-auto h-11 px-6 rounded-xl text-[11px] font-black uppercase tracking-widest shadow-sm hover:bg-secondary/80 transition-all active:scale-[0.98]"
                >
                  {apiKey ? "Regenerate Node ID" : "Initialize Node Link"}
                </Button>
              </div>
            </div>
          </section>

          {/* Security & Logout - Edge to Edge Card */}
          <div className="pt-6 border-t border-border/40">
            <div className={cn(
              "rounded-[1.75rem] p-6 md:p-7 flex flex-col md:flex-row items-center justify-between gap-5 border",
              isDark ? "bg-white/[0.02] border-white/5" : "bg-primary/[0.02] border-primary/5 shadow-sm"
            )}>
              <div className="space-y-1 text-center md:text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground opacity-60">Session Protection</p>
                <p className="text-lg md:text-xl font-black text-foreground/80 tracking-tight">Sign out of this device.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleLogout}
                className="w-full md:w-auto h-12 md:h-14 px-8 rounded-[1.25rem] border-destructive/20 text-destructive bg-destructive/5 hover:bg-destructive/10 font-black uppercase tracking-[0.2em] text-[11px] active:scale-[0.98] transition-all"
              >
                <LogOut size={18} className="mr-3" /> Terminate Session
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
