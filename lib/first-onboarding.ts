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

/** Clear the flag when a new Clerk account reclaims an existing email row. */
export function withoutFirstOnboardingCompletedAt(
  metadata: unknown,
): Record<string, unknown> {
  const current =
    metadata && typeof metadata === "object"
      ? { ...(metadata as Record<string, unknown>) }
      : {};
  delete current[FIRST_ONBOARDING_COMPLETED_AT_KEY];
  return current;
}

/**
 * Opt-in mock: force the new-user onboarding path even for returning accounts.
 * Only `NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING=true` enables it; otherwise
 * bootstrap is first-time-only (no flag / companions / usage → new).
 */
export function isForceNewUserOnboarding() {
  return process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING === "true";
}
