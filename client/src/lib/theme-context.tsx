import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";

export type Theme = "light" | "dark" | "system";

type ThemeContextType = {
  theme: Theme;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: Theme, options?: { x?: number; y?: number } | React.MouseEvent) => void;
};

const THEME_STORAGE_KEY = "ui_theme";
const THEME_SWITCH_CLASS = "theme-switching";

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") {
    return "light";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getStoredTheme(): Theme {
  if (typeof window === "undefined") {
    return "system";
  }

  const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (storedTheme === "light" || storedTheme === "dark" || storedTheme === "system") {
    return storedTheme;
  }

  return "system";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => getStoredTheme());
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">(() => getSystemTheme());

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => setSystemTheme(getSystemTheme());
    mediaQuery.addEventListener("change", handler);

    return () => {
      mediaQuery.removeEventListener("change", handler);
    };
  }, []);

  const resolvedTheme = useMemo(() => {
    return theme === "system" ? systemTheme : theme;
  }, [theme, systemTheme]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(resolvedTheme);
    root.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  const setTheme = (nextTheme: Theme, options?: { x?: number; y?: number } | React.MouseEvent) => {
    const root = document.documentElement;
    root.classList.add(THEME_SWITCH_CLASS);

    // Support both raw coordinates and React events
    let x = 0;
    let y = 0;
    
    if (options) {
      if ("clientX" in options) {
        x = options.clientX;
        y = options.clientY;
      } else {
        x = options.x || 0;
        y = options.y || 0;
      }
    }

    if (x && y) {
      root.style.setProperty("--transition-x", `${x}px`);
      root.style.setProperty("--transition-y", `${y}px`);
    }

    const updateDOMAndState = () => {
      setThemeState(nextTheme);
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    };

    if (!document.startViewTransition) {
      window.requestAnimationFrame(() => {
        updateDOMAndState();
        window.setTimeout(() => {
          root.classList.remove(THEME_SWITCH_CLASS);
        }, 180);
      });
      return;
    }

    document.startViewTransition(() => {
      flushSync(() => {
        updateDOMAndState();
      });
    });
    
    // We still remove the strict toggle class in case it does exist in stylesheets
    window.setTimeout(() => {
      root.classList.remove(THEME_SWITCH_CLASS);
    }, 1000); // Extended to 1000ms to fully cover React re-renders and animation leaks
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }

  return context;
}
