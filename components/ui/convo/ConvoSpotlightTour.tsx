"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import TourSpotlightLayer, {
  TOUR_CARD_CLASS,
} from "@/components/ui/tour/TourSpotlightLayer";
import {
  isVisibleTourTarget,
  type Hole,
  type HoleShape,
  type TipPos,
} from "@/components/ui/tour/tour-geometry";
import {
  usePrefersReducedMotion,
  useTourHole,
} from "@/components/ui/tour/useTourHole";
import { DEFAULT_COMPANION } from "@/lib/default-companion";
import { motionTransition } from "@/lib/motion";
import { cn } from "@/lib/utils";

type TourVariant = "full" | "first-run";
type FirstRunPhase = "welcome" | "rest" | "start-only";

type TourStep = {
  target: string;
  shape: HoleShape;
  title: string;
  body: string;
};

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

function buildSteps(
  companionName: string,
  scene: string | null | undefined,
  transcript: Pick<TourStep, "target" | "shape">,
): TourStep[] {
  const name = companionName.trim() || DEFAULT_COMPANION.companion_name;
  const place = scene?.trim() || DEFAULT_COMPANION.scene;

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
  const [wasOpen, setWasOpen] = useState(open);
  const [firstRunPhase, setFirstRunPhase] = useState<FirstRunPhase>("welcome");
  const [transcript, setTranscript] = useState(resolveTranscriptStep);
  const reduceMotion = usePrefersReducedMotion();

  const steps = useMemo(
    () => buildSteps(companionName, companionScene, transcript),
    [companionName, companionScene, transcript],
  );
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
  const hole = useTourHole(
    open && Boolean(step),
    step?.target ?? null,
    step?.shape ?? null,
    reduceMotion,
  );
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
      setFirstRunPhase("welcome");
    }
  }

  useEffect(() => {
    if (!open) return;
    const syncTranscript = () => {
      const next = resolveTranscriptStep();
      setTranscript((prev) =>
        prev.target === next.target && prev.shape === next.shape ? prev : next,
      );
    };
    syncTranscript();
    window.addEventListener("resize", syncTranscript);
    return () => window.removeEventListener("resize", syncTranscript);
  }, [open]);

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
          transition={reduceMotion ? { duration: 0 } : motionTransition.soft}
          role="dialog"
          aria-modal="true"
          aria-label="Conversation tour"
        >
          <TourSpotlightLayer
            hole={hole}
            clickThrough={clickThroughStartCall}
            reduceMotion={reduceMotion}
            skipWithButton
            onSkip={finish}
          />

          <motion.div
            className={cn(TOUR_CARD_CLASS, !tip && "top-1/2 left-1/2")}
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
            transition={reduceMotion ? { duration: 0 } : motionTransition.smooth}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${firstRunPhase}-${stepIndex}-${showingWelcome ? "welcome" : "step"}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={
                  reduceMotion ? { duration: 0 } : motionTransition.soft
                }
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
