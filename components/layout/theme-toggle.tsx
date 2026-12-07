"use client";

import { useEffect, useState } from "react";

import { SHARED_KEYS } from "@/branding/navigation";

/** Dark/light state shared with the client-performance pages (same storage key, same `dark` class). */
export function useThemeMode(): [boolean, () => void] {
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
      window.localStorage.setItem(SHARED_KEYS.theme, nextIsDark ? "dark" : "light");
    } catch {
      // The theme still switches for this visit if storage is unavailable.
    }
  }

  return [isDark, toggleTheme];
}
