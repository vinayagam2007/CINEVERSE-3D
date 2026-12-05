"use client";

import { useEffect, useRef } from "react";

/**
 * A soft bubble that trails the pointer and expands over interactive elements.
 * Only runs on fine pointers, never intercepts clicks and is skipped for
 * reduced-motion users.
 */
export function CursorBubble() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const trailOneRef = useRef<HTMLDivElement>(null);
  const trailTwoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!finePointer || reducedMotion) return;

    const ring = ringRef.current;
    const dot = dotRef.current;
    const trailOne = trailOneRef.current;
    const trailTwo = trailTwoRef.current;
    if (!ring || !dot || !trailOne || !trailTwo) return;

    const root = document.documentElement;
    root.classList.add("has-cursor-bubble");

    // The ring colour lives in CSS so both themes can tune it. Re-read it when
    // the theme attribute changes instead of calling getComputedStyle per frame.
    let goldRGB = "246, 183, 60";
    const readPalette = () => {
      const value = getComputedStyle(root)
        .getPropertyValue("--cursor-gold")
        .trim();
      if (value) goldRGB = value;
    };
    readPalette();
    const themeObserver = new MutationObserver(readPalette);
    themeObserver.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    let ringX = pointerX;
    let ringY = pointerY;
    let dotX = pointerX;
    let dotY = pointerY;
    let oneX = pointerX;
    let oneY = pointerY;
    let twoX = pointerX;
    let twoY = pointerY;
    let hover = 0;
    let hoverTarget = 0;
    let pressed = 0;
    let visible = false;
    let frame = 0;

    const setVisible = (next: boolean) => {
      visible = next;
      const opacity = next ? "1" : "0";
      [ring, dot, trailOne, trailTwo].forEach((element) => {
        element.style.opacity = opacity;
      });
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!visible) {
        ringX = dotX = oneX = twoX = pointerX;
        ringY = dotY = oneY = twoY = pointerY;
        setVisible(true);
      }
      const target = event.target;
      hoverTarget =
        target instanceof Element &&
        target.closest(
          'a, button, input, textarea, select, label, summary, [role="button"], [data-cursor="hover"]',
        )
          ? 1
          : 0;
    };

    const onPointerDown = () => {
      pressed = 1;
    };
    const onPointerUp = () => {
      pressed = 0;
    };
    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    const tick = () => {
      ringX += (pointerX - ringX) * 0.18;
      ringY += (pointerY - ringY) * 0.18;
      dotX += (pointerX - dotX) * 0.62;
      dotY += (pointerY - dotY) * 0.62;
      oneX += (pointerX - oneX) * 0.11;
      oneY += (pointerY - oneY) * 0.11;
      twoX += (pointerX - twoX) * 0.075;
      twoY += (pointerY - twoY) * 0.075;
      hover += (hoverTarget - hover) * 0.14;
      pressed += ((pressed ? 1 : 0) - pressed) * 0.2;

      const scale = 1 + hover * 0.7 - pressed * 0.18;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${scale})`;
      dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%) scale(${1 - hover * 0.35})`;
      trailOne.style.transform = `translate3d(${oneX}px, ${oneY}px, 0) translate(-50%, -50%) scale(${1 + hover * 0.9})`;
      trailTwo.style.transform = `translate3d(${twoX}px, ${twoY}px, 0) translate(-50%, -50%) scale(${1 + hover * 1.25})`;
      const light = root.dataset.theme === "light";
      ring.style.borderColor = `rgba(${goldRGB}, ${(light ? 0.62 : 0.45) + hover * (light ? 0.32 : 0.5)})`;
      ring.style.backgroundColor = `rgba(${goldRGB}, ${(light ? 0.07 : 0.04) + hover * (light ? 0.13 : 0.12)})`;

      frame = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.documentElement.addEventListener("pointerenter", onEnter);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.documentElement.removeEventListener("pointerenter", onEnter);
      root.classList.remove("has-cursor-bubble");
    };
  }, []);

  return (
    <div className="cursor-fx" aria-hidden>
      <div ref={trailTwoRef} className="cursor-trail cursor-trail--two" />
      <div ref={trailOneRef} className="cursor-trail cursor-trail--one" />
      <div ref={ringRef} className="cursor-ring">
        <span className="cursor-ring__glow" />
      </div>
      <div ref={dotRef} className="cursor-dot" />
    </div>
  );
}
