import type { Metadata } from "next";

// Le panel admin ne doit pas apparaître dans Google.
export const metadata: Metadata = {
  title: "Admin | LES CHAMPIONS",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="adm">{children}</div>;
}
