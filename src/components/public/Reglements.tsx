import { CigaretteOff, Droplets, HeartPulse, Info, Trash2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Regulation, RegulationIcon } from "@/lib/types";

const ICONS: Record<RegulationIcon, LucideIcon> = {
  hygiene: Droplets,
  "no-smoking": CigaretteOff,
  health: HeartPulse,
  clean: Trash2,
  info: Info,
};

/** Une ligne du texte = une règle (affichée en puce). */
const toLines = (content: string) =>
  content
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

export default function Reglements({ regulations }: { regulations: Regulation[] }) {
  // Catégories (avec icône) en cartes ; règles générales en liste dépliante.
  const categories = regulations.filter((r) => r.icon);
  const general = regulations.filter((r) => !r.icon);

  return (
    <section id="reglements">
      <div className="wrap">
        <div className="sh">
          <span className="n">04</span>
          <h2>Règlements</h2>
          <i />
        </div>
        <p className="lead">
          Pour que chacun profite du terrain dans de bonnes conditions, merci de respecter ces règles.
        </p>

        {categories.length > 0 && (
          <div className="rules">
            {categories.map((r, i) => {
              const Icon = ICONS[r.icon as RegulationIcon] ?? Info;
              return (
                <article key={r.id} className={`rule${r.highlight ? " danger" : ""}`}>
                  <div className="rh">
                    <span className="ri">
                      <Icon className="h-7 w-7" strokeWidth={1.8} aria-hidden />
                    </span>
                    <div>
                      <span className="rl">Règle {String.fromCharCode(65 + i)}</span>
                      <h3>{r.title}</h3>
                    </div>
                  </div>
                  {r.highlight && (
                    <p className="rs">
                      <span className="tag">Strictement interdit</span>
                    </p>
                  )}
                  <ul>
                    {toLines(r.content).map((line, k) => (
                      <li key={k}>{line}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        )}

        {general.length > 0 && (
          <>
            <h3 className="subh">Conditions générales</h3>
            <div className="acc">
              {general.map((r, i) => (
                <details key={r.id}>
                  <summary>
                    <span className="n">{String(i + 1).padStart(2, "0")}</span>
                    <b>{r.title}</b>
                  </summary>
                  <p style={{ whiteSpace: "pre-line" }}>{r.content}</p>
                </details>
              ))}
            </div>
          </>
        )}

        {regulations.length === 0 && <p className="note">Le règlement sera bientôt disponible.</p>}
      </div>
    </section>
  );
}
