"use client";

import { useRef, useState } from "react";
import { Play, Volume2 } from "lucide-react";

export function TrailerPlayer({
  src,
  title,
  accent,
}: {
  src: string;
  title: string;
  accent: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  return (
    <div
      id="trailer"
      className="keep-dark group relative scroll-mt-24 overflow-hidden rounded-3xl border border-white/10 bg-black shadow-[0_40px_90px_-40px_rgba(0,0,0,0.9)]"
    >
      <video
        ref={videoRef}
        src={src}
        playsInline
        preload="metadata"
        controls={playing}
        className="aspect-video w-full bg-black object-cover"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />

      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          playing ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(90%_90%_at_50%_50%,transparent_20%,rgba(0,0,0,0.72)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
      </div>

      {!playing ? (
        <button
          type="button"
          onClick={() => {
            const video = videoRef.current;
            if (!video) return;
            void video.play().catch(() => undefined);
          }}
          className="absolute inset-0 z-10 grid place-items-center"
          aria-label={`Play ${title} trailer`}
        >
          <span
            className="grid h-20 w-20 place-items-center rounded-full border border-white/25 bg-black/40 backdrop-blur-md transition duration-300 group-hover:scale-110 group-hover:border-white/50 sm:h-24 sm:w-24"
            style={{ boxShadow: `0 0 60px -10px ${accent}aa` }}
          >
            <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-goldink sm:h-16 sm:w-16">
              <Play size={24} className="ml-1 fill-void" />
            </span>
          </span>
        </button>
      ) : null}

      <div className="pointer-events-none absolute left-4 top-4 z-20 flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 backdrop-blur-md sm:left-6 sm:top-6">
        <span className="h-1.5 w-1.5 animate-blink rounded-full bg-red-500" />
        <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/80">
          Official trailer · 3D
        </span>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-20 flex items-end justify-between gap-4 sm:bottom-6 sm:left-6 sm:right-6">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-gold">
            Now showing
          </p>
          <p className="mt-1 font-display text-xl font-extrabold leading-tight drop-shadow-lg sm:text-3xl">
            {title}
          </p>
        </div>
        <span className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-white/60 backdrop-blur-md sm:flex">
          <Volume2 size={11} /> Sound on
        </span>
      </div>
    </div>
  );
}
