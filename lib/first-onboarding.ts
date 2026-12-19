/** Stored on `users.metadata` — null/absent means first onboarding not finished. */
export const FIRST_ONBOARDING_COMPLETED_AT_KEY = "first_onboarding_completed_at";

/** Overall first-run init. Does not replace companions.assistant_id. */
export const FIRST_CONVERSATION_STATUS_KEY = "first_conversation_status";

export type FirstConversationStatus =
  | "pending"
  | "attaching"
  | "ready"
  | "failed";

export type AssistantAttachStatus = FirstConversationStatus;

const FIRST_CONVERSATION_STATUSES: FirstConversationStatus[] = [
  "pending",
  "attaching",
  "ready",
  "failed",
];

export function readFirstOnboardingCompletedAt(
  metadata: unknown,
): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const value = (metadata as Record<string, unknown>)[
    FIRST_ONBOARDING_COMPLETED_AT_KEY
  ];
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function readFirstConversationStatus(
  metadata: unknown,
): FirstConversationStatus | null {
  if (!metadata || typeof metadata !== "object") return null;
  const value = (metadata as Record<string, unknown>)[
    FIRST_CONVERSATION_STATUS_KEY
  ];
  return FIRST_CONVERSATION_STATUSES.includes(value as FirstConversationStatus)
    ? (value as FirstConversationStatus)
    : null;
}

export function withFirstConversationStatus(
  metadata: unknown,
  status: FirstConversationStatus,
): Record<string, unknown> {
  const current =
    metadata && typeof metadata === "object"
      ? (metadata as Record<string, unknown>)
      : {};
  return {
    ...current,
    [FIRST_CONVERSATION_STATUS_KEY]: status,
  };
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

/** Mark voice setup complete: status ready + timestamp in one metadata object. */
export function withFirstConversationReady(
  metadata: unknown,
  completedAt: string,
): Record<string, unknown> {
  return withFirstOnboardingCompletedAt(
    withFirstConversationStatus(metadata, "ready"),
    completedAt,
  );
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
  delete current[FIRST_CONVERSATION_STATUS_KEY];
  return current;
}

/**
 * Opt-in mock: force the new-user onboarding path even for returning accounts.
 * Only `NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING=true` enables it; otherwise
 * prepareFirstConversation is first-time-only (no flag / companions / usage → new).
 */
export function isForceNewUserOnboarding() {
  return process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING === "true";
}
