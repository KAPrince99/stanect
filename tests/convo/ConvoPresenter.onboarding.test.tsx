import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ConvoPresenter from "@/components/ui/convo/ConvoPresenter";
import { ConvoStageProvider } from "@/components/ui/convo/ConvoStageContext";
import { convoStage, resetConvoStore } from "@/tests/support/convo";
import { useGlobeRuntime } from "@/components/ui/GlobeRuntime";
import { useConvoStore } from "@/store/use-convo-store";

vi.mock("@/components/ui/GlobeCanvas", () => ({
  default: () => null,
}));

function stubRect(
  el: Element,
  rect: { top: number; left: number; width: number; height: number },
) {
  Object.defineProperty(el, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      ...rect,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
      x: rect.left,
      y: rect.top,
      toJSON() {
        return this;
      },
    }),
  });
}

function stubTourTargets() {
  const avatar = document.querySelector("[data-tour='convo-companion-avatar']");
  const transcript = document.querySelector("[data-tour='convo-transcript']");
  const transcriptToggle = document.querySelector(
    "[data-tour='convo-transcript-toggle']",
  );
  const deleteTarget = document.querySelector("[data-tour='convo-delete']");
  const start = document.querySelector("[data-tour='convo-start-call']");

  if (avatar) {
    stubRect(avatar, { top: 120, left: 40, width: 80, height: 80 });
  }
  if (transcript) {
    stubRect(transcript, { top: 80, left: 520, width: 280, height: 480 });
    Object.defineProperty(transcript, "clientWidth", { value: 280 });
  }
  if (transcriptToggle) {
    stubRect(transcriptToggle, { top: 520, left: 420, width: 36, height: 36 });
  }
  if (deleteTarget) {
    stubRect(deleteTarget, { top: 24, left: 700, width: 72, height: 36 });
  }
  if (start) {
    stubRect(start, { top: 520, left: 240, width: 160, height: 44 });
  }
}

describe("ConvoPresenter onboarding tour timing", () => {
  beforeEach(() => {
    resetConvoStore();
    useGlobeRuntime.getState().reset();
    useGlobeRuntime.setState({ painted: true });
  });

  afterEach(() => {
    resetConvoStore();
    useGlobeRuntime.getState().reset();
  });

  function renderPresenter(showOnboardingTour: boolean) {
    const stage = convoStage({
      showOnboardingTour,
      companionName: "Petra",
      companionScene: "Café",
      companionAvatarUrl: "/avatars/petra.jpg",
      userAvatarUrl: "/avatars/ada.jpg",
      isDesktop: true,
      deleteAction: <button type="button">Delete</button>,
    });
    const view = render(
      <ConvoStageProvider value={stage}>
        <ConvoPresenter />
      </ConvoStageProvider>,
    );
    stubTourTargets();
    return { ...view, stage };
  }

  it("auto-opens the Petra welcome card on first conversation", async () => {
    renderPresenter(true);

    expect(
      await screen.findByRole("dialog", { name: "Conversation tour" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Hey, I'm Petra. I'm your first voice companion. Want to start talking?",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Start talking" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quick tour" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try tour again" }),
    ).not.toBeInTheDocument();
  });

  it("continues the tour after Quick tour", async () => {
    const user = userEvent.setup();
    renderPresenter(true);

    await screen.findByRole("dialog", { name: "Conversation tour" });
    await user.click(screen.getByRole("button", { name: "Quick tour" }));

    await waitFor(() => {
      expect(
        screen.getByText(/2 of 4 · Live transcript/i),
      ).toBeInTheDocument();
    });
  });

  it("spotlights Start Call after Start talking and lets the caller tap it", async () => {
    const user = userEvent.setup();
    const { stage } = renderPresenter(true);

    await screen.findByRole("dialog", { name: "Conversation tour" });
    await user.click(screen.getByRole("button", { name: "Start talking" }));

    await waitFor(() => {
      expect(screen.getByText("Start the conversation")).toBeInTheDocument();
    });

    const start = screen.getByRole("button", { name: "Start Call" });
    expect(start).toBeEnabled();
    await user.click(start);
    expect(stage.onStartCall).toHaveBeenCalledOnce();

    useConvoStore.setState({ callStatus: "CONNECTING" });
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Conversation tour" }),
      ).not.toBeInTheDocument();
    });
  });

  it("opens the full tour when Try tour again is clicked", async () => {
    const user = userEvent.setup();
    renderPresenter(false);

    expect(
      screen.queryByRole("dialog", { name: "Conversation tour" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try tour again" }));
    stubTourTargets();

    expect(
      await screen.findByRole("dialog", { name: "Conversation tour" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Meet Petra/i)).toBeInTheDocument();
  });
});
