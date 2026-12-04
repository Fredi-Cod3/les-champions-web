/**
 * Accepte les numéros togolais (8 chiffres) écrits de plusieurs façons :
 *   "90 12 34 56", "+228 90 12 34 56", "00228 90123456", "22890123456"
 * Retourne "+22890123456" ou null si le numéro n'est pas valide.
 */
export function normalizeTogoPhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00228")) digits = digits.slice(2);
  if (digits.startsWith("228") && digits.length === 11) digits = digits.slice(3);
  if (!/^\d{8}$/.test(digits)) return null;
  return `+228${digits}`;
}
