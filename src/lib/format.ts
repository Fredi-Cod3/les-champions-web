import type { BookingStatus } from "./types";

export const pad = (n: number) => String(n).padStart(2, "0");

/** 6 -> "06h00", 24 -> "00h00" */
export function formatHour(h: number): string {
  return `${pad(h % 24)}h00`;
}

/** 25000 -> "25 000 FCFA" (espace insécable) */
export function formatPrice(n: number): string {
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} FCFA`;
}

/** "2026-11-25" -> "mercredi 25 novembre 2026" */
export function formatDateFr(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Pour les pastilles de dates : { weekday: "mer.", day: "25", month: "nov." } */
export function formatDayChip(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  const opts = { timeZone: "UTC" } as const;
  return {
    weekday: d.toLocaleDateString("fr-FR", { weekday: "short", ...opts }),
    day: d.toLocaleDateString("fr-FR", { day: "numeric", ...opts }),
    month: d.toLocaleDateString("fr-FR", { month: "short", ...opts }),
  };
}

/** Date + heure d'un timestamp (Lomé = UTC, pas de décalage). "23/11/2026 22:30" */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString("fr-FR", { timeZone: "UTC" })} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export const STATUS_LABEL: Record<BookingStatus, string> = {
  PENDING: "En attente",
  CONFIRMED: "Confirmée",
  REJECTED: "Refusée",
  CANCELLED: "Annulée",
};

const DAY_NAMES = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

/**
 * Résume les jours d'ouverture, toujours à partir des vraies valeurs du système :
 * [0..6] -> "7j/7" ; [2,3,4,5,6,0] -> "mardi, mercredi, ..., dimanche".
 */
export function describeOpeningDays(days: number[]): string {
  const set = new Set(days);
  if (set.size === 7) return "7j/7";
  // Ordre d'affichage : lundi -> dimanche
  const order = [1, 2, 3, 4, 5, 6, 0].filter((d) => set.has(d));
  return order.map((d) => DAY_NAMES[d]).join(", ") || "fermé";
}

/** "7j/7 · 06h00 – 00h00" */
export function describeOpening(days: number[], openHour: number, closeHour: number): string {
  return `${describeOpeningDays(days)} · ${formatHour(openHour)} – ${formatHour(closeHour)}`;
}
