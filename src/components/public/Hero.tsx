import { ArrowDown } from "lucide-react";
import { describeOpeningDays, formatHour } from "@/lib/format";
import type { PublicBookingConfig } from "@/lib/types";

export default function Hero({ config }: { config: PublicBookingConfig }) {
  // Les textes suivent les vrais horaires du système (modifiables par l'admin).
  const days = describeOpeningDays(config.openingDays);
  const from = formatHour(config.openHour).replace("h00", "h");
  const to = config.closeHour === 24 ? "minuit" : formatHour(config.closeHour).replace("h00", "h");
  const opening = days === "7j/7" ? "ouvert 7j/7" : `ouvert ${days}`;

  return (
    <section id="accueil" className="hero">
      {/* Image temporaire : traits de terrain. Sera remplacée par une vraie photo. */}
      <svg className="bg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="hg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0f2a19" />
            <stop offset="1" stopColor="#070a07" />
          </linearGradient>
          <radialGradient id="hl" cx="72%" cy="38%" r="55%">
            <stop offset="0" stopColor="#b6ff2e" stopOpacity=".22" />
            <stop offset="1" stopColor="#b6ff2e" stopOpacity="0" />
          </radialGradient>
          <pattern id="mow" width="200" height="900" patternUnits="userSpaceOnUse">
            <rect width="100" height="900" fill="#fff" opacity=".025" />
          </pattern>
        </defs>
        <rect width="1600" height="900" fill="url(#hg)" />
        <rect width="1600" height="900" fill="url(#mow)" />
        <g fill="none" stroke="#b6ff2e" strokeOpacity=".38" strokeWidth="3">
          <rect x="180" y="80" width="1240" height="740" />
          <line x1="800" y1="80" x2="800" y2="820" />
          <circle cx="800" cy="450" r="150" />
          <rect x="180" y="270" width="190" height="360" />
          <rect x="1230" y="270" width="190" height="360" />
          <rect x="180" y="350" width="70" height="200" />
          <rect x="1350" y="350" width="70" height="200" />
          <path d="M370 360 A 100 100 0 0 1 370 540" />
          <path d="M1230 360 A 100 100 0 0 0 1230 540" />
        </g>
        <circle cx="800" cy="450" r="7" fill="#b6ff2e" fillOpacity=".6" />
        <rect width="1600" height="900" fill="url(#hl)" />
      </svg>

      <div className="wrap in">
        <div className="meta mono">
          <span>Lomé — Togo</span>
          <span>{days}</span>
          <span>
            {formatHour(config.openHour)} → {formatHour(config.closeHour)}
          </span>
        </div>
        <h1>
          <span className="a">Terrain de foot</span>
          <span className="a">synthétique</span>
          <span className="big">5x5</span>
        </h1>
        <p className="d">
          Un terrain soigné, {opening}, de {from} à {to}. Choisissez votre créneau, envoyez votre
          demande et finalisez la réservation sur WhatsApp.
        </p>
        <a href="#reservations" className="btn">
          Réserver maintenant <ArrowDown className="h-[22px] w-[22px]" strokeWidth={2.6} aria-hidden />
        </a>
      </div>
    </section>
  );
}
