"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Loader2, MessageCircle } from "lucide-react";
import { fetchAvailability, submitBooking } from "@/app/actions";
import { computePrice } from "@/lib/pricing";
import { addDays, dayOfWeek, range } from "@/lib/slots";
import { describeOpeningDays, formatDateFr, formatDayChip, formatHour, formatPrice } from "@/lib/format";
import type { BookingResult, PublicBookingConfig, Slot, SlotStatus } from "@/lib/types";

type Success = Extract<BookingResult, { ok: true }>;

const SLOT: Record<SlotStatus, { label: string; cls: string }> = {
  AVAILABLE: { label: "Libre", cls: "free" },
  PENDING: { label: "En attente", cls: "pending" },
  CONFIRMED: { label: "Réservé", cls: "booked" },
  BLOCKED: { label: "Réservé", cls: "booked" },
  PAST: { label: "Passé", cls: "past" },
};

const hh = (h: number) => String(h % 24).padStart(2, "0");

export default function BookingSection({
  today,
  config,
}: {
  today: string;
  config: PublicBookingConfig;
}) {
  const { openHour, closeHour, openingDays } = config;

  const dates = useMemo(() => Array.from({ length: 21 }, (_, i) => addDays(today, i)), [today]);
  const isOpenDate = (d: string) => openingDays.includes(dayOfWeek(d));

  const [date, setDate] = useState(() => dates.find((d) => openingDays.includes(dayOfWeek(d))) ?? dates[0]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [start, setStart] = useState<number | null>(null);
  const [hours, setHours] = useState(1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Success | null>(null);
  const [submitting, startSubmit] = useTransition();

  // Charge les créneaux à chaque changement de date.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setStart(null);
    setHours(1);
    fetchAvailability(date)
      .then((s) => {
        if (!cancelled) setSlots(s);
      })
      .catch(() => {
        if (!cancelled) {
          setSlots([]);
          setError("Impossible de charger le planning. Vérifiez votre connexion.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [date]);

  // Après l'enregistrement : redirection vers WhatsApp (le message est déjà préparé).
  useEffect(() => {
    if (!result) return;
    const t = setTimeout(() => {
      window.location.href = result.whatsappUrl;
    }, 3500);
    return () => clearTimeout(t);
  }, [result]);

  const statusByHour = useMemo(() => new Map(slots.map((s) => [s.slot_hour, s.slot_status])), [slots]);
  const isFree = (h: number) => statusByHour.get(h) === "AVAILABLE";

  const allHours = range(openHour, closeHour);
  const freeHours = allHours.filter(isFree);

  // Combien d'heures consécutives sont libres à partir de l'heure choisie ?
  let maxHours = 0;
  if (start !== null) {
    while (isFree(start + maxHours) && start + maxHours < closeHour) maxHours++;
  }

  const end = start === null ? null : start + hours;
  const price = start === null ? 0 : computePrice(start, hours, config);
  const inSelection = (h: number) => start !== null && h >= start && h < start + hours;

  function pickHour(h: number) {
    if (!isFree(h)) return;
    setError(null);
    if (start !== null && h === start + hours) {
      setHours(hours + 1); // heure juste après la sélection : on prolonge
    } else if (start === h && hours === 1) {
      setStart(null); // re-clic sur l'unique heure : on désélectionne
    } else {
      setStart(h);
      setHours(1);
    }
  }

  function onChangeStart(value: string) {
    setError(null);
    if (value === "") {
      setStart(null);
      setHours(1);
      return;
    }
    setStart(Number(value));
    setHours(1);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (start === null) return;
    setError(null);
    startSubmit(async () => {
      const r = await submitBooking({ name, phone, date, start, hours });
      if (r.ok) {
        setResult(r);
      } else {
        setError(r.error);
      }
      // Dans tous les cas on relit le planning (un créneau a pu être pris entre-temps).
      try {
        setSlots(await fetchAvailability(date));
      } catch {
        /* ignoré : le message d'erreur principal est déjà affiché */
      }
      if (!r.ok) setStart(null);
    });
  }

  function reset() {
    setResult(null);
    setStart(null);
    setHours(1);
    setError(null);
  }

  const canSubmit = start !== null && name.trim().length >= 2 && phone.trim().length > 0 && !submitting;
  const days = describeOpeningDays(openingDays);

  return (
    <section id="reservations">
      <div className="wrap">
        <div className="sh">
          <span className="n">03</span>
          <h2>Réservations</h2>
          <i />
        </div>
        <p className="lead">
          Choisissez une date et vos heures, envoyez votre demande. Le gestionnaire la confirme
          ensuite sur WhatsApp.
        </p>

        {result ? (
          <Confirmation result={result} onReset={reset} />
        ) : (
          <div className="book">
            {/* ---------- 01 DATE ---------- */}
            <div>
              <div className="step">
                <span>01</span>
                <b>Date</b>
                <small>{days === "7j/7" ? "Ouvert 7j/7" : `Ouvert ${days}`}</small>
              </div>
              <div className="dates">
                {dates.map((d) => {
                  const chip = formatDayChip(d);
                  const open = isOpenDate(d);
                  const selected = d === date;
                  return (
                    <button
                      key={d}
                      type="button"
                      disabled={!open}
                      onClick={() => setDate(d)}
                      aria-pressed={selected}
                      title={open ? undefined : "Fermé ce jour-là"}
                      className={`dt${selected ? " on" : ""}`}
                    >
                      <small>{chip.weekday.replace(".", "")}</small>
                      <b>{chip.day}</b>
                      <small>{chip.month.replace(".", "")}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ---------- 02 HEURES ---------- */}
            <div>
              <div className="step">
                <span>02</span>
                <b>Heures</b>
                <small>{formatDateFr(date)}</small>
              </div>
              <div className="legend">
                <span>
                  <i style={{ background: "var(--accent)" }} />
                  Libre
                </span>
                <span>
                  <i style={{ background: "var(--pend)" }} />
                  En attente de confirmation
                </span>
                <span>
                  <i style={{ background: "var(--book)" }} />
                  Déjà réservé
                </span>
              </div>

              {loading ? (
                <p className="hint" style={{ display: "flex", alignItems: "center", gap: ".6rem", padding: "2rem 0" }}>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Chargement du planning…
                </p>
              ) : (
                <div className="slots">
                  {allHours.map((h) => {
                    const status = statusByHour.get(h) ?? "PAST";
                    const style = SLOT[status];
                    const selected = inSelection(h);
                    return (
                      <button
                        key={h}
                        type="button"
                        disabled={status !== "AVAILABLE"}
                        onClick={() => pickHour(h)}
                        aria-pressed={selected}
                        className={`slot ${selected ? "on" : style.cls}`}
                      >
                        <span className="t">{hh(h)}H</span>
                        <span className="r">→ {hh(h + 1)}H</span>
                        <span className="s">{selected ? "Choisi" : style.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="hint">→ Touchez plusieurs heures qui se suivent pour réserver plus longtemps.</p>
            </div>

            {/* ---------- 03 VOTRE DEMANDE ---------- */}
            <div>
              <div className="step">
                <span>03</span>
                <b>Votre demande</b>
              </div>
              <form className="f" onSubmit={onSubmit} noValidate>
                <div className="formgrid">
                  <div style={{ display: "grid", gap: "1.6rem" }}>
                    <Field label="Nom et prénom">
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        minLength={2}
                        maxLength={100}
                        autoComplete="name"
                        placeholder="Ex. Kodjo Mensah"
                      />
                    </Field>

                    <Field label="Téléphone (Togo)">
                      <div className="tel">
                        <i>+228</i>
                        <input
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          required
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel-national"
                          placeholder="90 12 34 56"
                        />
                      </div>
                    </Field>

                    <div className="two">
                      <Field label="Heure de début">
                        <select value={start ?? ""} onChange={(e) => onChangeStart(e.target.value)}>
                          <option value="">Choisir…</option>
                          {freeHours.map((h) => (
                            <option key={h} value={h}>
                              {formatHour(h)}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Nombre d'heures">
                        <select
                          value={hours}
                          onChange={(e) => setHours(Number(e.target.value))}
                          disabled={start === null}
                        >
                          {range(1, Math.max(maxHours, 1) + 1).map((n) => (
                            <option key={n} value={n}>
                              {n} heure{n > 1 ? "s" : ""}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                  </div>

                  <div style={{ display: "grid", gap: "1.2rem" }}>
                    {/* Récapitulatif avant validation */}
                    {start === null || end === null ? (
                      <div className="rc empty">Sélectionnez un créneau pour voir le récapitulatif.</div>
                    ) : (
                      <div className="rc">
                        <Row k="Date" v={formatDateFr(date)} />
                        <Row k="Début" v={formatHour(start)} />
                        <Row k="Fin" v={formatHour(end)} />
                        <Row k="Durée" v={`${hours} heure${hours > 1 ? "s" : ""}`} />
                        <div className="tot">
                          <span>Total</span>
                          <b>{formatPrice(price)}</b>
                        </div>
                      </div>
                    )}

                    {error && (
                      <p role="alert" className="err">
                        {error}
                      </p>
                    )}

                    <button type="submit" className="btn" disabled={!canSubmit}>
                      {submitting ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Envoi en cours…
                        </>
                      ) : (
                        "Confirmer ma demande"
                      )}
                    </button>
                    <p className="note">
                      Votre demande n’est pas une réservation confirmée. Elle sera validée par le
                      gestionnaire via WhatsApp.
                    </p>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function Confirmation({ result, onReset }: { result: Success; onReset: () => void }) {
  const b = result.booking;
  return (
    <div className="done fade-up">
      <div className="hd">
        <p className="mono" style={{ color: "var(--accent)" }}>
          Étape terminée
        </p>
        <h3 style={{ marginTop: ".6rem" }}>Demande enregistrée</h3>
        <span className="stamp">En attente de validation</span>
        <p style={{ marginTop: "1.2rem", color: "var(--muted)" }}>
          Votre créneau n’est <b style={{ color: "var(--fg)" }}>pas encore confirmé</b>. Le
          gestionnaire va examiner votre demande et vous répondre sur WhatsApp.
        </p>
      </div>
      <div className="perf" />
      <div className="bd">
        <div className="rc">
          <Row k="Date" v={formatDateFr(b.date)} />
          <Row k="Horaire" v={`${formatHour(b.startHour)} – ${formatHour(b.endHour)}`} />
          <div className="tot">
            <span>Montant</span>
            <b>{formatPrice(b.price)}</b>
          </div>
        </div>
        <a href={result.whatsappUrl} className="btn" style={{ width: "100%", marginTop: "1.4rem" }}>
          <MessageCircle className="h-[22px] w-[22px]" aria-hidden /> Ouvrir WhatsApp
        </a>
        <p className="note" style={{ marginTop: ".9rem" }}>
          Redirection automatique vers WhatsApp dans quelques secondes…
        </p>
        <button type="button" className="link" onClick={onReset}>
          Faire une autre demande
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="fl">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="row">
      <span>{k}</span>
      <b>{v}</b>
    </div>
  );
}
