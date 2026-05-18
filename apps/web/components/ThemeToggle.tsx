"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="w-10 h-10" />;
  return (
    <button
      type="button"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="w-10 h-10 rounded-xl border border-[var(--border)] bg-[var(--card)] flex items-center justify-center hover:opacity-80 transition"
      aria-label="Переключить тему"
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
