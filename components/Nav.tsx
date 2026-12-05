"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Clapperboard, Loader2, LogOut, MapPin, ScanLine, Ticket, UserRound } from "lucide-react";
import { useCurrentUser, useIsAdmin } from "@/components/auth/AuthProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Now Showing" },
  { href: "/#experience", label: "3D Experience" },
  { href: "/my-bookings", label: "My Bookings" },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useCurrentUser();
  const isAdmin = useIsAdmin();
  const [signingOut, setSigningOut] = useState(false);

  const initials = user
    ? user.name
        .trim()
        .split(/\s+/)
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "?";

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <header className="print-hide sticky top-0 z-50 border-b border-white/[0.06] bg-void/70 backdrop-blur-xl">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-gold to-ember text-goldink shadow-[0_0_28px_-4px_rgba(246,183,60,0.65)]">
            <Clapperboard size={18} strokeWidth={2.4} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-[17px] font-extrabold tracking-tight">
              CINE<span className="text-gold">VERSE</span>
            </span>
            <span className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.34em] text-mist/70">
              3D Tickets
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-4 py-2 text-[13px] font-semibold transition",
                  active
                    ? "bg-white/[0.07] text-white"
                    : "text-mist hover:bg-white/[0.04] hover:text-white",
                )}
              >
                {link.label}
              </Link>
            );
          })}
          {isAdmin ? (
            <Link
              href="/admin"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition",
                pathname.startsWith("/admin")
                  ? "bg-white/[0.07] text-white"
                  : "text-mist hover:bg-white/[0.04] hover:text-white",
              )}
            >
              <ScanLine size={13} className="text-gold" /> Box office
            </Link>
          ) : null}
        </nav>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <span className="hidden items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-mist xl:flex">
            <MapPin size={12} className="text-gold" />
            Chennai, IN
          </span>
          <Link
            href="/my-bookings"
            className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-2 text-[12px] font-bold text-white transition hover:bg-white/[0.12] sm:px-4"
          >
            <Ticket size={14} className="text-gold" />
            <span className="hidden sm:inline">My tickets</span>
          </Link>

          {user ? (
            <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-1 sm:pr-1.5">
              <span
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-gold to-ember text-[10px] font-black text-goldink"
                title={`${user.name} · ${user.email}`}
              >
                {initials}
              </span>
              <span className="hidden max-w-[86px] truncate pl-1 text-[11px] font-bold text-white/80 sm:block">
                {user.name.split(" ")[0]}
              </span>
              <span className="mx-0.5 hidden h-4 w-px bg-white/10 sm:block" />
              <Link
                href="/profile"
                className="grid h-7 w-7 place-items-center rounded-full text-white/40 transition hover:bg-white/[0.08] hover:text-gold"
                aria-label="Profile and security"
                title="Profile and security"
              >
                <UserRound size={13} />
              </Link>
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                className="grid h-7 w-7 place-items-center rounded-full text-white/40 transition hover:bg-white/[0.08] hover:text-ember disabled:opacity-50"
                aria-label="Sign out"
                title="Sign out"
              >
                {signingOut ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <LogOut size={13} />
                )}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
