"use client";

import { createContext, useContext, type ReactNode } from "react";

export type ConvoStageContextValue = {
  companionId: string;
  companionName: string;
  companionScene?: string | null;
  companionAvatarUrl?: string | null;
  userAvatarUrl?: string | null;
  userPlan: "free" | "pro" | "king";
  hasAssistantId: boolean;
  isDesktop: boolean;
  loadingMute: boolean;
  loadingStart: boolean;
  loadingEnd: boolean;
  onStartCall: () => void | Promise<void>;
  onMuteToggle: () => void | Promise<void>;
  onEndCall: () => void | Promise<void>;
  onUpgrade: () => void;
  onDashboard: () => void;
  backAction?: ReactNode;
  deleteAction?: ReactNode;
  /** First-run spotlight tour after welcome bootstrap. */
  showOnboardingTour?: boolean;
};

const ConvoStageContext = createContext<ConvoStageContextValue | null>(null);

export function ConvoStageProvider({
  value,
  children,
}: {
  value: ConvoStageContextValue;
  children: ReactNode;
}) {
  return (
    <ConvoStageContext.Provider value={value}>
      {children}
    </ConvoStageContext.Provider>
  );
}

export function useConvoStage() {
  const ctx = useContext(ConvoStageContext);
  if (!ctx) {
    throw new Error("useConvoStage must be used within ConvoStageProvider");
  }
  return ctx;
}
