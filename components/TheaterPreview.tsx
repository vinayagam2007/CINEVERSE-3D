import { Armchair, Gauge, MonitorPlay, Volume2 } from "lucide-react";

export function TheaterPreview() {
  return (
    <div className="keep-dark relative overflow-hidden rounded-3xl border border-white/10 bg-[#07070d] p-5 sm:p-7">
      <div className="absolute inset-0 dot-grid opacity-20" aria-hidden />
      <div className="absolute -top-24 left-1/2 h-56 w-72 -translate-x-1/2 rounded-full bg-gold/15 blur-[90px]" aria-hidden />

      <div className="relative mx-auto w-full max-w-[430px]">
        <div style={{ perspective: "900px" }}>
          <div
            className="relative mx-auto w-[86%] rounded-lg border border-gold/30 bg-gradient-to-b from-[#fff8e6] via-[#f8d789] to-[#f0a92a] p-[3px] shadow-[0_0_70px_rgba(246,183,60,0.3)]"
            style={{ transform: "rotateX(-5deg)" }}
          >
            <div className="relative grid aspect-video place-items-center overflow-hidden rounded-[5px] bg-[#05050a]">
              <div className="absolute inset-0 bg-[radial-gradient(80%_80%_at_50%_40%,rgba(246,183,60,0.12),transparent_70%)]" />
              <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-white/10 to-transparent" />
              <div className="absolute inset-0 overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-6 animate-scan bg-gradient-to-b from-transparent via-white/10 to-transparent" />
              </div>
              <div className="relative text-center">
                <p className="text-[7px] font-bold uppercase tracking-[0.4em] text-gold">
                  Now playing
                </p>
                <p className="mt-1 font-display text-2xl font-black tracking-tight sm:text-3xl">
                  NEON RIFT
                </p>
                <p className="mt-1 text-[8px] uppercase tracking-[0.24em] text-white/40">
                  Official trailer · 2:14
                </p>
              </div>
              <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/50 px-1.5 py-0.5 text-[6px] font-bold uppercase tracking-[0.15em] text-white/60">
                <span className="h-1 w-1 rounded-full bg-red-500" /> Live
              </div>
              <div className="absolute bottom-2 right-2 text-[6px] font-bold text-white/40">
                4K LASER · 3D
              </div>
            </div>
            <div className="absolute -left-2 top-1/2 h-8 w-1 -translate-y-1/2 rounded-full bg-gold/40" />
            <div className="absolute -right-2 top-1/2 h-8 w-1 -translate-y-1/2 rounded-full bg-gold/40" />
          </div>

          <div
            className="mx-auto mt-7 w-[92%]"
            style={{ transform: "rotateX(52deg)", transformOrigin: "top" }}
          >
            <div className="space-y-2">
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <div key={row} className="flex justify-center gap-1.5">
                  {Array.from({ length: 9 }).map((_, seat) => {
                    const gold =
                      (row === 2 && [3, 4, 5].includes(seat)) ||
                      (row === 3 && seat === 4);
                    return (
                      <span
                        key={seat}
                        className="h-2.5 w-4 rounded-[3px] sm:w-5"
                        style={{
                          background: gold
                            ? "linear-gradient(180deg,#ffce6a,#e09a1f)"
                            : "linear-gradient(180deg,#2b2b3d,#171722)",
                          boxShadow: gold
                            ? "0 0 10px rgba(246,183,60,0.5)"
                            : "inset 0 1px 0 rgba(255,255,255,0.06)",
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4">
          {[
            { icon: MonitorPlay, label: "4K Laser" },
            { icon: Volume2, label: "Dolby Atmos" },
            { icon: Armchair, label: "Recliners" },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center justify-center gap-1.5 text-[9px] font-semibold text-white/55"
            >
              <Icon size={11} className="text-gold" />
              {label}
            </div>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute -bottom-16 -right-10 h-40 w-40 rounded-full bg-ember/10 blur-3xl" aria-hidden />
      <Gauge
        size={16}
        className="absolute right-5 top-5 text-white/20"
        aria-hidden
      />
    </div>
  );
}
