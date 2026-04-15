import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import { MobileNav } from "@/components/mobile-nav";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background">
      <div className="relative max-w-md w-full overflow-hidden rounded-[2rem] border border-border/70 bg-card/95 p-8 text-center shadow-[0_24px_70px_-42px_rgba(15,23,42,0.45)] ring-1 ring-black/5 backdrop-blur-xl dark:shadow-[0_28px_80px_-44px_rgba(0,0,0,0.85)]">
        <div className="absolute -top-16 right-[-2rem] h-44 w-44 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <span className="text-2xl font-black tracking-tight">404</span>
          </div>
          <div className="space-y-2">
            <p className="text-2xl font-black tracking-tight text-foreground">Page not found</p>
            <p className="text-sm text-muted-foreground">
              The page you are looking for does not exist.
            </p>
          </div>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_16px_34px_-20px_rgba(59,130,246,0.55)] transition-all hover:scale-[1.01] hover:bg-primary/95"
          >
            Go Home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
      },
      {
        title: "Forecast · Prediction Markets",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),

  shellComponent: RootDocument,
  notFoundComponent: NotFoundComponent,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => {
              try {
                const key = "ui_theme";
                const stored = localStorage.getItem(key);
                const theme = stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
                const resolved = theme === "system"
                  ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
                  : theme;
                const root = document.documentElement;
                root.classList.remove("light", "dark");
                root.classList.add(resolved);
                root.style.colorScheme = resolved;
              } catch (_) {}
            })();`,
          }}
        />
        <HeadContent />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <Shell>{children}</Shell>
          </AuthProvider>
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const activeFieldRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const isFocusableField = (element: EventTarget | null): element is HTMLElement => {
      if (!(element instanceof HTMLElement)) return false;
      return element.matches("input, textarea, select, [contenteditable='true']");
    };

    const updateKeyboardOffset = () => {
      const viewport = window.visualViewport;
      const keyboardOffset = viewport
        ? Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
        : 0;

      root.style.setProperty("--keyboard-offset", `${keyboardOffset}px`);
      root.dataset.keyboardOpen = keyboardOffset > 80 ? "true" : "false";

      if (keyboardOffset > 80 && activeFieldRef.current && window.innerWidth < 768) {
        if (window.innerWidth < 768) {
          window.requestAnimationFrame(() => {
            activeFieldRef.current?.scrollIntoView({ block: window.innerWidth < 768 ? "center" : "nearest", behavior: "smooth" });
          });
        }
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (!isFocusableField(event.target)) return;

      activeFieldRef.current = event.target;
      root.dataset.keyboardFocus = "true";
      (window as any).__scrollBeforeFocus = window.scrollY;

      window.requestAnimationFrame(() => {
        updateKeyboardOffset();
      });
    };

    const handleFocusOut = (event: FocusEvent) => {
      if (!isFocusableField(event.target)) return;

      activeFieldRef.current = null;
      root.dataset.keyboardFocus = "false";
      root.style.setProperty("--keyboard-offset", "0px");
      const savedScroll = (window as any).__scrollBeforeFocus ?? 0;
      window.setTimeout(() => {
        window.scrollTo({ top: savedScroll, behavior: "smooth" });
      }, 300);

      window.setTimeout(() => {
        const activeElement = document.activeElement;
        if (!isFocusableField(activeElement)) {
          root.dataset.keyboardOpen = "false";
        }
      }, 120);
    };

    const viewport = window.visualViewport;
    updateKeyboardOffset();

    window.addEventListener("focusin", handleFocusIn);
    window.addEventListener("focusout", handleFocusOut);
    window.addEventListener("resize", updateKeyboardOffset);
    viewport?.addEventListener("resize", updateKeyboardOffset);
    viewport?.addEventListener("scroll", updateKeyboardOffset);

    return () => {
      window.removeEventListener("focusin", handleFocusIn);
      window.removeEventListener("focusout", handleFocusOut);
      window.removeEventListener("resize", updateKeyboardOffset);
      viewport?.removeEventListener("resize", updateKeyboardOffset);
      viewport?.removeEventListener("scroll", updateKeyboardOffset);
      root.style.removeProperty("--keyboard-offset");
      delete root.dataset.keyboardOpen;
      delete root.dataset.keyboardFocus;
    };
  }, []);

  return (
    <div className="min-h-screen app-shell">
      <MobileNav />
      <div className="pb-20 md:pb-0">{children}</div>
    </div>
  );
}
