"use client";

import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Armchair,
  Check,
  Clock3,
  Eye,
  Keyboard,
  Loader2,
  Lock,
  Monitor,
  Rows3,
  ShieldCheck,
  Sparkles,
  Ticket,
  Wand2,
  X,
} from "lucide-react";
import { useCurrentUser } from "@/components/auth/AuthProvider";
import { SeatMap2D } from "./SeatMap2D";
import { TheaterCanvas } from "./TheaterCanvas";
import type { SceneSeat, ViewPreset } from "./TheaterScene";
import { useRenderMode } from "./useRenderMode";
import type { Movie } from "@/lib/movies";
import { discountFor, findPromo, pointsFor } from "@/lib/promos";
import { maxRedeemablePoints } from "@/lib/rewards";
import type { ShowFormat } from "@/lib/types";
import { cn, inr, isValidEmail, isValidPhone } from "@/lib/utils";

const MAX_SEATS = 10;
const FEE_PER_SEAT = 30;

const VIEW_BUTTONS: { key: ViewPreset; label: string; icon: typeof Eye }[] = [
  { key: "audience", label: "Audience", icon: Eye },
  { key: "balcony", label: "Balcony", icon: Rows3 },
  { key: "screen", label: "Screen", icon: Monitor },
];

export interface BookingShowMeta {
  id: string;
  date: string;
  startLabel: string;
  format: ShowFormat;
  screen: string;
  venue?: string;
  surcharge: number;
}

export function BookingExperience({
  movie,
  show,
  dateLabel,
  seats,
}: {
  movie: Movie;
  show: BookingShowMeta;
  dateLabel: string;
  seats: SceneSeat[];
}) {
  const router = useRouter();
  const user = useCurrentUser();
  const { decision, fallbackTo2D } = useRenderMode();
  const mode = decision?.mode ?? null;
  const [seatData, setSeatData] = useState<SceneSeat[]>(seats);
  const [selected, setSelected] = useState<string[]>([]);
  const [view, setView] = useState<ViewPreset>("audience");
  const [seatListOpen, setSeatListOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState(() => ({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [holdExpiresAt, setHoldExpiresAt] = useState<number | null>(null);
  const [clock, setClock] = useState(0);
  const [promoInput, setPromoInput] = useState("");
  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [rewardsBalance, setRewardsBalance] = useState(0);
  const [redeemPoints, setRedeemPoints] = useState(0);

  const selectedRef = useRef(selected);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const selectedSeats = useMemo(
    () =>
      selected
        .map((id) => seatData.find((seat) => seat.id === id))
        .filter((seat): seat is SceneSeat => Boolean(seat)),
    [selected, seatData],
  );
  const seatTotal = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
  const fee = selectedSeats.length * FEE_PER_SEAT;
  const discount = discountFor(seatTotal, promoCode);
  const subtotal = Math.max(0, seatTotal + fee - discount);
  const maxRedeemable = maxRedeemablePoints(rewardsBalance, subtotal);
  const appliedPoints = Math.min(redeemPoints, maxRedeemable);
  const total = Math.max(0, subtotal - appliedPoints);
  const points = pointsFor(total);
  const available = seatData.filter((seat) => !seat.sold).length;
  const holdSeconds = holdExpiresAt
    ? Math.max(0, Math.ceil((holdExpiresAt - clock) / 1000))
    : null;

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (holdSeconds === null) return;
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [holdSeconds]);

  useEffect(() => {
    if (!seatListOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSeatListOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [seatListOpen]);

  /** Re-read availability from the server so another device cannot steal a seat. */
  const refreshAvailability = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/seats?showId=${encodeURIComponent(show.id)}`,
        { headers: { Accept: "application/json" } },
      );
      if (!response.ok) return;
      const data = (await response.json()) as {
        booked?: string[];
        held?: string[];
        sold?: string[];
      };
      const sold = new Set<string>(
        data.sold ?? [...(data.booked ?? []), ...(data.held ?? [])],
      );
      setSeatData((prev) =>
        prev.map((seat) => ({ ...seat, sold: sold.has(seat.id) })),
      );
      const dropped = selectedRef.current.filter((id) => sold.has(id));
      if (dropped.length) {
        setSelected((prev) => prev.filter((id) => !sold.has(id)));
        setHoldExpiresAt(null);
        setNotice(
          `Seat ${dropped.join(", ")} was just taken. Pick another spot.`,
        );
      }
    } catch {
      /* offline: keep the last known state */
    }
  }, [show.id]);

  /** Reserve the current selection for a few minutes while checkout runs. */
  const postHold = useCallback(
    async (ids: string[]) => {
      if (!ids.length) {
        await fetch(`/api/holds?showId=${encodeURIComponent(show.id)}`, {
          method: "DELETE",
        }).catch(() => undefined);
        setHoldExpiresAt(null);
        return;
      }
      try {
        const response = await fetch("/api/holds", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ showId: show.id, seatIds: ids }),
        });
        if (response.status === 409) {
          const data = (await response.json()) as { conflict?: string[] };
          const conflict = new Set(data.conflict ?? []);
          setSeatData((prev) =>
            prev.map((seat) =>
              conflict.has(seat.id) ? { ...seat, sold: true } : seat,
            ),
          );
          setSelected((prev) => prev.filter((id) => !conflict.has(id)));
          setHoldExpiresAt(null);
          setNotice("Some of those seats were just taken. Pick again.");
          return;
        }
        if (!response.ok) return;
        const data = (await response.json()) as {
          hold?: { expiresAt: string };
        };
        if (data.hold) {
          setHoldExpiresAt(Date.parse(data.hold.expiresAt));
          setClock(Date.now());
        }
      } catch {
        /* hold is best-effort; booking still re-checks on confirm */
      }
    },
    [show.id],
  );

  // Restore an in-progress selection after hydration; deferring avoids a
  // synchronous state update during the first effect pass.
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = sessionStorage.getItem(`cineverse-seats:${show.id}`);
        if (!raw) return;
        const saved = JSON.parse(raw) as unknown;
        if (!Array.isArray(saved)) return;
        const open = new Set(
          seatData.filter((seat) => !seat.sold).map((seat) => seat.id),
        );
        const valid = saved.filter(
          (id): id is string => typeof id === "string" && open.has(id),
        );
        if (valid.length) setSelected((prev) => (prev.length ? prev : valid));
      } catch {
        /* ignore malformed storage */
      }
    }, 0);
    return () => clearTimeout(timer);
    // Seat data is only the initial snapshot; later refreshes must not re-apply.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show.id]);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        `cineverse-seats:${show.id}`,
        JSON.stringify(selected),
      );
    } catch {
      /* storage disabled */
    }
  }, [selected, show.id]);

  // Reward-point balance used for optional redemption at checkout.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/rewards", {
          headers: { Accept: "application/json" },
        });
        if (!response.ok) return;
        const data = (await response.json()) as { balance?: number };
        if (!cancelled && typeof data.balance === "number") {
          setRewardsBalance(data.balance);
        }
      } catch {
        /* offline or signed out: no redemption */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced hold + periodic refresh keep availability and holds current.
  useEffect(() => {
    if (!selected.length) {
      // Deselecting everything should release the server-side hold promptly.
      void fetch(`/api/holds?showId=${encodeURIComponent(show.id)}`, {
        method: "DELETE",
      }).catch(() => undefined);
      return;
    }
    const timer = setTimeout(() => void postHold(selected), 400);
    return () => clearTimeout(timer);
  }, [selected, postHold, show.id]);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      void refreshAvailability();
      if (selectedRef.current.length) void postHold(selectedRef.current);
    };
    tick();
    const id = setInterval(tick, 20_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshAvailability, postHold]);

  // Free the hold the moment the user leaves checkout without paying.
  useEffect(
    () => () => {
      void fetch(`/api/holds?showId=${encodeURIComponent(show.id)}`, {
        method: "DELETE",
        keepalive: true,
      }).catch(() => undefined);
    },
    [show.id],
  );

  function toggleSeat(id: string) {
    const seat = seatData.find((item) => item.id === id);
    if (!seat || seat.sold) {
      setNotice("That seat is already taken.");
      return;
    }
    if (selected.includes(id)) {
      setSelected(selected.filter((seat) => seat !== id));
      return;
    }
    if (selected.length >= MAX_SEATS) {
      setNotice(`You can book up to ${MAX_SEATS} seats at a time.`);
      return;
    }
    setSelected([...selected, id]);
  }

  function autoPick() {
    const blocked = new Set(
      seatData.filter((seat) => seat.sold).map((seat) => seat.id),
    );
    const preferredRows = ["G", "F", "H", "E", "I", "D"];

    for (const row of preferredRows) {
      const rowSeats = seatData
        .filter((seat) => seat.row === row)
        .sort((a, b) => a.number - b.number);
      const windows: { score: number; ids: string[] }[] = [];
      for (let i = 0; i < rowSeats.length - 1; i++) {
        const pair = rowSeats.slice(i, i + 2);
        if (pair.some((seat) => blocked.has(seat.id))) continue;
        windows.push({
          score: Math.abs((pair[0].x + pair[1].x) / 2),
          ids: pair.map((seat) => seat.id),
        });
      }
      windows.sort((a, b) => a.score - b.score);
      if (windows[0]) {
        setSelected(windows[0].ids);
        setNotice("Picked the two best seats in the house.");
        return;
      }
    }
    setNotice("No adjacent pair available — tap seats manually.");
  }

  function applyPromo() {
    const promo = findPromo(promoInput);
    if (!promo) {
      setPromoCode(null);
      setPromoError("That promo code is not valid.");
      return;
    }
    setPromoCode(promo.code);
    setPromoInput(promo.code);
    setPromoError(null);
    setNotice(`${promo.code} applied — ${promo.label}.`);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPayError(null);

    const nextErrors: Record<string, string> = {};
    if (form.name.trim().length < 2) nextErrors.name = "Enter your full name";
    if (!isValidEmail(form.email.trim())) nextErrors.email = "Enter a valid email";
    if (!isValidPhone(form.phone.trim()))
      nextErrors.phone = "Enter a valid 10-digit mobile number";
    if (!selected.length) nextErrors.seats = "Pick at least one seat";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setPaying(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          showId: show.id,
          seats: selected,
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          promo: promoCode ?? "",
          redeemPoints: appliedPoints,
        }),
      });
      const data = (await response.json()) as {
        id?: string;
        error?: string;
        conflict?: string[];
      };
      if (response.status === 409) {
        const conflict = new Set(data.conflict ?? []);
        if (conflict.size) {
          setSeatData((prev) =>
            prev.map((seat) =>
              conflict.has(seat.id) ? { ...seat, sold: true } : seat,
            ),
          );
          setSelected((prev) => prev.filter((id) => !conflict.has(id)));
        }
        setPayError(
          data.error ??
            "Those seats were just taken. Pick another spot and try again.",
        );
        setPaying(false);
        void refreshAvailability();
        return;
      }
      if (!response.ok || !data.id) {
        throw new Error(data.error ?? "Could not complete the booking.");
      }
      try {
        sessionStorage.removeItem(`cineverse-seats:${show.id}`);
      } catch {
        /* storage disabled */
      }
      setRedeemPoints(0);
      router.push(`/ticket/${data.id}`);
    } catch (error) {
      setPayError(
        error instanceof Error ? error.message : "Something went wrong.",
      );
      setPaying(false);
    }
  }

  return (
    <div className="relative">
      <div className="border-b border-white/[0.07] bg-ink/60">
        <div className="container-x flex flex-wrap items-center justify-between gap-3 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={`/movies/${movie.id}`}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/12 text-white/70 transition hover:border-white/30 hover:text-white"
              aria-label="Back to movie"
            >
              <ArrowLeft size={16} />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate font-display text-lg font-extrabold leading-tight">
                  {movie.title}
                </h1>
                <span className="hidden rounded border border-gold/25 bg-gold/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-gold sm:inline">
                  {show.format}
                </span>
              </div>
              <p className="truncate text-[10.5px] text-mist">
                {dateLabel} · {show.startLabel}
              </p>
              <p className="truncate text-[9.5px] text-white/35">
                {show.venue ?? "CINEVERSE Chennai"} · {show.screen}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-semibold text-white/40">
            <span className="inline-flex items-center gap-1.5">
              <Armchair size={12} className="text-gold" /> {available} seats
              available
            </span>
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <Ticket size={12} className="text-gold" /> Instant e-ticket
            </span>
          </div>
        </div>
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_430px]">
        <div className="keep-dark relative h-[56svh] min-h-[420px] overflow-hidden bg-[#05050a] sm:h-[60svh] lg:h-[calc(100svh-7.5rem)]">
          {mode === "3d" ? (
            <SceneErrorBoundary onError={() => fallbackTo2D()}>
              <TheaterCanvas
                seats={seatData}
                selected={selectedSet}
                onToggleSeat={toggleSeat}
                trailer={movie.trailer}
                title={movie.title}
                accent={movie.accent}
                accent2={movie.accent2}
                view={view}
                onSceneError={fallbackTo2D}
              />
            </SceneErrorBoundary>
          ) : mode === "2d" ? (
            <SeatMap2D
              seats={seatData}
              selected={selectedSet}
              onToggleSeat={toggleSeat}
              accent={movie.accent}
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-[#05050a]">
              <div className="text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-white/10 border-t-gold" />
                <p className="mt-3 text-[9px] font-bold uppercase tracking-[0.24em] text-white/40">
                  Checking device capability
                </p>
              </div>
            </div>
          )}

          {seatListOpen ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Keyboard accessible seat list"
              className="absolute inset-0 z-30 bg-[#05050a]"
            >
              <button
                type="button"
                onClick={() => setSeatListOpen(false)}
                className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-black/60 text-white/70 transition hover:border-gold/50 hover:text-gold"
                aria-label="Close seat list"
              >
                <X size={16} />
              </button>
              <SeatMap2D
                seats={seatData}
                selected={selectedSet}
                onToggleSeat={toggleSeat}
                accent={movie.accent}
              />
            </div>
          ) : null}

          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3 sm:p-4">
            <div
              className="flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 backdrop-blur-md"
              title={decision?.reason}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  mode === "3d"
                    ? "animate-blink bg-emerald-400"
                    : mode === "2d"
                      ? "bg-gold"
                      : "animate-pulse bg-white/40",
                )}
              />
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/75">
                {mode === "3d"
                  ? "Live 3D hall"
                  : mode === "2d"
                    ? "2D seat map"
                    : "Checking device"}
              </span>
            </div>

            {mode ? (
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSeatListOpen(true)}
                  aria-label="Open keyboard accessible seat list"
                  className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-white/60 backdrop-blur-md transition hover:border-gold/40 hover:text-gold"
                >
                  <Keyboard size={11} />
                  <span className="hidden sm:inline">Seat list</span>
                </button>
                {mode === "3d" ? (
                  <div className="flex items-center gap-0.5 rounded-full border border-white/15 bg-black/50 p-1 backdrop-blur-md">
                    {VIEW_BUTTONS.map(({ key, label, icon: Icon }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setView(key)}
                        className={cn(
                          "flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] transition",
                          view === key
                            ? "bg-gold text-goldink"
                            : "text-white/60 hover:text-white",
                        )}
                      >
                        <Icon size={11} />
                        <span className="hidden sm:inline">{label}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {mode === "3d" ? (
            <div className="pointer-events-none absolute inset-x-0 top-[52px] z-10 flex justify-center">
              <div className="text-center">
                <p className="text-[8px] font-bold uppercase tracking-[0.45em] text-white/35">
                  Now screening
                </p>
                <p className="mt-0.5 font-display text-sm font-bold text-white/70">
                  {movie.title}
                </p>
              </div>
            </div>
          ) : null}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-3 pt-16 sm:p-4 sm:pt-20">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <LegendDot color="#6b7590" label="Available" />
                <LegendDot color="#ffc24b" label="Selected" />
                <LegendDot color="#1b1b26" label="Sold" />
              </div>
              <p className="text-[9px] text-white/35">
                {mode === "3d"
                  ? "Drag to orbit / Scroll to zoom / Tap a seat"
                  : "Tap a seat to select"}
              </p>
            </div>
          </div>

          {notice ? (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute left-1/2 top-1/2 z-20 w-[min(320px,86%)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/15 bg-black/75 px-4 py-3 text-center text-[11px] font-semibold text-white shadow-2xl backdrop-blur-xl"
            >
              {notice}
            </div>
          ) : null}
        </div>

        <aside className="border-t border-white/[0.07] bg-ink/80 lg:border-l lg:border-t-0 lg:h-[calc(100svh-7.5rem)] lg:overflow-y-auto">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold">
                  Your seats
                </p>
                <h2 className="mt-1 font-display text-xl font-extrabold">
                  {mode === "3d" ? "Pick your view" : "Pick your seats"}
                </h2>
              </div>
              <span className="rounded-full border border-white/12 px-2.5 py-1 text-[10px] font-bold text-mist">
                {selected.length}/{MAX_SEATS}
              </span>
            </div>

            {selected.length && holdSeconds !== null ? (
              <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-300/80">
                <Clock3 size={11} />
                {holdSeconds > 0
                  ? `Seats held for ${Math.floor(holdSeconds / 60)}:${String(
                      holdSeconds % 60,
                    ).padStart(2, "0")}`
                  : "Hold expired — re-checking availability"}
              </p>
            ) : null}

            {selectedSeats.length ? (
              <div className="flex flex-wrap gap-1.5">
                {selectedSeats.map((seat) => (
                  <button
                    key={seat.id}
                    type="button"
                    onClick={() => toggleSeat(seat.id)}
                    className="group inline-flex items-center gap-1.5 rounded-lg border border-gold/30 bg-gold/10 px-2.5 py-1.5 text-[11px] font-bold text-gold transition hover:border-gold/60"
                  >
                    {seat.id}
                    <span className="text-[9px] font-medium text-gold/60">
                      {seat.tier} · {inr(seat.price)}
                    </span>
                    <X
                      size={11}
                      className="text-gold/60 transition group-hover:text-gold"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/12 bg-white/[0.02] p-3.5 text-center">
                <p className="text-[11px] text-mist">
                  {mode === "3d"
                    ? "Tap seats in the 3D hall to pick your spot."
                    : "Tap seats on the map to pick your spot."}
                </p>
                {errors.seats ? (
                  <p className="mt-1 text-[10px] font-semibold text-ember">
                    {errors.seats}
                  </p>
                ) : null}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={autoPick}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 text-[10px] font-bold text-white/70 transition hover:border-gold/40 hover:text-gold"
              >
                <Wand2 size={11} /> Pick best 2
              </button>
              {selected.length ? (
                <button
                  type="button"
                  onClick={() => setSelected([])}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/12 px-3 py-1.5 text-[10px] font-semibold text-white/40 transition hover:text-white"
                >
                  Clear
                </button>
              ) : null}
              <span className="ml-auto inline-flex items-center gap-1 text-[9px] text-white/30">
                <Sparkles size={10} className="text-gold/60" />
                {show.format} · Row prices from {inr(190 + show.surcharge)}
              </span>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/20 p-3.5">
              <div className="mb-2.5 flex gap-1.5">
                <input
                  value={promoInput}
                  onChange={(event) => {
                    setPromoInput(event.target.value.toUpperCase());
                    setPromoError(null);
                  }}
                  placeholder="Promo code"
                  aria-label="Promo code"
                  autoComplete="off"
                  className="input h-8 min-w-0 flex-1 px-2.5 py-1 font-mono text-[10px] tracking-[0.08em]"
                />
                <button
                  type="button"
                  onClick={applyPromo}
                  disabled={!promoInput.trim()}
                  className="shrink-0 rounded-lg border border-gold/30 bg-gold/10 px-2.5 py-1 text-[10px] font-bold text-gold transition hover:bg-gold/20 disabled:opacity-40"
                >
                  Apply
                </button>
              </div>
              {promoError ? (
                <p className="mb-2 text-[9px] font-semibold text-ember">
                  {promoError}
                </p>
              ) : promoCode ? (
                <p className="mb-2 flex items-center gap-1 text-[9px] font-semibold text-emerald-300">
                  <Check size={10} /> {promoCode} applied
                  <button
                    type="button"
                    onClick={() => {
                      setPromoCode(null);
                      setPromoInput("");
                    }}
                    className="ml-1 text-white/40 underline hover:text-white"
                  >
                    remove
                  </button>
                </p>
              ) : (
                <p className="mb-2 text-[9px] text-white/25">
                  Try CINEVERSE10 or FIRSTSHOW.
                </p>
              )}
              <Row label={`Seats (${selected.length})`} value={inr(seatTotal)} />
              <Row
                label={`Convenience fee (${inr(FEE_PER_SEAT)} × ${selected.length})`}
                value={inr(fee)}
                muted
              />
              {discount > 0 ? (
                <Row
                  label={`Promo ${promoCode}`}
                  value={`− ${inr(discount)}`}
                  muted
                />
              ) : null}
              {rewardsBalance > 0 || appliedPoints > 0 ? (
                <div className="my-2 rounded-xl border border-gold/20 bg-gold/[0.04] p-2.5">
                  <p className="text-[10px] font-semibold text-gold">
                    {rewardsBalance} reward point{rewardsBalance === 1 ? "" : "s"} · worth{" "}
                    {inr(rewardsBalance)}
                  </p>
                  {maxRedeemable > 0 ? (
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={maxRedeemable}
                        step={1}
                        value={appliedPoints}
                        onChange={(event) => {
                          const next = Math.max(
                            0,
                            Math.min(
                              maxRedeemable,
                              Math.floor(Number(event.target.value) || 0),
                            ),
                          );
                          setRedeemPoints(next);
                        }}
                        aria-label="Reward points to redeem"
                        className="input h-8 w-20 px-2 py-1 text-[11px]"
                      />
                      <span className="text-[9px] text-white/40">
                        − {inr(appliedPoints)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRedeemPoints(maxRedeemable)}
                        className="ml-auto rounded-lg border border-gold/30 px-2 py-1 text-[9px] font-bold text-gold transition hover:bg-gold/10"
                      >
                        Use max
                      </button>
                    </div>
                  ) : (
                    <p className="mt-1 text-[9px] text-white/40">
                      10+ points can be redeemed on a booking.
                    </p>
                  )}
                </div>
              ) : null}
              {appliedPoints > 0 ? (
                <Row
                  label={`Reward points (${appliedPoints})`}
                  value={`− ${inr(appliedPoints)}`}
                  muted
                />
              ) : null}
              <div className="my-2.5 border-t border-dashed border-white/10" />
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold">Total payable</span>
                <span className="font-display text-xl font-extrabold text-gold">
                  {inr(total)}
                </span>
              </div>
              <p className="mt-1 text-right text-[9px] text-white/30">
                Earns {points} reward point{points === 1 ? "" : "s"}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="label" htmlFor="name">
                  Full name
                </label>
                <input
                  id="name"
                  className="input"
                  placeholder="e.g. Aravind Kumar"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  autoComplete="name"
                />
                {errors.name ? (
                  <p className="mt-1 text-[10px] font-semibold text-ember">
                    {errors.name}
                  </p>
                ) : null}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div>
                  <label className="label" htmlFor="email">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    className="input"
                    placeholder="you@email.com"
                    value={form.email}
                    onChange={(event) =>
                      setForm({ ...form, email: event.target.value })
                    }
                    autoComplete="email"
                  />
                  {errors.email ? (
                    <p className="mt-1 text-[10px] font-semibold text-ember">
                      {errors.email}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label className="label" htmlFor="phone">
                    Mobile
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    className="input"
                    placeholder="98765 43210"
                    value={form.phone}
                    onChange={(event) =>
                      setForm({ ...form, phone: event.target.value })
                    }
                    autoComplete="tel"
                  />
                  {errors.phone ? (
                    <p className="mt-1 text-[10px] font-semibold text-ember">
                      {errors.phone}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {payError ? (
              <p className="rounded-xl border border-ember/30 bg-ember/10 px-3 py-2 text-[11px] font-semibold text-ember">
                {payError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={paying || !selected.length}
              className="btn-primary w-full py-3.5"
            >
              {paying ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Confirming…
                </>
              ) : (
                <>
                  <Lock size={14} /> Pay {inr(total)} · Confirm
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-3 text-[9px] text-white/30">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck size={11} /> Secure demo checkout
              </span>
              <span className="h-1 w-1 rounded-full bg-white/20" />
              <span>No card needed</span>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">
                <Check size={11} className="text-emerald-400" /> Before you pay
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-white/35">
                This is a demo. The payment is simulated and the QR ticket is
                generated instantly. Your seats are held while you check out and
                re-checked server-side before the booking is confirmed.
              </p>
            </div>
          </form>
        </aside>
      </div>
    </div>
  );
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[9px] font-semibold text-white/50">
      <span
        className="h-2 w-3 rounded-[2px] border border-white/10"
        style={{ background: color }}
      />
      {label}
    </span>
  );
}

function Row({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span
        className={cn(
          "text-[11px]",
          muted ? "text-white/35" : "text-white/60",
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "text-[11px] font-semibold",
          muted ? "text-white/45" : "text-white/80",
        )}
      >
        {value}
      </span>
    </div>
  );
}
