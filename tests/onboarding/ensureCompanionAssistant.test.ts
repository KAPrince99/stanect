import { beforeEach, describe, expect, it, vi } from "vitest";

const { auth, attachCompanionAssistant } = vi.hoisted(() => ({
  auth: vi.fn(),
  attachCompanionAssistant: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth,
}));

vi.mock("@/lib/attach-companion-assistant", () => ({
  attachCompanionAssistant,
}));

import { ensureCompanionAssistant } from "@/app/(app)/actions/ensure-companion-assistant";

describe("ensureCompanionAssistant", () => {
  beforeEach(() => {
    auth.mockReset();
    attachCompanionAssistant.mockReset();
  });

  it("rejects unauthenticated callers", async () => {
    auth.mockResolvedValue({ userId: null });

    await expect(ensureCompanionAssistant("petra_1")).rejects.toThrow(
      "Unauthorized",
    );
    expect(attachCompanionAssistant).not.toHaveBeenCalled();
  });

  it("attaches using the signed-in owner id", async () => {
    auth.mockResolvedValue({ userId: "clerk_1" });
    attachCompanionAssistant.mockResolvedValue({
      assistantId: "asst_1",
      status: "ready",
    });

    await expect(ensureCompanionAssistant("petra_1")).resolves.toEqual({
      assistantId: "asst_1",
      status: "ready",
    });
    expect(attachCompanionAssistant).toHaveBeenCalledWith({
      companionId: "petra_1",
      ownerId: "clerk_1",
    });
  });
});
