/** Stored on `users.metadata` — null/absent means first onboarding not finished. */
export const FIRST_ONBOARDING_COMPLETED_AT_KEY = "first_onboarding_completed_at";

export function readFirstOnboardingCompletedAt(
  metadata: unknown,
): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const value = (metadata as Record<string, unknown>)[
    FIRST_ONBOARDING_COMPLETED_AT_KEY
  ];
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function withFirstOnboardingCompletedAt(
  metadata: unknown,
  completedAt: string,
): Record<string, unknown> {
  const current =
    metadata && typeof metadata === "object"
      ? (metadata as Record<string, unknown>)
      : {};
  return {
    ...current,
    [FIRST_ONBOARDING_COMPLETED_AT_KEY]: completedAt,
  };
}

/**
 * Dev mock: every sign-in runs the new-user path.
 * - Explicit `true` / `false` wins.
 * - Otherwise defaults on in `development` so local sign-out → sign-in previews the flow.
 */
export function isForceNewUserOnboarding() {
  const raw = process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING;
  if (raw === "true") return true;
  if (raw === "false") return false;
  return process.env.NODE_ENV === "development";
}
