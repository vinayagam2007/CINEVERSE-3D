"use client";

import { useEffect } from "react";

/** Registers the offline shell; no-op in development and unsupported browsers. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const timer = setTimeout(() => {
      void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  return null;
}
