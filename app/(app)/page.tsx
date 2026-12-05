import Link from "next/link";
import {
  ArrowRight,
  Check,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
} from "lucide-react";
import { HeroCarousel, type HeroSlide } from "@/components/HeroCarousel";
import { MovieBrowser } from "@/components/MovieBrowser";
import { ComingSoonCard } from "@/components/ComingSoonCard";
import { TheaterPreview } from "@/components/TheaterPreview";
import { getCurrentUser } from "@/lib/auth";
import { COMING_SOON, MOVIES } from "@/lib/movies";
import { dateOption, firstShowForMovie, upcomingDates } from "@/lib/shows";

export const dynamic = "force-dynamic";

const MARQUEE = [
  "RealD 3D",
  "IMAX Laser",
  "Dolby Atmos",
  "4K Projection",
  "Recliner Seats",
  "Instant E-Tickets",
];

export default async function HomePage() {
  const user = await getCurrentUser();
  const featured = MOVIES.find((movie) => movie.featured) ?? MOVIES[0];
  const featuredShow = firstShowForMovie(featured.id);
  const today = dateOption(upcomingDates()[0]);
  const bookHref = featuredShow
    ? `/book/${featuredShow.id}`
    : `/movies/${featured.id}`;

  const slides: HeroSlide[] = MOVIES.map((movie) => {
    const show = firstShowForMovie(movie.id);
    return {
      movie,
      bookHref: show ? `/book/${show.id}` : `/movies/${movie.id}`,
      showLabel: show?.startLabel,
      showScreen: show?.screen,
    };
  });

  return (
    <div>
      {/* HERO — auto-loops through every now-showing movie */}
      <HeroCarousel slides={slides} today={today} />

      <div className="border-b border-white/[0.06] bg-white/[0.015]">
        <div className="flex overflow-hidden py-3">
          <div className="flex w-max animate-marquee">
            {[0, 1].map((duplicate) => (
              <div key={duplicate} className="flex shrink-0 items-center">
                {MARQUEE.map((item) => (
                  <span
                    key={`${duplicate}-${item}`}
                    className="flex items-center gap-6 px-6 text-[10px] font-bold uppercase tracking-[0.28em] text-white/35"
                  >
                    {item}
                    <span className="h-1 w-1 rounded-full bg-gold/70" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* NOW SHOWING */}
      <section className="container-x py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">In cinemas now</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Pick your next big screen
            </h2>
            <p className="mt-2 max-w-xl text-sm text-mist">
              {MOVIES.length} films. Three formats. One very comfortable recliner
              with your name on it.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="chip">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> 3D
              available
            </span>
            <span className="chip">
              <Star size={10} className="fill-gold text-gold" /> Demo rating 8.9
            </span>
          </div>
        </div>

        <MovieBrowser movies={MOVIES} />
      </section>

      {/* EXPERIENCE */}
      <section
        id="experience"
        className="relative overflow-hidden border-y border-white/[0.06] bg-black/25"
      >
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute left-1/4 top-0 h-[400px] w-[400px] rounded-full bg-gold/[0.07] blur-[120px]" />
          <div className="absolute bottom-0 right-0 h-[300px] w-[300px] rounded-full bg-ember/[0.08] blur-[110px]" />
        </div>

        <div className="container-x relative grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-2">
          <div>
            <p className="eyebrow">The 3D difference</p>
            <h2 className="mt-2 max-w-lg font-display text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
              Step inside the theatre{" "}
              <span className="text-gold">before</span> you book.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-mist">
              CINEVERSE is not a list of showtimes. Every booking opens a live 3D
              auditorium — the trailer plays on a curved screen, the lights are
              low, and the seat you tap is the seat you get.
            </p>

            <div className="mt-8 space-y-4">
              <Feature
                icon={<Sparkles size={16} />}
                title="Trailer on the big screen"
                text="The real trailer loops on the 3D screen while you choose. Muted in the hall, full sound on the movie page."
              />
              <Feature
                icon={<ScanLine size={16} />}
                title="Orbit the hall, tap a seat"
                text="Drag to look around, zoom into rows and pick from Silver, Gold or Recliner. Sold seats are already taken."
              />
              <Feature
                icon={<Ticket size={16} />}
                title="Instant QR e-ticket"
                text="Confirm in seconds. A scannable ticket lands in My Bookings, ready to show at the gate."
              />
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 text-[11px] font-semibold text-white/40">
              <span className="inline-flex items-center gap-1.5">
                <Check size={13} className="text-emerald-400" /> Fees shown upfront
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-emerald-400" /> Secure
                demo checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Ticket size={13} className="text-emerald-400" /> Free
                cancellation before showtime
              </span>
            </div>
          </div>

          <TheaterPreview />
        </div>
      </section>

      {/* COMING SOON */}
      <section className="container-x py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Coming soon</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Loading on the horizon
            </h2>
          </div>
          <p className="max-w-xs text-sm text-mist">
            Set a reminder. We will keep the corner recliner warm.
          </p>
        </div>

        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {COMING_SOON.map((movie) => (
            <ComingSoonCard
              key={movie.id}
              movie={movie}
              defaultEmail={user?.email ?? ""}
            />
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-x">
        <div className="keep-dark relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#171019] via-[#0c0c15] to-[#0a0a12] px-6 py-12 sm:px-12 sm:py-16">
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full blur-[100px]"
            style={{ background: `${featured.accent}55` }}
            aria-hidden
          />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-30" aria-hidden>
            <div className="absolute right-10 top-1/2 h-56 w-56 -translate-y-1/2 rotate-12 rounded-full border border-gold/30" />
            <div className="absolute right-20 top-1/2 h-40 w-40 -translate-y-1/2 rotate-12 rounded-full border border-gold/20" />
          </div>
          <div className="relative max-w-xl">
            <p className="eyebrow">Tonight at CINEVERSE</p>
            <h2 className="mt-3 font-display text-4xl font-black leading-[0.95] tracking-tight sm:text-5xl">
              Your seat is waiting.
            </h2>
            <p className="mt-3 max-w-md text-sm text-mist">
              {featured.title} is playing in {featured.formats.join(" and ")}{" "}
              tonight. Pick a row, grab a popcorn, disappear into the screen.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={bookHref} className="btn-primary">
                Book {featured.title} <ArrowRight size={16} />
              </Link>
              <Link href="/#experience" className="btn-ghost">
                Explore the 3D hall
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function Feature({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="flex gap-3.5">
      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-gold/20 bg-gold/10 text-gold">
        {icon}
      </span>
      <div>
        <h3 className="text-sm font-bold text-white">{title}</h3>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-mist">{text}</p>
      </div>
    </div>
  );
}
