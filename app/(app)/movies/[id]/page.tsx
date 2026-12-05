import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Clapperboard,
  Globe2,
  MapPin,
  Play,
  Sparkles,
  Star,
  Ticket,
  Users,
} from "lucide-react";
import { getMovie } from "@/lib/movies";
import { firstShowForMovie, showsGroupedByDate } from "@/lib/shows";
import { VENUES, getVenue } from "@/lib/venues";
import { Poster } from "@/components/Poster";
import { TrailerPlayer } from "@/components/TrailerPlayer";
import {
  ShowtimePicker,
  type ShowtimeGroup,
} from "@/components/ShowtimePicker";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const movie = getMovie(id);
  return {
    title: movie ? `${movie.title} — tickets & trailer` : "Movie not found",
    description: movie?.synopsis,
  };
}

export default async function MoviePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ venue?: string }>;
}) {
  const { id } = await params;
  const { venue: venueParam } = await searchParams;
  const movie = getMovie(id);
  if (!movie) notFound();

  const venue = getVenue(venueParam);
  const firstShow = firstShowForMovie(movie.id, venue.id);
  const groups: ShowtimeGroup[] = showsGroupedByDate(
    movie.id,
    venue.id,
  ).map((group) => ({
    date: group.date,
    shows: group.shows.map((show) => ({
      id: show.id,
      startLabel: show.startLabel,
      format: show.format,
      screen: show.screen,
      surcharge: show.surcharge,
      heat: show.heat,
    })),
  }));

  return (
    <div>
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div
            className="absolute -right-32 -top-48 h-[560px] w-[560px] rounded-full opacity-25 blur-[130px]"
            style={{ background: movie.accent }}
          />
          <div
            className="absolute -left-32 top-1/4 h-[420px] w-[420px] rounded-full opacity-20 blur-[130px]"
            style={{ background: movie.accent2 }}
          />
          <span className="absolute -bottom-10 left-0 select-none font-display text-[17vw] font-black uppercase leading-none text-white/[0.025]">
            {movie.title.split(" ")[0]}
          </span>
        </div>

        <div className="container-x relative grid gap-8 py-10 sm:gap-10 lg:grid-cols-[280px_1fr] lg:py-14">
          <div className="mx-auto w-full max-w-[240px] lg:mx-0 lg:max-w-none">
            <div className="overflow-hidden rounded-3xl border border-white/15 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]">
              <Poster movie={movie} />
            </div>
            <div className="mt-3 flex items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-[0.2em] text-white/40 lg:justify-start">
              <Clapperboard size={12} className="text-gold" /> Cineverse Original
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              {movie.formats.map((format) => (
                <span
                  key={format}
                  className={`rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] ${
                    format === "2D"
                      ? "border-white/15 text-white/60"
                      : "border-gold/30 bg-gold/10 text-gold"
                  }`}
                >
                  {format}
                </span>
              ))}
              <span className="rounded-full border border-white/15 px-2.5 py-1 text-[9px] font-bold text-mist">
                {movie.certificate}
              </span>
              {movie.badge ? (
                <span className="rounded-full bg-ember/15 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-ember">
                  {movie.badge}
                </span>
              ) : null}
            </div>

            <h1 className="mt-4 font-display text-[clamp(2.4rem,5.4vw,4.5rem)] font-black leading-[0.9] tracking-[-0.045em]">
              {movie.title}
            </h1>
            <p className="mt-3 max-w-2xl font-display text-lg font-medium text-white/70 sm:text-xl">
              {movie.tagline}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] font-semibold text-white/55">
              <span className="inline-flex items-center gap-1.5 text-gold">
                <Star size={14} className="fill-gold" />
                {movie.rating > 0
                  ? `${movie.rating.toFixed(1)}/10`
                  : movie.comingSoon
                    ? "Coming soon"
                    : "New"}
              </span>
              <span className="h-1 w-1 rounded-full bg-white/25" />
              <span className="inline-flex items-center gap-1.5">
                <Clock3 size={13} /> {Math.floor(movie.duration / 60)}h{" "}
                {movie.duration % 60}m
              </span>
              <span className="h-1 w-1 rounded-full bg-white/25" />
              <span className="inline-flex items-center gap-1.5">
                <Globe2 size={13} /> {movie.languages.join(" · ")}
              </span>
              <span className="h-1 w-1 rounded-full bg-white/25" />
              <span>{movie.release}</span>
            </div>

            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-mist">
              {movie.synopsis}
            </p>

            <div className="mt-6 grid max-w-xl grid-cols-2 gap-3 text-[11px] sm:grid-cols-3">
              <Meta label="Director" value={movie.director || "Not listed"} />
              <Meta label="Genre" value={movie.genres[0]} />
              <Meta label="Format" value={movie.formats[0]} />
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {firstShow ? (
                <Link href={`/book/${firstShow.id}`} className="btn-primary">
                  Book tickets <ArrowRight size={16} />
                </Link>
              ) : (
                <span className="btn-primary cursor-default opacity-60">
                  <Sparkles size={15} /> Coming soon
                </span>
              )}
              <a href="#trailer" className="btn-ghost">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white/10">
                  <Play size={11} className="fill-white" />
                </span>
                Watch trailer
              </a>
              {firstShow ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/40">
                  <Ticket size={13} className="text-gold" />
                  From ₹{190 + firstShow.surcharge} · {firstShow.format}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="container-x grid gap-8 py-12 lg:grid-cols-[1.55fr_1fr] lg:py-16">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-extrabold tracking-tight">
              The trailer
            </h2>
            <span className="chip">
              <Play size={10} className="fill-gold text-gold" /> 2 min
            </span>
          </div>
          <TrailerPlayer
            src={movie.trailer}
            title={movie.title}
            accent={movie.accent}
          />
          <p className="mt-3 text-[11px] text-white/35">
            The same trailer loops on the curved 3D screen inside the booking
            hall · audio starts when you press play.
          </p>
        </div>

        <aside className="panel p-5 sm:p-6">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold">
            <Users size={16} className="text-gold" /> Cast &amp; crew
          </h3>
          <div className="mt-4 space-y-4">
            <div>
              <p className="label">Directed by</p>
              <p className="text-sm font-semibold">
                {movie.director || "Not listed in this demo"}
              </p>
            </div>
            <div>
              <p className="label">Starring</p>
              <div className="flex flex-wrap gap-1.5">
                {movie.cast.length ? (
                  movie.cast.map((person) => (
                    <span key={person} className="chip">
                      {person}
                    </span>
                  ))
                ) : (
                  <span className="chip text-white/40">Not listed in this demo</span>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <div>
                <p className="label">Languages</p>
                <p className="text-xs font-semibold text-white/80">
                  {movie.languages.join(", ")}
                </p>
              </div>
              <div>
                <p className="label">Certificate</p>
                <p className="text-xs font-semibold text-white/80">
                  {movie.certificate} · {movie.duration} min
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-gold/20 bg-gold/[0.06] p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
                <Sparkles size={11} /> 3D seat preview
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-mist">
                Open the booking hall to orbit the auditorium and pick your seat
                before paying.
              </p>
              {firstShow ? (
                <Link
                  href={`/book/${firstShow.id}`}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-gold hover:underline"
                >
                  Enter the 3D hall <ArrowRight size={11} />
                </Link>
              ) : null}
            </div>
          </div>
        </aside>
      </section>

      {!movie.comingSoon && groups.length > 0 ? (
        <section
          id="showtimes"
          className="border-y border-white/[0.06] bg-black/25 py-12 sm:py-16"
        >
          <div className="container-x">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Showtimes</p>
                <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Choose your show
                </h2>
                <p className="mt-2 text-sm text-mist">
                  All shows include the 3D seat map. Trailers play in the hall.
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-semibold text-white/40">
                <CalendarDays size={14} className="text-gold" />
                Next 14 days
                <span className="h-1 w-1 rounded-full bg-white/20" />
                {venue.short}
              </div>
            </div>

            <div className="mt-6 grid gap-2 sm:grid-cols-3">
              {VENUES.map((option) => {
                const active = option.id === venue.id;
                return (
                  <Link
                    key={option.id}
                    href={`/movies/${movie.id}?venue=${option.id}#showtimes`}
                    scroll={false}
                    aria-current={active ? "true" : undefined}
                    className={`flex items-start gap-2.5 rounded-2xl border p-3 transition ${
                      active
                        ? "border-gold/50 bg-gold/[0.08]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25"
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl border ${
                        active
                          ? "border-gold/40 bg-gold/15 text-gold"
                          : "border-white/10 bg-white/[0.03] text-white/40"
                      }`}
                    >
                      <MapPin size={14} />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-[11px] font-bold ${
                          active ? "text-gold" : "text-white/80"
                        }`}
                      >
                        {option.short}
                      </span>
                      <span className="mt-0.5 block truncate text-[9px] text-white/35">
                        {option.area}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-7">
              <ShowtimePicker
                groups={groups}
                venue={{ name: venue.name, screens: venue.screens }}
              />
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-[11px] text-white/40">
              <span className="inline-flex items-center gap-1.5">
                <Check size={12} className="text-emerald-400" /> Instant
                confirmation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check size={12} className="text-emerald-400" /> Free cancellation
                before showtime
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check size={12} className="text-emerald-400" /> QR ticket at the
                gate
              </span>
            </div>
          </div>
        </section>
      ) : (
        <section className="container-x py-12">
          <div className="rounded-3xl border border-gold/20 bg-gold/[0.06] p-8 text-center">
            <Sparkles className="mx-auto text-gold" size={22} />
            <h2 className="mt-3 font-display text-2xl font-extrabold">
              Coming {movie.comingSoonDate}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-mist">
              Tickets for {movie.title} are not open yet. The 3D hall is warming
              up the projector.
            </p>
            <Link href="/#coming-soon" className="btn-ghost mt-5">
              Explore now showing
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
      <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-white/35">
        {label}
      </p>
      <p className="mt-0.5 truncate text-[11px] font-semibold text-white/80">
        {value}
      </p>
    </div>
  );
}
