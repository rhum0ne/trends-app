"use client";

import { useState } from "react";

/**
 * Inscription à la prévision quotidienne par email (docs/distribution.md). Double confirmation : rien n'est
 * envoyé tant que le lien reçu n'a pas été suivi. Champ et bouton sur une ligne, consentement dessous.
 */
export function SubscribeForm() {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  if (state === "done") {
    return (
      <p className="m-0 rounded-[14px] bg-surface-2 p-4 font-bold" role="status">
        Check your inbox: confirm your email and the forecast starts tomorrow morning.
      </p>
    );
  }

  return (
    <form
      className="mt-1 flex flex-col gap-3"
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
        <label htmlFor="subscribe-email" className="tr-sr">
          Email
        </label>
        <input
          id="subscribe-email"
          type="email"
          name="email"
          required
          maxLength={200}
          autoComplete="email"
          placeholder="you@example.com"
          className="tr-input flex-[1_1_220px]"
        />
        <button type="submit" className="tr-btn ink min-h-12 px-[22px]" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Get the forecast"}
        </button>
      </div>
      <label className="flex items-start gap-2 text-xs leading-[17px]">
        <input type="checkbox" name="consent" required className="mt-0.5" />
        <span className="tr-muted">We store this email for that purpose only. Unsubscribe in one click.</span>
      </label>
      {state === "error" ? (
        <p className="m-0 text-sm text-caution" role="alert">
          {message}
        </p>
      ) : null}
    </form>
  );
}
