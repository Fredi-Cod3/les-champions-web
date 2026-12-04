import { AlertTriangle, CalendarCheck, CalendarClock, Inbox, Timer } from "lucide-react";
import Link from "next/link";
import BookingCard from "@/components/admin/BookingCard";
import Flash from "@/components/admin/Flash";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { addDays, todayInLome } from "@/lib/slots";
import type { Booking, Slot } from "@/lib/types";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { ok, error } = await searchParams;
  const { supabase } = await requireAdmin();
  const settings = await getSettings();

  const today = todayInLome();
  const tomorrow = addDays(today, 1);

  const [createdToday, confirmedToday, pendingAll, availability, latest] = await Promise.all([
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .gte("created_at", `${today}T00:00:00Z`) // Lomé = UTC
      .lt("created_at", `${tomorrow}T00:00:00Z`),
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("booking_date", today)
      .eq("status", "CONFIRMED"),
    supabase.from("bookings").select("*").eq("status", "PENDING").order("created_at"),
    supabase.rpc("get_day_availability", { p_date: today }),
    supabase
      .from("bookings")
      .select("*, booking_status_history(*)")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const pending = (pendingAll.data ?? []) as Booking[];
  const staleCount = pending.filter(
    (b) => (Date.now() - new Date(b.created_at).getTime()) / 3_600_000 >= settings.pending_alert_hours,
  ).length;
  const freeSlots = ((availability.data ?? []) as Slot[]).filter((s) => s.slot_status === "AVAILABLE").length;
  const latestBookings = (latest.data ?? []) as Booking[];

  const stats = [
    { label: "Demandes reçues aujourd’hui", value: createdToday.count ?? 0, icon: Inbox },
    { label: "Confirmées aujourd’hui", value: confirmedToday.count ?? 0, icon: CalendarCheck },
    { label: "En attente (total)", value: pending.length, icon: Timer },
    { label: "Créneaux libres aujourd’hui", value: freeSlots, icon: CalendarClock },
  ];

  return (
    <div>
      <Flash ok={ok} error={error} />
      <h1 className="text-2xl font-extrabold">Tableau de bord</h1>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-[var(--radius-card)] border border-white/5 bg-pitch p-5">
            <Icon className="h-5 w-5 text-neon" aria-hidden />
            <p className="mt-3 text-3xl font-extrabold">{value}</p>
            <p className="mt-1 text-xs text-cream/60">{label}</p>
          </div>
        ))}
      </div>

      {staleCount > 0 && (
        <Link
          href="/admin/reservations?status=PENDING"
          className="mt-6 flex items-center gap-2 rounded-xl border border-pending/40 bg-pending/10 px-4 py-3 text-sm text-pending"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          {staleCount} demande{staleCount > 1 ? "s" : ""} en attente depuis plus de{" "}
          {settings.pending_alert_hours} h. Ces créneaux restent bloqués : cliquez pour décider.
        </Link>
      )}

      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-lg font-bold">Dernières demandes reçues</h2>
        <Link href="/admin/reservations" className="text-sm text-neon hover:underline">
          Tout voir
        </Link>
      </div>
      <div className="mt-4 space-y-4">
        {latestBookings.length === 0 && <p className="text-cream/60">Aucune demande pour le moment.</p>}
        {latestBookings.map((b) => (
          <BookingCard key={b.id} booking={b} alertHours={settings.pending_alert_hours} redirectTo="/admin" />
        ))}
      </div>
    </div>
  );
}
