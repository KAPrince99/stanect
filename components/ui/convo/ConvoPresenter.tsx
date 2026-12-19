"use client";

import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { memo, useCallback, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { isAppTourOpen, subscribeAppTour } from "@/lib/app-tour";
import { motionVariants } from "@/lib/motion";
import { useConvoStore } from "@/store/use-convo-store";

import ConvoActionBar from "./ConvoActionBar";
import ConvoSpotlightTour from "./ConvoSpotlightTour";
import { useConvoStage } from "./ConvoStageContext";
import ConvoStatusHero, { ConvoStatusBadge } from "./ConvoStatusHero";
import SessionEndedModal from "./sessionEndedModal";
import {
  MobileTranscriptOverlay,
  TranscriptPanel,
} from "./TranscriptBlock";

function ConvoPresenter() {
  const {
    companionId,
    companionName,
    companionScene,
    backAction,
    deleteAction,
    showOnboardingTour,
  } = useConvoStage();
  const scene = companionScene?.trim();
  const callStatus = useConvoStore((s) => s.callStatus);
  const isCallLive =
    callStatus === "ACTIVE" || callStatus === "CONNECTING";
  const [firstRunFinished, setFirstRunFinished] = useState(false);
  const [replayOpen, setReplayOpen] = useState(false);
  const firstRunOpen =
    Boolean(showOnboardingTour) && !firstRunFinished && !isCallLive;
  const tourOpen = firstRunOpen || replayOpen;
  const tourVariant = firstRunOpen ? "first-run" : "full";
  const appTourOpen = useSyncExternalStore(
    subscribeAppTour,
    isAppTourOpen,
    () => false,
  );

  if (isCallLive && (!firstRunFinished || replayOpen)) {
    setFirstRunFinished(true);
    setReplayOpen(false);
  }

  const onTourComplete = useCallback(() => {
    setFirstRunFinished(true);
    setReplayOpen(false);
  }, []);

  const onTryTourAgain = useCallback(() => {
    setFirstRunFinished(true);
    setReplayOpen(true);
  }, []);

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col">
      <motion.main
        variants={motionVariants.fadeUp}
        initial={false}
        animate="visible"
        className="relative grid h-full min-h-0 w-full flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] overflow-hidden text-white md:rounded-3xl md:border md:border-white/10 md:bg-white/5 md:shadow-2xl md:backdrop-blur-xl lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem]"
      >
        <div className="relative z-10 flex h-full min-h-0 w-full flex-col items-center overflow-hidden px-2 pt-12 sm:pt-14">
          {backAction ? (
            <div className="absolute top-3 left-3 z-20 sm:top-4 sm:left-4 lg:hidden">
              {backAction}
            </div>
          ) : null}

          {scene ? (
            // Same top line and height as Delete and Ready (top-3/4, h-9).
            <div className="pointer-events-none absolute top-3 right-24 left-16 z-20 hidden h-9 items-center sm:top-4 sm:right-28 sm:left-[4.5rem] sm:flex lg:left-4">
              <span
                title={scene}
                className="pointer-events-auto flex min-w-0 items-center gap-1.5 text-sm font-medium type-meta text-white/65"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate capitalize">{scene}</span>
              </span>
            </div>
          ) : null}

          <div
            data-convo-chrome="status"
            className="absolute top-3 left-1/2 z-20 flex h-9 -translate-x-1/2 items-center sm:top-4"
          >
            <ConvoStatusBadge />
          </div>

          {deleteAction ? (
            <div
              data-tour="convo-delete"
              className="absolute top-3 right-3 z-20 sm:top-4 sm:right-4"
            >
              {deleteAction}
            </div>
          ) : null}

          <ConvoStatusHero />
          <ConvoActionBar />

          {!tourOpen && !isCallLive && !appTourOpen ? (
            <Button
              type="button"
              variant="link"
              onClick={onTryTourAgain}
              className="type-meta z-20 mb-3 h-auto p-0 text-white/55 underline-offset-4 hover:text-white/85"
            >
              Try tour again
            </Button>
          ) : null}
        </div>

        <div className="hidden h-full min-h-0 border-l border-white/10 lg:block">
          <TranscriptPanel
            companionId={companionId}
            companionName={companionName}
          />
        </div>
      </motion.main>

      <ConvoSpotlightTour
        open={tourOpen}
        variant={tourVariant}
        companionName={companionName}
        companionScene={companionScene}
        onComplete={onTourComplete}
      />

      <MobileTranscriptOverlay />
      <SessionEndedModal />
    </div>
  );
}

export default memo(ConvoPresenter);
