import { pad } from "./format";
import type { PublicBookingConfig, Settings } from "./types";

/**
 * "08:00:00" -> 8.
 * Pour une heure de FERMETURE, "00:00:00" veut dire minuit = 24.
 */
export function timeToHour(t: string, isClosing = false): number {
  const h = parseInt(t.slice(0, 2), 10);
  return isClosing && h === 0 ? 24 : h;
}

/** 8 -> "08:00", 24 -> "00:00" (format accepté par PostgreSQL) */
export function hourToTime(h: number): string {
  return `${pad(h % 24)}:00`;
}

/** 0 = dimanche ... 6 = samedi, pour une date "YYYY-MM-DD" */
export function dayOfWeek(iso: string): number {
  return new Date(`${iso}T00:00:00Z`).getUTCDay();
}

export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Date du jour à Lomé, "YYYY-MM-DD" */
export function todayInLome(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lome" }).format(new Date());
}

export function range(from: number, toExclusive: number): number[] {
  return Array.from({ length: Math.max(0, toExclusive - from) }, (_, i) => from + i);
}

export function toPublicConfig(s: Settings): PublicBookingConfig {
  return {
    openHour: timeToHour(s.opening_time),
    closeHour: timeToHour(s.closing_time, true),
    eveningStart: s.evening_start_hour,
    dayPrice: s.daytime_price,
    eveningPrice: s.evening_price,
    openingDays: s.opening_days,
  };
}
