"use client";

import { useState } from "react";
import { ArrowUpRight, BellRing, Check, Loader2 } from "lucide-react";
import { Poster } from "./Poster";
import type { Movie } from "@/lib/movies";
import { isValidEmail } from "@/lib/utils";

export function ComingSoonCard({
  movie,
  defaultEmail,
}: {
  movie: Movie;
  defaultEmail: string;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(defaultEmail);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function subscribe(event: React.FormEvent) {
    event.preventDefault();
    if (state === "busy") return;
    if (!isValidEmail(email.trim())) {
      setMessage("Enter a valid email address.");
      return;
    }
    setState("busy");
    setMessage(null);
    try {
      const response = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieId: movie.id, email: email.trim() }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "Could not save your reminder.");
        setState("idle");
        return;
      }
      setState("done");
      setMessage("You're on the list. We'll mail you when tickets open.");
    } catch {
      setMessage("Network error. Try again.");
      setState("idle");
    }
  }

  return (
    <div className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-white/10 bg-panel/70 p-3 transition hover:border-white/20 sm:flex-row">
      <div className="w-[92px] shrink-0 overflow-hidden rounded-xl sm:w-[108px]">
        <Poster movie={movie} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between py-1 pr-1">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-gold">
            {movie.comingSoonDate}
          </p>
          <h3 className="mt-1.5 font-display text-lg font-bold leading-tight">
            {movie.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-[11px] text-mist">
            {movie.genres.join(" · ")} · {movie.languages[0]}
          </p>
        </div>

        {state === "done" ? (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
            <Check size={11} /> Reminder set
          </p>
        ) : open ? (
          <form onSubmit={subscribe} className="mt-3 space-y-1.5">
            <div className="flex gap-1.5">
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@email.com"
                aria-label={`Email for ${movie.title} reminder`}
                className="input h-8 min-w-0 flex-1 px-2.5 py-1 text-[10px]"
                autoComplete="email"
              />
              <button
                type="submit"
                disabled={state === "busy"}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-gold px-2.5 py-1 text-[10px] font-extrabold text-goldink disabled:opacity-60"
              >
                {state === "busy" ? (
                  <Loader2 size={11} className="animate-spin" />
                ) : (
                  <BellRing size={11} />
                )}
                Notify
              </button>
            </div>
            {message ? (
              <p
                role="status"
                className="text-[9px] font-semibold text-ember"
              >
                {message}
              </p>
            ) : null}
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-white/12 px-2.5 py-1 text-[10px] font-semibold text-white/50 transition hover:border-gold/40 hover:text-gold"
          >
            Notify me <ArrowUpRight size={11} />
          </button>
        )}
      </div>
    </div>
  );
}
