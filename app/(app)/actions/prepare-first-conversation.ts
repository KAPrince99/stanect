"use server";

import { after } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";

import { attachCompanionAssistant } from "@/lib/attach-companion-assistant";
import { resolveDefaultCompanionCountry } from "@/lib/build-default-companion-country";
import { DEFAULT_COMPANION } from "@/lib/default-companion";
import {
  isForceNewUserOnboarding,
  readFirstOnboardingCompletedAt,
  withFirstConversationReady,
  withFirstConversationStatus,
  withoutFirstOnboardingCompletedAt,
} from "@/lib/first-onboarding";
import { type PlanType } from "@/lib/plan-limits";
import { hasReachedCompanionLimit } from "@/lib/plan-utils";
import { fetchSubscriptionStatus } from "./subs";

export type PrepareFirstConversationResult =
  | { kind: "returning" }
  | { kind: "new"; companionId: string };

type CompanionRow = {
  id: string;
  companion_name: string;
  scene: string;
  voice: string;
  duration: string;
  country: string | null;
  username: string | null;
  assistant_id: string | null;
  owner_id: string;
};

const USER_PROFILE_SELECT =
  "id, clerk_user_id, country, metadata, total_lifetime_seconds, plan";

const COMPANION_SELECT =
  "id, companion_name, scene, voice, duration, country, username, assistant_id, owner_id";

type UserProfileRow = {
  id: string;
  clerk_user_id: string;
  country: string | null;
  metadata: unknown;
  total_lifetime_seconds: number | null;
  plan: string | null;
};

async function ensureUserRow(input: {
  clerkUserId: string;
  email: string | null;
  name: string | null;
}): Promise<UserProfileRow> {
  const { supabase } = await import("@/lib/supa-service");

  // Prefer lookup over upsert: users.email is unique, so an insert that only
  // conflicts on clerk_user_id can still fail when the email already exists
  // (webhook race, or an older row for the same email).
  const { data: byClerk, error: byClerkError } = await supabase
    .from("users")
    .select(USER_PROFILE_SELECT)
    .eq("clerk_user_id", input.clerkUserId)
    .maybeSingle();

  if (byClerkError) {
    throw new Error(byClerkError.message || "Failed to load user profile");
  }

  if (byClerk) {
    if (input.name || input.email) {
      await supabase
        .from("users")
        .update({
          ...(input.name ? { name: input.name } : {}),
          ...(input.email ? { email: input.email } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("clerk_user_id", input.clerkUserId);
    }
    return byClerk as UserProfileRow;
  }

  if (input.email) {
    const { data: byEmail, error: byEmailError } = await supabase
      .from("users")
      .select(USER_PROFILE_SELECT)
      .eq("email", input.email)
      .maybeSingle();

    if (byEmailError) {
      throw new Error(byEmailError.message || "Failed to load user by email");
    }

    if (byEmail) {
      // New Clerk account + existing email row (re-signup): do not inherit the
      // previous account's first-onboarding flag or usage, or they skip Petra.
      const { data: linked, error: linkError } = await supabase
        .from("users")
        .update({
          clerk_user_id: input.clerkUserId,
          ...(input.name ? { name: input.name } : {}),
          metadata: withoutFirstOnboardingCompletedAt(byEmail.metadata),
          total_lifetime_seconds: 0,
          updated_at: new Date().toISOString(),
        })
        .eq("id", byEmail.id)
        .select(USER_PROFILE_SELECT)
        .single();

      if (linkError || !linked) {
        throw new Error(
          linkError?.message || "Failed to link existing profile to Clerk user",
        );
      }

      return linked as UserProfileRow;
    }
  }

  const { data: created, error: createError } = await supabase
    .from("users")
    .insert({
      clerk_user_id: input.clerkUserId,
      email: input.email,
      name: input.name,
    })
    .select(USER_PROFILE_SELECT)
    .single();

  if (!createError && created) {
    return created as UserProfileRow;
  }

  // Concurrent webhook insert — re-read instead of failing.
  const { data: raced } = await supabase
    .from("users")
    .select(USER_PROFILE_SELECT)
    .eq("clerk_user_id", input.clerkUserId)
    .maybeSingle();

  if (raced) return raced as UserProfileRow;

  if (input.email) {
    const { data: racedEmail } = await supabase
      .from("users")
      .select(USER_PROFILE_SELECT)
      .eq("email", input.email)
      .maybeSingle();
    if (racedEmail) {
      const { data: linked, error: linkError } = await supabase
        .from("users")
        .update({
          clerk_user_id: input.clerkUserId,
          ...(input.name ? { name: input.name } : {}),
          metadata: withoutFirstOnboardingCompletedAt(racedEmail.metadata),
          total_lifetime_seconds: 0,
          updated_at: new Date().toISOString(),
        })
        .eq("id", racedEmail.id)
        .select(USER_PROFILE_SELECT)
        .single();

      if (!linkError && linked) return linked as UserProfileRow;
    }
  }

  throw new Error(createError?.message || "Failed to ensure user profile");
}

async function writeUserMetadata(
  clerkUserId: string,
  metadata: Record<string, unknown>,
) {
  const { supabase } = await import("@/lib/supa-service");
  const { error } = await supabase
    .from("users")
    .update({
      metadata,
      updated_at: new Date().toISOString(),
    })
    .eq("clerk_user_id", clerkUserId);

  if (error) {
    console.error("Failed to update first conversation metadata:", error.message);
  }
}

function scheduleAssistantAttach(companion: CompanionRow) {
  if (companion.assistant_id) return;

  after(async () => {
    try {
      await attachCompanionAssistant({
        companionId: companion.id,
        ownerId: companion.owner_id,
      });
    } catch (error) {
      console.error("Background Petra voice setup failed:", error);
    }
  });
}

type ServiceClient = Awaited<
  ReturnType<typeof import("@/lib/supa-service").getSupabaseService>
>;

async function resolveAvatarId(supabase: ServiceClient) {
  const { data: avatar, error } = await supabase
    .from("avatars")
    .select("id")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error("Failed to resolve default avatar");
  if (!avatar?.id) throw new Error("No avatars available for companion creation");
  return avatar.id as string;
}

async function findPetra(supabase: ServiceClient, userId: string) {
  const { data, error } = await supabase
    .from("companions")
    .select(COMPANION_SELECT)
    .eq("owner_id", userId)
    .eq("companion_name", DEFAULT_COMPANION.companion_name)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as CompanionRow | null) ?? null;
}

async function listCompanions(supabase: ServiceClient, userId: string) {
  const { data, error } = await supabase
    .from("companions")
    .select(COMPANION_SELECT)
    .eq("owner_id", userId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data as CompanionRow[]) ?? [];
}

function isUniqueViolation(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return (
    error.code === "23505" ||
    Boolean(error.message?.toLowerCase().includes("duplicate"))
  );
}

async function createPetraCompanion(input: {
  supabase: ServiceClient;
  userId: string;
  username?: string | null;
  country: string;
}) {
  const avatarId = await resolveAvatarId(input.supabase);
  const { data, error } = await input.supabase
    .from("companions")
    .insert({
      avatar_id: avatarId,
      companion_name: DEFAULT_COMPANION.companion_name,
      scene: DEFAULT_COMPANION.scene,
      voice: DEFAULT_COMPANION.voice,
      duration: DEFAULT_COMPANION.duration,
      country: input.country,
      owner_id: input.userId,
      username: input.username,
      assistant_attach_status: "pending",
    })
    .select(COMPANION_SELECT)
    .single();

  if (data) return data as CompanionRow;

  if (isUniqueViolation(error)) {
    const existing = await findPetra(input.supabase, input.userId);
    if (existing) return existing;

    // Re-list companions for this owner after the unique-index conflict.
    const companions = await listCompanions(input.supabase, input.userId);
    const namedPetra = companions.find(
      (row) => row.companion_name === DEFAULT_COMPANION.companion_name,
    );
    if (namedPetra) return namedPetra;
    if (companions[0]) return companions[0];
  }

  throw new Error(error?.message || "Failed to create Petra");
}

/**
 * First-login setup: ensure profile + Petra row, then send callers to conversation.
 * Voice attach happens after redirect. Returning users skip Petra auto-create
 * unless the force-new-user flag is on for an empty account.
 */
export async function prepareFirstConversation(): Promise<PrepareFirstConversationResult> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await currentUser();
  const email =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses?.[0]?.emailAddress ??
    null;
  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() || null;

  const profile = await ensureUserRow({
    clerkUserId: userId,
    email,
    name,
  });

  const { supabase } = await import("@/lib/supa-service");
  const companions = await listCompanions(supabase, userId);
  const force = isForceNewUserOnboarding();
  const completedAt = readFirstOnboardingCompletedAt(profile.metadata);
  const hasUsage = Number(profile.total_lifetime_seconds ?? 0) > 0;

  // Already has companions → never send them through the first-run caller redirect again.
  if (companions.length > 0) {
    return { kind: "returning" };
  }

  // Empty account with completed flag / usage — skip unless force-new is on.
  if (!force && (completedAt || hasUsage)) {
    return { kind: "returning" };
  }

  let petra = await findPetra(supabase, userId);

  if (!petra) {
    const sub = await fetchSubscriptionStatus(userId);
    const userPlan = (sub?.plan || profile.plan || "free") as PlanType;
    const atLimit = hasReachedCompanionLimit(companions.length, userPlan);

    if (atLimit) {
      petra = companions[0] ?? null;
      if (!petra) {
        throw new Error("Companion limit reached and no companion available");
      }
    } else {
      const country = resolveDefaultCompanionCountry({
        userCountry: profile.country,
        clerkPublicMetadata: (user?.publicMetadata ?? null) as Record<
          string,
          unknown
        > | null,
      });
      petra = await createPetraCompanion({
        supabase,
        userId,
        username: user?.firstName,
        country,
      });
    }
  }

  if (petra.assistant_id) {
    await writeUserMetadata(
      userId,
      withFirstConversationReady(profile.metadata, new Date().toISOString()),
    );
  } else {
    await writeUserMetadata(
      userId,
      withFirstConversationStatus(profile.metadata, "pending"),
    );
    scheduleAssistantAttach(petra);
  }

  return { kind: "new", companionId: petra.id };
}
