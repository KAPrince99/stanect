"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
  APP_TOUR_REPLAY_EVENT,
  clearAppTourPending,
  isAppTourPending,
  isAppTourSeen,
  isConversationPath,
  isFirstCallEnded,
  isFirstConversationStarted,
  markAppTourSeen,
  markFirstCallEnded,
  setAppTourOpen,
  subscribeAppTour,
  type AppTourSurface,
} from "@/lib/app-tour";
import { useConvoStore } from "@/store/use-convo-store";

import {
  dashboardIconSteps,
  dashboardSteps,
  isDashboardTourReady,
  type AppTourStep,
} from "./appTourSteps";
import SpotlightTour from "./SpotlightTour";
import { resolveVisibleTarget } from "./tour-geometry";

type ActiveTour = {
  surface: AppTourSurface;
  steps: AppTourStep[];
  label: string;
};

function pageSurface(pathname: string): AppTourSurface | null {
  if (pathname === "/dashboard") return "dashboard";
  return null;
}

function stepsFor(surface: AppTourSurface): AppTourStep[] {
  if (surface === "dashboardIcon") return dashboardIconSteps();
  return dashboardSteps();
}

function labelFor() {
  return "Dashboard tour";
}

function waitForTargets(steps: AppTourStep[]) {
  return steps.some((step) => resolveVisibleTarget(step.target));
}

export default function AppTourHost() {
  const pathname = usePathname();
  const callStatus = useConvoStore((s) => s.callStatus);
  const showEndModal = useConvoStore((s) => s.showEndModal);
  const wasLiveRef = useRef(false);
  const [active, setActive] = useState<ActiveTour | null>(null);
  const [seenPath, setSeenPath] = useState(pathname);

  const pending = useSyncExternalStore(
    subscribeAppTour,
    isAppTourPending,
    () => false,
  );
  const firstCallEnded = useSyncExternalStore(
    subscribeAppTour,
    isFirstCallEnded,
    () => false,
  );

  const callLive = callStatus === "ACTIVE" || callStatus === "CONNECTING";

  if (seenPath !== pathname) {
    setSeenPath(pathname);
    if (active?.surface === "dashboardIcon" && !isConversationPath(pathname)) {
      markAppTourSeen("dashboardIcon");
      setActive(null);
    }
  }

  useEffect(() => {
    if (callLive) wasLiveRef.current = true;
  }, [callLive]);

  useEffect(() => {
    if (!isConversationPath(pathname)) return;
    if (!wasLiveRef.current) return;
    if (callStatus !== "INACTIVE") return;
    if (!isFirstConversationStarted()) return;
    wasLiveRef.current = false;
    markFirstCallEnded();
  }, [callStatus, pathname]);

  const startTour = useCallback((surface: AppTourSurface) => {
    if (surface === "dashboard" && !isDashboardTourReady()) return false;
    const steps = stepsFor(surface);
    if (steps.length === 0) return false;
    if (!waitForTargets(steps)) return false;
    setActive({ surface, steps, label: labelFor() });
    return true;
  }, []);

  useEffect(() => {
    const onReplay = (event: Event) => {
      const surface = (event as CustomEvent<{ surface: AppTourSurface }>).detail
        ?.surface;
      if (!surface) return;
      startTour(surface);
    };
    window.addEventListener(APP_TOUR_REPLAY_EVENT, onReplay);
    return () => window.removeEventListener(APP_TOUR_REPLAY_EVENT, onReplay);
  }, [startTour]);

  useEffect(() => {
    if (active) return;
    if (callLive || showEndModal) return;

    if (
      isConversationPath(pathname) &&
      firstCallEnded &&
      !isAppTourSeen("dashboardIcon")
    ) {
      const timer = window.setTimeout(() => {
        startTour("dashboardIcon");
      }, 280);
      return () => window.clearTimeout(timer);
    }

    const surface = pageSurface(pathname);
    if (!surface) return;

    const shouldAutoDashboard =
      pending && !isAppTourSeen("dashboard");

    if (!shouldAutoDashboard) return;

    let cancelled = false;
    let frame = 0;
    const timers: number[] = [];
    let observer: MutationObserver | null = null;

    const stopWaiting = () => {
      cancelled = true;
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", scheduleTry);
      for (const timer of timers) window.clearTimeout(timer);
    };

    const tryStart = () => {
      if (cancelled) return;
      if (startTour(surface)) stopWaiting();
    };

    const scheduleTry = () => {
      if (cancelled || frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        tryStart();
      });
    };

    observer = new MutationObserver(scheduleTry);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", scheduleTry);
    timers.push(window.setTimeout(tryStart, 0));
    for (const delay of [40, 160, 400, 900, 2000, 4500, 8400]) {
      timers.push(window.setTimeout(tryStart, delay));
    }
    timers.push(
      window.setTimeout(() => {
        stopWaiting();
      }, 8400),
    );

    return stopWaiting;
  }, [
    active,
    callLive,
    firstCallEnded,
    pathname,
    pending,
    showEndModal,
    startTour,
  ]);

  const onComplete = useCallback(() => {
    if (!active) return;
    markAppTourSeen(active.surface);
    if (active.surface === "dashboard") clearAppTourPending();
    setActive(null);
  }, [active]);

  useEffect(() => {
    setAppTourOpen(Boolean(active));
    return () => setAppTourOpen(false);
  }, [active]);

  return (
    <SpotlightTour
      open={Boolean(active)}
      steps={active?.steps ?? []}
      label={active?.label ?? "Tour"}
      onComplete={onComplete}
    />
  );
}
