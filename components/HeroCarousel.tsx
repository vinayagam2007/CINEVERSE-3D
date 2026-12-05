"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Pause,
  Play,
  Sparkles,
  Star,
} from "lucide-react";
import { PosterShowcase } from "./PosterShowcase";
import type { Movie } from "@/lib/movies";
import { cn } from "@/lib/utils";

export interface HeroSlide {
  movie: Movie;
  bookHref: string;
  showLabel?: string;
  showScreen?: string;
}

const AUTOPLAY_MS = 6500;

export function HeroCarousel({
  slides,
  today,
}: {
  slides: HeroSlide[];
  today: { weekday: string; day: string; month: string };
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const total = slides.length;

  useEffect(() => {
    if (paused || reduced || total < 2) return;
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % total);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [index, paused, reduced, total]);

  if (!total) return null;

  const slide = slides[index] ?? slides[0];
  const { movie } = slide;
  const titleWords = movie.title.split(" ");
  const lastWord = titleWords.pop() ?? "";

  function goTo(next: number) {
    setIndex(((next % total) + total) % total);
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Now showing movies"
      className="relative overflow-hidden border-b border-white/[0.06]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div
          className="absolute -right-24 -top-40 h-[560px] w-[560px] rounded-full opacity-25 blur-[130px] transition-colors duration-700"
          style={{ background: movie.accent }}
        />
        <div
          className="absolute -left-40 top-1/3 h-[460px] w-[460px] rounded-full opacity-20 blur-[140px] transition-colors duration-700"
          style={{ background: movie.accent2 }}
        />
        <div className="absolute inset-0 dot-grid opacity-[0.18] mask-fade-bottom" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-void to-transparent" />
      </div>

      <div className="container-x relative grid items-center gap-10 py-14 lg:grid-cols-[1.06fr_0.94fr] lg:py-24">
        <div key={`copy-${movie.id}`} className="animate-rise">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
              <span className="h-1.5 w-1.5 animate-blink rounded-full bg-gold" />
              Now showing
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-white/40">
              {today.weekday} · {today.day} {today.month} · Chennai
            </span>
          </div>

          <h1
            className="mt-6 font-display text-[clamp(3.4rem,8vw,6.4rem)] font-black leading-[0.84] tracking-[-0.05em]"
            aria-label={movie.title}
          >
            <span className="block text-white">{titleWords.join(" ")}</span>
            <span
              className="block bg-clip-text text-transparent"
              style={{
                backgroundImage: `linear-gradient(100deg, ${movie.accent2}, #ffe3a1 45%, ${movie.accent})`,
              }}
            >
              {lastWord}
            </span>
          </h1>

          <p className="mt-5 max-w-xl font-display text-lg font-medium text-white/80 sm:text-xl">
            {movie.tagline}
          </p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-mist">
            {movie.synopsis}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] font-semibold text-white/60">
            <span className="inline-flex items-center gap-1.5 text-gold">
              <Star size={14} className="fill-gold" />
              {movie.rating.toFixed(1)}/10
            </span>
            <span className="h-1 w-1 rounded-full bg-white/25" />
            <span>{movie.certificate}</span>
            <span className="h-1 w-1 rounded-full bg-white/25" />
            <span className="inline-flex items-center gap-1.5">
              <Clock3 size={13} /> {Math.floor(movie.duration / 60)}h{" "}
              {movie.duration % 60}m
            </span>
            <span className="h-1 w-1 rounded-full bg-white/25" />
            <span>{movie.languages.slice(0, 3).join(" · ")}</span>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href={slide.bookHref} className="btn-primary">
              Book tickets <ArrowRight size={16} />
            </Link>
            <Link href={`/movies/${movie.id}#trailer`} className="btn-ghost">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white/10">
                <Play size={11} className="fill-white" />
              </span>
              Watch trailer
            </Link>
            <span className="hidden items-center gap-2 text-[11px] font-semibold text-white/40 sm:flex">
              <Sparkles size={13} className="text-gold" />
              {movie.formats.slice(0, 2).join(" · ")}
            </span>
          </div>

          {slide.showLabel ? (
            <Link
              href={slide.bookHref}
              className="mt-8 inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 pr-4 transition hover:border-white/25 hover:bg-white/[0.06]"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold/10 text-gold">
                <CalendarDays size={17} />
              </span>
              <span className="pr-2">
                <span className="block text-[9px] font-bold uppercase tracking-[0.2em] text-white/35">
                  Next show today
                </span>
                <span className="block text-[13px] font-bold">
                  {slide.showLabel}{" "}
                  <span className="font-medium text-mist">
                    · {slide.showScreen}
                  </span>
                </span>
              </span>
              <ArrowUpRight size={15} className="text-white/40" />
            </Link>
          ) : null}

          <div className="mt-8 flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              {slides.map((item, dot) => (
                <button
                  key={item.movie.id}
                  type="button"
                  onClick={() => goTo(dot)}
                  aria-label={`Show ${item.movie.title}`}
                  aria-current={dot === index}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300",
                    dot === index
                      ? "w-8 bg-gold"
                      : "w-2.5 bg-white/20 hover:bg-white/40",
                  )}
                />
              ))}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
              {String(index + 1).padStart(2, "0")} /{" "}
              {String(total).padStart(2, "0")}
            </span>
            <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.16em] text-white/25">
              {paused || reduced ? <Pause size={9} /> : <Play size={9} />}
              {paused || reduced ? "Paused" : "Auto"}
            </span>
            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => goTo(index - 1)}
                aria-label="Previous movie"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/12 text-white/60 transition hover:border-gold/50 hover:text-gold"
              >
                <ArrowLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => goTo(index + 1)}
                aria-label="Next movie"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/12 text-white/60 transition hover:border-gold/50 hover:text-gold"
              >
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>

        <div key={`poster-${movie.id}`} className="relative animate-rise">
          <PosterShowcase movie={movie} />
          <div className="pointer-events-none absolute bottom-2 left-1/2 hidden -translate-x-1/2 items-center gap-4 text-[9px] font-bold uppercase tracking-[0.22em] text-white/25 sm:flex">
            <span>Drag / tilt</span>
            <span className="h-1 w-1 rounded-full bg-white/20" />
            <span>Real 3D seat map</span>
          </div>
        </div>
      </div>
    </section>
  );
}
