import Link from "next/link";
import { ArrowUpRight, Clock3, Star } from "lucide-react";
import { Poster } from "./Poster";
import type { Movie } from "@/lib/movies";

export function MovieCard({ movie }: { movie: Movie }) {
  return (
    <Link href={`/movies/${movie.id}`} className="group block">
      <article>
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-panel shadow-[0_20px_50px_-30px_rgba(0,0,0,0.9)] transition duration-500 group-hover:-translate-y-1.5 group-hover:border-white/25 group-hover:shadow-[0_36px_70px_-30px_rgba(0,0,0,0.95)]">
          <Poster movie={movie} />
          <div className="absolute right-2.5 top-2.5 z-20 flex items-center gap-1 rounded-full border border-white/10 bg-black/60 px-2 py-1 text-[10px] font-bold backdrop-blur-md">
            <Star size={10} className="fill-gold text-gold" />
            {movie.rating.toFixed(1)}
          </div>
          {movie.badge ? (
            <div className="absolute left-2.5 top-10 z-20 rounded-full bg-gold px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-[0.12em] text-goldink">
              {movie.badge}
            </div>
          ) : null}
          <div className="absolute inset-x-0 bottom-0 z-20 translate-y-3 p-2.5 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <span className="flex items-center justify-center gap-1.5 rounded-full bg-gold py-2 text-[11px] font-extrabold text-goldink">
              Book tickets <ArrowUpRight size={12} />
            </span>
          </div>
        </div>

        <div className="mt-3 px-0.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-[15px] font-bold leading-tight text-white transition group-hover:text-gold">
              {movie.title}
            </h3>
            <span className="mt-0.5 shrink-0 rounded border border-white/12 px-1.5 py-0.5 text-[8px] font-bold text-mist">
              {movie.certificate}
            </span>
          </div>
          <p className="mt-1 line-clamp-1 text-[11px] text-mist">
            {movie.genres.join(" · ")}
          </p>
          <div className="mt-1.5 flex items-center gap-2 text-[10px] text-white/45">
            <span className="inline-flex items-center gap-1">
              <Clock3 size={10} />
              {Math.floor(movie.duration / 60)}h {movie.duration % 60}m
            </span>
            <span className="h-0.5 w-0.5 rounded-full bg-white/30" />
            <span className="line-clamp-1">{movie.languages.slice(0, 2).join(", ")}</span>
          </div>
        </div>
      </article>
    </Link>
  );
}
