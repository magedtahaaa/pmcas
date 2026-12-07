"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

import { useI18n } from "@/lib/i18n/client";

const THEME_STORAGE_KEY = "pmcas-theme-v2";

export function ThemeToggle() {
  const { t } = useI18n();
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setIsDark(document.documentElement.classList.contains("dark"));
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  function toggleTheme() {
    const nextIsDark = !isDark;
    document.documentElement.classList.toggle("dark", nextIsDark);
    setIsDark(nextIsDark);

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextIsDark ? "dark" : "light");
    } catch {
      // The theme still switches for this visit if storage is unavailable.
    }
  }

  const Icon = isDark ? Sun : Moon;
  const label = t(isDark ? "Switch to light mode" : "Switch to dark mode");

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
