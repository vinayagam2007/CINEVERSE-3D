import Link from "next/link";
import { AtSign, Camera, Clapperboard, Globe } from "lucide-react";

export function Footer() {
  return (
    <footer className="print-hide relative mt-24 border-t border-white/[0.06] bg-black/30">
      <div className="container-x py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-gold to-ember text-goldink">
                <Clapperboard size={18} strokeWidth={2.4} />
              </span>
              <span className="font-display text-lg font-extrabold">
                CINE<span className="text-gold">VERSE</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-mist">
              A 3D-first ticket booking experience. Step inside the theatre,
              watch the trailer on the big screen and pick the exact seat you
              want.
            </p>
            <div className="mt-5 flex gap-2">
              {[Camera, AtSign, Globe].map((Icon, i) => (
                <span
                  key={i}
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-mist transition hover:border-gold/50 hover:text-gold"
                >
                  <Icon size={15} />
                </span>
              ))}
            </div>
          </div>

          <FooterColumn
            title="Explore"
            links={[
              { label: "Now Showing", href: "/" },
              { label: "3D Experience", href: "/#experience" },
              { label: "My Bookings", href: "/my-bookings" },
            ]}
          />
          <FooterColumn
            title="Experience"
            links={[
              { label: "RealD 3D", href: "/#experience" },
              { label: "IMAX Laser", href: "/#experience" },
              { label: "Dolby Atmos", href: "/#experience" },
            ]}
          />
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-[0.24em] text-white/80">
              Cinema desk
            </h4>
            <p className="mt-4 text-sm text-mist">
              Chennai, India
            </p>
            <p className="mt-2 text-sm text-mist">hello@cineverse3d.app</p>
            <p className="mt-2 text-sm text-mist">+91 44 4000 3000</p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-6 text-[11px] text-white/35 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} CINEVERSE 3D. A demo cinema experience.</p>
          <p className="max-w-2xl text-white/35">
            Demo only: movies, showtimes and payments are simulated; not
            affiliated with PVR, Mayajal, Sathyam/SPI, INOX, Cinepolis or any
            cinema/filmmaker; artwork &amp; trailers are placeholders. Verify
            real listings on official sites.
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <div>
      <h4 className="text-[11px] font-bold uppercase tracking-[0.24em] text-white/80">
        {title}
      </h4>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              className="text-sm text-mist transition hover:text-gold"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
