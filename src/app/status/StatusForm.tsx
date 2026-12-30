"use client";

import { useState, type FormEvent } from "react";
import type { CustomerStatus } from "@/lib/customer-status";

export default function StatusForm() {
  const [result, setResult] = useState<CustomerStatus | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const data = await response.json();
      if (response.ok) setResult(data);
      else setError(data.error);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={check} className="actions">
        <label>
          Order reference
          <input name="reference" placeholder="PT-1234" required />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <button type="submit" disabled={busy}>Check status</button>
      </form>

      {error && <p role="alert" className="error">{error}</p>}

      {result && (
        <section aria-live="polite" className="result">
          <h2>{result.status}</h2>
          <p>{result.service}, order {result.reference}</p>
          <p>{result.message}</p>
          {result.timing && <p>{result.timing}</p>}
        </section>
      )}
    </>
  );
}
