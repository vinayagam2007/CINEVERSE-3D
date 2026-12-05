"use client";

import { useMemo } from "react";
import { AISLE_AFTER, SEAT_ROWS, TIER_COLOR } from "@/lib/seatmap";
import { inr } from "@/lib/utils";
import type { SeatTier } from "@/lib/types";
import type { SceneSeat } from "./TheaterScene";

const SEAT_SIZE = "clamp(12px, 3.5vw, 22px)";

const TIER_LABEL: Record<SeatTier, string> = {
  Silver: "Silver",
  Gold: "Gold",
  Recliner: "Recliner",
};

export function SeatMap2D({
  seats,
  selected,
  onToggleSeat,
  accent,
}: {
  seats: SceneSeat[];
  selected: Set<string>;
  onToggleSeat: (id: string) => void;
  accent: string;
}) {
  const rows = useMemo(
    () =>
      SEAT_ROWS.map(({ row, tier }) => ({
        row,
        tier,
        seats: seats
          .filter((seat) => seat.row === row)
          .sort((a, b) => a.number - b.number),
      })),
    [seats],
  );

  return (
    <div className="keep-dark h-full w-full overflow-auto bg-[#05050a] px-2 pb-24 pt-16 sm:px-6 sm:pt-20">
      <div className="mx-auto flex min-h-full w-full max-w-[720px] flex-col justify-center">
        <div className="relative mx-auto mb-6 w-[92%] max-w-[520px]">
          <div
            className="h-2.5 rounded-[100%] bg-gradient-to-r from-transparent via-white/40 to-transparent"
            style={{ boxShadow: `0 14px 55px ${accent}88` }}
          />
          <p className="mt-2.5 text-center text-[9px] font-bold uppercase tracking-[0.5em] text-white/45">
            Screen
          </p>
        </div>

        <div className="space-y-1.5 sm:space-y-2">
          {rows.map(({ row, seats: rowSeats }) => (
            <div key={row} className="flex items-center gap-1 sm:gap-2">
              <span className="w-3 shrink-0 text-center text-[9px] font-bold text-white/30">
                {row}
              </span>
              <div className="flex flex-1 items-center justify-center gap-[clamp(2px,0.55vw,4px)]">
                {rowSeats.map((seat) => {
                  const isSelected = selected.has(seat.id);
                  const fill = seat.sold
                    ? "#14141d"
                    : isSelected
                      ? "#ffc24b"
                      : TIER_COLOR[seat.tier];

                  return (
                    <button
                      key={seat.id}
                      type="button"
                      disabled={seat.sold}
                      aria-label={`Seat ${seat.id}, ${seat.tier}, ${inr(seat.price)}${seat.sold ? ", sold" : ""}`}
                      aria-pressed={isSelected}
                      title={
                        seat.sold
                          ? `${seat.id} · Sold`
                          : `${seat.id} · ${seat.tier} · ${inr(seat.price)}`
                      }
                      onClick={() => onToggleSeat(seat.id)}
                      className="relative shrink-0 transition duration-150 active:scale-95 disabled:cursor-not-allowed"
                      style={{
                        width: SEAT_SIZE,
                        height: SEAT_SIZE,
                        borderRadius: "5px 5px 2px 2px",
                        background: fill,
                        border: `1px solid ${
                          isSelected
                            ? "rgba(255,226,150,0.9)"
                            : "rgba(255,255,255,0.1)"
                        }`,
                        boxShadow: isSelected
                          ? "0 0 0 1.5px rgba(255,194,75,0.8), 0 0 12px rgba(255,194,75,0.55)"
                          : "inset 0 1px 0 rgba(255,255,255,0.09)",
                        opacity: seat.sold ? 0.55 : 1,
                        marginLeft: AISLE_AFTER.includes(seat.number)
                          ? "clamp(4px, 1.4vw, 12px)"
                          : undefined,
                      }}
                    />
                  );
                })}
              </div>
              <span className="w-3 shrink-0 text-center text-[9px] font-bold text-white/30">
                {row}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[9px] font-semibold text-white/45">
          {(["Silver", "Gold", "Recliner"] as SeatTier[]).map((tier) => (
            <span key={tier} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-3.5 rounded-[2px] border border-white/10"
                style={{ background: TIER_COLOR[tier] }}
              />
              {TIER_LABEL[tier]}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-3.5 rounded-[2px] border border-gold/70 bg-gold" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-3.5 rounded-[2px] border border-white/10 bg-[#14141d]" />
            Sold
          </span>
        </div>

        <p className="mt-3 text-center text-[9px] leading-relaxed text-white/25">
          2D seat map · automatically used on older phones and browsers without
          WebGL 2
        </p>
      </div>
    </div>
  );
}
