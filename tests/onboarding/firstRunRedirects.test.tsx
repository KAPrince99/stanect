import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { auth, prepareFirstConversation, redirect } = vi.hoisted(() => ({
  auth: vi.fn(),
  prepareFirstConversation: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth,
}));

vi.mock("next/navigation", () => ({
  redirect,
}));

vi.mock("@/app/(app)/actions/prepare-first-conversation", () => ({
  prepareFirstConversation,
}));

vi.mock("@/components/ui/HomeDashboard/DashboardCompanionList", () => ({
  default: ({ userId }: { userId: string }) => (
    <div data-testid="dashboard-list">{userId}</div>
  ),
}));

vi.mock("@/app/(marketing)/layout", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("@/app/(marketing)/components/Navbar/Navbar", () => ({
  default: () => null,
}));
vi.mock("@/app/(marketing)/components/Hero/Hero", () => ({
  default: () => null,
}));
vi.mock("@/app/(marketing)/components/Footer/Footer", () => ({
  default: () => null,
}));
vi.mock("@/app/(marketing)/components/Showcase/ComponentsShowcase", () => ({
  default: () => null,
}));
vi.mock("@/app/(marketing)/components/Pricing", () => ({
  default: () => null,
}));
vi.mock("@/app/(marketing)/components/Scenario/ScenarioList", () => ({
  default: () => null,
}));
vi.mock("@/app/(marketing)/components/BrandWordmark", () => ({
  default: () => null,
}));

import Dashboard from "@/app/(app)/dashboard/(home)/page";
import Homepage from "@/app/(marketing)/page";

describe("first-run redirects", () => {
  beforeEach(() => {
    auth.mockReset();
    prepareFirstConversation.mockReset();
    redirect.mockClear();
  });

  it("sends signed-out dashboard visitors to login", async () => {
    auth.mockResolvedValue({ userId: null });

    await expect(Dashboard()).rejects.toThrow("REDIRECT:/login");
    expect(prepareFirstConversation).not.toHaveBeenCalled();
  });

  it("sends a first-time dashboard visit through Petra onboarding", async () => {
    auth.mockResolvedValue({ userId: "user_1" });
    prepareFirstConversation.mockResolvedValue({
      kind: "new",
      companionId: "petra_1",
    });

    await expect(Dashboard()).rejects.toThrow(
      "REDIRECT:/dashboard/petra_1?onboarding=1",
    );
  });

  it("keeps returning dashboard visitors on the companion list", async () => {
    auth.mockResolvedValue({ userId: "user_1" });
    prepareFirstConversation.mockResolvedValue({ kind: "returning" });

    const ui = await Dashboard();
    const { getByTestId } = render(ui);
    expect(getByTestId("dashboard-list")).toHaveTextContent("user_1");
    expect(redirect).not.toHaveBeenCalled();
  });

  it("sends signed-in homepage visitors through welcome", async () => {
    auth.mockResolvedValue({ userId: "user_1" });

    await expect(Homepage()).rejects.toThrow("REDIRECT:/welcome");
  });
});
