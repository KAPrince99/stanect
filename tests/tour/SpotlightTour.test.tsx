import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import SpotlightTour from "@/components/ui/tour/SpotlightTour";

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

describe("SpotlightTour", () => {
  it("walks steps in the same card as the first-call tour, and Skip completes", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(
      <>
        <button type="button" data-tour="one">
          One
        </button>
        <button type="button" data-tour="two">
          Two
        </button>
        <SpotlightTour
          open
          label="Dashboard tour"
          onComplete={onComplete}
          steps={[
            {
              target: "[data-tour='one']",
              shape: "pill",
              title: "First",
              body: "Look at the first control.",
            },
            {
              target: "[data-tour='two']",
              shape: "pill",
              title: "Second",
              body: "Look at the second control.",
            },
          ]}
        />
      </>,
    );

    stubRect(document.querySelector("[data-tour='one']")!, {
      top: 40,
      left: 40,
      width: 80,
      height: 32,
    });
    stubRect(document.querySelector("[data-tour='two']")!, {
      top: 120,
      left: 40,
      width: 80,
      height: 32,
    });

    expect(
      screen.getByRole("dialog", { name: "Dashboard tour" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      const hole = document.querySelector("[data-tour-hole]");
      expect(hole).toBeTruthy();
      expect(Number(hole?.getAttribute("rx") ?? 0)).toBeGreaterThan(8);
    });
    expect(screen.getByText("1 of 2 · First")).toBeInTheDocument();
    expect(screen.getByText("Look at the first control.")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByText("2 of 2 · Second")).toBeInTheDocument();
    });
    expect(screen.getByText("Look at the second control.")).toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");
    await waitFor(() => {
      expect(screen.getByText("1 of 2 · First")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("dismisses on Escape", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(
      <>
        <div data-tour="one" />
        <SpotlightTour
          open
          label="Dashboard tour"
          onComplete={onComplete}
          steps={[
            {
              target: "[data-tour='one']",
              shape: "pill",
              title: "First",
              body: "Look here.",
            },
          ]}
        />
      </>,
    );
    stubRect(document.querySelector("[data-tour='one']")!, {
      top: 40,
      left: 40,
      width: 80,
      height: 32,
    });

    await user.keyboard("{Escape}");
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
