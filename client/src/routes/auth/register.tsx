import { useForm } from "@tanstack/react-form";
import { useNavigate, Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const MAX_USERNAME_LENGTH = 18;

function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm({
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      inviteCode: "",
    },
    onSubmit: async (formData) => {
      const values = formData.value;
      if (values.password !== values.confirmPassword) {
        setError("Passwords do not match");
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        const user = await api.register(
          values.username,
          values.email,
          values.password,
          values.inviteCode || undefined,
        );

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
        setError(err instanceof Error ? err.message : "Registration failed");
      } finally {
        setIsLoading(false);
      }
    },
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-yes/10" />
      <div className="absolute top-0 right-0 w-[460px] h-[460px] bg-primary/10 rounded-full blur-[140px] -mr-48 -mt-48" />
      <div className="absolute bottom-0 left-0 w-[460px] h-[460px] bg-yes/10 rounded-full blur-[140px] -ml-48 -mb-48" />

      <div className="w-full max-w-md rounded-[2.5rem] border border-border/45 bg-card/94 backdrop-blur-3xl ring-1 ring-border shadow-[0_32px_64px_-32px_rgba(15,23,42,0.45)] relative overflow-hidden transition-all duration-300">
        <div className="space-y-4 p-8 pt-10 border-b border-border/45 bg-gradient-to-br from-primary/5 to-transparent">
          <div className="flex items-center justify-between">
            <span className="text-primary font-bold text-xl tracking-tighter">Forecast</span>
            <span className="text-[11px] font-bold text-muted-foreground/60 tracking-tight">
              CREATE ACCOUNT
            </span>
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Join The Desk</h1>
            <p className="text-[13px] text-muted-foreground font-medium leading-relaxed">
              Start trading prediction markets in seconds.
            </p>
          </div>
        </div>

        <div className="p-8 space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
            className="space-y-4"
          >
            <form.Field
              name="username"
              validators={{
                onChange: ({ value }) => {
                  if (!value || value.length < 3) {
                    return "Username must be at least 3 characters";
                  }
                  if (value.length > MAX_USERNAME_LENGTH) {
                    return `Username must be at most ${MAX_USERNAME_LENGTH} characters`;
                  }
                  return undefined;
                },
              }}
            >
              {(field) => (
                <div className="space-y-1.5">
                  <Label
                    htmlFor="username"
                    className="text-[11px] font-bold text-foreground/70 tracking-tight ml-1"
                  >
                    Username
                  </Label>
                  <Input
                    id="username"
                    type="text"
                    value={field.state.value}
                    onChange={(e) =>
                      field.handleChange(e.target.value.slice(0, MAX_USERNAME_LENGTH))
                    }
                    onBlur={field.handleBlur}
                    placeholder="your_handle"
                    maxLength={MAX_USERNAME_LENGTH}
                    disabled={isLoading}
                    className="h-11 rounded-2xl border-border/45 bg-secondary/15 font-medium px-4 focus-visible:bg-secondary/25 transition-all"
                  />
                  {field.state.meta.errors && (
                    <p className="text-xs text-destructive ml-1">
                      {field.state.meta.errors.join(", ")}
                    </p>
                  )}
                </div>
              )}
            </form.Field>

            <form.Field
              name="email"
              validators={{
                onChange: ({ value }) => {
                  if (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                    return "Invalid email address";
                  }
                  return undefined;
                },
              }}
            >
              {(field) => (
                <div className="space-y-1.5">
                  <Label
                    htmlFor="email"
                    className="text-[11px] font-bold text-foreground/70 tracking-tight ml-1"
                  >
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder="you@example.com"
                    disabled={isLoading}
                    className="h-11 rounded-2xl border-border/45 bg-secondary/15 font-medium px-4 focus-visible:bg-secondary/25 transition-all"
                  />
                  {field.state.meta.errors && (
                    <p className="text-xs text-destructive ml-1">
                      {field.state.meta.errors.join(", ")}
                    </p>
                  )}
                </div>
              )}
            </form.Field>

            <div className="grid grid-cols-2 gap-3">
              <form.Field
                name="password"
                validators={{
                  onChange: ({ value }) => {
                    if (!value || value.length < 6) {
                      return "Min. 6 chars";
                    }
                    return undefined;
                  },
                }}
              >
                {(field) => (
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="password"
                      className="text-[11px] font-bold text-foreground/70 tracking-tight ml-1"
                    >
                      Password
                    </Label>
                    <Input
                      id="password"
                      type="password"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      placeholder="••••••••"
                      disabled={isLoading}
                      className="h-11 rounded-2xl border-border/45 bg-secondary/15 font-medium px-4 focus-visible:bg-secondary/25 transition-all"
                    />
                    {field.state.meta.errors && (
                      <p className="text-[10px] text-destructive ml-1">
                        {field.state.meta.errors.join(", ")}
                      </p>
                    )}
                  </div>
                )}
              </form.Field>

              <form.Field
                name="confirmPassword"
                validators={{
                  onChange: ({ value }) => {
                    const password = form.getFieldValue("password");
                    if (password && value !== password) {
                      return "Mismatch";
                    }
                    return undefined;
                  },
                }}
              >
                {(field) => (
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="confirmPassword"
                      className="text-[11px] font-bold text-foreground/70 tracking-tight ml-1"
                    >
                      Confirm
                    </Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      placeholder="••••••••"
                      disabled={isLoading}
                      className="h-11 rounded-2xl border-border/45 bg-secondary/15 font-medium px-4 focus-visible:bg-secondary/25 transition-all"
                    />
                    {field.state.meta.errors && (
                      <p className="text-[10px] text-destructive ml-1">
                        {field.state.meta.errors.join(", ")}
                      </p>
                    )}
                  </div>
                )}
              </form.Field>
            </div>

            <form.Field name="inviteCode">
              {(field) => (
                <div className="space-y-1.5">
                  <Label
                    htmlFor="inviteCode"
                    className="text-[11px] font-bold text-foreground/70 tracking-tight ml-1"
                  >
                    Invite Code (Optional)
                  </Label>
                  <Input
                    id="inviteCode"
                    type="text"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder="ADMIN_CODE"
                    disabled={isLoading}
                    className="h-11 rounded-2xl border-border/45 bg-secondary/15 font-medium px-4 focus-visible:bg-secondary/25 transition-all"
                  />
                </div>
              )}
            </form.Field>

            {error && (
              <div className="rounded-2xl bg-destructive/5 border border-destructive/15 px-4 py-3 text-[13px] text-destructive font-medium animate-in fade-in zoom-in-95">
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-11 rounded-2xl font-bold text-[14px] shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all duration-300 mt-2"
              disabled={isLoading}
            >
              {isLoading ? "Creating your desk..." : "Create Account"}
            </Button>
          </form>

          <div className="mt-8 text-center text-[13px] text-muted-foreground font-medium">
            Already a member?{" "}
            <Link
              to="/auth/login"
              className="text-primary font-bold hover:text-primary/80 transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/auth/register")({
  component: RegisterPage,
});
