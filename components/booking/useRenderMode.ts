"use client";

import { useCallback, useEffect, useState } from "react";
import { detectRenderMode, type RenderDecision } from "@/lib/device";

/**
 * Detects the device once on the client and exposes a fallback so a broken or
 * lost WebGL context can switch to the 2D seat map without a reload.
 */
export function useRenderMode() {
  const [decision, setDecision] = useState<RenderDecision | null>(null);

  useEffect(() => {
    // Detect after the first paint so server and client HTML match, then let
    // React swap in the 3D hall or the 2D map.
    const frame = window.requestAnimationFrame(() => {
      setDecision(detectRenderMode());
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const fallbackTo2D = useCallback((reason?: string) => {
    setDecision((current) =>
      current?.mode === "2d"
        ? current
        : {
            mode: "2d",
            reason: reason ?? "The 3D hall could not start. Showing the 2D map.",
          },
    );
  }, []);

  return { decision, fallbackTo2D };
}
