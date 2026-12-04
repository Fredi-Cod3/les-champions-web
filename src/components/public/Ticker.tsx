import { describeOpeningDays, formatHour, formatPrice } from "@/lib/format";
import type { PublicBookingConfig } from "@/lib/types";

/** Bandeau défilant : toutes les valeurs viennent des vrais réglages. */
export default function Ticker({ config }: { config: PublicBookingConfig }) {
  const days = describeOpeningDays(config.openingDays);
  const items = [
    days === "7j/7" ? "Ouvert 7j/7" : `Ouvert ${days}`,
    `${formatHour(config.openHour)} — ${formatHour(config.closeHour)}`,
    `Journée ${formatPrice(config.dayPrice)} / h`,
    `Soirée ${formatPrice(config.eveningPrice)} / h`,
    "Confirmation sur WhatsApp",
  ];
  // La liste est doublée pour que le défilement boucle sans coupure.
  const loop = [...items, ...items];

  return (
    <div className="ticker" aria-hidden="true">
      <div className="tr">
        {loop.map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>
    </div>
  );
}
