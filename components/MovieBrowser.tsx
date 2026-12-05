"use client";

import { useMemo, useState } from "react";
import { Filter, Search, SlidersHorizontal, X } from "lucide-react";
import { MovieCard } from "./MovieCard";
import type { Movie } from "@/lib/movies";
import type { ShowFormat } from "@/lib/types";

type Sort = "featured" | "rating" | "title" | "duration";

const SORTS: { key: Sort; label: string }[] = [
  { key: "featured", label: "Featured" },
  { key: "rating", label: "Top rated" },
  { key: "title", label: "A–Z" },
  { key: "duration", label: "Shortest" },
];

export function MovieBrowser({ movies }: { movies: Movie[] }) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("all");
  const [language, setLanguage] = useState("all");
  const [format, setFormat] = useState("all");
  const [sort, setSort] = useState<Sort>("featured");

  const genres = useMemo(
    () =>
      Array.from(new Set(movies.flatMap((movie) => movie.genres))).sort(
        (a, b) => a.localeCompare(b),
      ),
    [movies],
  );
  const languages = useMemo(
    () =>
      Array.from(new Set(movies.flatMap((movie) => movie.languages))).sort(
        (a, b) => a.localeCompare(b),
      ),
    [movies],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = movies.filter((movie) => {
      if (genre !== "all" && !movie.genres.includes(genre)) return false;
      if (language !== "all" && !movie.languages.includes(language)) return false;
      if (format !== "all" && !movie.formats.includes(format as ShowFormat))
        return false;
      if (!needle) return true;
      const haystack = [
        movie.title,
        movie.tagline,
        movie.director,
        ...movie.genres,
        ...movie.languages,
        ...movie.cast,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });

    const sorted = [...filtered];
    if (sort === "rating") sorted.sort((a, b) => b.rating - a.rating);
    if (sort === "title") sorted.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "duration") sorted.sort((a, b) => a.duration - b.duration);
    if (sort === "featured") {
      sorted.sort((a, b) => {
        const score = (movie: Movie) => (movie.featured ? 2 : movie.badge ? 1 : 0);
        return score(b) - score(a) || b.rating - a.rating;
      });
    }
    return sorted;
  }, [movies, query, genre, language, format, sort]);

  const activeFilters =
    (query.trim() ? 1 : 0) +
    (genre !== "all" ? 1 : 0) +
    (language !== "all" ? 1 : 0) +
    (format !== "all" ? 1 : 0);

  function reset() {
    setQuery("");
    setGenre("all");
    setLanguage("all");
    setFormat("all");
    setSort("featured");
  }

  return (
    <div className="mt-7">
      <div className="rounded-2xl border border-white/10 bg-panel/50 p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search movies, cast, genres…"
              aria-label="Search movies"
              className="input pl-9 pr-9"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-white/35 hover:bg-white/10 hover:text-white"
                aria-label="Clear search"
              >
                <X size={12} />
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-auto">
            <Select
              label="Genre"
              value={genre}
              onChange={setGenre}
              options={[
                { value: "all", label: "All genres" },
                ...genres.map((item) => ({ value: item, label: item })),
              ]}
            />
            <Select
              label="Language"
              value={language}
              onChange={setLanguage}
              options={[
                { value: "all", label: "All languages" },
                ...languages.map((item) => ({ value: item, label: item })),
              ]}
            />
            <Select
              label="Format"
              value={format}
              onChange={setFormat}
              options={[
                { value: "all", label: "Any format" },
                { value: "2D", label: "2D" },
                { value: "3D", label: "3D" },
                { value: "IMAX 3D", label: "IMAX 3D" },
              ]}
            />
            <Select
              label="Sort"
              value={sort}
              onChange={(value) => setSort(value as Sort)}
              options={SORTS.map((item) => ({
                value: item.key,
                label: item.label,
              }))}
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-[10px] text-white/40">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal size={11} className="text-gold" />
            {visible.length} of {movies.length} films
            {activeFilters ? ` · ${activeFilters} filter${activeFilters > 1 ? "s" : ""} active` : ""}
          </span>
          {activeFilters || sort !== "featured" ? (
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 font-bold text-gold hover:underline"
            >
              <X size={10} /> Reset
            </button>
          ) : null}
        </div>
      </div>

      {visible.length ? (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
          {visible.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-white/12 bg-white/[0.02] px-6 py-14 text-center">
          <Filter size={20} className="mx-auto text-gold/60" />
          <p className="mt-3 text-sm font-bold text-white/70">No films match</p>
          <p className="mt-1 text-[11px] text-mist">
            Try a different genre, language or search term.
          </p>
          <button
            type="button"
            onClick={reset}
            className="btn-ghost mt-4 px-4 py-2 text-[11px]"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full appearance-none rounded-xl border border-white/10 bg-[#0d0d16] px-3 pr-7 text-[11px] font-semibold text-white/75 outline-none transition hover:border-white/25 focus:border-gold/50"
        aria-label={label}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[8px] text-white/35">
        ▼
      </span>
    </label>
  );
}
