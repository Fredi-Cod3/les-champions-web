import { formatHour } from "@/lib/format";
import type { PublicBookingConfig } from "@/lib/types";

const price = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export default function Tarifs({ config }: { config: PublicBookingConfig }) {
  const { openHour, closeHour, eveningStart, dayPrice, eveningPrice } = config;

  const cards = [
    { title: "Journée", from: openHour, to: eveningStart, amount: dayPrice },
    { title: "Soirée", from: eveningStart, to: closeHour, amount: eveningPrice },
  ];

  return (
    <section id="tarifs">
      <div className="wrap">
        <div className="sh">
          <span className="n">02</span>
          <h2>Tarifs</h2>
          <i />
        </div>
        <p className="lead">
          Le montant dépend des heures réellement réservées. Un créneau qui traverse{" "}
          {formatHour(eveningStart).replace("h00", "h")} est calculé heure par heure.
        </p>

        <div className="tickets">
          {cards.map((c) => (
            <article className="ticket" key={c.title}>
              <div className="top">
                <span className="l">{c.title}</span>
                <span className="tm">
                  DE
                  <b>
                    {formatHour(c.from)} — {formatHour(c.to)}
                  </b>
                </span>
              </div>
              <div className="perf" />
              <div className="bot">
                <b>{price(c.amount)}</b>
                <span>FCFA / heure</span>
              </div>
            </article>
          ))}
        </div>

        {/* Barre de la journée : la largeur de chaque tarif suit les vraies heures */}
        <div className="daybar" aria-hidden="true">
          <div className="bar">
            <div className="j" style={{ flex: Math.max(eveningStart - openHour, 0) || 1 }}>
              Journée · {price(dayPrice).replace(" ", " ")}
            </div>
            <div className="s" style={{ flex: Math.max(closeHour - eveningStart, 0) || 1 }}>
              Soirée · {price(eveningPrice).replace(" ", " ")}
            </div>
          </div>
          <div className="ticks" style={{ display: "flex" }}>
            <span style={{ flex: Math.max(eveningStart - openHour, 0) || 1 }}>{formatHour(openHour).replace("h00", "h")}</span>
            <span style={{ flex: Math.max(closeHour - eveningStart, 0) || 1 }}>{formatHour(eveningStart).replace("h00", "h")}</span>
            <span style={{ flex: 0 }}>{formatHour(closeHour).replace("h00", "h")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
