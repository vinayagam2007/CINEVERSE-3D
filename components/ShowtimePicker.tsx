"use client";

import { useState } from "react";
import Link from "next/link";
import { Armchair, ArrowRight, CalendarDays, Flame } from "lucide-react";
import type { DateOption } from "@/lib/shows";
import type { ShowFormat } from "@/lib/types";
import { inr } from "@/lib/utils";
import { TIER_PRICE } from "@/lib/seatmap";

export interface ShowtimeGroup {
  date: DateOption;
  shows: {
    id: string;
    startLabel: string;
    format: ShowFormat;
    screen: string;
    surcharge: number;
    heat: number;
  }[];
}

export function ShowtimePicker({
  groups,
  venue,
}: {
  groups: ShowtimeGroup[];
  venue?: { name: string; screens: string };
}) {
  const [active, setActive] = useState(groups[0]?.date.iso ?? "");
  const current = groups.find((group) => group.date.iso === active) ?? groups[0];

  if (!groups.length) return null;

  return (
    <div>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {groups.map((group) => {
          const selected = group.date.iso === current?.date.iso;
          return (
            <button
              key={group.date.iso}
              type="button"
              onClick={() => setActive(group.date.iso)}
              className={`flex min-w-[68px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2.5 transition ${
                selected
                  ? "border-gold bg-gold text-goldink shadow-[0_10px_30px_-10px_rgba(246,183,60,0.6)]"
                  : "border-white/10 bg-white/[0.03] text-white hover:border-white/25 hover:bg-white/[0.06]"
              }`}
            >
              <span
                className={`text-[9px] font-bold uppercase tracking-[0.16em] ${
                  selected ? "text-goldink/70" : "text-mist"
                }`}
              >
                {group.date.isToday
                  ? "Today"
                  : group.date.isTomorrow
                    ? "Tmrw"
                    : group.date.weekday}
              </span>
              <span className="mt-0.5 font-display text-lg font-extrabold leading-none">
                {group.date.day}
              </span>
              <span
                className={`mt-0.5 text-[8px] font-bold uppercase tracking-[0.16em] ${
                  selected ? "text-goldink/60" : "text-white/35"
                }`}
              >
                {group.date.month}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-2 text-[11px] font-semibold text-white/45">
        <CalendarDays size={13} className="text-gold" />
        {current
          ? `${current.shows.length} shows · ${current.date.isToday ? "Today" : current.date.weekday + " " + current.date.day + " " + current.date.month}`
          : "No shows"}
        <span className="h-1 w-1 rounded-full bg-white/20" />
        {venue ? `${venue.name} · ${venue.screens}` : "Audi 01–03 · CINEVERSE Chennai"}
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {current?.shows.map((show) => {
          const from = TIER_PRICE.Silver + show.surcharge;
          return (
            <Link
              key={show.id}
              href={`/book/${show.id}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-panel/60 p-3.5 transition hover:border-gold/40 hover:bg-white/[0.04]"
            >
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-lg font-extrabold leading-none">
                    {show.startLabel}
                  </span>
                  <span className="rounded border border-gold/25 bg-gold/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-gold">
                    {show.format}
                  </span>
                </div>
                <p className="mt-1.5 truncate text-[10px] text-mist">
                  {show.screen}
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-white/40">
                    <Armchair size={10} /> Recliners available
                  </span>
                  {show.heat > 88 ? (
                    <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-ember">
                      <Flame size={10} /> Almost full
                    </span>
                  ) : show.heat > 74 ? (
                    <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-ember">
                      <Flame size={10} /> Filling fast
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-emerald-400/70">
                      Seats available
                    </span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <div className="text-right">
                  <p className="text-[8px] uppercase tracking-[0.18em] text-white/35">
                    From
                  </p>
                  <p className="text-sm font-extrabold">{inr(from)}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] font-bold text-white transition group-hover:bg-gold group-hover:text-goldink">
                  Book <ArrowRight size={11} />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
