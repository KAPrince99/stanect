"use server";

import { auth } from "@clerk/nextjs/server";

import {
  attachCompanionAssistant,
  type EnsureCompanionAssistantResult,
} from "@/lib/attach-companion-assistant";

export async function ensureCompanionAssistant(
  companionId: string,
): Promise<EnsureCompanionAssistantResult> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  if (!companionId) throw new Error("Companion id is required");

  return attachCompanionAssistant({
    companionId,
    ownerId: userId,
  });
}
