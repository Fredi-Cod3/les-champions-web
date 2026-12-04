import AdminNav from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin(); // seconde barrière, après le middleware
  return (
    <div className="adm min-h-screen">
      <AdminNav />
      <main className="mx-auto max-w-5xl px-5 py-8">{children}</main>
    </div>
  );
}
