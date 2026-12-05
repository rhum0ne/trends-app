"use client";

import { useState } from "react";

/**
 * Inscription à la prévision quotidienne par email (docs/distribution.md). Double confirmation : rien n'est
 * envoyé tant que le lien reçu n'a pas été suivi. `compact` : version du pied de page.
 */
export function SubscribeForm({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  if (state === "done") {
    return (
      <p className="m-0 rounded-[14px] bg-surface p-4 font-bold" role="status">
        Check your inbox: confirm your email and the forecast starts tomorrow morning.
      </p>
    );
  }

  return (
    <form
      className={compact ? "flex flex-col gap-2" : "flex flex-col gap-3 rounded-[14px] bg-surface p-4"}
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setState("sending");
        try {
          const res = await fetch("/api/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: fd.get("email"), consent: fd.get("consent") === "on" }),
          });
          const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
          if (!res.ok) {
            setMessage(data.error?.message ?? "That didn't go through. Try again later.");
            setState("error");
            return;
          }
          setState("done");
        } catch {
          setMessage("That didn't go through. Try again later.");
          setState("error");
        }
      }}
    >
      <div className="flex flex-wrap gap-2">
        <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-sm font-bold">
          <span className={compact ? "tr-sr" : undefined}>Email</span>
          <input
            type="email"
            name="email"
            required
            maxLength={200}
            autoComplete="email"
            placeholder="you@example.com"
            className="w-full min-w-0 rounded-[8px] border border-line bg-surface-2 px-3 py-2 font-normal text-ink"
          />
        </label>
        <button type="submit" className={`tr-btn ink self-end ${compact ? "small" : ""}`} disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Get the forecast"}
        </button>
      </div>
      <label className="flex items-start gap-2 text-xs">
        <input type="checkbox" name="consent" required className="mt-0.5" />
        <span className="tr-muted">One email every morning. We store this email for that purpose only; unsubscribe in one click.</span>
      </label>
      {state === "error" ? (
        <p className="m-0 text-sm text-caution" role="alert">
          {message}
        </p>
      ) : null}
    </form>
  );
}
