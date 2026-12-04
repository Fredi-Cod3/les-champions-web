"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { friendlyError } from "@/lib/errors";
import { hourToTime } from "@/lib/slots";
import { createClient } from "@/lib/supabase/server";

/** Retour vers la page d'origine avec un message (?ok=... ou ?error=...). */
function backTo(formData: FormData, params: { ok?: string; error?: string }): never {
  const raw = String(formData.get("redirectTo") ?? "/admin");
  const base = raw.startsWith("/admin") && !raw.startsWith("//") ? raw : "/admin";
  const url = new URL(base, "http://local");
  url.searchParams.delete("ok");
  url.searchParams.delete("error");
  if (params.ok) url.searchParams.set("ok", params.ok);
  if (params.error) url.searchParams.set("error", params.error);
  redirect(url.pathname + url.search);
}

/* ------------------------------------------------------------------ */
/* Connexion / déconnexion                                             */
/* ------------------------------------------------------------------ */

export interface LoginState {
  error?: string;
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Email et mot de passe obligatoires." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Identifiants incorrects." };

  if (data.user.app_metadata?.role !== "admin") {
    await supabase.auth.signOut();
    return { error: "Ce compte n'a pas accès au panel administrateur." };
  }
  redirect("/admin");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

/* ------------------------------------------------------------------ */
/* Réservations                                                        */
/* ------------------------------------------------------------------ */

const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["CONFIRMED", "REJECTED", "CANCELLED"]),
});

export async function updateBookingStatus(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = statusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!parsed.success) backTo(formData, { error: "Requête invalide." });

  const { error } = await supabase.rpc("admin_update_booking_status", {
    p_id: parsed.data.id,
    p_status: parsed.data.status,
  });
  if (error) backTo(formData, { error: friendlyError(error.message) });

  revalidatePath("/admin", "layout");
  const labels = { CONFIRMED: "confirmée", REJECTED: "refusée", CANCELLED: "annulée" } as const;
  backTo(formData, { ok: `Réservation ${labels[parsed.data.status]}.` });
}

/* ------------------------------------------------------------------ */
/* Planning : blocage / déblocage                                      */
/* ------------------------------------------------------------------ */

const blockSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    start: z.coerce.number().int().min(0).max(23),
    end: z.coerce.number().int().min(1).max(24),
    reason: z.string().trim().max(200).optional(),
  })
  .refine((v) => v.end > v.start, { message: "L'heure de fin doit être après le début." });

export async function blockSlot(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = blockSchema.safeParse({
    date: formData.get("date"),
    start: formData.get("start"),
    end: formData.get("end"),
    reason: formData.get("reason") ?? undefined,
  });
  if (!parsed.success) {
    backTo(formData, { error: parsed.error.issues[0]?.message ?? "Requête invalide." });
  }

  const { error } = await supabase.rpc("admin_block_slot", {
    p_date: parsed.data.date,
    p_start: parsed.data.start,
    p_end: parsed.data.end,
    p_reason: parsed.data.reason ?? null,
  });
  if (error) backTo(formData, { error: friendlyError(error.message) });

  revalidatePath("/admin", "layout");
  backTo(formData, { ok: "Créneau bloqué." });
}

export async function unblockSlot(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) backTo(formData, { error: "Requête invalide." });

  const { error } = await supabase.from("blocked_slots").delete().eq("id", id.data);
  if (error) backTo(formData, { error: "Impossible de débloquer ce créneau." });

  revalidatePath("/admin", "layout");
  backTo(formData, { ok: "Créneau débloqué." });
}

/* ------------------------------------------------------------------ */
/* Paramètres                                                          */
/* ------------------------------------------------------------------ */

const settingsSchema = z
  .object({
    daytime_price: z.coerce.number().int().min(0).max(10_000_000),
    evening_price: z.coerce.number().int().min(0).max(10_000_000),
    evening_start_hour: z.coerce.number().int().min(0).max(24),
    opening_hour: z.coerce.number().int().min(0).max(23),
    closing_hour: z.coerce.number().int().min(1).max(24),
    whatsapp_number: z
      .string()
      .trim()
      .regex(/^\+\d{8,15}$/, "Numéro WhatsApp invalide (format : +22893731514)."),
    daily_request_limit: z.coerce.number().int().min(1).max(50),
    pending_alert_hours: z.coerce.number().int().min(1).max(720),
    address: z.string().trim().max(300),
    opening_days: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Choisissez au moins un jour d'ouverture."),
  })
  .refine((v) => v.opening_hour < v.closing_hour, {
    message: "L'heure d'ouverture doit être avant l'heure de fermeture.",
  });

export async function saveSettings(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = settingsSchema.safeParse({
    daytime_price: formData.get("daytime_price"),
    evening_price: formData.get("evening_price"),
    evening_start_hour: formData.get("evening_start_hour"),
    opening_hour: formData.get("opening_hour"),
    closing_hour: formData.get("closing_hour"),
    whatsapp_number: String(formData.get("whatsapp_number") ?? "").replace(/[\s-]/g, ""),
    daily_request_limit: formData.get("daily_request_limit"),
    pending_alert_hours: formData.get("pending_alert_hours"),
    address: formData.get("address") ?? "",
    opening_days: formData.getAll("opening_days"),
  });
  if (!parsed.success) {
    backTo(formData, { error: parsed.error.issues[0]?.message ?? "Données invalides." });
  }
  const v = parsed.data;

  const { error } = await supabase
    .from("settings")
    .update({
      daytime_price: v.daytime_price,
      evening_price: v.evening_price,
      evening_start_hour: v.evening_start_hour,
      opening_time: hourToTime(v.opening_hour),
      closing_time: hourToTime(v.closing_hour),
      whatsapp_number: v.whatsapp_number,
      daily_request_limit: v.daily_request_limit,
      pending_alert_hours: v.pending_alert_hours,
      address: v.address,
      opening_days: v.opening_days,
    })
    .eq("id", 1);
  if (error) backTo(formData, { error: "Enregistrement impossible : " + error.message });

  revalidatePath("/", "layout");
  backTo(formData, { ok: "Paramètres enregistrés." });
}

/* ------------------------------------------------------------------ */
/* Règlements                                                          */
/* ------------------------------------------------------------------ */

const regulationSchema = z.object({
  title: z.string().trim().min(1, "Le titre est obligatoire.").max(120),
  content: z.string().trim().min(1, "Le texte est obligatoire.").max(4000),
  // "" = règle générale (liste dépliante) ; sinon carte de catégorie avec icône
  icon: z
    .enum(["", "hygiene", "no-smoking", "health", "clean", "info"])
    .transform((v) => (v === "" ? null : v)),
  highlight: z.boolean(),
});

function readRegulation(formData: FormData) {
  return regulationSchema.safeParse({
    title: formData.get("title"),
    content: formData.get("content"),
    icon: formData.get("icon") ?? "",
    highlight: formData.get("highlight") === "on",
  });
}

export async function saveRegulation(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  const parsed = readRegulation(formData);
  if (!id.success) backTo(formData, { error: "Requête invalide." });
  if (!parsed.success) backTo(formData, { error: parsed.error.issues[0]?.message ?? "Données invalides." });

  const { error } = await supabase.from("regulations").update(parsed.data).eq("id", id.data);
  if (error) backTo(formData, { error: "Enregistrement impossible." });

  revalidatePath("/", "layout");
  backTo(formData, { ok: "Règlement mis à jour." });
}

export async function addRegulation(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = readRegulation(formData);
  if (!parsed.success) backTo(formData, { error: parsed.error.issues[0]?.message ?? "Données invalides." });

  const { data: last } = await supabase
    .from("regulations")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);
  const next = ((last?.[0]?.sort_order as number | undefined) ?? 0) + 1;

  const { error } = await supabase.from("regulations").insert({ ...parsed.data, sort_order: next });
  if (error) backTo(formData, { error: "Ajout impossible." });

  revalidatePath("/", "layout");
  backTo(formData, { ok: "Règle ajoutée." });
}

export async function deleteRegulation(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) backTo(formData, { error: "Requête invalide." });

  const { error } = await supabase.from("regulations").delete().eq("id", id.data);
  if (error) backTo(formData, { error: "Suppression impossible." });

  revalidatePath("/", "layout");
  backTo(formData, { ok: "Règle supprimée." });
}
