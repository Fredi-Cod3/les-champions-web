"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { login, type LoginState } from "@/app/admin/actions";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={formAction} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-cream/60">
          Email
        </span>
        <input name="email" type="email" required autoComplete="username" className="input" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-cream/60">
          Mot de passe
        </span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="input"
        />
      </label>

      {state.error && (
        <p role="alert" className="rounded-xl border border-booked/40 bg-booked/10 px-4 py-3 text-sm text-booked">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-neon px-5 py-3 font-bold text-ink transition hover:brightness-110 disabled:opacity-50"
      >
        {pending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : "Se connecter"}
      </button>
    </form>
  );
}
