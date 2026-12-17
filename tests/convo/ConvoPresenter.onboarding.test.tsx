import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ConvoPresenter from "@/components/ui/convo/ConvoPresenter";
import { ConvoStageProvider } from "@/components/ui/convo/ConvoStageContext";
import { convoStage, resetConvoStore } from "@/tests/support/convo";
import { useGlobeRuntime } from "@/components/ui/GlobeRuntime";
import { useConvoStore } from "@/store/use-convo-store";

vi.mock("@/components/ui/convo/ConvoSpotlightTour", () => ({
  default: ({ open }: { open: boolean }) =>
    open ? (
      <div role="dialog" aria-label="Conversation tour">
        Tour open
      </div>
    ) : null,
}));

vi.mock("@/components/ui/GlobeCanvas", () => ({
  default: () => null,
}));

describe("ConvoPresenter onboarding tour timing", () => {
  beforeEach(() => {
    resetConvoStore();
    useGlobeRuntime.getState().reset();
    useGlobeRuntime.setState({ painted: true });
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    resetConvoStore();
    useGlobeRuntime.getState().reset();
  });

  function renderPresenter(showOnboardingTour: boolean) {
    return render(
      <ConvoStageProvider
        value={convoStage({
          showOnboardingTour,
          companionName: "Petra",
          companionScene: "Café",
          companionAvatarUrl: "/avatars/petra.jpg",
          userAvatarUrl: "/avatars/ada.jpg",
          isDesktop: true,
          deleteAction: <button type="button">Delete</button>,
        })}
      >
        <ConvoPresenter />
      </ConvoStageProvider>,
    );
  }

  it("auto-opens the tour after 1000ms when onboarding is enabled", () => {
    renderPresenter(true);

    expect(
      screen.queryByRole("dialog", { name: "Conversation tour" }),
    ).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(
      screen.queryByRole("dialog", { name: "Conversation tour" }),
    ).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(
      screen.getByRole("dialog", { name: "Conversation tour" }),
    ).toBeInTheDocument();
  });

  it("opens immediately when Try tour again is clicked", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderPresenter(false);

    expect(
      screen.queryByRole("dialog", { name: "Conversation tour" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try tour again" }));

    expect(
      screen.getByRole("dialog", { name: "Conversation tour" }),
    ).toBeInTheDocument();
  });
});
