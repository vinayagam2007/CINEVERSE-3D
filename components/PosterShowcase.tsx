"use client";

import { useState } from "react";
import { Armchair, Play, Star, Ticket } from "lucide-react";
import { Poster } from "./Poster";
import type { Movie } from "@/lib/movies";

export function PosterShowcase({ movie }: { movie: Movie }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  return (
    <div
      className="keep-dark relative mx-auto flex w-full max-w-[460px] items-center justify-center py-10"
      style={{ perspective: "1400px" }}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        setTilt({ x: py * -9, y: px * 13 });
      }}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
    >
      <div
        className="absolute h-[360px] w-[360px] rounded-full blur-[110px] animate-pulse-glow"
        style={{ background: movie.accent, opacity: 0.28 }}
        aria-hidden
      />
      <div
        className="absolute h-[300px] w-[300px] translate-x-16 translate-y-10 rounded-full blur-[100px]"
        style={{ background: movie.accent2, opacity: 0.18 }}
        aria-hidden
      />

      <div
        className="tilt-card relative transition-transform duration-200 ease-out"
        style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
      >
        <div style={{ transform: "translateZ(0px)" }}>
          <div className="relative w-[260px] overflow-hidden rounded-[26px] border border-white/15 shadow-[0_50px_110px_-30px_rgba(0,0,0,0.95)] sm:w-[310px]">
            <Poster movie={movie} />
            <div className="pointer-events-none absolute inset-0 rounded-[26px] ring-1 ring-inset ring-white/10" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/10 to-transparent" />
          </div>
        </div>

        <div
          className="absolute -left-10 bottom-6 animate-float sm:-left-20"
          style={{ transform: "translateZ(70px)" }}
        >
          <div className="w-[190px] rotate-[-7deg] overflow-hidden rounded-xl border border-white/15 bg-[#0d0d17]/95 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-dashed border-white/15 px-3 py-2">
              <span className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.2em] text-gold">
                <Ticket size={10} /> E-Ticket
              </span>
              <span className="text-[8px] font-bold text-white/40">CV3D</span>
            </div>
            <div className="px-3 py-2.5">
              <p className="font-display text-[13px] font-extrabold leading-tight">
                {movie.title}
              </p>
              <p className="mt-1 text-[8px] uppercase tracking-[0.16em] text-mist">
                Audi 02 · IMAX 3D
              </p>
              <div className="mt-2 flex items-center justify-between text-[8px] text-white/50">
                <span>ROW H · 07</span>
                <span>08:30 PM</span>
              </div>
              <div
                className="mt-2.5 h-5 w-full opacity-60"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 4px, #fff 4px 5px, transparent 5px 8px)",
                  backgroundSize: "auto 100%",
                  maskImage: "linear-gradient(90deg, black, black)",
                }}
              />
            </div>
          </div>
        </div>

        <div
          className="absolute -right-4 top-8 animate-float-slow sm:-right-10"
          style={{ transform: "translateZ(50px)" }}
        >
          <div className="grid h-[86px] w-[86px] place-items-center rounded-full border border-gold/30 bg-black/50 backdrop-blur-md">
            <div className="text-center">
              <div className="flex items-center justify-center gap-0.5 text-gold">
                <Star size={11} className="fill-gold" />
                <span className="font-display text-xl font-extrabold text-white">
                  {movie.rating.toFixed(1)}
                </span>
              </div>
              <span className="text-[7px] font-bold uppercase tracking-[0.2em] text-white/40">
                Audience
              </span>
            </div>
          </div>
        </div>

        <div
          className="absolute -right-7 bottom-24 hidden items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 backdrop-blur-md sm:flex"
          style={{ transform: "translateZ(40px)" }}
        >
          <Armchair size={12} className="text-gold" />
          <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/70">
            3D seat view
          </span>
          <Play size={9} className="fill-gold text-gold" />
        </div>
      </div>
    </div>
  );
}
