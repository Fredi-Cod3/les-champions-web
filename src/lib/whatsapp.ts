import { formatDateFr, formatHour, formatPrice } from "./format";

export interface WhatsAppBooking {
  ref: string;
  name: string;
  phone: string;
  date: string; // YYYY-MM-DD
  startHour: number;
  endHour: number;
  hours: number;
  price: number;
}

export function buildWhatsAppMessage(b: WhatsAppBooking): string {
  return [
    "NOUVELLE DEMANDE DE RÉSERVATION — LES CHAMPIONS",
    "",
    "Bonjour, je souhaite réserver le terrain.",
    "",
    `Nom : ${b.name}`,
    `Téléphone : ${b.phone}`,
    `Date : ${formatDateFr(b.date)}`,
    `Heure de début : ${formatHour(b.startHour)}`,
    `Heure de fin : ${formatHour(b.endHour)}`,
    `Durée : ${b.hours} heure${b.hours > 1 ? "s" : ""}`,
    `Montant : ${formatPrice(b.price)}`,
    `Référence : ${b.ref}`,
    "",
    "Merci de confirmer ma réservation.",
  ].join("\n");
}

/** "+228 93 73 15 14" -> "https://wa.me/22893731514?text=..." */
export function buildWhatsAppUrl(number: string, message?: string): string {
  const digits = number.replace(/\D/g, "");
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
