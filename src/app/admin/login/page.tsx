import { Goal } from "lucide-react";
import LoginForm from "@/components/admin/LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm rounded-[var(--radius-card)] border border-white/5 bg-pitch p-8">
        <div className="mb-6 flex items-center gap-2 text-2xl" style={{ fontFamily: "var(--f-display)", textTransform: "uppercase" }}>
          <Goal className="h-6 w-6 text-neon" aria-hidden />
          <span>
            LES <span className="text-neon">CHAMPIONS</span>
          </span>
        </div>
        <h1 className="mb-1 text-lg font-bold">Espace administrateur</h1>
        <p className="mb-6 text-sm text-cream/60">Connectez-vous pour gérer les réservations.</p>
        <LoginForm />
      </div>
    </main>
  );
}
