"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Clapperboard,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  Play,
  ShieldCheck,
  Sparkles,
  Ticket,
  User,
  Zap,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn, isValidEmail, isValidPhone } from "@/lib/utils";

type Mode = "login" | "register";

const BULLETS = [
  "Trailers on a curved 3D theatre screen",
  "Pick your exact seat inside the hall",
  "Instant QR e-ticket at checkout",
];

const SEAT_ROWS = [12, 14, 16, 18, 20, 18, 16, 14, 12];

export function AuthExperience({
  mode,
  next,
}: {
  mode: Mode;
  next: string;
}) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"form" | "demo" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const query = next ? `?next=${encodeURIComponent(next)}` : "";
  const switchHref = `${isRegister ? "/login" : "/register"}${query}`;

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    if (error) setError(null);
  }

  function validate(): string | null {
    if (isRegister && form.name.trim().length < 2) {
      return "Enter your full name.";
    }
    if (!isValidEmail(form.email.trim())) {
      return "Enter a valid email address.";
    }
    if (isRegister && !isValidPhone(form.phone.trim())) {
      return "Enter a valid 10-digit mobile number.";
    }
    if (form.password.length < 8) {
      return "Password must be at least 8 characters.";
    }
    if (isRegister && form.password !== form.confirm) {
      return "Passwords do not match.";
    }
    return null;
  }

  async function finish(response: Response) {
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      throw new Error(data.error ?? "Something went wrong. Try again.");
    }
    router.replace(next || "/");
    router.refresh();
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    setBusy("form");
    setError(null);
    try {
      const response = await fetch(
        isRegister ? "/api/auth/register" : "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isRegister
              ? {
                  name: form.name.trim(),
                  email: form.email.trim(),
                  phone: form.phone.trim(),
                  password: form.password,
                }
              : { email: form.email.trim(), password: form.password },
          ),
        },
      );
      await finish(response);
    } catch (problem) {
      setError(
        problem instanceof Error ? problem.message : "Something went wrong.",
      );
      setBusy(null);
    }
  }

  async function handleDemo() {
    setBusy("demo");
    setError(null);
    try {
      const response = await fetch("/api/auth/demo", { method: "POST" });
      await finish(response);
    } catch (problem) {
      setError(
        problem instanceof Error ? problem.message : "Something went wrong.",
      );
      setBusy(null);
    }
  }

  return (
    <main className="relative min-h-svh overflow-hidden">
      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#5c7cff]/15 blur-[140px]" />
        <div className="absolute -right-32 top-1/4 h-[560px] w-[560px] rounded-full bg-ember/15 blur-[150px]" />
        <div className="absolute bottom-0 left-1/3 h-[420px] w-[520px] rounded-full bg-gold/10 blur-[150px]" />
        <div className="absolute inset-0 dot-grid opacity-[0.14] mask-fade-bottom" />
      </div>

      <div className="relative mx-auto grid min-h-svh w-full max-w-[1280px] items-center gap-10 px-5 py-8 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:py-12">
        <section className="hidden lg:block">
          <Brand />

          <div className="mt-10 max-w-lg">
            <p className="eyebrow">Now boarding · screen 01</p>
            <h1 className="mt-3 font-display text-[clamp(2.6rem,4vw,4.1rem)] font-black leading-[0.94] tracking-tight">
              Your seat in
              <br />
              another <span className="text-gold">dimension.</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-mist">
              Sign in to step inside a live 3D theatre, watch the trailer on the
              big screen and lock the perfect seat in seconds.
            </p>

            <ul className="mt-6 space-y-2.5">
              {BULLETS.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-center gap-2.5 text-[12.5px] font-semibold text-white/75"
                >
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-400">
                    <Check size={11} strokeWidth={3} />
                  </span>
                  {bullet}
                </li>
              ))}
            </ul>
          </div>

          <ScreenArt />

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="chip">
              <Sparkles size={11} className="text-gold" /> RealD 3D
            </span>
            <span className="chip">
              <Ticket size={11} className="text-gold" /> Instant QR
            </span>
            <span className="chip">
              <ShieldCheck size={11} className="text-gold" /> Demo checkout
            </span>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[440px]">
          <div className="mb-7 flex items-center justify-between lg:hidden">
            <Brand />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-400">
              <span className="h-1.5 w-1.5 animate-blink rounded-full bg-emerald-400" />
              Open
            </span>
          </div>

          <div className="rounded-[28px] border border-white/12 bg-panel/85 p-5 shadow-[0_45px_120px_-50px_rgba(0,0,0,0.95)] backdrop-blur-2xl sm:p-8">
            <div className="grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-black/25 p-1">
              <Link
                href={`/login${query}`}
                className={cn(
                  "rounded-full py-2 text-center text-[11px] font-bold uppercase tracking-[0.14em] transition",
                  !isRegister
                    ? "bg-gold text-goldink shadow-[0_8px_24px_-8px_rgba(246,183,60,0.7)]"
                    : "text-white/45 hover:text-white",
                )}
              >
                Sign in
              </Link>
              <Link
                href={`/register${query}`}
                className={cn(
                  "rounded-full py-2 text-center text-[11px] font-bold uppercase tracking-[0.14em] transition",
                  isRegister
                    ? "bg-gold text-goldink shadow-[0_8px_24px_-8px_rgba(246,183,60,0.7)]"
                    : "text-white/45 hover:text-white",
                )}
              >
                Create account
              </Link>
            </div>

            <div className="mt-6">
              <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-gold">
                {isRegister ? "New moviegoer" : "Welcome back"}
              </p>
              <h2 className="mt-2 font-display text-3xl font-black tracking-tight">
                {isRegister ? "Join the universe." : "Sign in to book."}
              </h2>
              <p className="mt-1.5 text-[12px] leading-relaxed text-mist">
                {isRegister
                  ? "One account for every show, seat and QR ticket."
                  : "Your seats are waiting. Let's get you back to the hall."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
              {isRegister ? (
                <Field
                  id="name"
                  label="Full name"
                  icon={User}
                  value={form.name}
                  onChange={(value) => update("name", value)}
                  placeholder="e.g. Aravind Kumar"
                  autoComplete="name"
                />
              ) : null}

              <Field
                id="email"
                label="Email"
                icon={Mail}
                type="email"
                value={form.email}
                onChange={(value) => update("email", value)}
                placeholder="you@email.com"
                autoComplete="email"
              />

              {isRegister ? (
                <Field
                  id="phone"
                  label="Mobile"
                  icon={Phone}
                  type="tel"
                  value={form.phone}
                  onChange={(value) => update("phone", value)}
                  placeholder="98765 43210"
                  autoComplete="tel"
                />
              ) : null}

              <Field
                id="password"
                label="Password"
                icon={Lock}
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(value) => update("password", value)}
                placeholder={isRegister ? "8+ characters" : "Your password"}
                autoComplete={isRegister ? "new-password" : "current-password"}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute right-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-white/35 transition hover:bg-white/5 hover:text-white/70"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                }
              />

              {isRegister ? (
                <Field
                  id="confirm"
                  label="Confirm password"
                  icon={Lock}
                  type={showPassword ? "text" : "password"}
                  value={form.confirm}
                  onChange={(value) => update("confirm", value)}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                />
              ) : null}

              {isRegister ? null : (
                <p className="text-right text-[11px]">
                  <Link
                    href="/forgot-password"
                    className="font-semibold text-mist transition hover:text-gold"
                  >
                    Forgot password?
                  </Link>
                </p>
              )}

              {error ? (
                <div
                  role="alert"
                  className="rounded-xl border border-ember/30 bg-ember/10 px-3 py-2.5 text-[11px] font-semibold leading-relaxed text-ember"
                >
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={busy !== null}
                className="btn-primary w-full py-3.5"
              >
                {busy === "form" ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    {isRegister ? "Creating account…" : "Signing in…"}
                  </>
                ) : (
                  <>
                    {isRegister ? "Create account" : "Sign in"}
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[9px] font-bold uppercase tracking-[0.2em] text-white/25">
              <span className="h-px flex-1 bg-white/10" />
              or
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <button
              type="button"
              onClick={handleDemo}
              disabled={busy !== null}
              className="btn-ghost w-full py-3"
            >
              {busy === "demo" ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Zap size={14} className="text-gold" />
              )}
              Explore with demo account
            </button>

            <p className="mt-5 text-center text-[11px] text-white/40">
              {isRegister ? "Already have an account?" : "New to Cineverse?"}{" "}
              <Link
                href={switchHref}
                className="font-bold text-gold transition hover:text-[#ffc95c]"
              >
                {isRegister ? "Sign in" : "Create one free"}
              </Link>
            </p>

            <div className="mt-5 flex items-center justify-center gap-2 text-[9px] text-white/25">
              <ShieldCheck size={11} className="text-emerald-400/80" />
              Demo login · No card needed · Stored on this device
            </div>
          </div>

          <p className="mt-5 text-center text-[10px] leading-relaxed text-white/25 lg:hidden">
            RealD 3D · IMAX Laser · Dolby Atmos
          </p>
        </section>
      </div>
    </main>
  );
}

function Brand() {
  return (
    <Link href="/login" className="flex items-center gap-3" aria-label="Cineverse 3D">
      <span className="relative grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-gold to-ember text-goldink shadow-[0_0_35px_-6px_rgba(246,183,60,0.7)]">
        <Clapperboard size={21} strokeWidth={2.4} />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[21px] font-black tracking-tight">
          CINE<span className="text-gold">VERSE</span>
        </span>
        <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.38em] text-mist/70">
          3D Tickets
        </span>
      </span>
    </Link>
  );
}

function ScreenArt() {
  return (
    <div className="keep-dark relative mt-10 w-full max-w-[470px]" aria-hidden>
      <div className="absolute inset-x-8 top-10 h-44 rounded-full bg-gold/15 blur-[80px]" />
      <div className="relative rounded-[24px] border border-white/15 bg-gradient-to-b from-white/12 to-white/[0.02] p-2.5 shadow-[0_35px_90px_-35px_rgba(0,0,0,0.95)]">
        <div className="relative aspect-[16/8] overflow-hidden rounded-[18px] border border-white/10 bg-[#05050c]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(255,91,61,0.32),transparent_58%),radial-gradient(circle_at_30%_70%,rgba(92,124,255,0.25),transparent_52%)]" />
          <div className="absolute inset-0 opacity-[0.16] [background-image:repeating-linear-gradient(0deg,transparent_0px,transparent_2px,rgba(255,255,255,0.4)_3px)]" />
          <div className="absolute inset-x-0 top-0 h-16 animate-scan bg-gradient-to-b from-transparent via-white/10 to-transparent" />
          <div className="absolute left-4 top-3 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 animate-blink rounded-full bg-ember" />
            <span className="text-[7px] font-bold uppercase tracking-[0.24em] text-white/45">
              Live trailer · 3D
            </span>
          </div>
          <div className="absolute inset-0 grid place-items-center">
            <span className="grid h-14 w-14 place-items-center rounded-full border border-white/25 bg-black/35 text-white/85 shadow-[0_0_40px_-6px_rgba(246,183,60,0.55)] backdrop-blur-md">
              <Play size={20} className="ml-0.5 fill-current" />
            </span>
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pb-3 pt-8">
            <p className="font-display text-sm font-black uppercase tracking-[0.16em] text-white/85">
              Neon Rift
            </p>
            <p className="mt-0.5 text-[7.5px] font-semibold uppercase tracking-[0.28em] text-gold/80">
              Now screening
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-1 h-8 w-4/5 rounded-b-[50%] bg-gradient-to-b from-gold/20 to-transparent blur-md" />

      <div className="mx-auto mt-3 w-[86%] space-y-1.5 [transform:perspective(520px)_rotateX(34deg)]">
        {SEAT_ROWS.map((count, row) => (
          <div
            key={row}
            className="flex justify-center gap-1"
            style={{ opacity: 0.34 + row * 0.045 }}
          >
            {Array.from({ length: count }).map((_, seat) => (
              <span
                key={seat}
                className={cn(
                  "h-1.5 w-2.5 rounded-[2px]",
                  row === 4 && (seat === 9 || seat === 10)
                    ? "bg-gold shadow-[0_0_6px_rgba(246,183,60,0.8)]"
                    : "bg-white/25",
                )}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  icon: Icon,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
  trailing,
}: {
  id: string;
  label: string;
  icon: typeof User;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <Icon
          size={15}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30"
        />
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={cn("input pl-10", trailing ? "pr-11" : false)}
          required
        />
        {trailing}
      </div>
    </div>
  );
}
