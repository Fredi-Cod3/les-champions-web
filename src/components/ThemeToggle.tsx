"use client";

import { Moon, Sun } from "lucide-react";

/** Bascule mode sombre / clair. Le choix est mémorisé dans le navigateur. */
export default function ThemeToggle({ className = "themebtn" }: { className?: string }) {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try {
      localStorage.setItem("lc-theme", next);
    } catch {
      /* stockage indisponible : le thème reste valable pour cette visite */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={className}
      aria-label="Changer de thème (clair / sombre)"
      title="Mode clair / sombre"
    >
      <Sun className="i-sun h-[18px] w-[18px]" aria-hidden />
      <Moon className="i-moon h-[18px] w-[18px]" aria-hidden />
    </button>
  );
}
