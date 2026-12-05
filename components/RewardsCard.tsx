"use client";

import { Gift, History } from "lucide-react";
import type { RewardsSummary } from "@/lib/rewards";
import { inr } from "@/lib/utils";

/**
 * Loyalty summary: live balance, totals, and a small ledger. 1 point = ₹1 at
 * checkout once at least 10 points have accumulated.
 */
export function RewardsCard({ rewards }: { rewards: RewardsSummary }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-panel/60 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
          <Gift size={16} className="text-gold" /> Rewards
        </h2>
        <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-gold">
          {rewards.balance} pts
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <Stat label="Balance" value={`${rewards.balance}`} />
        <Stat label="Earned" value={`${rewards.earned}`} />
        <Stat label="Used" value={`${rewards.redeemed}`} />
      </div>

      <p className="mt-3 text-[10px] leading-relaxed text-mist">
        {rewards.balance > 0 ? (
          <>
            Worth up to <strong className="text-white/80">{inr(rewards.balance)}</strong>{" "}
            at checkout. Redeem 10+ points when you book.
          </>
        ) : (
          <>
            Earn ~1 point per ₹100 spent. Redeem 10+ points as ₹ off a booking.
          </>
        )}
      </p>

      {rewards.history.length ? (
        <div className="mt-4 border-t border-white/10 pt-3">
          <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">
            <History size={11} /> Activity
          </p>
          <ul className="mt-2 max-h-44 space-y-1.5 overflow-y-auto">
            {rewards.history.slice(0, 12).map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-2 text-[11px]"
              >
                <span className="min-w-0 truncate text-white/60">
                  {entry.kind === "earned" ? "Earned · " : "Redeemed · "}
                  {entry.title}
                </span>
                <span
                  className={
                    entry.kind === "earned"
                      ? "shrink-0 font-bold text-emerald-300"
                      : "shrink-0 font-bold text-ember"
                  }
                >
                  {entry.kind === "earned" ? "+" : "−"}
                  {entry.points}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2">
      <p className="font-display text-lg font-extrabold text-white">{value}</p>
      <p className="text-[9px] uppercase tracking-[0.12em] text-white/40">
        {label}
      </p>
    </div>
  );
}
