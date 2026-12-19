"use client";

import { useLayoutEffect, useState, useSyncExternalStore } from "react";

import {
  holesEqual,
  prefersReducedMotion,
  queryVisibleTourTarget,
  readHoleFromElement,
  resolveVisibleTarget,
  subscribePrefersReducedMotion,
  type Hole,
  type HoleShape,
} from "./tour-geometry";

const SETTLE_MS = 480;

export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribePrefersReducedMotion,
    prefersReducedMotion,
    () => false,
  );
}

function targetKey(target: string | string[] | null) {
  if (!target) return "";
  return Array.isArray(target) ? target.join("|") : target;
}

export function useTourHole(
  open: boolean,
  target: string | string[] | null,
  shape: HoleShape | null,
  reduceMotion = false,
) {
  const [hole, setHole] = useState<Hole | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  const key = targetKey(target);

  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setHole(null);
  }

  useLayoutEffect(() => {
    if (!open || !target || !shape) return;

    let frame = 0;
    let settleFrame = 0;
    const settleUntil = performance.now() + SETTLE_MS;

    const measure = () => {
      frame = 0;
      const selector = resolveVisibleTarget(target);
      const el = selector ? queryVisibleTourTarget(selector) : null;
      const next = el ? readHoleFromElement(el, shape) : null;
      setHole((prev) => (holesEqual(prev, next) ? prev : next));
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    const settle = () => {
      settleFrame = 0;
      measure();
      if (performance.now() < settleUntil) {
        settleFrame = window.requestAnimationFrame(settle);
      }
    };

    const selector = resolveVisibleTarget(target);
    const liveTarget = selector ? queryVisibleTourTarget(selector) : null;
    if (liveTarget) {
      liveTarget.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "nearest",
      });
    }

    measure();
    settleFrame = window.requestAnimationFrame(settle);
    const kickoff = window.setTimeout(measure, 40);

    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("scrollend", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("scroll", schedule);

    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    if (liveTarget) {
      observer?.observe(liveTarget);
      if (liveTarget.parentElement) observer?.observe(liveTarget.parentElement);
    }
    observer?.observe(document.documentElement);

    return () => {
      window.clearTimeout(kickoff);
      if (frame) window.cancelAnimationFrame(frame);
      if (settleFrame) window.cancelAnimationFrame(settleFrame);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("scrollend", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("scroll", schedule);
      observer?.disconnect();
    };
  }, [key, open, reduceMotion, shape, target]);

  return hole;
}
