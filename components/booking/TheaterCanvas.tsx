"use client";

import dynamic from "next/dynamic";
import type { TheaterSceneProps } from "./TheaterScene";

const Scene = dynamic(
  () => import("./TheaterScene").then((module) => module.TheaterScene),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full w-full place-items-center bg-[#05050a]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-gold" />
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
            Building the 3D hall
          </p>
        </div>
      </div>
    ),
  },
);

export function TheaterCanvas(props: TheaterSceneProps) {
  return <Scene {...props} />;
}
