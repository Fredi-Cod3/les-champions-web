import { MessageCircle } from "lucide-react";
import { describeOpening } from "@/lib/format";
import { timeToHour } from "@/lib/slots";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { Settings } from "@/lib/types";

export default function Contact({ settings }: { settings: Settings }) {
  const tel = settings.whatsapp_number.replace(/\s/g, "");
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Bonjour, j'aimerais avoir des informations sur le terrain LES CHAMPIONS.",
  );
  const horaires = describeOpening(
    settings.opening_days,
    timeToHour(settings.opening_time),
    timeToHour(settings.closing_time, true),
  );

  return (
    <section id="contact">
      <div className="wrap">
        <div className="sh">
          <span className="n">05</span>
          <h2>Contact</h2>
          <i />
        </div>
        <div className="ct">
          <div>
            <p className="mono" style={{ color: "var(--muted)" }}>
              LES CHAMPIONS · Téléphone / WhatsApp
            </p>
            <a className="bignum" href={`tel:${tel}`}>
              {settings.whatsapp_number}
            </a>
            <dl>
              <div>
                <dt>Localisation</dt>
                <dd>Lomé, Togo</dd>
              </div>
              <div>
                <dt>Adresse exacte</dt>
                <dd style={settings.address ? undefined : { color: "var(--muted)" }}>
                  {settings.address || "À compléter prochainement"}
                </dd>
              </div>
              <div>
                <dt>Horaires</dt>
                <dd>{horaires}</dd>
              </div>
            </dl>
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn">
              <MessageCircle className="h-[22px] w-[22px]" aria-hidden /> Écrire sur WhatsApp
            </a>
          </div>

          <div className="map">
            <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <g fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="1.5" style={{ color: "var(--accent)" }}>
                <rect x="30" y="30" width="340" height="240" />
                <line x1="200" y1="30" x2="200" y2="270" />
                <circle cx="200" cy="150" r="42" />
                <rect x="30" y="95" width="55" height="110" />
                <rect x="315" y="95" width="55" height="110" />
              </g>
              <circle cx="200" cy="150" r="6" fill="var(--lime)" />
            </svg>
            <p>La carte s’affichera ici une fois l’adresse connue</p>
          </div>
        </div>
      </div>
    </section>
  );
}
