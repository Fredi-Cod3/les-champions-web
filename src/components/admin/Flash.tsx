/** Bandeau de message (?ok=... ou ?error=...) affiché en haut des pages admin. */
export default function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  const good = Boolean(ok) && !error;
  return (
    <p
      role={good ? "status" : "alert"}
      className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
        good
          ? "border-free/40 bg-free/10 text-free"
          : "border-booked/40 bg-booked/10 text-booked"
      }`}
    >
      {error ?? ok}
    </p>
  );
}
