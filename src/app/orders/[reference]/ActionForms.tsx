"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Stage } from "@/generated/prisma/enums";
import { STAGE_LABELS } from "@/lib/labels";
import { nextStage } from "@/lib/transitions";

export default function ActionForms({ reference, stage }: { reference: string; stage: Stage }) {
  const router = useRouter();
  const [actor, setActor] = useState("");
  const [reason, setReason] = useState("");
  const [holdMessage, setHoldMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const next = nextStage(stage);

  async function send(action: object) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(reference)}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // `stage` is what this page is showing, so the server can spot stale pages.
        body: JSON.stringify({ ...action, actor, expectedStage: stage }),
      });
      if (response.ok) {
        setReason("");
        setHoldMessage("");
      } else {
        const data = await response.json().catch(() => null);
        setError(data?.error ?? "Something went wrong. Try again.");
      }
      // Reload the server data: after a change, or to show what someone else did.
      if (response.ok || response.status === 409) router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  if (stage === "DELIVERED") return <p>This order is delivered. There is nothing left to do.</p>;

  return (
    <section className="actions">
      <h2>Actions</h2>
      <label>
        Your name
        <input value={actor} onChange={(e) => setActor(e.target.value)} />
      </label>
      {error && <p role="alert" className="error">{error}</p>}

      {next && (
        <button disabled={busy} onClick={() => send({ type: "ADVANCE", to: next })}>
          Move to {STAGE_LABELS[next]}
        </button>
      )}

      {stage === "ON_HOLD" ? (
        <button disabled={busy} onClick={() => send({ type: "RESUME" })}>
          Take off hold
        </button>
      ) : (
        <fieldset>
          <legend>Put on hold</legend>
          <label>
            Internal reason (required)
            <input value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <label>
            Message to the customer (optional, they will see this)
            <input value={holdMessage} onChange={(e) => setHoldMessage(e.target.value)} />
          </label>
          <button disabled={busy} onClick={() => send({ type: "HOLD", reason, holdMessage })}>
            Put on hold
          </button>
        </fieldset>
      )}
    </section>
  );
}
