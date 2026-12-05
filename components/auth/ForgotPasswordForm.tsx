"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { isValidEmail } from "@/lib/utils";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const trimmed = email.trim();
    if (!isValidEmail(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      // Always show the same message: never reveal whether the account exists.
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-white/10 bg-panel/60 p-6 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-gold/30 bg-gold/10 text-gold">
          <MailCheck size={22} />
        </span>
        <h2 className="mt-4 font-display text-xl font-bold">
          Check your inbox.
        </h2>
        <p className="mt-2 text-[12px] leading-relaxed text-mist">
          If an account exists for <strong className="text-white/80">{email}</strong>,
          we&apos;ve sent a single-use reset link valid for 30 minutes.
        </p>
        <p className="mt-2 text-[11px] text-white/40">
          No mail provider configured? The reset link is printed in the server
          log and saved in <code className="text-white/60">data/outbox</code>.
        </p>
        <Link href="/login" className="btn-ghost mt-5 inline-flex px-5 py-2.5 text-[12px]">
          <ArrowLeft size={14} /> Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="reset-email">
          Email
        </label>
        <input
          id="reset-email"
          type="email"
          className="input"
          placeholder="you@email.com"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError(null);
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="text-[11px] font-semibold text-ember">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
        {busy ? <Loader2 size={16} className="animate-spin" /> : null}
        Send reset link
      </button>
      <p className="text-center text-[11px] text-white/40">
        <Link href="/login" className="font-bold text-gold transition hover:text-[#ffc95c]">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
