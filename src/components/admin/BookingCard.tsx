import { AlertTriangle, History, Phone } from "lucide-react";
import { updateBookingStatus } from "@/app/admin/actions";
import { formatDateFr, formatDateTime, formatHour, formatPrice, STATUS_LABEL } from "@/lib/format";
import { timeToHour } from "@/lib/slots";
import type { Booking, BookingStatus } from "@/lib/types";
import StatusBadge from "./StatusBadge";

export default function BookingCard({
  booking,
  alertHours,
  redirectTo,
}: {
  booking: Booking;
  alertHours: number;
  redirectTo: string;
}) {
  const start = timeToHour(booking.start_time);
  const end = timeToHour(booking.end_time, true);
  const ageHours = (Date.now() - new Date(booking.created_at).getTime()) / 3_600_000;
  const stale = booking.status === "PENDING" && ageHours >= alertHours;
  const history = [...(booking.booking_status_history ?? [])].sort((a, b) =>
    a.changed_at.localeCompare(b.changed_at),
  );

  return (
    <article
      className={`rounded-[var(--radius-card)] border bg-pitch p-5 ${
        stale ? "border-pending/60" : "border-white/5"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-bold">{booking.customer_name}</p>
          <a
            href={`tel:${booking.customer_phone}`}
            className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-cream/70 hover:text-neon"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden /> {booking.customer_phone}
          </a>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
        <Info k="Date" v={formatDateFr(booking.booking_date)} />
        <Info k="Horaire" v={`${formatHour(start)} – ${formatHour(end)}`} />
        <Info k="Durée" v={`${booking.duration} h`} />
        <Info k="Montant" v={formatPrice(booking.total_price)} />
        <Info k="Demande reçue" v={formatDateTime(booking.created_at)} />
        <Info k="Identifiant" v={booking.id.slice(0, 8).toUpperCase()} />
      </dl>

      {stale && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-pending/10 px-3 py-2 text-sm text-pending">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          En attente depuis {Math.floor(ageHours)} h : ce créneau reste bloqué tant que vous n’avez
          pas décidé.
        </p>
      )}

      {(booking.status === "PENDING" || booking.status === "CONFIRMED") && (
        <div className="mt-4 flex flex-wrap gap-2">
          {booking.status === "PENDING" && (
            <>
              <ActionButton id={booking.id} status="CONFIRMED" label="Confirmer" redirectTo={redirectTo} tone="primary" />
              <ActionButton id={booking.id} status="REJECTED" label="Refuser" redirectTo={redirectTo} tone="danger" />
            </>
          )}
          <ActionButton id={booking.id} status="CANCELLED" label="Annuler" redirectTo={redirectTo} tone="muted" />
        </div>
      )}

      {history.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-cream/60 hover:text-cream [&::-webkit-details-marker]:hidden">
            <History className="h-4 w-4" aria-hidden /> Historique ({history.length})
          </summary>
          <ul className="mt-2 space-y-1 border-l border-white/10 pl-4 text-cream/70">
            {history.map((h) => (
              <li key={h.id}>
                {formatDateTime(h.changed_at)} —{" "}
                {h.old_status ? `${STATUS_LABEL[h.old_status as BookingStatus]} → ` : "Création : "}
                <strong>{STATUS_LABEL[h.new_status as BookingStatus]}</strong>
                {h.changed_by ? " (admin)" : " (client)"}
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-widest text-cream/50">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  );
}

function ActionButton({
  id,
  status,
  label,
  redirectTo,
  tone,
}: {
  id: string;
  status: "CONFIRMED" | "REJECTED" | "CANCELLED";
  label: string;
  redirectTo: string;
  tone: "primary" | "danger" | "muted";
}) {
  const cls = {
    primary: "bg-neon text-ink hover:brightness-110",
    danger: "bg-booked/15 text-booked hover:bg-booked/25",
    muted: "bg-white/10 text-cream hover:bg-white/15",
  }[tone];
  return (
    <form action={updateBookingStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <button type="submit" className={`rounded-xl px-4 py-2 text-sm font-bold transition active:scale-[0.98] ${cls}`}>
        {label}
      </button>
    </form>
  );
}
