"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ClipboardList, Goal, LayoutDashboard, LogOut, Settings } from "lucide-react";
import { logout } from "@/app/admin/actions";
import ThemeToggle from "@/components/ThemeToggle";

const ITEMS = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, exact: true },
  { href: "/admin/reservations", label: "Réservations", icon: ClipboardList },
  { href: "/admin/planning", label: "Planning", icon: CalendarDays },
  { href: "/admin/parametres", label: "Paramètres", icon: Settings },
];

export default function AdminNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3">
        <Link href="/admin" className="flex items-center gap-2 text-lg" style={{ fontFamily: "var(--f-display)", textTransform: "uppercase" }}>
          <Goal className="h-5 w-5 text-neon" aria-hidden />
          <span className="hidden sm:inline">
            LES <span className="text-neon">CHAMPIONS</span>
          </span>
          <span className="rounded bg-neon/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-neon">
            Admin
          </span>
        </Link>

        <div className="flex items-center gap-1">
        <ThemeToggle className="grid h-10 w-10 place-items-center rounded-full border border-white/15 transition hover:border-neon" />
        <form action={logout}>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm text-cream/70 transition hover:bg-white/10 hover:text-cream"
          >
            <LogOut className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Déconnexion</span>
          </button>
        </form>
        </div>
      </div>

      <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pb-2">
        {ITEMS.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
                active ? "bg-pitch text-neon" : "text-cream/70 hover:bg-white/5"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
