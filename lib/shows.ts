import { MOVIES, getMovie, type Movie } from "./movies";
import type { ShowFormat } from "./types";
import { DEFAULT_VENUE_ID, VENUES, getVenue, type Venue } from "./venues";

export interface Show {
  id: string;
  movieId: string;
  movie: Movie;
  venueId: string;
  venue: Venue;
  date: string;
  time: string;
  startLabel: string;
  format: ShowFormat;
  screen: string;
  surcharge: number;
  heat: number;
}

export const TIME_SLOTS = [
  "10:30",
  "13:45",
  "17:15",
  "20:30",
  "22:45",
] as const;

export const FORMAT_SURCHARGE: Record<ShowFormat, number> = {
  "2D": 0,
  "3D": 60,
  "IMAX 3D": 140,
};

export const FORMAT_KEY: Record<ShowFormat, string> = {
  "2D": "2d",
  "3D": "3d",
  "IMAX 3D": "imax",
};

const KEY_FORMAT: Record<string, ShowFormat> = {
  "2d": "2D",
  "3d": "3D",
  imax: "IMAX 3D",
};

const SCREEN_BY_FORMAT: Record<ShowFormat, string> = {
  "2D": "Audi 03 · Dolby Atmos",
  "3D": "Audi 01 · RealD 3D",
  "IMAX 3D": "Audi 02 · IMAX Laser",
};

/** Two weeks of programming, including today. */
const DAY_COUNT = 14;

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  return new Date(`${iso}T12:00:00`);
}

export function upcomingDates(count = DAY_COUNT): string[] {
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(base);
    d.setDate(d.getDate() + i);
    return toISODate(d);
  });
}

/** Local start time of a show. */
export function showStart(show: Pick<Show, "date" | "time">): Date {
  return new Date(`${show.date}T${show.time}:00`);
}

export function isShowPast(show: Pick<Show, "date" | "time">): boolean {
  return showStart(show).getTime() <= Date.now();
}

export interface DateOption {
  iso: string;
  weekday: string;
  day: string;
  month: string;
  isToday: boolean;
  isTomorrow: boolean;
}

export function dateOption(iso: string): DateOption {
  const d = parseISODate(iso);
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  return {
    iso,
    weekday: d.toLocaleDateString("en-IN", { weekday: "short" }).toUpperCase(),
    day: String(d.getDate()).padStart(2, "0"),
    month: d.toLocaleDateString("en-IN", { month: "short" }).toUpperCase(),
    isToday: sameDay(d, today),
    isTomorrow: sameDay(d, tomorrow),
  };
}

export function timeLabel(time: string): string {
  const [hRaw, m] = time.split(":");
  const h = Number(hRaw);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m} ${suffix}`;
}

function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function heatFor(id: string): number {
  return 38 + (hashString(id) % 58);
}

function buildShow(
  movie: Movie,
  date: string,
  time: string,
  format: ShowFormat,
  venueId: string,
): Show {
  const key = FORMAT_KEY[format];
  const venue = getVenue(venueId);
  const id = `${movie.id}--${venue.id}--${date}--${time.replace(":", "")}--${key}`;
  return {
    id,
    movieId: movie.id,
    movie,
    venueId: venue.id,
    venue,
    date,
    time,
    startLabel: timeLabel(time),
    format,
    screen: SCREEN_BY_FORMAT[format],
    surcharge: FORMAT_SURCHARGE[format],
    heat: heatFor(id),
  };
}

export function showsForMovieOnDate(
  movieId: string,
  date: string,
  venueId: string = DEFAULT_VENUE_ID,
): Show[] {
  const movie = getMovie(movieId);
  if (!movie || movie.comingSoon) return [];
  const dayIndex = upcomingDates().indexOf(date);
  if (dayIndex === -1) return [];

  return TIME_SLOTS.map((time, slotIndex) => {
    const format =
      movie.formats[(dayIndex + slotIndex) % movie.formats.length];
    return buildShow(movie, date, time, format, venueId);
  }).filter((show) => !isShowPast(show));
}

export function showsForMovie(
  movieId: string,
  venueId: string = DEFAULT_VENUE_ID,
): Show[] {
  const movie = getMovie(movieId);
  if (!movie || movie.comingSoon) return [];
  return upcomingDates().flatMap((date) =>
    showsForMovieOnDate(movieId, date, venueId),
  );
}

export function showsGroupedByDate(
  movieId: string,
  venueId: string = DEFAULT_VENUE_ID,
): { date: DateOption; shows: Show[] }[] {
  return upcomingDates()
    .map((iso) => ({
      date: dateOption(iso),
      shows: showsForMovieOnDate(movieId, iso, venueId),
    }))
    .filter((group) => group.shows.length > 0);
}

/**
 * Accepts both current venue-aware IDs
 * (`movie--venue--date--time--format`) and legacy IDs without a venue, which
 * default to the first house so old links keep working.
 */
export function getShow(showId: string): Show | null {
  const parts = showId.split("--");
  let movieId: string;
  let venueId: string;
  let date: string;
  let timeRaw: string;
  let formatKey: string;

  if (parts.length === 5) {
    [movieId, venueId, date, timeRaw, formatKey] = parts;
  } else if (parts.length === 4) {
    [movieId, date, timeRaw, formatKey] = parts;
    venueId = DEFAULT_VENUE_ID;
  } else {
    return null;
  }

  const movie = getMovie(movieId);
  if (!movie || movie.comingSoon) return null;
  if (!upcomingDates().includes(date)) return null;
  if (!VENUES.some((venue) => venue.id === venueId)) return null;

  const format = KEY_FORMAT[formatKey];
  if (!format || !movie.formats.includes(format)) return null;

  const time = `${timeRaw.slice(0, 2)}:${timeRaw.slice(2)}`;
  if (!(TIME_SLOTS as readonly string[]).includes(time)) return null;

  const show = buildShow(movie, date, time, format, venueId);
  if (isShowPast(show)) return null;
  return show;
}

export function firstShowForMovie(
  movieId: string,
  venueId: string = DEFAULT_VENUE_ID,
): Show | null {
  return showsForMovie(movieId, venueId)[0] ?? null;
}

export function nextShowForMovieToday(movieId: string): Show | null {
  return showsForMovieOnDate(movieId, upcomingDates()[0])[0] ?? null;
}

export const NOW_SHOWING = MOVIES;
