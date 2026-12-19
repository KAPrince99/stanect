"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

import { Button } from "@/components/ui/button";
import { motionTransition } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { AppTourStep } from "./appTourSteps";
import TourSpotlightLayer, { TOUR_CARD_CLASS } from "./TourSpotlightLayer";
import { queryVisibleTourTarget, resolveVisibleTarget, tipPlacement } from "./tour-geometry";
import { usePrefersReducedMotion, useTourHole } from "./useTourHole";

interface SpotlightTourProps {
  open: boolean;
  steps: AppTourStep[];
  label: string;
  onComplete: () => void;
}

function focusableIn(root: HTMLElement) {
  return [
    ...root.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    ),
  ].filter((el) => !el.hasAttribute("disabled") && el.tabIndex !== -1);
}

export default function SpotlightTour({
  open,
  steps,
  label,
  onComplete,
}: SpotlightTourProps) {
  const bodyId = useId();
  const progressId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  const reduceMotion = usePrefersReducedMotion();

  const step = steps[stepIndex] ?? steps[0];
  const isLastStep = stepIndex >= steps.length - 1;
  const hole = useTourHole(
    open && Boolean(step),
    step?.target ?? null,
    step?.shape ?? null,
    reduceMotion,
  );
  const clickThrough = Boolean(step?.clickThrough && hole);
  const tip = hole ? tipPlacement(hole) : null;
  const progressLabel = `${stepIndex + 1} of ${steps.length} · ${step?.title ?? label}`;

  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) {
      setStepIndex(0);
    }
  }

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

  const goBack = useCallback(() => {
    setStepIndex((value) => Math.max(0, value - 1));
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const frame = window.requestAnimationFrame(() => {
      const card = cardRef.current;
      if (!card) return;
      const primary = card.querySelector<HTMLElement>("[data-tour-primary]");
      (primary ?? card).focus();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      restoreFocusRef.current?.focus?.();
    };
  }, [open, stepIndex]);

  useEffect(() => {
    if (!open || !clickThrough || !step) return;
    const selector = resolveVisibleTarget(step.target);
    const target = selector ? queryVisibleTourTarget(selector) : null;
    if (!target) return;
    const onTargetClick = () => finish();
    target.addEventListener("click", onTargetClick);
    return () => target.removeEventListener("click", onTargetClick);
  }, [clickThrough, finish, open, step]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        finish();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
        return;
      }
      if (event.key === "ArrowLeft" && stepIndex > 0) {
        event.preventDefault();
        goBack();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finish, goBack, goNext, open, stepIndex]);

  const trapTab = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const card = cardRef.current;
    if (!card) return;
    const nodes = focusableIn(card);
    if (nodes.length === 0) {
      event.preventDefault();
      card.focus();
      return;
    }
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <AnimatePresence>
      {open && step ? (
        <motion.div
          key="app-spotlight"
          className="pointer-events-none fixed inset-0 z-[200]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : motionTransition.soft}
        >
          <TourSpotlightLayer
            hole={hole}
            clickThrough={clickThrough}
            reduceMotion={reduceMotion}
            skipWithButton
            onSkip={finish}
          />

          <motion.div
            ref={cardRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            aria-describedby={`${bodyId} ${progressId}`}
            tabIndex={-1}
            onKeyDown={trapTab}
            className={cn(
              TOUR_CARD_CLASS,
              "outline-none",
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
            transition={reduceMotion ? { duration: 0 } : motionTransition.smooth}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={stepIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={
                  reduceMotion ? { duration: 0 } : motionTransition.soft
                }
              >
                <p id={progressId} className="type-meta text-white/65">
                  {progressLabel}
                </p>
                <p id={bodyId} className="type-body mt-2 text-sm text-white/85">
                  {step.body}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-4 flex items-center justify-between gap-3">
              <Button type="button" variant="secondary" size="sm" onClick={finish}>
                Skip
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                data-tour-primary=""
                onClick={goNext}
              >
                {isLastStep ? "Got it" : "Next"}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
