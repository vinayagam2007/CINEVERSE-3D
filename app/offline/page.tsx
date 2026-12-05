import Link from "next/link";
import type { Metadata } from "next";
import { Clapperboard, WifiOff } from "lucide-react";

export const metadata: Metadata = {
  title: "You're offline",
  robots: { index: false },
};

export default function OfflinePage() {
  return (
    <main className="container-x grid min-h-[70svh] place-items-center py-16">
      <div className="max-w-md text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-gold/25 bg-gold/10 text-gold">
          <WifiOff size={28} />
        </span>
        <p className="eyebrow mt-5">No connection</p>
        <h1 className="mt-2 font-display text-4xl font-black tracking-tight">
          The projector is offline.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-mist">
          You can still browse this page, but live seat maps and bookings need a
          connection. Reconnect and try again — your session is safe.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary">
            <Clapperboard size={15} /> Try again
          </Link>
        </div>
      </div>
    </main>
  );
}
