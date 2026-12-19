import { buildAssistant } from "@/lib/buildAssistant";
import {
  withFirstConversationReady,
  withFirstConversationStatus,
} from "@/lib/first-onboarding";

const COMPANION_ATTACH_SELECT =
  "id, companion_name, scene, voice, duration, country, username, assistant_id, owner_id, assistant_attach_status, assistant_attach_claimed_at";

const ATTACH_STALE_MS = 45_000;

export type EnsureCompanionAssistantResult = {
  assistantId: string | null;
  status: "pending" | "attaching" | "ready" | "failed";
};

type CompanionAttachRow = {
  id: string;
  companion_name: string;
  scene: string;
  voice: string;
  duration: string;
  country: string | null;
  username: string | null;
  assistant_id: string | null;
  owner_id: string;
  assistant_attach_status: string | null;
  assistant_attach_claimed_at: string | null;
};

type ServiceClient = Awaited<
  ReturnType<typeof import("@/lib/supa-service").getSupabaseService>
>;

function isStaleClaim(claimedAt: string | null) {
  if (!claimedAt) return true;
  const ts = Date.parse(claimedAt);
  if (Number.isNaN(ts)) return true;
  return Date.now() - ts > ATTACH_STALE_MS;
}

async function createVapiAssistant(companion: CompanionAttachRow) {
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
      "Idempotency-Key": `petra-assistant:${companion.id}`,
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

async function readCompanion(
  supabase: ServiceClient,
  companionId: string,
  ownerId: string,
) {
  const { data, error } = await supabase
    .from("companions")
    .select(COMPANION_ATTACH_SELECT)
    .eq("id", companionId)
    .eq("owner_id", ownerId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as CompanionAttachRow | null) ?? null;
}

async function writeUserInitStatus(input: {
  supabase: ServiceClient;
  ownerId: string;
  status: "pending" | "attaching" | "ready" | "failed";
  markReady?: boolean;
}) {
  const { data: user } = await input.supabase
    .from("users")
    .select("metadata")
    .eq("clerk_user_id", input.ownerId)
    .maybeSingle();

  const now = new Date().toISOString();
  const metadata =
    input.markReady && input.status === "ready"
      ? withFirstConversationReady(user?.metadata, now)
      : withFirstConversationStatus(user?.metadata, input.status);

  const { error } = await input.supabase
    .from("users")
    .update({
      metadata,
      updated_at: now,
    })
    .eq("clerk_user_id", input.ownerId);

  if (error) {
    console.error("Failed to update first conversation status:", error.message);
  }
}

async function markReady(input: {
  supabase: ServiceClient;
  companionId: string;
  ownerId: string;
  assistantId: string;
}) {
  await input.supabase
    .from("companions")
    .update({
      assistant_id: input.assistantId,
      assistant_attach_status: "ready",
    })
    .eq("id", input.companionId)
    .eq("owner_id", input.ownerId);

  await writeUserInitStatus({
    supabase: input.supabase,
    ownerId: input.ownerId,
    status: "ready",
    markReady: true,
  });
}

async function markFailed(
  supabase: ServiceClient,
  companionId: string,
  ownerId: string,
) {
  await supabase
    .from("companions")
    .update({ assistant_attach_status: "failed" })
    .eq("id", companionId)
    .eq("owner_id", ownerId)
    .is("assistant_id", null);

  await writeUserInitStatus({
    supabase,
    ownerId,
    status: "failed",
  });
}

async function claimAttach(
  supabase: ServiceClient,
  companion: CompanionAttachRow,
) {
  const now = new Date().toISOString();

  if (
    companion.assistant_attach_status === "attaching" &&
    isStaleClaim(companion.assistant_attach_claimed_at)
  ) {
    await supabase
      .from("companions")
      .update({ assistant_attach_status: "failed" })
      .eq("id", companion.id)
      .eq("owner_id", companion.owner_id)
      .eq("assistant_attach_status", "attaching")
      .is("assistant_id", null);
  }

  const { data, error } = await supabase
    .from("companions")
    .update({
      assistant_attach_status: "attaching",
      assistant_attach_claimed_at: now,
    })
    .eq("id", companion.id)
    .eq("owner_id", companion.owner_id)
    .is("assistant_id", null)
    .in("assistant_attach_status", ["pending", "failed"])
    .select(COMPANION_ATTACH_SELECT)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as CompanionAttachRow | null) ?? null;
}

/**
 * Attach a Vapi assistant to a companion. Safe under concurrent callers:
 * only the request that claims pending/failed creates the assistant.
 */
export async function attachCompanionAssistant(input: {
  companionId: string;
  ownerId: string;
}): Promise<EnsureCompanionAssistantResult> {
  const { supabase } = await import("@/lib/supa-service");
  const companion = await readCompanion(
    supabase,
    input.companionId,
    input.ownerId,
  );

  if (!companion) {
    throw new Error("Companion not found");
  }

  if (companion.assistant_id) {
    if (companion.assistant_attach_status !== "ready") {
      await markReady({
        supabase,
        companionId: companion.id,
        ownerId: companion.owner_id,
        assistantId: companion.assistant_id,
      });
    }
    return { assistantId: companion.assistant_id, status: "ready" };
  }

  const claimed = await claimAttach(supabase, companion);
  if (!claimed) {
    const latest = await readCompanion(
      supabase,
      input.companionId,
      input.ownerId,
    );
    const status =
      latest?.assistant_id
        ? "ready"
        : latest?.assistant_attach_status === "failed"
          ? "failed"
          : "attaching";
    return {
      assistantId: latest?.assistant_id ?? null,
      status,
    };
  }

  await writeUserInitStatus({
    supabase,
    ownerId: input.ownerId,
    status: "attaching",
  });

  try {
    const assistantId = await createVapiAssistant(claimed);

    const { data: saved, error: saveError } = await supabase
      .from("companions")
      .update({
        assistant_id: assistantId,
        assistant_attach_status: "ready",
      })
      .eq("id", claimed.id)
      .eq("owner_id", claimed.owner_id)
      .is("assistant_id", null)
      .select("assistant_id")
      .maybeSingle();

    if (saveError || !saved?.assistant_id) {
      const latest = await readCompanion(
        supabase,
        claimed.id,
        claimed.owner_id,
      );
      if (latest?.assistant_id) {
        await markReady({
          supabase,
          companionId: claimed.id,
          ownerId: claimed.owner_id,
          assistantId: latest.assistant_id,
        });
        return { assistantId: latest.assistant_id, status: "ready" };
      }

      console.error(
        "Vapi assistant created but companion save failed:",
        assistantId,
        saveError?.message,
      );
      await markFailed(supabase, claimed.id, claimed.owner_id);
      return { assistantId: null, status: "failed" };
    }

    await writeUserInitStatus({
      supabase,
      ownerId: claimed.owner_id,
      status: "ready",
      markReady: true,
    });

    return { assistantId, status: "ready" };
  } catch (error) {
    console.error("Companion voice setup failed:", error);
    await markFailed(supabase, claimed.id, claimed.owner_id);
    return { assistantId: null, status: "failed" };
  }
}
