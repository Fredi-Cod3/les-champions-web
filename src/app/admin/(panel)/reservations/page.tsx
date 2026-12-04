import Flash from "@/components/admin/Flash";
import BookingCard from "@/components/admin/BookingCard";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { STATUS_LABEL } from "@/lib/format";
import type { Booking, BookingStatus } from "@/lib/types";

const STATUSES: BookingStatus[] = ["PENDING", "CONFIRMED", "REJECTED", "CANCELLED"];

export default async function ReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; status?: string; ok?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const settings = await getSettings();

  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : "";
  const status = STATUSES.includes(sp.status as BookingStatus) ? (sp.status as BookingStatus) : "";

  let query = supabase
    .from("bookings")
    .select("*, booking_status_history(*)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (date) query = query.eq("booking_date", date);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  const bookings = (data ?? []) as Booking[];

  // Adresse courante : utilisée pour revenir ici après une action (filtres conservés).
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  if (status) params.set("status", status);
  const redirectTo = `/admin/reservations${params.size ? `?${params}` : ""}`;

  return (
    <div>
      <Flash ok={sp.ok} error={sp.error ?? (error ? "Impossible de charger les réservations." : undefined)} />
      <h1 className="text-2xl font-extrabold">Réservations</h1>

      <form method="get" className="mt-6 flex flex-wrap items-end gap-3 rounded-[var(--radius-card)] border border-white/5 bg-pitch p-4">
        <label className="block">
          <span className="mb-1 block text-xs uppercase tracking-widest text-cream/60">Date de réservation</span>
          <input type="date" name="date" defaultValue={date} className="input" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs uppercase tracking-widest text-cream/60">Statut</span>
          <select name="status" defaultValue={status} className="input">
            <option value="">Tous</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded-xl bg-neon px-5 py-3 font-bold text-ink transition hover:brightness-110">
          Filtrer
        </button>
        {(date || status) && (
          <a href="/admin/reservations" className="py-3 text-sm text-cream/60 underline hover:text-neon">
            Réinitialiser
          </a>
        )}
      </form>

      <p className="mt-4 text-sm text-cream/60">
        {bookings.length} résultat{bookings.length > 1 ? "s" : ""}
      </p>
      <div className="mt-4 space-y-4">
        {bookings.map((b) => (
          <BookingCard key={b.id} booking={b} alertHours={settings.pending_alert_hours} redirectTo={redirectTo} />
        ))}
      </div>
    </div>
  );
}
