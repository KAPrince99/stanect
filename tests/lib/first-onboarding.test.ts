import { afterEach, describe, expect, it } from "vitest";

import {
  FIRST_ONBOARDING_COMPLETED_AT_KEY,
  isForceNewUserOnboarding,
  readFirstOnboardingCompletedAt,
  withFirstOnboardingCompletedAt,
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

  it("honors explicit force flag over defaults", () => {
    process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING = "true";
    expect(isForceNewUserOnboarding()).toBe(true);

    process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING = "false";
    expect(isForceNewUserOnboarding()).toBe(false);
  });

  it("defaults to NODE_ENV === development when force env is unset", () => {
    delete process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING;
    expect(isForceNewUserOnboarding()).toBe(
      process.env.NODE_ENV === "development",
    );
  });
});
