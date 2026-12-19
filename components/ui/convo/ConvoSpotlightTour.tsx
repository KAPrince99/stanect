"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { DEFAULT_COMPANION } from "@/lib/default-companion";
import { motionTransition } from "@/lib/motion";
import { cn } from "@/lib/utils";

const PAD = 8;

type HoleShape = "circle" | "pill" | "chip" | "panel";
type TourVariant = "full" | "first-run";
type FirstRunPhase = "welcome" | "rest" | "start-only";

type TourStep = {
  target: string;
  shape: HoleShape;
  title: string;
  body: string;
};

type Hole = {
  top: number;
  left: number;
  width: number;
  height: number;
  shape: HoleShape;
};

type TipPos = {
  top: number;
  left: number;
  x: string | number;
  y: string | number;
};

function isVisibleTourTarget(selector: string) {
  if (typeof document === "undefined") return false;
  const el = document.querySelector(selector);
  if (!(el instanceof HTMLElement)) return false;
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  return (
    rect.width > 2 &&
    rect.height > 2 &&
    style.visibility !== "hidden" &&
    style.display !== "none"
  );
}

/** Desktop uses the side panel; phones use the transcript toggle beside Start Call. */
function resolveTranscriptStep(): Pick<TourStep, "target" | "shape"> {
  if (isVisibleTourTarget("[data-tour='convo-transcript']")) {
    return { target: "[data-tour='convo-transcript']", shape: "panel" };
  }
  return {
    target: "[data-tour='convo-transcript-toggle']",
    shape: "circle",
  };
}

function buildSteps(companionName: string, scene?: string | null): TourStep[] {
  const name = companionName.trim() || DEFAULT_COMPANION.companion_name;
  const place = scene?.trim() || DEFAULT_COMPANION.scene;
  const transcript = resolveTranscriptStep();

  return [
    {
      target: "[data-tour='convo-companion-avatar']",
      shape: "circle",
      title: `Meet ${name}`,
      body: `Hey — I'm ${name}. Fancy running into you at ${place}.`,
    },
    {
      target: transcript.target,
      shape: transcript.shape,
      title: "Live transcript",
      body:
        transcript.shape === "panel"
          ? "Our conversation appears here as we talk — useful for review after the call."
          : "Open the transcript here to follow along while we talk.",
    },
    {
      target: "[data-tour='convo-delete']",
      shape: "chip",
      title: "Delete companion",
      body: "Remove me anytime. You can always create another from the dashboard.",
    },
    {
      target: "[data-tour='convo-start-call']",
      shape: "pill",
      title: "Start the conversation",
      body: "Tap Start Call when you're ready. Allow the microphone if asked, then just talk out loud.",
    },
  ];
}

function readHole(selector: string, shape: HoleShape): Hole | null {
  if (typeof document === "undefined") return null;
  const el = document.querySelector(selector);
  if (!(el instanceof HTMLElement)) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return null;

  if (shape === "circle") {
    const size = Math.max(rect.width, rect.height) + PAD * 2;
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return {
      top: Math.max(0, centerY - size / 2),
      left: Math.max(0, centerX - size / 2),
      width: size,
      height: size,
      shape,
    };
  }

  const inset = shape === "panel" ? 6 : shape === "chip" ? 4 : PAD;
  return {
    top: Math.max(0, rect.top - inset),
    left: Math.max(0, rect.left - inset),
    width: rect.width + inset * 2,
    height: Math.min(rect.height + inset * 2, window.innerHeight - 24),
    shape,
  };
}

function holesEqual(a: Hole | null, b: Hole | null) {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height &&
    a.shape === b.shape
  );
}

function tipPlacement(hole: Hole): TipPos {
  const tipWidth = Math.min(22 * 16, window.innerWidth - 32);
  const gap = 14;
  const spaceRight = window.innerWidth - (hole.left + hole.width) - 16;
  const spaceLeft = hole.left - 16;

  // Large transcript panel: keep the tip to the left so it stays readable.
  if (hole.shape === "panel" && spaceLeft >= tipWidth * 0.65) {
    return {
      top: Math.min(Math.max(24, hole.top + 48), window.innerHeight - 200),
      left: hole.left - gap,
      x: "-100%",
      y: 0,
    };
  }

  const placeBeside = spaceRight >= tipWidth * 0.7;
  if (placeBeside) {
    return {
      top: hole.top + hole.height / 2,
      left: hole.left + hole.width + gap,
      x: 0,
      y: "-50%",
    };
  }

  const placeAbove = hole.top > 160 && hole.shape !== "panel";
  if (placeAbove) {
    return {
      top: Math.max(16, hole.top - gap),
      left: Math.min(
        Math.max(16, hole.left + hole.width / 2),
        window.innerWidth - 16,
      ),
      x: "-50%",
      y: "-100%",
    };
  }

  return {
    top: Math.min(hole.top + hole.height + gap, window.innerHeight - 180),
    left: Math.min(
      Math.max(16, hole.left + hole.width / 2),
      window.innerWidth - 16,
    ),
    x: "-50%",
    y: 0,
  };
}

interface ConvoSpotlightTourProps {
  open: boolean;
  companionName?: string;
  companionScene?: string | null;
  variant?: TourVariant;
  onComplete: () => void;
}

export default function ConvoSpotlightTour({
  open,
  companionName = "Petra",
  companionScene,
  variant = "full",
  onComplete,
}: ConvoSpotlightTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [hole, setHole] = useState<Hole | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  const [firstRunPhase, setFirstRunPhase] = useState<FirstRunPhase>("welcome");

  // Derive from the live DOM so transcript panel vs mobile toggle stays correct.
  const steps = buildSteps(companionName, companionScene);
  const isFirstRun = variant === "first-run";
  const showingWelcome = isFirstRun && firstRunPhase === "welcome";
  const startCallStep = steps[steps.length - 1] ?? steps[0];
  const step = !isFirstRun
    ? (steps[stepIndex] ?? steps[0])
    : firstRunPhase === "welcome"
      ? (steps[0] ?? startCallStep)
      : firstRunPhase === "start-only"
        ? startCallStep
        : (steps[stepIndex] ?? startCallStep);
  const isLastStep = isFirstRun
    ? firstRunPhase === "start-only" ||
      (firstRunPhase === "rest" && stepIndex >= steps.length - 1)
    : stepIndex >= steps.length - 1;
  const clickThroughStartCall =
    step.target === "[data-tour='convo-start-call']";
  const tip = hole ? tipPlacement(hole) : null;
  const welcomeName =
    companionName.trim() || DEFAULT_COMPANION.companion_name;
  const progressLabel = showingWelcome
    ? `Hey, I'm ${welcomeName}`
    : isFirstRun && firstRunPhase === "start-only"
      ? startCallStep.title
      : `${stepIndex + 1} of ${steps.length} · ${step.title}`;
  const stepBody = showingWelcome
    ? `Hey, I'm ${welcomeName}. I'm your first voice companion. Want to start talking?`
    : step.body;

  // Reset when the parent closes the tour, without a setState-in-effect cascade.
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) {
      setStepIndex(0);
      setHole(null);
      setFirstRunPhase("welcome");
    }
  }

  useEffect(() => {
    if (!open) return;

    const target = document.querySelector(step.target);
    if (target instanceof HTMLElement) {
      target.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    const measure = () => {
      // Re-resolve transcript target in case layout changed (resize).
      const liveStep =
        step.title === "Live transcript"
          ? { ...step, ...resolveTranscriptStep() }
          : step;
      const next = readHole(liveStep.target, liveStep.shape);
      setHole((prev) => (holesEqual(prev, next) ? prev : next));
    };

    // Let the previous step settle, then lock onto the next target.
    const kickoff = window.setTimeout(measure, 40);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    const timer = window.setInterval(measure, 400);
    return () => {
      window.clearTimeout(kickoff);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
      window.clearInterval(timer);
    };
  }, [open, step, stepIndex, firstRunPhase]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const finish = useCallback(() => {
    onComplete();
  }, [onComplete]);

  const goNext = useCallback(() => {
    if (isLastStep) {
      finish();
      return;
    }
    setStepIndex((value) => value + 1);
  }, [finish, isLastStep]);

  const startTalking = useCallback(() => {
    setFirstRunPhase("start-only");
    setStepIndex(steps.length - 1);
  }, [steps.length]);

  const startQuickTour = useCallback(() => {
    setFirstRunPhase("rest");
    setStepIndex(1);
  }, []);

  return (
    <AnimatePresence>
      {open && step ? (
        <motion.div
          key="convo-spotlight"
          className="pointer-events-none fixed inset-0 z-[200]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={motionTransition.soft}
          role="dialog"
          aria-modal="true"
          aria-label="Conversation tour"
        >
          {clickThroughStartCall && hole ? (
            <>
              <Button
                type="button"
                variant="ghost"
                className="pointer-events-auto absolute inset-x-0 top-0 cursor-default rounded-none bg-transparent p-0 hover:bg-transparent"
                style={{ height: hole.top }}
                aria-label="Skip tour"
                onClick={finish}
              />
              <Button
                type="button"
                variant="ghost"
                className="pointer-events-auto absolute left-0 cursor-default rounded-none bg-transparent p-0 hover:bg-transparent"
                style={{
                  top: hole.top,
                  width: hole.left,
                  height: hole.height,
                }}
                aria-label="Skip tour"
                onClick={finish}
              />
              <Button
                type="button"
                variant="ghost"
                className="pointer-events-auto absolute right-0 cursor-default rounded-none bg-transparent p-0 hover:bg-transparent"
                style={{
                  top: hole.top,
                  left: hole.left + hole.width,
                  height: hole.height,
                }}
                aria-label="Skip tour"
                onClick={finish}
              />
              <Button
                type="button"
                variant="ghost"
                className="pointer-events-auto absolute inset-x-0 bottom-0 cursor-default rounded-none bg-transparent p-0 hover:bg-transparent"
                style={{ top: hole.top + hole.height }}
                aria-label="Skip tour"
                onClick={finish}
              />
            </>
          ) : (
            <Button
              type="button"
              variant="ghost"
              className="pointer-events-auto absolute inset-0 h-auto min-h-0 w-full cursor-default rounded-none bg-transparent p-0 hover:bg-transparent"
              aria-label="Skip tour"
              onClick={finish}
            />
          )}

          {hole ? (
            <motion.div
              className={cn(
                "pointer-events-none absolute bg-transparent ring-2 ring-white/35",
                hole.shape === "panel"
                  ? "rounded-3xl"
                  : hole.shape === "chip"
                    ? "rounded-md"
                    : "rounded-full",
              )}
              initial={false}
              animate={{
                top: hole.top,
                left: hole.left,
                width: hole.width,
                height: hole.height,
              }}
              transition={motionTransition.smooth}
              style={{
                boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.4)",
              }}
            />
          ) : (
            <motion.div
              className="pointer-events-none absolute inset-0 bg-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={motionTransition.soft}
            />
          )}

          <motion.div
            className={cn(
              "pointer-events-auto absolute z-10 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-white/10 bg-white/10 p-5 text-left shadow-2xl backdrop-blur-2xl",
              !tip && "top-1/2 left-1/2",
            )}
            initial={false}
            animate={
              tip
                ? {
                    top: tip.top,
                    left: tip.left,
                    x: tip.x,
                    y: tip.y,
                    opacity: 1,
                  }
                : {
                    top: "50%",
                    left: "50%",
                    x: "-50%",
                    y: "-50%",
                    opacity: 1,
                  }
            }
            transition={motionTransition.smooth}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${firstRunPhase}-${stepIndex}-${showingWelcome ? "welcome" : "step"}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={motionTransition.soft}
              >
                <p className="type-meta text-white/65">{progressLabel}</p>
                <p className="type-body mt-2 text-sm text-white/85">{stepBody}</p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-4 flex items-center justify-between gap-3">
              {showingWelcome ? (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={startTalking}
                  >
                    Start talking
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={startQuickTour}
                  >
                    Quick tour
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={finish}
                  >
                    Skip
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={goNext}
                  >
                    {isLastStep ? "Got it" : "Next"}
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
