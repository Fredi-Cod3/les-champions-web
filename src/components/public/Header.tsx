"use client";

import { useEffect, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";

const LINKS = [
  { href: "#accueil", label: "Accueil" },
  { href: "#tarifs", label: "Tarifs" },
  { href: "#reservations", label: "Réservations" },
  { href: "#reglements", label: "Règlements" },
  { href: "#contact", label: "Contact" },
];

export default function Header() {
  const [open, setOpen] = useState(false);

  // Menu plein écran : on bloque le défilement de la page et Échap le ferme.
  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", open);
    return () => document.documentElement.classList.remove("menu-open");
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <header className="top">
        <div className="wrap">
          <div className="row">
            <a href="#accueil" className="logo" aria-label="LES CHAMPIONS, accueil">
              <span className="mk" aria-hidden="true" />
              <b>
                LES <em>CHAMPIONS</em>
              </b>
            </a>
            <div className="tools">
              <ThemeToggle />
              <button
                className="menubtn"
                type="button"
                aria-expanded={open}
                aria-controls="ov"
                onClick={() => setOpen((o) => !o)}
              >
                <span>{open ? "Fermer" : "Menu"}</span>
                <span className="bars" aria-hidden="true">
                  <i />
                  <i />
                </span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="ov" id="ov" hidden={!open}>
        <nav aria-label="Navigation principale" onClick={() => setOpen(false)}>
          {LINKS.map((l, i) => (
            <a key={l.href} href={l.href}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              {l.label}
            </a>
          ))}
        </nav>
        <p className="mono">Lomé, Togo</p>
      </div>
    </>
  );
}
