import type { ConvoStageContextValue } from "@/components/ui/convo/ConvoStageContext";
import { useConvoStore } from "@/store/use-convo-store";
import { vi } from "vitest";

export function resetConvoStore() {
  localStorage.removeItem("stanect-convo-sync");
  localStorage.removeItem("stanect:lastCompanionId");
  useConvoStore.setState({
    callStatus: "INACTIVE",
    isMuted: false,
    speaker: null,
    localVoiceActive: false,
    messages: [],
    timeLeft: null,
    showEndModal: false,
    showTranscript: false,
    activeCallId: null,
    companionId: null,
    transcriptReady: true,
  });
}

export function convoStage(
  overrides: Partial<ConvoStageContextValue> = {},
): ConvoStageContextValue {
  return {
    companionId: "c1",
    companionName: "Mia",
    userPlan: "free",
    hasAssistantId: true,
    assistantAttachStatus: "ready",
    voiceRetrying: false,
    isDesktop: false,
    loadingMute: false,
    loadingStart: false,
    loadingEnd: false,
    onStartCall: vi.fn(),
    onMuteToggle: vi.fn(),
    onEndCall: vi.fn(),
    onRetryVoice: vi.fn(),
    onUpgrade: vi.fn(),
    onDashboard: vi.fn(),
    showOnboardingTour: false,
    ...overrides,
  };
}
