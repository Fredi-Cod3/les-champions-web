import { ChevronLeft, ChevronRight, Lock, LockOpen } from "lucide-react";
import Link from "next/link";
import { blockSlot, unblockSlot } from "@/app/admin/actions";
import Flash from "@/components/admin/Flash";
import StatusBadge from "@/components/admin/StatusBadge";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { formatDateFr, formatHour } from "@/lib/format";
import { addDays, dayOfWeek, range, timeToHour, todayInLome } from "@/lib/slots";
import type { BlockedSlot, Booking } from "@/lib/types";

export default async function PlanningPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; ok?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const settings = await getSettings();

  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayInLome();
  const redirectTo = `/admin/planning?date=${date}`;

  const openHour = timeToHour(settings.opening_time);
  const closeHour = timeToHour(settings.closing_time, true);
  const isOpenDay = settings.opening_days.includes(dayOfWeek(date));

  const [bookingsRes, blocksRes] = await Promise.all([
    supabase
      .from("bookings")
      .select("*")
      .eq("booking_date", date)
      .in("status", ["PENDING", "CONFIRMED"]),
    supabase.from("blocked_slots").select("*").eq("booking_date", date).order("start_time"),
  ]);
  const bookings = (bookingsRes.data ?? []) as Booking[];
  const blocks = (blocksRes.data ?? []) as BlockedSlot[];

  const hours = range(openHour, closeHour);

  function rowInfo(h: number) {
    const booking = bookings.find(
      (b) => timeToHour(b.start_time) <= h && h < timeToHour(b.end_time, true),
    );
    if (booking) return { kind: "booking" as const, booking };
    const block = blocks.find(
      (b) => timeToHour(b.start_time) <= h && h < timeToHour(b.end_time, true),
    );
    if (block) return { kind: "block" as const, block };
    return { kind: "free" as const };
  }

  return (
    <div>
      <Flash ok={sp.ok} error={sp.error} />
      <h1 className="text-2xl font-extrabold">Planning</h1>

      {/* Navigation entre les jours */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href={`/admin/planning?date=${addDays(date, -1)}`}
          className="rounded-xl bg-pitch p-2.5 transition hover:bg-pitch-light"
          aria-label="Jour précédent"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <form method="get" className="flex items-center gap-2">
          <input type="date" name="date" defaultValue={date} className="input !w-auto" />
          <button type="submit" className="rounded-xl bg-neon px-4 py-3 text-sm font-bold text-ink hover:brightness-110">
            Voir
          </button>
        </form>
        <Link
          href={`/admin/planning?date=${addDays(date, 1)}`}
          className="rounded-xl bg-pitch p-2.5 transition hover:bg-pitch-light"
          aria-label="Jour suivant"
        >
          <ChevronRight className="h-5 w-5" />
        </Link>
        <Link href="/admin/planning" className="text-sm text-cream/60 underline hover:text-neon">
          Aujourd’hui
        </Link>
      </div>

      <p className="mt-5 text-lg font-semibold capitalize">{formatDateFr(date)}</p>

      {!isOpenDay ? (
        <p className="mt-4 rounded-xl border border-white/10 bg-pitch p-5 text-cream/70">
          Le terrain est fermé ce jour-là (jour de fermeture).
        </p>
      ) : (
        <>
          <div className="mt-4 divide-y divide-white/5 overflow-hidden rounded-[var(--radius-card)] border border-white/5 bg-pitch">
            {hours.map((h) => {
              const info = rowInfo(h);
              return (
                <div key={h} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="w-28 shrink-0 font-bold">
                    {formatHour(h)} – {formatHour(h + 1)}
                  </span>
                  <div className="flex flex-1 items-center justify-end gap-3 text-sm">
                    {info.kind === "free" && <span className="font-semibold text-free">Libre</span>}
                    {info.kind === "booking" && (
                      <>
                        <span className="truncate text-cream/80">{info.booking.customer_name}</span>
                        <StatusBadge status={info.booking.status} />
                      </>
                    )}
                    {info.kind === "block" && (
                      <span className="flex items-center gap-1.5 font-semibold text-booked">
                        <Lock className="h-4 w-4" aria-hidden /> Bloqué
                        {info.block.reason ? ` · ${info.block.reason}` : ""}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bloquer */}
          <form
            action={blockSlot}
            className="mt-8 space-y-3 rounded-[var(--radius-card)] border border-white/5 bg-pitch p-5"
          >
            <h2 className="flex items-center gap-2 font-bold">
              <Lock className="h-4 w-4 text-neon" aria-hidden /> Bloquer un créneau
            </h2>
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs uppercase tracking-widest text-cream/60">De</span>
                <select name="start" defaultValue={openHour} className="input">
                  {range(openHour, closeHour).map((h) => (
                    <option key={h} value={h}>
                      {formatHour(h)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs uppercase tracking-widest text-cream/60">À</span>
                <select name="end" defaultValue={openHour + 1} className="input">
                  {range(openHour + 1, closeHour + 1).map((h) => (
                    <option key={h} value={h}>
                      {formatHour(h)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs uppercase tracking-widest text-cream/60">Motif (optionnel)</span>
                <input name="reason" maxLength={200} placeholder="Ex. entretien" className="input" />
              </label>
            </div>
            <button type="submit" className="rounded-xl bg-neon px-5 py-3 text-sm font-bold text-ink transition hover:brightness-110">
              Bloquer
            </button>
          </form>

          {/* Débloquer */}
          {blocks.length > 0 && (
            <div className="mt-6 space-y-2">
              <h2 className="font-bold">Créneaux bloqués ce jour</h2>
              {blocks.map((b) => (
                <form
                  key={b.id}
                  action={unblockSlot}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-pitch px-4 py-3 text-sm"
                >
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="redirectTo" value={redirectTo} />
                  <span>
                    {formatHour(timeToHour(b.start_time))} – {formatHour(timeToHour(b.end_time, true))}
                    {b.reason ? <span className="text-cream/60"> · {b.reason}</span> : null}
                  </span>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 font-semibold transition hover:bg-white/15"
                  >
                    <LockOpen className="h-4 w-4" aria-hidden /> Débloquer
                  </button>
                </form>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
