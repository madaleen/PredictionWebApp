import { useForm } from "@tanstack/react-form";
import { useNavigate, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Chrome, Moon, Sun } from "lucide-react";

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { theme, setTheme } = useTheme();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const isDark = theme === "dark";

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
    onSubmit: async (formData) => {
      const values = formData.value;
      try {
        setIsLoading(true);
        setError(null);
        const user = await api.login(values.email, values.password);

        // Persist auth first so follow-up profile request carries Authorization.
        login(user);

        try {
          const profile = await api.getUserProfile();
          login({
            ...profile.user,
            token: user.token,
          });
        } catch {
          // Keep initial auth payload if profile endpoint is temporarily unavailable.
        }

        navigate({
          to: "/",
          search: { page: 1, search: "", status: "active", sortBy: "createdAt", order: "desc" },
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Login failed");
      } finally {
        setIsLoading(false);
      }
    },
  });

  return (
    <div className="min-h-screen flex items-center sm:items-center justify-center bg-background p-4 sm:p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-yes/10" />
      <div className="absolute top-0 right-0 w-[460px] h-[460px] bg-primary/10 rounded-full blur-[140px] -mr-48 -mt-48" />
      <div className="absolute bottom-0 left-0 w-[460px] h-[460px] bg-yes/10 rounded-full blur-[140px] -ml-48 -mb-48" />

      <div className="w-full max-w-md rounded-[2.5rem] border border-border/45 bg-card/94 backdrop-blur-3xl ring-1 ring-border shadow-[0_32px_64px_-32px_rgba(15,23,42,0.45)] relative overflow-hidden transition-all duration-300">
        <div className="space-y-4 p-8 pt-10 border-b border-border/45 bg-gradient-to-br from-primary/5 to-transparent">
          <div className="flex items-center justify-between">
            <span className="text-primary font-bold text-xl tracking-tighter">Forecast</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTheme(isDark ? "light" : "dark")}
                aria-label="Toggle theme"
                className="relative h-7 w-12 overflow-hidden rounded-xl border border-border bg-card/50 px-1 transition-all hover:bg-secondary/40"
              >
                <span className="sr-only">Toggle dark mode</span>
                <span className="absolute inset-y-1 left-1.5 right-1.5 flex items-center justify-between text-muted-foreground pointer-events-none z-0 scale-75">
                  <Sun size={11} />
                  <Moon size={11} />
                </span>
                <span
                  className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-lg bg-primary text-primary-foreground shadow-sm transition-transform z-10 ${
                    isDark ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Welcome Back</h1>
            <p className="text-[13px] text-muted-foreground font-medium leading-relaxed">
              Sign in to manage your prediction portfolio.
            </p>
          </div>
        </div>

        <div className="p-8 space-y-6">
          <div className="grid grid-cols-2 gap-3 mb-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-2xl font-semibold border-border/60 bg-transparent hover:bg-secondary/40 text-[12px] gap-2 transition-all"
              onClick={() => setNotice("Google sign-in is coming soon.")}
              disabled={isLoading}
            >
              <Chrome size={14} className="text-primary" /> Google
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-2xl font-semibold border-border/60 bg-transparent hover:bg-secondary/40 text-[12px] gap-2 transition-all"
              onClick={() => setNotice("Apple sign-in is coming soon.")}
              disabled={isLoading}
            >
              <svg viewBox="0 0 384 512" aria-hidden="true" className="h-4 w-4 fill-current">
                <path d="M318.7 268.7c-.2-47.6 21.3-83.5 65.7-110.4-24.8-35.6-62.2-55.2-111.6-60.3-46.7-4.8-97.7 27.6-116.4 27.6-19.8 0-64.8-26.3-100.3-26.3C20.4 99.7 0 127.7 0 183.2c0 32.5 6 66.1 18 100.8 16.1 46.2 74.2 159.5 134.8 157.6 31.7-.8 54.1-22.5 95.3-22.5 40 0 60.8 22.5 96.1 22.5 61.1-.9 113.6-104 129-150.3-80.5-38-76.6-152.6-14.5-186.6zM240.5 53.8c35.9-42.6 32.6-81.4 31.5-95.8-31.7 1.9-68.4 21.6-89.3 45.9-23 26.3-36.5 58.8-33.6 95 34.2 2.7 64.6-14.8 91.4-45.1z" />
              </svg>
              Apple
            </Button>
          </div>

          <div className="relative my-7">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/45" />
            </div>
            <div className="relative flex justify-center text-[11px] font-semibold text-muted-foreground/60">
              <span className="bg-card px-4 tracking-tight">OR CONTINUE WITH EMAIL</span>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
            className="space-y-5"
          >
            <form.Field name="email">
              {(field) => (
                <div className="space-y-2">
                  <Label
                    htmlFor="email"
                    className="text-[11px] font-bold text-foreground/70 tracking-tight ml-1"
                  >
                    Work Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder="you@example.com"
                    disabled={isLoading}
                    className="h-12 rounded-2xl border-border/45 bg-secondary/15 font-medium px-4 focus-visible:bg-secondary/25 transition-all"
                  />
                  {field.state.meta.errors && (
                    <p className="text-xs text-destructive ml-1">
                      {field.state.meta.errors.join(", ")}
                    </p>
                  )}
                </div>
              )}
            </form.Field>

            <form.Field name="password">
              {(field) => (
                <div className="space-y-2">
                  <Label
                    htmlFor="password"
                    className="text-[11px] font-bold text-foreground/70 tracking-tight ml-1"
                  >
                    Security Key
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder="••••••••"
                    disabled={isLoading}
                    className="h-12 rounded-2xl border-border/45 bg-secondary/15 font-medium px-4 focus-visible:bg-secondary/25 transition-all"
                  />
                  {field.state.meta.errors && (
                    <p className="text-xs text-destructive ml-1">
                      {field.state.meta.errors.join(", ")}
                    </p>
                  )}
                </div>
              )}
            </form.Field>

            {error && (
              <div className="rounded-2xl bg-destructive/5 border border-destructive/15 px-4 py-3 text-[13px] text-destructive font-medium animate-in fade-in zoom-in-95">
                {error}
              </div>
            )}

            {notice && !error && (
              <div className="rounded-2xl bg-primary/5 border border-primary/15 px-4 py-3 text-[13px] text-primary font-medium animate-in fade-in zoom-in-95">
                {notice}
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-12 rounded-2xl font-bold text-[14px] shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all duration-300"
              disabled={isLoading}
            >
              {isLoading ? "Securely signing in..." : "Continue to Dashboard"}
            </Button>
          </form>

          <div className="mt-8 text-center text-[13px] text-muted-foreground font-medium">
            New here?{" "}
            <a
              href="/auth/register"
              className="text-primary font-bold hover:text-primary/80 transition-colors"
            >
              Create an account
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/auth/login")({
  component: LoginPage,
});
