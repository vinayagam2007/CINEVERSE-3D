"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (password.length < 8) {
      setError("The new password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }
    if (!token) {
      setError("This reset link is missing its token. Request a new one.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not reset your password.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-white/10 bg-panel/60 p-6 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-400">
          <ShieldCheck size={22} />
        </span>
        <h2 className="mt-4 font-display text-xl font-bold">
          Password updated.
        </h2>
        <p className="mt-2 text-[12px] text-mist">
          All sessions were signed out. Sign in with your new password.
        </p>
        <Link href="/login" className="btn-primary mt-5 inline-flex px-5 py-2.5 text-[12px]">
          Sign in <ArrowRight size={14} />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="new-password">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          className="input"
          autoComplete="new-password"
          placeholder="8+ characters"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>
      <div>
        <label className="label" htmlFor="confirm-password">
          Confirm new password
        </label>
        <input
          id="confirm-password"
          type="password"
          className="input"
          autoComplete="new-password"
          placeholder="Repeat your password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
        />
      </div>
      {error ? (
        <p role="alert" className="text-[11px] font-semibold text-ember">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
        {busy ? <Loader2 size={16} className="animate-spin" /> : null}
        Set new password
      </button>
      <p className="text-center text-[11px] text-white/40">
        Need a fresh link?{" "}
        <Link href="/forgot-password" className="font-bold text-gold transition hover:text-[#ffc95c]">
          Request one
        </Link>
      </p>
    </form>
  );
}
