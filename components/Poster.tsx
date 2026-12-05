import type { Movie } from "@/lib/movies";
import { cn } from "@/lib/utils";

export function Poster({
  movie,
  className,
}: {
  movie: Movie;
  className?: string;
}) {
  const { accent, accent2, title, genres, posterVariant } = movie;
  const words = title.split(" ");
  const lastWord = words.length > 1 ? words.pop() : undefined;

  return (
    <div
      className={cn(
        "keep-dark relative isolate aspect-[2/3] w-full overflow-hidden bg-[#06060b]",
        className,
      )}
    >
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(130% 85% at 85% 0%, ${accent}66, transparent 58%), radial-gradient(90% 70% at 10% 100%, ${accent2}33, transparent 60%), linear-gradient(170deg, #101019 0%, #07070d 55%, #040408 100%)`,
        }}
      />

      <PosterArt variant={posterVariant} accent={accent} accent2={accent2} />

      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_50%,transparent_45%,rgba(0,0,0,0.55)_100%)]" />

      <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[7px] font-bold uppercase tracking-[0.3em] text-white/45 sm:text-[8px]"
            suppressHydrationWarning
          >
            Demo poster
          </span>
          <span
            className="rounded-full border px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-[0.16em] sm:text-[8px]"
            style={{ borderColor: `${accent}66`, color: accent }}
          >
            3D
          </span>
        </div>

        <div>
          <div
            className="mb-2.5 h-px w-9"
            style={{ background: accent }}
            aria-hidden
          />
          <h3 className="poster-title text-[clamp(1.15rem,3.2vw,2.1rem)] text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.75)]">
            {words.join(" ")}
            {lastWord ? (
              <>
                <br />
                <span style={{ color: accent2 }}>{lastWord}</span>
              </>
            ) : null}
          </h3>
          <p className="mt-2.5 text-[8px] font-semibold uppercase tracking-[0.22em] text-white/50 sm:text-[9px]">
            {genres.slice(0, 2).join(" · ")}
          </p>
        </div>
      </div>
    </div>
  );
}

function PosterArt({
  variant,
  accent,
  accent2,
}: {
  variant: number;
  accent: string;
  accent2: string;
}) {
  if (variant === 0) {
    return (
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div
          className="absolute -right-12 top-[18%] h-52 w-52 rounded-full border"
          style={{ borderColor: `${accent}55` }}
        />
        <div
          className="absolute -right-4 top-[26%] h-32 w-32 rounded-full opacity-80 blur-[2px]"
          style={{
            background: `radial-gradient(circle at 30% 30%, ${accent}, transparent 68%)`,
          }}
        />
        <div
          className="absolute left-[-15%] top-[42%] h-24 w-[140%] -rotate-[24deg] opacity-25 blur-xl"
          style={{
            background: `linear-gradient(90deg, transparent, ${accent2}, transparent)`,
          }}
        />
        <div
          className="absolute bottom-[18%] right-4 h-px w-24"
          style={{ background: `linear-gradient(90deg, transparent, ${accent})` }}
        />
      </div>
    );
  }

  if (variant === 1) {
    return (
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div
          className="absolute left-1/2 top-[24%] h-36 w-36 -translate-x-1/2 rounded-full blur-[1px]"
          style={{
            background: `radial-gradient(circle, ${accent} 0%, ${accent2}44 52%, transparent 70%)`,
          }}
        />
        <div
          className="absolute inset-x-0 top-[43%] h-40 opacity-40"
          style={{
            backgroundImage: `linear-gradient(${accent}44 1px, transparent 1px), linear-gradient(90deg, ${accent}44 1px, transparent 1px)`,
            backgroundSize: "20px 20px",
            transform: "perspective(140px) rotateX(58deg)",
            transformOrigin: "top",
            maskImage: "linear-gradient(to bottom, black, transparent)",
          }}
        />
        <div
          className="absolute left-1/2 top-[23%] h-36 w-px -translate-x-1/2 opacity-60"
          style={{ background: `linear-gradient(${accent}, transparent)` }}
        />
      </div>
    );
  }

  if (variant === 2) {
    return (
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2">
          <div
            className="h-56 w-56 rounded-full border"
            style={{ borderColor: `${accent}55` }}
          />
          <div
            className="absolute inset-8 rounded-full border"
            style={{ borderColor: `${accent2}44` }}
          />
          <div
            className="absolute inset-20 rounded-full blur-md"
            style={{
              background: `radial-gradient(circle at 35% 30%, ${accent}, ${accent2}55 60%, transparent 75%)`,
            }}
          />
        </div>
        <div
          className="absolute inset-x-0 top-[38%] h-px -rotate-[16deg] opacity-50"
          style={{ background: `linear-gradient(90deg, transparent, ${accent2}, transparent)` }}
        />
        <div
          className="absolute right-6 top-[62%] h-1 w-1 rounded-full"
          style={{ background: accent, boxShadow: `0 0 12px ${accent}` }}
        />
        <div
          className="absolute left-8 top-[20%] h-1.5 w-1.5 rounded-full"
          style={{ background: accent2, boxShadow: `0 0 14px ${accent2}` }}
        />
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <div
        className="absolute inset-y-0 left-2 flex w-9 flex-col justify-around border-x sm:left-3"
        style={{ borderColor: `${accent}33` }}
      >
        {Array.from({ length: 9 }).map((_, i) => (
          <span
            key={i}
            className="mx-auto block h-2.5 w-4 rounded-[2px]"
            style={{ background: `${accent}30` }}
          />
        ))}
      </div>
      <div
        className="absolute right-0 top-[16%] h-[64%] w-[48%] opacity-20"
        style={{
          background: `repeating-linear-gradient(90deg, ${accent2} 0 2px, transparent 2px 14px)`,
          maskImage: "linear-gradient(to bottom, transparent, black, transparent)",
        }}
      />
      <div
        className="absolute bottom-[16%] right-6 h-24 w-24 rotate-12 rounded-2xl border opacity-70"
        style={{ borderColor: `${accent}55` }}
      />
    </div>
  );
}
