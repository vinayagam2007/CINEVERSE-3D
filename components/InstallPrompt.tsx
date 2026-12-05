"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "cineverse-install-dismissed";

/**
 * Captures `beforeinstallprompt` and offers a calm install prompt for the PWA.
 * Dismissal persists in localStorage; nothing shows if already installed.
 */
export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      /* storage disabled */
    }

    function onBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      setVisible(true);
    }
    function onInstalled() {
      setVisible(false);
      setDeferred(null);
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* storage disabled */
    }
  }

  async function install() {
    if (!deferred) return;
    try {
      await deferred.prompt();
      await deferred.userChoice;
    } finally {
      setVisible(false);
      setDeferred(null);
    }
  }

  if (!visible || !deferred) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 print-hide">
      <div className="flex w-full max-w-md items-center gap-3 rounded-2xl border border-white/12 bg-panel/95 p-3 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-gold to-ember text-goldink">
          <Download size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold">Install CINEVERSE 3D</p>
          <p className="text-[10px] text-mist">
            Add it to your home screen for a faster, full-screen ticket view.
          </p>
        </div>
        <button type="button" onClick={install} className="btn-primary px-4 py-2 text-[11px]">
          Install
        </button>
        <button
          type="button"
          onClick={dismiss}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/40 transition hover:text-white"
          aria-label="Dismiss install prompt"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
