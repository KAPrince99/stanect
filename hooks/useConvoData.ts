"use client";

import { useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { getSingleCompanion, getUser } from "@/app/(app)/actions/actions";
import { ensureCompanionAssistant } from "@/app/(app)/actions/ensure-companion-assistant";
import { fetchSubscriptionStatus } from "@/app/(app)/actions/subs";

export type UserPlan = "free" | "pro" | "king";

export const FALLBACK_USER_AVATAR = "/avatars/avatar_0.jpg";

function normalizeUserPlan(plan: unknown): UserPlan {
  return plan === "pro" || plan === "king" ? plan : "free";
}

export function useConvoData(id: string) {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const attachStartedFor = useRef<string | null>(null);

  const { data: companion, isLoading: isCompanionLoading } = useQuery({
    queryKey: ["companions", id],
    queryFn: () => getSingleCompanion(id),
    staleTime: Infinity,
    // Voice attach can finish after first paint — keep polling until ready.
    refetchInterval: (query) =>
      query.state.data && !query.state.data.assistant_id ? 1500 : false,
  });

  const { data: subscriptionData, isLoading: isSubscriptionLoading } = useQuery(
    {
      queryKey: ["userPlan", user?.id],
      queryFn: () => fetchSubscriptionStatus(user?.id || ""),
      enabled: !!user?.id,
    },
  );

  // Same key as the sidebar and profile, so this reuses their cached account.
  // The picture is cosmetic: it never holds the call screen back.
  const { data: profile } = useQuery({
    queryKey: ["users", user?.id],
    queryFn: () => getUser(),
    enabled: !!user?.id,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (!companion?.id || companion.assistant_id) return;
    if (attachStartedFor.current === companion.id) return;
    attachStartedFor.current = companion.id;

    void ensureCompanionAssistant(companion.id)
      .then(() =>
        queryClient.invalidateQueries({ queryKey: ["companions", id] }),
      )
      .catch(() => {
        attachStartedFor.current = null;
      });
  }, [companion?.id, companion?.assistant_id, id, queryClient]);

  const retryVoiceAttach = async () => {
    if (!companion?.id) return;
    attachStartedFor.current = companion.id;
    await ensureCompanionAssistant(companion.id);
    await queryClient.invalidateQueries({ queryKey: ["companions", id] });
  };

  return {
    companion: companion ?? null,
    isLoading: isCompanionLoading || isSubscriptionLoading,
    userPlan: normalizeUserPlan(subscriptionData?.plan),
    userAvatarUrl:
      profile?.profile_picture || user?.imageUrl || FALLBACK_USER_AVATAR,
    retryVoiceAttach,
  };
}
