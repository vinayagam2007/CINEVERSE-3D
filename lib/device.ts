/**
 * Decides whether this device gets the full 3D theatre or the lightweight 2D
 * seat map. Modern desktop and mobile browsers with WebGL 2 get the 3D hall;
 * older phones, browsers without WebGL 2 and data-saver sessions fall back to
 * the 2D booking view automatically.
 */

export type RenderMode = "3d" | "2d";

export interface RenderDecision {
  mode: RenderMode;
  reason: string;
}

interface CapabilityNavigator extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

function hasWebGL2(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}

export function detectRenderMode(): RenderDecision {
  if (typeof window === "undefined") {
    return { mode: "2d", reason: "Rendering on the server." };
  }

  if (!hasWebGL2()) {
    return {
      mode: "2d",
      reason: "This browser does not support WebGL 2, so the 2D seat map is used.",
    };
  }

  const nav = navigator as CapabilityNavigator;
  const ua = nav.userAgent || "";
  const isMobile =
    /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(ua) ||
    (nav.maxTouchPoints > 1 && window.innerWidth < 1024);

  if (isMobile) {
    const memory = nav.deviceMemory ?? 4;
    const cores = nav.hardwareConcurrency ?? 4;
    const androidVersion = Number(
      /Android\s+(\d+(?:\.\d+)?)/i.exec(ua)?.[1] ?? 0,
    );
    if (memory <= 2 || cores <= 2 || (androidVersion > 0 && androidVersion < 10)) {
      return {
        mode: "2d",
        reason: "Older mobile hardware detected, so the 2D seat map is used.",
      };
    }
  }

  if (nav.connection?.saveData) {
    return {
      mode: "2d",
      reason: "Data saver is enabled, so the lightweight 2D seat map is used.",
    };
  }

  return { mode: "3d", reason: "WebGL 2 is available." };
}
