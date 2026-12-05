"use client";

import { useEffect } from "react";

const STORAGE_KEY = "cineverse-theme";

/**
 * Applies the stored/system theme after hydration. Avoids rendering any
 * `<script>` on the client (React 19 warns scripts rendered on the client are
 * never executed); the server renders `data-theme="dark"` and this corrects it.
 */
export function ThemeBoot() {
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const theme =
        stored === "light" || stored === "dark"
          ? stored
          : window.matchMedia("(prefers-color-scheme: light)").matches
            ? "light"
            : "dark";
      const root = document.documentElement;
      root.dataset.theme = theme;
      root.style.colorScheme = theme;
    } catch {
      /* storage or matchMedia unavailable; keep server default */
    }
  }, []);

  return null;
}
