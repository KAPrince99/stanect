import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type UserRow = {
  id: string;
  clerk_user_id: string;
  country: string | null;
  metadata: Record<string, unknown>;
  total_lifetime_seconds: number | null;
  plan: string | null;
  email?: string | null;
};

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

const {
  auth,
  currentUser,
  fetchSubscriptionStatus,
  db,
  createMockClient,
} = vi.hoisted(() => {
  const db = {
    users: [] as UserRow[],
    companions: [] as CompanionRow[],
    avatars: [{ id: "avatar_1" }],
    raceInsertPetra: false,
    stalePetraFind: false,
  };

  function createMockClient() {
    return {
      from(table: string) {
        if (table === "users") {
          return {
            select() {
              const filters: Record<string, string> = {};
              const api = {
                eq(col: string, val: string) {
                  filters[col] = val;
                  return api;
                },
                async maybeSingle() {
                  const row = db.users.find((user) => {
                    if (
                      filters.clerk_user_id &&
                      user.clerk_user_id !== filters.clerk_user_id
                    ) {
                      return false;
                    }
                    if (filters.email && user.email !== filters.email) {
                      return false;
                    }
                    return Boolean(filters.clerk_user_id || filters.email);
                  });
                  return { data: row ?? null, error: null };
                },
                async single() {
                  const { data } = await api.maybeSingle();
                  return { data, error: data ? null : { message: "not found" } };
                },
              };
              return api;
            },
            update(payload: Record<string, unknown>) {
              return {
                eq(col: string, val: string) {
                  const idx = db.users.findIndex((user) =>
                    col === "clerk_user_id"
                      ? user.clerk_user_id === val
                      : col === "id"
                        ? user.id === val
                        : false,
                  );
                  if (idx >= 0) {
                    db.users[idx] = {
                      ...db.users[idx],
                      ...payload,
                    } as UserRow;
                  }
                  const chain = {
                    select() {
                      return {
                        async single() {
                          return {
                            data: idx >= 0 ? db.users[idx] : null,
                            error:
                              idx >= 0
                                ? null
                                : { message: "Failed to link existing profile" },
                          };
                        },
                      };
                    },
                    then(
                      resolve: (value: { error: null }) => unknown,
                    ) {
                      return Promise.resolve(resolve({ error: null }));
                    },
                  };
                  return chain;
                },
              };
            },
            insert(payload: Record<string, unknown>) {
              const row: UserRow = {
                id: `user_${db.users.length + 1}`,
                clerk_user_id: String(payload.clerk_user_id),
                email: (payload.email as string | null) ?? null,
                country: null,
                metadata: {},
                total_lifetime_seconds: 0,
                plan: "free",
              };
              db.users.push(row);
              return {
                select() {
                  return {
                    async single() {
                      return { data: row, error: null };
                    },
                  };
                },
              };
            },
          };
        }

        if (table === "avatars") {
          return {
            select() {
              return {
                order() {
                  return {
                    limit() {
                      return {
                        async maybeSingle() {
                          return {
                            data: db.avatars[0] ?? null,
                            error: null,
                          };
                        },
                      };
                    },
                  };
                },
              };
            },
          };
        }

        if (table === "companions") {
          return {
            select() {
              const filters: Record<string, string> = {};
              const api = {
                eq(col: string, val: string) {
                  filters[col] = val;
                  return api;
                },
                order() {
                  return api;
                },
                limit() {
                  return api;
                },
                async maybeSingle() {
                  if (
                    db.stalePetraFind &&
                    filters.companion_name === "Petra"
                  ) {
                    return { data: null, error: null };
                  }
                  const rows = db.companions.filter((row) => {
                    if (
                      filters.owner_id &&
                      row.owner_id !== filters.owner_id
                    ) {
                      return false;
                    }
                    if (
                      filters.companion_name &&
                      row.companion_name !== filters.companion_name
                    ) {
                      return false;
                    }
                    return true;
                  });
                  return { data: rows[0] ?? null, error: null };
                },
                then(
                  resolve: (value: {
                    data: CompanionRow[];
                    error: null;
                  }) => unknown,
                ) {
                  const rows = db.companions.filter((row) => {
                    if (
                      filters.owner_id &&
                      row.owner_id !== filters.owner_id
                    ) {
                      return false;
                    }
                    return true;
                  });
                  return Promise.resolve(
                    resolve({ data: rows, error: null }),
                  );
                },
              };
              return api;
            },
            insert(payload: Record<string, unknown>) {
              if (
                db.raceInsertPetra &&
                String(payload.companion_name) === "Petra"
              ) {
                db.companions.push({
                  id: "petra_existing",
                  companion_name: "Petra",
                  scene: String(payload.scene),
                  voice: String(payload.voice),
                  duration: String(payload.duration),
                  country: (payload.country as string | null) ?? null,
                  username: (payload.username as string | null) ?? null,
                  assistant_id: null,
                  owner_id: String(payload.owner_id),
                });
                db.raceInsertPetra = false;
                return {
                  select() {
                    return {
                      async single() {
                        return {
                          data: null,
                          error: { code: "23505", message: "duplicate" },
                        };
                      },
                    };
                  },
                };
              }

              const row: CompanionRow = {
                id: `companion_${db.companions.length + 1}`,
                companion_name: String(payload.companion_name),
                scene: String(payload.scene),
                voice: String(payload.voice),
                duration: String(payload.duration),
                country: (payload.country as string | null) ?? null,
                username: (payload.username as string | null) ?? null,
                assistant_id: null,
                owner_id: String(payload.owner_id),
              };
              db.companions.push(row);
              return {
                select() {
                  return {
                    async single() {
                      return { data: row, error: null };
                    },
                  };
                },
              };
            },
            update() {
              return {
                eq() {
                  return Promise.resolve({ error: null });
                },
              };
            },
          };
        }

        throw new Error(`Unexpected table ${table}`);
      },
    };
  }

  return {
    auth: vi.fn(),
    currentUser: vi.fn(),
    fetchSubscriptionStatus: vi.fn(),
    db,
    createMockClient,
  };
});

vi.mock("@clerk/nextjs/server", () => ({
  auth,
  currentUser,
}));

vi.mock("next/server", () => ({
  after: vi.fn(),
}));

vi.mock("@/lib/supa-service", () => ({
  get supabase() {
    return createMockClient();
  },
  getSupabaseService: () => createMockClient(),
}));

vi.mock("@/app/(app)/actions/subs", () => ({
  fetchSubscriptionStatus,
}));

vi.mock("@/lib/buildAssistant", () => ({
  buildAssistant: vi.fn(() => ({ name: "Petra" })),
}));

vi.mock("@/lib/attach-companion-assistant", () => ({
  attachCompanionAssistant: vi.fn(),
}));

import { after } from "next/server";
import { prepareFirstConversation } from "@/app/(app)/actions/prepare-first-conversation";
import {
  FIRST_CONVERSATION_STATUS_KEY,
  FIRST_ONBOARDING_COMPLETED_AT_KEY,
} from "@/lib/first-onboarding";

describe("prepareFirstConversation", () => {
  const originalForce = process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING;

  beforeEach(() => {
    db.users = [];
    db.companions = [];
    db.avatars = [{ id: "avatar_1" }];
    db.raceInsertPetra = false;
    db.stalePetraFind = false;
    vi.mocked(after).mockClear();
    auth.mockResolvedValue({ userId: "clerk_1" });
    currentUser.mockResolvedValue({
      firstName: "Ada",
      lastName: "Lovelace",
      primaryEmailAddress: { emailAddress: "ada@example.com" },
      emailAddresses: [{ emailAddress: "ada@example.com" }],
      publicMetadata: {},
    });
    fetchSubscriptionStatus.mockResolvedValue({ plan: "free" });
    process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING = "false";
  });

  afterEach(() => {
    if (originalForce === undefined) {
      delete process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING;
    } else {
      process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING = originalForce;
    }
  });

  it("returns returning when first onboarding is already completed", async () => {
    db.users.push({
      id: "u1",
      clerk_user_id: "clerk_1",
      email: "ada@example.com",
      country: null,
      metadata: {
        [FIRST_ONBOARDING_COMPLETED_AT_KEY]: "2026-01-01T00:00:00.000Z",
      },
      total_lifetime_seconds: 0,
      plan: "free",
    });

    await expect(prepareFirstConversation()).resolves.toEqual({
      kind: "returning",
    });
    expect(db.companions).toHaveLength(0);
  });

  it("returns returning when companions already exist (force off)", async () => {
    db.users.push({
      id: "u1",
      clerk_user_id: "clerk_1",
      email: "ada@example.com",
      country: null,
      metadata: {},
      total_lifetime_seconds: 0,
      plan: "free",
    });
    db.companions.push({
      id: "c_existing",
      companion_name: "Sam",
      scene: "park",
      voice: "male",
      duration: "2",
      country: "Earth",
      username: "Ada",
      assistant_id: "asst_1",
      owner_id: "clerk_1",
    });

    await expect(prepareFirstConversation()).resolves.toEqual({
      kind: "returning",
    });
    expect(db.companions).toHaveLength(1);
  });

  it("creates Petra for a brand-new user", async () => {
    await expect(prepareFirstConversation()).resolves.toEqual({
      kind: "new",
      companionId: "companion_1",
    });
    expect(db.companions[0]?.companion_name).toBe("Petra");
    expect(db.users[0]?.metadata[FIRST_ONBOARDING_COMPLETED_AT_KEY]).toBeFalsy();
    expect(db.users[0]?.metadata[FIRST_CONVERSATION_STATUS_KEY]).toBe("pending");
    expect(after).toHaveBeenCalled();
  });

  it("reuses Petra when a concurrent insert hits the unique index", async () => {
    db.raceInsertPetra = true;

    await expect(prepareFirstConversation()).resolves.toEqual({
      kind: "new",
      companionId: "petra_existing",
    });
    expect(db.companions).toHaveLength(1);
    expect(db.companions[0]?.id).toBe("petra_existing");
  });

  it("reuses Petra after a unique conflict even when the named lookup stays empty", async () => {
    db.raceInsertPetra = true;
    db.stalePetraFind = true;

    await expect(prepareFirstConversation()).resolves.toEqual({
      kind: "new",
      companionId: "petra_existing",
    });
    expect(db.companions).toHaveLength(1);
    expect(db.companions[0]?.id).toBe("petra_existing");
  });

  it("force mode does not yank users who already have companions back to caller", async () => {
    process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING = "true";
    db.users.push({
      id: "u1",
      clerk_user_id: "clerk_1",
      email: "ada@example.com",
      country: null,
      metadata: {
        [FIRST_ONBOARDING_COMPLETED_AT_KEY]: "2026-01-01T00:00:00.000Z",
      },
      total_lifetime_seconds: 120,
      plan: "free",
    });
    db.companions.push({
      id: "petra_1",
      companion_name: "Petra",
      scene: "a quiet café corner",
      voice: "female",
      duration: "2",
      country: "Earth",
      username: "Ada",
      assistant_id: "asst_1",
      owner_id: "clerk_1",
    });

    await expect(prepareFirstConversation()).resolves.toEqual({
      kind: "returning",
    });
    expect(db.companions).toHaveLength(1);
  });

  it("force mode still creates Petra when the account is empty", async () => {
    process.env.NEXT_PUBLIC_FORCE_NEW_USER_ONBOARDING = "true";
    db.users.push({
      id: "u1",
      clerk_user_id: "clerk_1",
      email: "ada@example.com",
      country: null,
      metadata: {
        [FIRST_ONBOARDING_COMPLETED_AT_KEY]: "2026-01-01T00:00:00.000Z",
      },
      total_lifetime_seconds: 0,
      plan: "free",
    });

    await expect(prepareFirstConversation()).resolves.toEqual({
      kind: "new",
      companionId: "companion_1",
    });
  });

  it("links an existing email row when clerk id is missing", async () => {
    db.users.push({
      id: "u_email",
      clerk_user_id: "old_clerk",
      email: "ada@example.com",
      country: "Ghana",
      metadata: {},
      total_lifetime_seconds: 0,
      plan: "free",
    });

    await expect(prepareFirstConversation()).resolves.toEqual({
      kind: "new",
      companionId: "companion_1",
    });
    expect(db.users).toHaveLength(1);
    expect(db.users[0]?.clerk_user_id).toBe("clerk_1");
    expect(db.users[0]?.country).toBe("Ghana");
  });

  it("re-signup with same email still gets first-time onboarding", async () => {
    db.users.push({
      id: "u_email",
      clerk_user_id: "old_clerk",
      email: "ada@example.com",
      country: "Ghana",
      metadata: {
        [FIRST_ONBOARDING_COMPLETED_AT_KEY]: "2026-01-01T00:00:00.000Z",
      },
      total_lifetime_seconds: 120,
      plan: "free",
    });

    await expect(prepareFirstConversation()).resolves.toEqual({
      kind: "new",
      companionId: "companion_1",
    });
    expect(db.users[0]?.clerk_user_id).toBe("clerk_1");
    expect(db.users[0]?.total_lifetime_seconds).toBe(0);
    expect(db.users[0]?.metadata[FIRST_ONBOARDING_COMPLETED_AT_KEY]).toBeFalsy();
    expect(db.users[0]?.metadata[FIRST_CONVERSATION_STATUS_KEY]).toBe("pending");
    expect(db.companions).toHaveLength(1);
  });
});
