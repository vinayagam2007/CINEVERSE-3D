import Link from "next/link";
import { ArrowLeft, Clapperboard } from "lucide-react";

export default function NotFound() {
  return (
    <section className="container-x flex min-h-[60svh] flex-col items-center justify-center py-16 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-2xl border border-gold/25 bg-gold/10 text-gold">
        <Clapperboard size={28} />
      </span>
      <p className="eyebrow mt-5">404 · Scene missing</p>
      <h1 className="mt-2 font-display text-4xl font-black tracking-tight sm:text-5xl">
        This show doesn&apos;t exist.
      </h1>
      <p className="mt-3 max-w-md text-sm text-mist">
        The showtime may have ended, the link may be old, or the reel got lost on
        the way to the projector.
      </p>
      <Link href="/" className="btn-primary mt-6">
        <ArrowLeft size={15} /> Back to now showing
      </Link>
    </section>
  );
}
