"use client";

import { requestAppTourReplay, type AppTourSurface } from "@/lib/app-tour";

import { Button } from "../button";

export default function TourReplayButton({
  surface,
}: {
  surface: AppTourSurface;
}) {
  return (
    <Button
      type="button"
      variant="link"
      onClick={() => requestAppTourReplay(surface)}
      className="type-meta mx-auto mt-4 h-auto p-0 text-white/55 underline-offset-4 hover:text-white/85"
    >
      Try tour again
    </Button>
  );
}
