import { useForm } from "@tanstack/react-form";
import { useNavigate, createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { classifyMarketCategory, CATEGORY_LABELS, type MarketCategory } from "@/lib/classify-category";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { BarChart3, Clock3, Sparkles, Target, Trash2, Plus, TrendingUp, Users } from "lucide-react";
import { BackButton } from "@/components/back-button";
import { Navbar } from "@/components/navbar";
import { cn } from "@/lib/utils";

function CreateMarketPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    outcomes?: string;
    expiresAt?: string;
  }>({});
  const [showPageAnimation, setShowPageAnimation] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShowPageAnimation(false), 400);
    return () => clearTimeout(timer);
  }, []);
  const [preview, setPreview] = useState({
    title: "",
    description: "",
    outcomes: ["", ""],
    expiresAt: "",
  });

  const detectedCategory = useMemo(() => {
    if (!preview.title.trim() && !preview.description.trim()) return "general";
    return classifyMarketCategory(preview.title, preview.description);
  }, [preview.title, preview.description]);

  const outcomePresets = [
    ["Yes", "No"],
    ["Up", "Down"],
    ["Pass", "Fail"],
    ["Happen", "Not Happen"],
  ];

  useEffect(() => {
    if (!isAuthenticated) {
      navigate({ to: "/auth/login" });
    }
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated) return null;

  const form = useForm({
    defaultValues: {
      title: "",
      description: "",
      outcomes: ["", ""],
      expiresAt: "",
    },
    onSubmit: async ({ value }) => {
      setError(null);
      setFieldErrors({});
      setIsLoading(true);

      const outcomes = value.outcomes.filter((o) => o.trim() !== "");

      if (!value.title.trim()) {
        setFieldErrors((prev) => ({ ...prev, title: "Thesis is required" }));
        setIsLoading(false);
        return;
      }
      if (outcomes.length < 2) {
        setFieldErrors((prev) => ({ ...prev, outcomes: "At least 2 outcomes are required" }));
        setIsLoading(false);
        return;
      }

      try {
        const response = await api.createMarket(
          value.title,
          value.description,
          outcomes,
          value.expiresAt || undefined,
          undefined,
          detectedCategory !== "general" ? detectedCategory : undefined,
        );
        navigate({ to: `/markets/${response.id}` });
      } catch (err: any) {
        setError(err.message || "Failed to publish market. Please check your credentials.");
      } finally {
        setIsLoading(false);
      }
    },
  });

  return (
    <div
      className={`min-h-screen bg-background relative overflow-hidden ${showPageAnimation ? "page-fade-zoom-in" : ""}`}
    >
      <Navbar showSearch={false} />
      <div className="pointer-events-none absolute -top-48 -right-48 h-[600px] w-[600px] rounded-full bg-primary/5 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-48 -left-48 h-[600px] w-[600px] rounded-full bg-yes/5 blur-[120px]" />

      <main
        className="max-w-7xl mx-auto px-6 pb-32 md:pb-20 relative z-10 space-y-6 app-shell"
        style={{ paddingTop: "var(--app-main-pt)" }}
      >
        <div className="mb-4">
          <BackButton label="Back" />
        </div>

        {/* Section Header - Signature Style */}
        <div className="flex flex-col md:flex-row items-baseline justify-between gap-6 border-b border-border/40 pb-5 mb-5">
          <div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter mb-3">Create Market</h1>
            <p className="text-muted-foreground text-[15px] md:text-lg font-medium opacity-85 max-w-2xl">
              Define a clear thesis, set outcomes, and publish it to the global exchange.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* ── Left Column (Form) ── */}
          <div className="lg:col-span-7 space-y-10">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                form.handleSubmit();
              }}
              className="space-y-10"
            >
              <form.Field name="title">
                {(field) => (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor="title"
                        className="font-black uppercase tracking-[0.2em] text-[12px] text-muted-foreground"
                      >
                        Market Thesis
                      </Label>
                      <span className="text-[11px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded">
                        {field.state.value.trim().length}/120
                      </span>
                    </div>
                    <Input
                      id="title"
                      type="text"
                      className="h-14 md:h-16 rounded-2xl text-[16px] md:text-[18px] font-bold px-6 shadow-sm border-border/60 focus:ring-4 focus:ring-primary/10 transition-all"
                      value={field.state.value}
                      onChange={(e) => {
                        field.handleChange(e.target.value);
                        setPreview((current) => ({ ...current, title: e.target.value }));
                      }}
                      onBlur={field.handleBlur}
                      placeholder="e.g. Will Bitcoin trade above $100k by 31 Dec 2026?"
                      disabled={isLoading}
                      maxLength={120}
                    />
                    {fieldErrors.title && (
                      <p className="text-[13px] font-black text-destructive px-2 mt-2">
                        ! {fieldErrors.title}
                      </p>
                    )}
                  </div>
                )}
              </form.Field>

              <form.Field name="description">
                {(field) => (
                  <div className="space-y-4">
                    <Label
                      htmlFor="description"
                      className="font-black uppercase tracking-[0.2em] text-[12px] text-muted-foreground"
                    >
                      Context & Verification (Optional)
                    </Label>
                    <Textarea
                      id="description"
                      className="rounded-2xl text-[15px] md:text-[16px] font-medium p-6 shadow-sm border-border/60 focus:ring-4 focus:ring-primary/10 transition-all min-h-[160px] leading-relaxed"
                      value={field.state.value}
                      onChange={(e) => {
                        field.handleChange(e.target.value);
                        setPreview((current) => ({ ...current, description: e.target.value }));
                      }}
                      onBlur={field.handleBlur}
                      placeholder="Add verification criteria, data source, or specific settlement rules."
                      disabled={isLoading}
                    />
                  </div>
                )}
              </form.Field>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                <form.Field name="expiresAt">
                  {(field) => (
                    <div className="space-y-4">
                      <Label
                        htmlFor="expiresAt"
                        className="font-black uppercase tracking-[0.2em] text-[12px] text-muted-foreground flex items-center gap-2"
                      >
                        <Clock3 size={16} className="text-primary" /> Closing Time
                      </Label>
                      <Input
                        id="expiresAt"
                        type="datetime-local"
                        className="h-14 rounded-2xl text-[15px] font-bold px-5 shadow-sm border-border/60"
                        value={field.state.value}
                        onChange={(e) => {
                          field.handleChange(e.target.value);
                          setPreview((current) => ({ ...current, expiresAt: e.target.value }));
                        }}
                        onBlur={field.handleBlur}
                        disabled={isLoading}
                      />
                      {fieldErrors.expiresAt && (
                        <p className="text-[13px] font-black text-destructive px-2">
                          ! {fieldErrors.expiresAt}
                        </p>
                      )}
                    </div>
                  )}
                </form.Field>

                <div className="space-y-4">
                  <Label className="font-black uppercase tracking-[0.2em] text-[12px] text-muted-foreground flex items-center gap-2">
                    <Sparkles size={16} className="text-primary" /> Presets
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {outcomePresets.map((preset) => (
                      <Button
                        key={preset.join("-")}
                        type="button"
                        variant="secondary"
                        className="h-10 px-4 rounded-xl text-[11px] font-black uppercase tracking-widest bg-secondary/60 hover:bg-primary hover:text-white transition-all border border-border/40"
                        disabled={isLoading}
                        onClick={() => {
                          form.setFieldValue("outcomes", [...preset]);
                          setPreview((current) => ({ ...current, outcomes: [...preset] }));
                        }}
                      >
                        {preset.join(" / ")}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-6 pt-6 bg-secondary/20 rounded-[2.5rem] p-8 md:p-10 border border-border/40 shadow-inner">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <Label className="font-black uppercase tracking-[0.22em] text-[13px] flex items-center gap-3">
                    <Target size={18} className="text-primary" /> Outcome Builder
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 sm:h-11 px-6 rounded-xl text-[12px] font-black uppercase tracking-widest gap-2 bg-background shadow-sm hover:bg-primary hover:text-white active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] w-full sm:w-auto justify-center"
                    onClick={() => {
                      const current = form.getFieldValue("outcomes");
                      const updated = [...current, ""];
                      form.setFieldValue("outcomes", updated);
                      setPreview((curr) => ({ ...curr, outcomes: updated }));
                    }}
                    disabled={isLoading || form.getFieldValue("outcomes").length >= 8}
                  >
                    <Plus size={14} strokeWidth={3} /> Add Option
                  </Button>
                </div>

                <form.Field name="outcomes">
                  {(field) => (
                    <div className="space-y-4">
                      {field.state.value.map((outcome, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 sm:gap-3 group animate-reveal"
                        >
                          <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-card dark:bg-secondary/40 border-2 border-primary/20 text-primary flex items-center justify-center text-[15px] sm:text-[16px] font-black shadow-sm shrink-0">
                            {index + 1}
                          </div>
                          <Input
                            type="text"
                            className="h-12 sm:h-14 rounded-2xl text-[14px] sm:text-[16px] font-bold px-4 sm:px-6 shadow-sm border-border/40 bg-card dark:bg-secondary/20 focus:bg-background dark:focus:bg-secondary/30 flex-1"
                            value={outcome}
                            onChange={(e) => {
                              const newOutcomes = [...field.state.value];
                              newOutcomes[index] = e.target.value;
                              field.handleChange(newOutcomes);
                              setPreview((current) => ({ ...current, outcomes: newOutcomes }));
                            }}
                            onFocus={(e) => {
                              if (window.innerWidth < 1200) {
                                const isShort = window.innerHeight < 700;
                                setTimeout(() => {
                                  e.target.scrollIntoView({
                                    behavior: "smooth",
                                    block: isShort ? "start" : "center",
                                  });
                                }, 300);
                              }
                            }}
                            onBlur={field.handleBlur}
                            placeholder={`Outcome ${index + 1}`}
                            disabled={isLoading}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl text-destructive hover:bg-destructive/10 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all shrink-0"
                            disabled={isLoading || field.state.value.length <= 2}
                            onClick={() => {
                              const updated = field.state.value.filter((_, ci) => ci !== index);
                              field.handleChange(updated);
                              setPreview((curr) => ({ ...curr, outcomes: updated }));
                            }}
                          >
                            <Trash2 size={18} className="sm:size-5" />
                          </Button>
                        </div>
                      ))}
                      {fieldErrors.outcomes && (
                        <p className="text-[13px] font-black text-destructive px-2">
                          {fieldErrors.outcomes}
                        </p>
                      )}
                    </div>
                  )}
                </form.Field>
              </div>

              {/* Submit / Cancel */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-4">
                <Button
                  className="flex-1 min-h-16 sm:min-h-[4.5rem] rounded-[1.25rem] sm:rounded-[1.5rem] px-6 sm:px-8 font-black text-[15px] sm:text-[17px] uppercase tracking-[0.18em] sm:tracking-[0.22em] shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
                  type="submit"
                  disabled={isLoading}
                >
                  {isLoading ? "Publishing Transaction..." : "Publish Market"}
                </Button>
                <Button
                  variant="outline"
                  className="min-h-16 sm:min-h-[4.5rem] px-10 sm:px-12 rounded-[1.25rem] sm:rounded-[1.5rem] font-black text-[14px] sm:text-[15px] uppercase tracking-[0.15em] sm:tracking-[0.18em] text-muted-foreground hover:bg-secondary active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
                  onClick={() =>
                    navigate({
                      to: "/",
                      search: { page: 1, search: "", status: "active", sortBy: "createdAt", order: "desc" },
                    })
                  }
                  disabled={isLoading}
                  type="button"
                >
                  Cancel
                </Button>
              </div>

              {error && (
                <div className="p-6 rounded-[1.5rem] bg-destructive/10 border border-destructive/20 text-destructive text-[14px] font-black flex items-center gap-3 animate-in fade-in zoom-in-95">
                  <span className="w-8 h-8 rounded-full bg-destructive text-white flex items-center justify-center flex-shrink-0 text-[18px]">
                    !
                  </span>
                  {error}
                </div>
              )}
            </form>
          </div>

          {/* ── Right Column (Live Preview) ── */}
          <div className="lg:col-span-5 relative">
            <div className="sticky top-12 space-y-6">
              <div className="flex items-center gap-3 mb-6">
                <BarChart3 size={20} className="text-primary" />
                <h3 className="text-xl font-black tracking-tight">Live Intelligence Preview</h3>
              </div>

              <div className="scale-100 origin-top shadow-2xl rounded-[2rem] overflow-hidden border border-border/40">
                <MockMarketCard
                  title={preview.title || "Your market thesis will appear here"}
                  outcomes={preview.outcomes}
                  expiresAt={preview.expiresAt}
                  category={detectedCategory}
                />
              </div>

              <div className="p-8 rounded-[2rem] bg-secondary/30 border border-border/40 space-y-4">
                <h4 className="text-[13px] font-black uppercase tracking-widest text-muted-foreground opacity-80">
                  Builder Tip
                </h4>
                <p className="text-[14px] font-medium leading-relaxed text-foreground/70">
                  Ensure your question is unambiguous. For example, specify a data source like
                  "according to Binance" or "as reported by the BBC".
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// ── Mock Market Card Components ───────────────────────────────────────────

function MockMarketCard({
  title,
  outcomes,
  expiresAt,
  category,
}: {
  title: string;
  outcomes: string[];
  expiresAt: string;
  category: string;
}) {
  const validOutcomes = outcomes.filter((o) => o.trim().length > 0);
  const displayOutcomes = validOutcomes.length > 0 ? validOutcomes : ["Outcome A", "Outcome B"];

  return (
    <div className="bg-card w-full">
      <div className="flex h-2 w-full bg-secondary/50 overflow-hidden">
        <div className="h-full bg-primary" style={{ width: "65%" }} />
        <div className="h-full bg-yes" style={{ width: "35%" }} />
      </div>

      <div className="p-4 sm:p-8 space-y-6 sm:space-y-8">
        <div className="space-y-2">
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] font-black uppercase tracking-widest px-2.5 transition-all duration-300",
              category !== "general"
                ? "text-primary border-primary/30 bg-primary/10"
                : "text-muted-foreground border-border/40 bg-secondary/30",
            )}
          >
            {category !== "general"
              ? (CATEGORY_LABELS[category as MarketCategory] ?? category)
              : "Auto-detecting…"}
          </Badge>
          <h3 className="font-black text-2xl leading-[1.2] tracking-tight text-foreground line-clamp-3">
            {title}
          </h3>
        </div>

        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[13px] text-muted-foreground font-black uppercase tracking-widest opacity-60 mb-2">
              Leading Outcome
            </p>
            <p className="text-lg font-black text-foreground truncate max-w-[200px]">
              {displayOutcomes[0]}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[13px] text-muted-foreground font-black uppercase tracking-widest opacity-60 mb-2">
              Probability
            </p>
            <p className="text-5xl font-black tracking-tighter text-primary leading-none tabular-nums">
              65%
            </p>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          {displayOutcomes.map((o, i) => (
            <div key={i} className="flex items-center gap-4">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{
                  backgroundColor:
                    i === 0
                      ? "var(--color-primary)"
                      : i === 1
                        ? "var(--color-yes)"
                        : "var(--color-muted-foreground)",
                }}
              />
              <div className="flex-1 flex items-center justify-between gap-3">
                <span className="text-[15px] font-bold text-foreground/80 truncate">{o}</span>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-20 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary/30"
                      style={{ width: i === 0 ? "65%" : "35%" }}
                    />
                  </div>
                  <span className="text-[14px] font-black text-muted-foreground w-10 text-right tabular-nums">
                    {i === 0 ? "65%" : "35%"}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-8 py-6 border-t border-border/60 bg-secondary/30 flex items-center justify-between text-[14px] text-muted-foreground font-black uppercase tracking-widest">
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-2">
            <TrendingUp size={16} className="text-primary" /> $0
          </span>
          <span className="flex items-center gap-2">
            <Users size={16} /> 0
          </span>
        </div>
        <span className="flex items-center gap-2">
          <Clock3 size={16} />
          {expiresAt ? new Date(expiresAt).toLocaleDateString() : "Open"}
        </span>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/markets/new")({
  component: CreateMarketPage,
});
