import type { Metadata } from "next";
import { Anton, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "./site.css";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });
const jbmono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jbmono" });

export const metadata: Metadata = {
  title: "LES CHAMPIONS | Terrain de foot synthétique 5x5 à Lomé",
  description:
    "Réservez le terrain synthétique 5x5 LES CHAMPIONS à Lomé. Consultez les disponibilités et envoyez votre demande via WhatsApp.",
};

// Lit le thème mémorisé AVANT l'affichage (évite un flash). Par défaut : sombre.
const THEME_SCRIPT = `try{var t=localStorage.getItem('lc-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      data-theme="dark"
      suppressHydrationWarning
      className={`${anton.variable} ${grotesk.variable} ${jbmono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
