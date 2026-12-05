"use client";

import { useEffect, useRef, useState } from "react";
import { CameraOff, X } from "lucide-react";

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}

type BarcodeDetectorCtor = new (
  options?: { formats?: string[] },
) => BarcodeDetectorLike;

/**
 * Camera QR scanner. Uses the native `BarcodeDetector` API when available
 * (Chrome/Edge/Safari recent) and otherwise renders a clear "type the code"
 * fallback. The caller receives the raw scanned string (signed QR payload).
 */
export function QrScanner({
  onDetect,
  onClose,
}: {
  onDetect: (value: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectRef = useRef(onDetect);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onDetectRef.current = onDetect;
  }, [onDetect]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stopped = false;
    let frame = 0;

    const DetectorImpl = (
      window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }
    ).BarcodeDetector;

    async function start() {
      if (!DetectorImpl || !navigator.mediaDevices?.getUserMedia) {
        setSupported(false);
        return;
      }
      setSupported(true);

      const detector = new DetectorImpl({ formats: ["qr_code"] });
      let last = "";

      async function tick() {
        if (stopped) return;
        const video = videoRef.current;
        if (video && video.readyState >= 2) {
          try {
            const results = await detector.detect(video);
            const value = results[0]?.rawValue;
            if (value && value !== last) {
              last = value;
              onDetectRef.current(value);
            }
          } catch {
            /* transient frame decode error */
          }
        }
        frame = requestAnimationFrame(tick);
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (stopped) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        frame = requestAnimationFrame(tick);
      } catch {
        setError("Camera access was denied or is unavailable.");
      }
    }

    // start() always defers setState to an async boundary.
    void start();

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#0b0b13] p-4 text-white">
        <div className="flex items-center justify-between">
          <p className="font-display text-sm font-bold">Scan ticket QR</p>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full border border-white/15 text-white/60 transition hover:text-white"
            aria-label="Close scanner"
          >
            <X size={15} />
          </button>
        </div>

        {supported ? (
          <>
            <video
              ref={videoRef}
              className="mt-3 aspect-square w-full rounded-xl bg-black object-cover"
              muted
              playsInline
            />
            <p className="mt-2 text-center text-[11px] text-white/50">
              Point the camera at the QR code.
            </p>
            {error ? (
              <p className="mt-2 text-center text-[11px] font-semibold text-ember">
                {error}
              </p>
            ) : null}
          </>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-white/15 p-6 text-center">
            <CameraOff size={22} className="mx-auto mb-2 text-white/40" />
            <p className="text-[12px] font-semibold">
              Camera scanning isn&apos;t supported here.
            </p>
            <p className="mt-1 text-[11px] text-white/50">
              Use a QR app and paste the code, or type the booking code below.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
