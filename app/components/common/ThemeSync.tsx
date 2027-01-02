"use client";

import { useLayoutEffect } from "react";
import { isDarkTheme, readStoredTheme } from "@/lib/theme";

export function ThemeSync() {
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkTheme(readStoredTheme()));
  }, []);

  return null;
}
