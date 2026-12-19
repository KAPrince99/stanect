import { afterEach, describe, expect, it } from "vitest";

import {
  FIRST_CONVERSATION_STATUS_KEY,
  FIRST_ONBOARDING_COMPLETED_AT_KEY,
  isForceNewUserOnboarding,
  readFirstConversationStatus,
  readFirstOnboardingCompletedAt,
  withFirstConversationReady,
  withFirstConversationStatus,
  withFirstOnboardingCompletedAt,
  withoutFirstOnboardingCompletedAt,
} from "@/lib/first-onboarding";

describe("first onboarding metadata", () => {
  const originalForce = process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING;

  afterEach(() => {
    if (originalForce === undefined) {
      delete process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING;
    } else {
      process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING = originalForce;
    }
  });

  it("reads completed timestamp from metadata", () => {
    expect(readFirstOnboardingCompletedAt(null)).toBeNull();
    expect(
      readFirstOnboardingCompletedAt({
        [FIRST_ONBOARDING_COMPLETED_AT_KEY]: "2026-03-17T12:00:00.000Z",
      }),
    ).toBe("2026-03-17T12:00:00.000Z");
  });

  it("merges the completed flag into metadata", () => {
    expect(
      withFirstOnboardingCompletedAt(
        { favorite_companion_ids: ["c1"] },
        "2026-03-17T12:00:00.000Z",
      ),
    ).toEqual({
      favorite_companion_ids: ["c1"],
      [FIRST_ONBOARDING_COMPLETED_AT_KEY]: "2026-03-17T12:00:00.000Z",
    });
  });

  it("clears the completed flag while keeping other metadata", () => {
    expect(
      withoutFirstOnboardingCompletedAt({
        favorite_companion_ids: ["c1"],
        [FIRST_ONBOARDING_COMPLETED_AT_KEY]: "2026-03-17T12:00:00.000Z",
        [FIRST_CONVERSATION_STATUS_KEY]: "ready",
      }),
    ).toEqual({
      favorite_companion_ids: ["c1"],
    });
  });

  it("writes ready status and completed timestamp together", () => {
    expect(readFirstConversationStatus({ [FIRST_CONVERSATION_STATUS_KEY]: "pending" })).toBe(
      "pending",
    );
    expect(
      withFirstConversationReady(
        withFirstConversationStatus({}, "attaching"),
        "2026-03-17T12:00:00.000Z",
      ),
    ).toEqual({
      [FIRST_CONVERSATION_STATUS_KEY]: "ready",
      [FIRST_ONBOARDING_COMPLETED_AT_KEY]: "2026-03-17T12:00:00.000Z",
    });
  });

  it("is off unless force env is explicitly true", () => {
    process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING = "true";
    expect(isForceNewUserOnboarding()).toBe(true);

    process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING = "false";
    expect(isForceNewUserOnboarding()).toBe(false);

    delete process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING;
    expect(isForceNewUserOnboarding()).toBe(false);
  });
});
