/**
 * Calcul du prix, heure par heure.
 * Chaque heure réservée coûte le tarif de SON créneau (journée ou soirée).
 *   17h-19h = 10 000 (17h) + 15 000 (18h) = 25 000
 *
 * ATTENTION : ceci sert à l'AFFICHAGE dans le navigateur.
 * Le prix qui compte est recalculé par la base de données (fonction compute_price).
 */
export function computePrice(
  startHour: number,
  hours: number,
  tariff: { dayPrice: number; eveningPrice: number; eveningStart: number },
): number {
  let total = 0;
  for (let h = startHour; h < startHour + hours; h++) {
    total += h >= tariff.eveningStart ? tariff.eveningPrice : tariff.dayPrice;
  }
  return total;
}
