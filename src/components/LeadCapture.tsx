import { FormEvent, useState } from "react";
import { ArrowRight, Lock } from "lucide-react";
import type { LeadData } from "../types";
import { BrandMark } from "./BrandMark";
import { trackEvent } from "../lib/analytics";

type LeadCaptureProps = {
  onSubmit: (lead: LeadData) => Promise<void>;
  draft: LeadData;
  onDraftChange: (draft: LeadData) => void;
  onEditAnswers: () => void;
};

export function LeadCapture({ onSubmit, draft, onDraftChange, onEditAnswers }: LeadCaptureProps) {
  const { firstName, lastName, email } = draft;
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!firstName.trim()) {
      trackEvent("lead_validation_failed", { field: "firstName" });
      setError("Enter your first name.");
      return;
    }

    if (!lastName.trim()) {
      trackEvent("lead_validation_failed", { field: "lastName" });
      setError("Enter your surname.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      trackEvent("lead_validation_failed", { field: "email" });
      setError("Enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() });
    } catch {
      setError("Your plan could not be opened. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="gate-page">
      <section className="gate-card">
        <BrandMark />
        <div className="mt-6 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-lime/25 bg-lime/10 px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-lime">
            <Lock size={14} />
            Plan unlocked
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight tracking-[-0.02em] text-white">
            Your 7-Day Plan Is Ready
          </h1>
          <p className="leading-7 text-muted">
            Enter your details below and we'll show your personalised plan.
          </p>
        </div>

        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-white">First name</span>
            <input
              className="input"
              value={firstName}
              onChange={(event) => onDraftChange({ ...draft, firstName: event.target.value })}
              placeholder="your name"
              name="firstName"
              autoComplete="given-name"
              maxLength={100}
              required
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-white">Surname</span>
            <input
              className="input"
              value={lastName}
              onChange={(event) => onDraftChange({ ...draft, lastName: event.target.value })}
              placeholder="your surname"
              name="lastName"
              autoComplete="family-name"
              maxLength={100}
              required
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-white">Email address</span>
            <input
              className="input"
              value={email}
              onChange={(event) => onDraftChange({ ...draft, email: event.target.value })}
              placeholder="you@email.com"
              type="email"
              name="email"
              autoComplete="email"
              required
            />
          </label>

          {error ? <p className="rounded-lg border border-red/30 bg-red/10 p-3 text-sm font-semibold text-red">{error}</p> : null}

          <button className="btn-primary w-full justify-center" disabled={submitting}>
            {submitting ? "Preparing..." : "Show My Plan"}
            <ArrowRight size={18} />
          </button>
        </form>
        <button type="button" className="btn-secondary mt-4" onClick={onEditAnswers} disabled={submitting}>Change answers</button>
      </section>
    </main>
  );
}
