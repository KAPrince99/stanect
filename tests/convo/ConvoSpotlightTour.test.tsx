import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ConvoSpotlightTour from "@/components/ui/convo/ConvoSpotlightTour";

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

function TourTargets() {
  return (
    <div>
      <div data-tour="convo-companion-avatar" />
      <div data-tour="convo-transcript" />
      <div data-tour="convo-delete" />
      <div data-tour="convo-start-call" />
    </div>
  );
}

function mountTargets() {
  stubRect(document.querySelector("[data-tour='convo-companion-avatar']")!, {
    top: 120,
    left: 40,
    width: 80,
    height: 80,
  });
  stubRect(document.querySelector("[data-tour='convo-transcript']")!, {
    top: 80,
    left: 520,
    width: 280,
    height: 480,
  });
  stubRect(document.querySelector("[data-tour='convo-delete']")!, {
    top: 24,
    left: 700,
    width: 72,
    height: 36,
  });
  stubRect(document.querySelector("[data-tour='convo-start-call']")!, {
    top: 520,
    left: 240,
    width: 160,
    height: 44,
  });
}

describe("ConvoSpotlightTour", () => {
  it("opens on Meet/avatar, walks to Start Call, and Got it completes", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(
      <>
        <TourTargets />
        <ConvoSpotlightTour
          open
          companionName="Petra"
          companionScene="Café"
          onComplete={onComplete}
        />
      </>,
    );
    mountTargets();

    expect(
      screen.getByRole("dialog", { name: "Conversation tour" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1 of 4 · Meet Petra/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Fancy running into you at Café/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByText(/2 of 4 · Live transcript/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(
        screen.getByText(/3 of 4 · Delete companion/i),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(
        screen.getByText(/4 of 4 · Start the conversation/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Got it" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Got it" }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("Skip closes the tour early", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(
      <>
        <TourTargets />
        <ConvoSpotlightTour open companionName="Petra" onComplete={onComplete} />
      </>,
    );
    mountTargets();

    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
