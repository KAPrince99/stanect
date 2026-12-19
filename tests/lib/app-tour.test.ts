import { beforeEach, describe, expect, it } from "vitest";

import {
  clearAppTourPending,
  isAppTourPending,
  isAppTourSeen,
  isConversationPath,
  isFirstCallEnded,
  isFirstConversationStarted,
  markAppTourSeen,
  markFirstCallEnded,
  markFirstConversationStarted,
  resetAppTourState,
} from "@/lib/app-tour";

describe("app tour persistence", () => {
  beforeEach(() => {
    resetAppTourState();
  });

  it("marks the first conversation and pending dashboard tour after the first call", () => {
    expect(isFirstConversationStarted()).toBe(false);
    markFirstConversationStarted();
    expect(isFirstConversationStarted()).toBe(true);

    markFirstCallEnded();
    expect(isFirstCallEnded()).toBe(true);
    expect(isAppTourPending()).toBe(true);

    markAppTourSeen("dashboard");
    clearAppTourPending();
    expect(isAppTourSeen("dashboard")).toBe(true);
    expect(isAppTourPending()).toBe(false);
  });

  it("treats companion call routes as conversation paths", () => {
    expect(isConversationPath("/dashboard/abc")).toBe(true);
    expect(isConversationPath("/dashboard")).toBe(false);
    expect(isConversationPath("/pricing")).toBe(false);
  });
});
