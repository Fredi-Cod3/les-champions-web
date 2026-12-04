import { Plus, Save, Trash2 } from "lucide-react";
import { addRegulation, deleteRegulation, saveRegulation, saveSettings } from "@/app/admin/actions";
import Flash from "@/components/admin/Flash";
import { requireAdmin } from "@/lib/auth";
import { getRegulations, getSettings } from "@/lib/data";
import { formatHour } from "@/lib/format";
import { range, timeToHour } from "@/lib/slots";

const ICON_CHOICES: { value: string; label: string }[] = [
  { value: "", label: "Aucune (règle générale, liste dépliante)" },
  { value: "hygiene", label: "Hygiène (goutte)" },
  { value: "no-smoking", label: "Interdiction de fumer" },
  { value: "health", label: "Santé / blessures" },
  { value: "clean", label: "Propreté (poubelle)" },
  { value: "info", label: "Information" },
];

const DAYS: { value: number; label: string }[] = [
  { value: 1, label: "Lundi" },
  { value: 2, label: "Mardi" },
  { value: 3, label: "Mercredi" },
  { value: 4, label: "Jeudi" },
  { value: 5, label: "Vendredi" },
  { value: 6, label: "Samedi" },
  { value: 0, label: "Dimanche" },
];

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const sp = await searchParams;
  await requireAdmin();
  const [settings, regulations] = await Promise.all([getSettings(), getRegulations()]);
  const redirectTo = "/admin/parametres";

  return (
    <div>
      <Flash ok={sp.ok} error={sp.error} />
      <h1 className="text-2xl font-extrabold">Paramètres</h1>

      {/* ---------------- Paramètres généraux ---------------- */}
      <form
        action={saveSettings}
        className="mt-6 space-y-6 rounded-[var(--radius-card)] border border-white/5 bg-pitch p-6"
      >
        <input type="hidden" name="redirectTo" value={redirectTo} />

        <fieldset className="space-y-3">
          <legend className="font-bold">Tarifs (FCFA par heure)</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Journée">
              <input name="daytime_price" type="number" min={0} step={500} required defaultValue={settings.daytime_price} className="input" />
            </Field>
            <Field label="Soirée">
              <input name="evening_price" type="number" min={0} step={500} required defaultValue={settings.evening_price} className="input" />
            </Field>
            <Field label="La soirée commence à">
              <select name="evening_start_hour" defaultValue={settings.evening_start_hour} className="input">
                {range(0, 25).map((h) => (
                  <option key={h} value={h}>
                    {formatHour(h)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <p className="text-xs text-cream/50">
            Les réservations déjà enregistrées gardent leur prix d’origine.
          </p>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-bold">Horaires et jours</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Ouverture">
              <select name="opening_hour" defaultValue={timeToHour(settings.opening_time)} className="input">
                {range(0, 24).map((h) => (
                  <option key={h} value={h}>
                    {formatHour(h)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Fermeture (00h00 = minuit)">
              <select name="closing_hour" defaultValue={timeToHour(settings.closing_time, true)} className="input">
                {range(1, 25).map((h) => (
                  <option key={h} value={h}>
                    {formatHour(h)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d) => (
              <label
                key={d.value}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-ink/60 px-3 py-2 text-sm has-[:checked]:border-neon has-[:checked]:text-neon"
              >
                <input
                  type="checkbox"
                  name="opening_days"
                  value={d.value}
                  defaultChecked={settings.opening_days.includes(d.value)}
                  className="accent-[#3ddc84]"
                />
                {d.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-bold">Contact et règles de demande</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Numéro WhatsApp (format +22893731514)">
              <input name="whatsapp_number" required defaultValue={settings.whatsapp_number} className="input" />
            </Field>
            <Field label="Adresse exacte du terrain">
              <input name="address" maxLength={300} defaultValue={settings.address} placeholder="À compléter" className="input" />
            </Field>
            <Field label="Demandes max. par téléphone et par jour">
              <input name="daily_request_limit" type="number" min={1} max={50} required defaultValue={settings.daily_request_limit} className="input" />
            </Field>
            <Field label="Alerte « demande ancienne » après (heures)">
              <input name="pending_alert_hours" type="number" min={1} max={720} required defaultValue={settings.pending_alert_hours} className="input" />
            </Field>
          </div>
        </fieldset>

        <button type="submit" className="flex items-center gap-2 rounded-xl bg-neon px-5 py-3 font-bold text-ink transition hover:brightness-110">
          <Save className="h-4 w-4" aria-hidden /> Enregistrer les paramètres
        </button>
      </form>

      {/* ---------------- Règlements ---------------- */}
      <h2 className="mt-12 text-xl font-extrabold">Règlements</h2>
      <p className="mt-1 text-sm text-cream/60">
        Ces textes s’affichent sur le site public. Une règle avec une icône devient une carte de
        catégorie : écrivez une règle par ligne. Sans icône, c’est une règle générale (liste
        dépliante).
      </p>

      <div className="mt-4 space-y-4">
        {regulations.map((r) => (
          <div key={r.id} className="rounded-[var(--radius-card)] border border-white/5 bg-pitch p-5">
            <form action={saveRegulation} className="space-y-3">
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="redirectTo" value={redirectTo} />
              <input name="title" required maxLength={120} defaultValue={r.title} className="input font-semibold" />
              <textarea name="content" required maxLength={4000} rows={5} defaultValue={r.content} className="input" />
              <RegulationOptions icon={r.icon} highlight={r.highlight} />
              <button type="submit" className="flex items-center gap-2 rounded-xl bg-neon px-4 py-2.5 text-sm font-bold text-ink transition hover:brightness-110">
                <Save className="h-4 w-4" aria-hidden /> Enregistrer
              </button>
            </form>
            <form action={deleteRegulation} className="mt-3">
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="redirectTo" value={redirectTo} />
              <button type="submit" className="flex items-center gap-2 text-sm text-booked hover:underline">
                <Trash2 className="h-4 w-4" aria-hidden /> Supprimer cette règle
              </button>
            </form>
          </div>
        ))}
      </div>

      <form
        action={addRegulation}
        className="mt-6 space-y-3 rounded-[var(--radius-card)] border border-dashed border-white/15 p-5"
      >
        <h3 className="font-bold">Ajouter une règle</h3>
        <input type="hidden" name="redirectTo" value={redirectTo} />
        <input name="title" required maxLength={120} placeholder="Titre" className="input" />
        <textarea name="content" required maxLength={4000} rows={3} placeholder="Texte de la règle (une règle par ligne)" className="input" />
        <RegulationOptions icon={null} highlight={false} />
        <button type="submit" className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold transition hover:bg-white/15">
          <Plus className="h-4 w-4" aria-hidden /> Ajouter
        </button>
      </form>
    </div>
  );
}

function RegulationOptions({ icon, highlight }: { icon: string | null; highlight: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-cream/60">Icône</span>
        <select name="icon" defaultValue={icon ?? ""} className="input">
          {ICON_CHOICES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex cursor-pointer items-center gap-2 self-end rounded-xl border border-white/10 bg-ink/60 px-3 py-3 text-sm has-[:checked]:border-booked has-[:checked]:text-booked">
        <input type="checkbox" name="highlight" defaultChecked={highlight} className="accent-[#ef4444]" />
        Mettre en évidence (interdiction)
      </label>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-cream/60">{label}</span>
      {children}
    </label>
  );
}
