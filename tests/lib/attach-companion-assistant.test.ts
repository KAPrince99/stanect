import { beforeEach, describe, expect, it, vi } from "vitest";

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
  assistant_attach_status: string | null;
  assistant_attach_claimed_at: string | null;
};

type UserRow = {
  clerk_user_id: string;
  metadata: Record<string, unknown>;
};

const { db, fetchMock, createMockClient } = vi.hoisted(() => {
  const db = {
    users: [] as UserRow[],
    companions: [] as CompanionRow[],
    failAssistantSave: false,
  };

  function matches(
    row: Record<string, unknown>,
    filters: Array<{ col: string; op: "eq" | "is" | "in"; val: unknown }>,
  ) {
    return filters.every((filter) => {
      const value = row[filter.col];
      if (filter.op === "eq") return value === filter.val;
      if (filter.op === "is") return value === filter.val;
      if (filter.op === "in") {
        return Array.isArray(filter.val) && filter.val.includes(value);
      }
      return true;
    });
  }

  function createQuery(table: "users" | "companions") {
    const filters: Array<{ col: string; op: "eq" | "is" | "in"; val: unknown }> =
      [];
    let payload: Record<string, unknown> | null = null;
    let mode: "select" | "update" = "select";
    let returning = false;

    const api = {
      select() {
        returning = mode === "update";
        return api;
      },
      eq(col: string, val: unknown) {
        filters.push({ col, op: "eq", val });
        return api;
      },
      is(col: string, val: unknown) {
        filters.push({ col, op: "is", val });
        return api;
      },
      in(col: string, val: unknown) {
        filters.push({ col, op: "in", val });
        return api;
      },
      async maybeSingle() {
        const rows =
          table === "users"
            ? db.users.filter((row) =>
                matches(row as unknown as Record<string, unknown>, filters),
              )
            : db.companions.filter((row) =>
                matches(row as unknown as Record<string, unknown>, filters),
              );

        if (mode === "update" && payload) {
          if (
            table === "companions" &&
            db.failAssistantSave &&
            payload.assistant_id
          ) {
            return { data: null, error: { message: "save failed" } };
          }
          const updated = rows.map((row) => Object.assign(row, payload));
          return { data: updated[0] ?? null, error: null };
        }

        return { data: rows[0] ?? null, error: null };
      },
      then(
        resolve: (value: { data: unknown; error: null }) => unknown,
        reject?: (reason: unknown) => unknown,
      ) {
        return api.maybeSingle().then(
          (result) =>
            resolve({
              data: returning ? result.data : null,
              error: result.error,
            }),
          reject,
        );
      },
    };

    return {
      select() {
        mode = "select";
        return api;
      },
      update(next: Record<string, unknown>) {
        mode = "update";
        payload = next;
        return api;
      },
    };
  }

  return {
    db,
    fetchMock: vi.fn(),
    createMockClient: () => ({
      from(table: string) {
        if (table !== "users" && table !== "companions") {
          throw new Error(`Unexpected table ${table}`);
        }
        return createQuery(table);
      },
    }),
  };
});

vi.mock("@/lib/supa-service", () => ({
  get supabase() {
    return createMockClient();
  },
  getSupabaseService: () => createMockClient(),
}));

vi.mock("@/lib/buildAssistant", () => ({
  buildAssistant: vi.fn(() => ({ name: "Petra" })),
}));

import { attachCompanionAssistant } from "@/lib/attach-companion-assistant";
import {
  FIRST_CONVERSATION_STATUS_KEY,
  FIRST_ONBOARDING_COMPLETED_AT_KEY,
} from "@/lib/first-onboarding";

function petra(overrides: Partial<CompanionRow> = {}): CompanionRow {
  return {
    id: "petra_1",
    companion_name: "Petra",
    scene: "café",
    voice: "female",
    duration: "2",
    country: "Earth",
    username: "Ada",
    assistant_id: null,
    owner_id: "clerk_1",
    assistant_attach_status: "pending",
    assistant_attach_claimed_at: null,
    ...overrides,
  };
}

describe("attachCompanionAssistant", () => {
  beforeEach(() => {
    db.users = [{ clerk_user_id: "clerk_1", metadata: {} }];
    db.companions = [petra()];
    db.failAssistantSave = false;
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    process.env.VAPI_PRIVATE_KEY = "vapi_test_key";
  });

  it("reuses an existing assistant id without calling Vapi", async () => {
    db.companions[0] = petra({
      assistant_id: "asst_existing",
      assistant_attach_status: "ready",
    });

    await expect(
      attachCompanionAssistant({ companionId: "petra_1", ownerId: "clerk_1" }),
    ).resolves.toEqual({ assistantId: "asst_existing", status: "ready" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates one Vapi assistant and stamps ready metadata after save", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ id: "asst_new" }),
    });

    await expect(
      attachCompanionAssistant({ companionId: "petra_1", ownerId: "clerk_1" }),
    ).resolves.toEqual({ assistantId: "asst_new", status: "ready" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      headers: expect.objectContaining({
        "Idempotency-Key": "petra-assistant:petra_1",
      }),
    });
    expect(db.companions[0]?.assistant_id).toBe("asst_new");
    expect(db.companions[0]?.assistant_attach_status).toBe("ready");
    expect(db.users[0]?.metadata[FIRST_CONVERSATION_STATUS_KEY]).toBe("ready");
    expect(db.users[0]?.metadata[FIRST_ONBOARDING_COMPLETED_AT_KEY]).toBeTruthy();
  });

  it("does not create a second assistant when another request already claimed attach", async () => {
    db.companions[0] = petra({
      assistant_attach_status: "attaching",
      assistant_attach_claimed_at: new Date().toISOString(),
    });

    await expect(
      attachCompanionAssistant({ companionId: "petra_1", ownerId: "clerk_1" }),
    ).resolves.toEqual({ assistantId: null, status: "attaching" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("retries after a failed attach", async () => {
    db.companions[0] = petra({ assistant_attach_status: "failed" });
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ id: "asst_retry" }),
    });

    await expect(
      attachCompanionAssistant({ companionId: "petra_1", ownerId: "clerk_1" }),
    ).resolves.toEqual({ assistantId: "asst_retry", status: "ready" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("marks failed and leaves completed_at empty when Vapi fails", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      text: async () => "vapi down",
    });

    await expect(
      attachCompanionAssistant({ companionId: "petra_1", ownerId: "clerk_1" }),
    ).resolves.toEqual({ assistantId: null, status: "failed" });
    expect(db.companions[0]?.assistant_attach_status).toBe("failed");
    expect(db.companions[0]?.assistant_id).toBeNull();
    expect(db.users[0]?.metadata[FIRST_CONVERSATION_STATUS_KEY]).toBe("failed");
    expect(
      db.users[0]?.metadata[FIRST_ONBOARDING_COMPLETED_AT_KEY],
    ).toBeUndefined();
  });

  it("does not stamp completed_at when the assistant id cannot be saved", async () => {
    db.failAssistantSave = true;
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ id: "asst_unsaved" }),
    });

    await expect(
      attachCompanionAssistant({ companionId: "petra_1", ownerId: "clerk_1" }),
    ).resolves.toEqual({ assistantId: null, status: "failed" });
    expect(
      db.users[0]?.metadata[FIRST_ONBOARDING_COMPLETED_AT_KEY],
    ).toBeUndefined();
  });

  it("reclaims a stale attaching lock", async () => {
    db.companions[0] = petra({
      assistant_attach_status: "attaching",
      assistant_attach_claimed_at: new Date(Date.now() - 60_000).toISOString(),
    });
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ id: "asst_stale" }),
    });

    await expect(
      attachCompanionAssistant({ companionId: "petra_1", ownerId: "clerk_1" }),
    ).resolves.toEqual({ assistantId: "asst_stale", status: "ready" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
