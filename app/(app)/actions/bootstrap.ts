"use server";

import { after } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";

import { buildAssistant } from "@/lib/buildAssistant";
import { resolveDefaultCompanionCountry } from "@/lib/build-default-companion-country";
import { DEFAULT_COMPANION } from "@/lib/default-companion";
import {
  isForceNewUserOnboarding,
  readFirstOnboardingCompletedAt,
  withFirstOnboardingCompletedAt,
  withoutFirstOnboardingCompletedAt,
} from "@/lib/first-onboarding";
import { type PlanType } from "@/lib/plan-limits";
import { hasReachedCompanionLimit } from "@/lib/plan-utils";
import { fetchSubscriptionStatus } from "./subs";

export type BootstrapResult =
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

const USER_BOOTSTRAP_SELECT =
  "id, clerk_user_id, country, metadata, total_lifetime_seconds, plan";

type BootstrapUserRow = {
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
}): Promise<BootstrapUserRow> {
  const { supabase } = await import("@/lib/supa-service");

  // Prefer lookup over upsert: users.email is unique, so an insert that only
  // conflicts on clerk_user_id can still fail when the email already exists
  // (webhook race, or an older row for the same email).
  const { data: byClerk, error: byClerkError } = await supabase
    .from("users")
    .select(USER_BOOTSTRAP_SELECT)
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
    return byClerk as BootstrapUserRow;
  }

  if (input.email) {
    const { data: byEmail, error: byEmailError } = await supabase
      .from("users")
      .select(USER_BOOTSTRAP_SELECT)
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
        .select(USER_BOOTSTRAP_SELECT)
        .single();

      if (linkError || !linked) {
        throw new Error(
          linkError?.message || "Failed to link existing profile to Clerk user",
        );
      }

      return linked as BootstrapUserRow;
    }
  }

  const { data: created, error: createError } = await supabase
    .from("users")
    .insert({
      clerk_user_id: input.clerkUserId,
      email: input.email,
      name: input.name,
    })
    .select(USER_BOOTSTRAP_SELECT)
    .single();

  if (!createError && created) {
    return created as BootstrapUserRow;
  }

  // Concurrent webhook/bootstrap insert — re-read instead of failing.
  const { data: raced } = await supabase
    .from("users")
    .select(USER_BOOTSTRAP_SELECT)
    .eq("clerk_user_id", input.clerkUserId)
    .maybeSingle();

  if (raced) return raced as BootstrapUserRow;

  if (input.email) {
    const { data: racedEmail } = await supabase
      .from("users")
      .select(USER_BOOTSTRAP_SELECT)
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
        .select(USER_BOOTSTRAP_SELECT)
        .single();

      if (!linkError && linked) return linked as BootstrapUserRow;
    }
  }

  throw new Error(createError?.message || "Failed to ensure user profile");
}

async function markFirstOnboardingCompleted(
  clerkUserId: string,
  metadata: unknown,
) {
  const { supabase } = await import("@/lib/supa-service");
  const completedAt = new Date().toISOString();
  const { error } = await supabase
    .from("users")
    .update({
      metadata: withFirstOnboardingCompletedAt(metadata, completedAt),
      updated_at: completedAt,
    })
    .eq("clerk_user_id", clerkUserId);

  if (error) {
    console.error("Failed to mark first onboarding complete:", error.message);
  }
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

async function createVapiAssistant(companion: CompanionRow) {
  if (!process.env.VAPI_PRIVATE_KEY) {
    throw new Error("Vapi private key is not configured");
  }

  const assistantConfig = buildAssistant({
    companion_name: companion.companion_name,
    scene: companion.scene,
    voice: companion.voice,
    duration: companion.duration,
    country: companion.country,
    username: companion.username,
  });

  const vapiRes = await fetch("https://api.vapi.ai/assistant", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(assistantConfig),
  });

  if (!vapiRes.ok) {
    const errorText = await vapiRes.text();
    throw new Error(errorText || "Failed to create AI assistant");
  }

  const raw = (await vapiRes.json()) as Record<string, unknown>;
  const assistantId =
    typeof raw.id === "string" && raw.id.length > 0 ? raw.id : null;
  if (!assistantId) throw new Error("Assistant created without a valid id");
  return assistantId;
}

function scheduleAssistantAttach(companion: CompanionRow) {
  if (companion.assistant_id) return;

  after(async () => {
    try {
      const { supabase } = await import("@/lib/supa-service");
      const { data: latest } = await supabase
        .from("companions")
        .select("id, assistant_id, companion_name, scene, voice, duration, country, username, owner_id")
        .eq("id", companion.id)
        .maybeSingle();

      if (!latest || latest.assistant_id) return;

      const assistantId = await createVapiAssistant(latest as CompanionRow);
      await supabase
        .from("companions")
        .update({ assistant_id: assistantId })
        .eq("id", companion.id);
    } catch (error) {
      console.error("Background Petra voice setup failed:", error);
    }
  });
}

async function findPetra(supabase: ServiceClient, userId: string) {
  const { data, error } = await supabase
    .from("companions")
    .select(
      "id, companion_name, scene, voice, duration, country, username, assistant_id, owner_id",
    )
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
    .select(
      "id, companion_name, scene, voice, duration, country, username, assistant_id, owner_id",
    )
    .eq("owner_id", userId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data as CompanionRow[]) ?? [];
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
    })
    .select(
      "id, companion_name, scene, voice, duration, country, username, assistant_id, owner_id",
    )
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create Petra");
  }

  return data as CompanionRow;
}

function looksLikeReturningUser(input: {
  metadata: unknown;
  companionCount: number;
  totalLifetimeSeconds: number | null | undefined;
}) {
  const completedAt = readFirstOnboardingCompletedAt(input.metadata);
  const hasUsage = Number(input.totalLifetimeSeconds ?? 0) > 0;
  return Boolean(completedAt) || input.companionCount > 0 || hasUsage;
}

/**
 * True when the signed-in user still needs the /welcome bootstrap
 * (no first-onboarding flag, no companions, no usage).
 */
export async function shouldRunFirstOnboardingBootstrap(): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const { supabase } = await import("@/lib/supa-service");
  const { data: profile } = await supabase
    .from("users")
    .select("metadata, total_lifetime_seconds")
    .eq("clerk_user_id", userId)
    .maybeSingle();

  if (!profile) return true;

  const companions = await listCompanions(supabase, userId);
  return !looksLikeReturningUser({
    metadata: profile.metadata,
    companionCount: companions.length,
    totalLifetimeSeconds: profile.total_lifetime_seconds,
  });
}

/**
 * First-login bootstrap: ensure profile + Petra, then send callers to conversation.
 * Returning users (flag set, or existing companions/usage) skip Petra auto-create
 * unless the force-new-user flag is on.
 */
export async function bootstrapFirstOnboarding(): Promise<BootstrapResult> {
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
    if (!completedAt) {
      await markFirstOnboardingCompleted(userId, profile.metadata);
    }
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
      // Free tier already full — open an existing companion instead of failing.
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

  scheduleAssistantAttach(petra);

  if (!force) {
    await markFirstOnboardingCompleted(userId, profile.metadata);
  }

  return { kind: "new", companionId: petra.id };
}
