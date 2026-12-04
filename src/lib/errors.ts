/** Traduit les codes d'erreur levés par la base de données en messages lisibles. */
const MESSAGES: Record<string, string> = {
  INVALID_NAME: "Le nom doit contenir au moins 2 caractères.",
  INVALID_PHONE: "Numéro invalide. Entrez un numéro togolais à 8 chiffres.",
  INVALID_DATE: "Date invalide.",
  INVALID_DURATION: "Durée invalide.",
  CLOSED_DAY: "Le terrain est fermé ce jour-là.",
  OUT_OF_HOURS: "Ce créneau est en dehors des horaires d'ouverture.",
  PAST_SLOT: "Ce créneau est déjà passé.",
  DAILY_LIMIT: "Vous avez atteint la limite de demandes pour aujourd'hui. Réessayez demain ou contactez-nous sur WhatsApp.",
  SLOT_TAKEN: "Ce créneau vient d'être pris. Choisissez un autre horaire.",
  FORBIDDEN: "Accès refusé.",
  NOT_FOUND: "Réservation introuvable.",
  BAD_TRANSITION: "Ce changement de statut n'est pas possible.",
};

export function friendlyError(raw: string | undefined | null): string {
  if (raw) {
    for (const [code, text] of Object.entries(MESSAGES)) {
      if (raw.includes(code)) return text;
    }
  }
  return "Une erreur est survenue. Vérifiez votre connexion et réessayez.";
}
