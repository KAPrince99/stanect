"use client";

import { motion } from "framer-motion";
import { memo, useId } from "react";

import { Button } from "@/components/ui/button";
import { motionTransition } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { Hole } from "./tour-geometry";

export const TOUR_CARD_CLASS =
  "pointer-events-auto absolute z-10 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-white/10 bg-white/10 p-5 text-left shadow-2xl backdrop-blur-2xl";

export const TOUR_DIM_COLOR = "rgba(0, 0, 0, 0.4)";

function holeRadiusPx(hole: Hole) {
  if (hole.shape === "panel") return 24;
  if (hole.shape === "chip") return 6;
  return Math.min(hole.width, hole.height) / 2;
}

interface TourSpotlightLayerProps {
  hole: Hole | null;
  clickThrough?: boolean;
  reduceMotion?: boolean;
  skipWithButton?: boolean;
  onSkip: () => void;
}

function TourSpotlightLayer({
  hole,
  clickThrough = false,
  reduceMotion = false,
  skipWithButton = false,
  onSkip,
}: TourSpotlightLayerProps) {
  const maskId = `tour-hole-${useId().replace(/:/g, "")}`;
  const skipClass =
    "pointer-events-auto absolute cursor-default rounded-none bg-transparent p-0 hover:bg-transparent";

  const SkipPane = skipWithButton ? Button : "div";
  const skipProps = skipWithButton
    ? ({
        type: "button" as const,
        variant: "ghost" as const,
        "aria-label": "Skip tour",
      } as const)
    : {};
  const radius = hole ? holeRadiusPx(hole) : 0;

  return (
    <>
      {clickThrough && hole ? (
        <>
          <SkipPane
            {...skipProps}
            className={cn(
              skipClass,
              "inset-x-0 top-0",
              skipWithButton && "h-auto min-h-0",
            )}
            style={{ height: hole.top }}
            onClick={onSkip}
          />
          <SkipPane
            {...skipProps}
            className={cn(skipClass, "left-0")}
            style={{
              top: hole.top,
              width: hole.left,
              height: hole.height,
            }}
            onClick={onSkip}
          />
          <SkipPane
            {...skipProps}
            className={cn(skipClass, "right-0")}
            style={{
              top: hole.top,
              left: hole.left + hole.width,
              height: hole.height,
            }}
            onClick={onSkip}
          />
          <SkipPane
            {...skipProps}
            className={cn(skipClass, "inset-x-0 bottom-0")}
            style={{ top: hole.top + hole.height }}
            onClick={onSkip}
          />
        </>
      ) : (
        <SkipPane
          {...skipProps}
          className={cn(skipClass, "inset-0 h-auto min-h-0 w-full")}
          onClick={onSkip}
        />
      )}

      {hole ? (
        <svg
          aria-hidden
          data-tour-dim=""
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <mask id={maskId} maskUnits="userSpaceOnUse">
              <rect width="100%" height="100%" fill="white" />
              <motion.rect
                fill="black"
                initial={false}
                animate={{
                  x: hole.left,
                  y: hole.top,
                  width: hole.width,
                  height: hole.height,
                  rx: radius,
                  ry: radius,
                }}
                transition={
                  reduceMotion ? { duration: 0 } : motionTransition.smooth
                }
              />
            </mask>
          </defs>
          <rect
            width="100%"
            height="100%"
            fill={TOUR_DIM_COLOR}
            mask={`url(#${maskId})`}
          />
          <motion.rect
            data-tour-hole=""
            fill="none"
            stroke="rgba(255, 255, 255, 0.35)"
            strokeWidth="2"
            initial={false}
            animate={{
              x: hole.left + 1,
              y: hole.top + 1,
              width: Math.max(0, hole.width - 2),
              height: Math.max(0, hole.height - 2),
              rx: Math.max(0, radius - 1),
              ry: Math.max(0, radius - 1),
            }}
            transition={reduceMotion ? { duration: 0 } : motionTransition.smooth}
          />
        </svg>
      ) : (
        <motion.div
          aria-hidden
          data-tour-dim=""
          className="pointer-events-none absolute inset-0 bg-black/40"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={reduceMotion ? { duration: 0 } : motionTransition.soft}
        />
      )}
    </>
  );
}

export default memo(TourSpotlightLayer);
