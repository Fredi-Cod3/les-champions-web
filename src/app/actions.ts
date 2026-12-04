"use server";

import { z } from "zod";
import { friendlyError } from "@/lib/errors";
import { normalizeTogoPhone } from "@/lib/phone";
import { timeToHour } from "@/lib/slots";
import { createPublicClient } from "@/lib/supabase/public";
import { createServiceClient } from "@/lib/supabase/service";
import { getSettings } from "@/lib/data";
import { buildWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import type { Booking, BookingResult, Slot } from "@/lib/types";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

/** Disponibilité d'un jour (heure + statut seulement, aucune donnée client). */
export async function fetchAvailability(date: string): Promise<Slot[]> {
  if (!dateRegex.test(date)) return [];
  const sb = createPublicClient();
  const { data, error } = await sb.rpc("get_day_availability", { p_date: date });
  if (error) throw new Error(error.message);
  return (data ?? []) as Slot[];
}

const bookingSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères.").max(100),
  phone: z.string().trim().min(1, "Le numéro de téléphone est obligatoire."),
  date: z.string().regex(dateRegex, "Date invalide."),
  start: z.number().int().min(0).max(23),
  hours: z.number().int().min(1).max(16),
});

/**
 * Étapes (cahier des charges, section F) :
 * 1. valider les données  2. la base vérifie la dispo réelle + calcule le prix
 * 3. la demande est enregistrée en PENDING  4. on prépare le lien WhatsApp
 * Le navigateur redirige vers WhatsApp APRÈS cette réponse, jamais avant.
 */
export async function submitBooking(input: unknown): Promise<BookingResult> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Données invalides." };
  }
  const { name, phone: rawPhone, date, start, hours } = parsed.data;

  const phone = normalizeTogoPhone(rawPhone);
  if (!phone) return { ok: false, error: friendlyError("INVALID_PHONE") };

  const sb = createServiceClient();
  const { data, error } = await sb.rpc("create_booking", {
    p_name: name,
    p_phone: phone,
    p_date: date,
    p_start: start,
    p_hours: hours,
  });
  if (error || !data) return { ok: false, error: friendlyError(error?.message) };

  const booking = data as Booking;
  const startHour = timeToHour(booking.start_time);
  const endHour = timeToHour(booking.end_time, true);

  const settings = await getSettings();
  const message = buildWhatsAppMessage({
    ref: booking.id.slice(0, 8).toUpperCase(),
    name: booking.customer_name,
    phone: booking.customer_phone,
    date: booking.booking_date,
    startHour,
    endHour,
    hours: booking.duration,
    price: booking.total_price,
  });

  return {
    ok: true,
    booking: {
      id: booking.id,
      date: booking.booking_date,
      startHour,
      endHour,
      hours: booking.duration,
      price: booking.total_price,
    },
    whatsappUrl: buildWhatsAppUrl(settings.whatsapp_number, message),
  };
}
