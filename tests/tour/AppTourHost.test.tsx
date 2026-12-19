import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AppTourHost from "@/components/ui/tour/AppTourHost";
import {
  markAppTourSeen,
  markFirstCallEnded,
  markFirstConversationStarted,
  resetAppTourState,
} from "@/lib/app-tour";
import { useConvoStore } from "@/store/use-convo-store";

const pathnameState = { value: "/dashboard/c1" };

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameState.value,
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

function mountIcon() {
  const icon = document.createElement("a");
  icon.setAttribute("data-tour", "nav-dashboard-sidebar");
  icon.setAttribute("href", "/dashboard");
  document.body.appendChild(icon);
  stubRect(icon, { top: 80, left: 24, width: 48, height: 48 });
  return icon;
}

describe("AppTourHost", () => {
  beforeEach(() => {
    resetAppTourState();
    pathnameState.value = "/dashboard/c1";
    useConvoStore.setState({
      callStatus: "INACTIVE",
      showEndModal: false,
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
    resetAppTourState();
  });

  it("opens the dashboard icon tour after the first call ends", async () => {
    markFirstConversationStarted();
    mountIcon();
    useConvoStore.setState({ callStatus: "ACTIVE" });

    const view = render(<AppTourHost />);
    useConvoStore.setState({ callStatus: "INACTIVE" });
    view.rerender(<AppTourHost />);

    expect(
      await screen.findByRole("dialog", { name: "Dashboard tour" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1 of 1 · Your dashboard/)).toBeInTheDocument();
    expect(
      screen.getByText("Open this to see your companions and pick up from here."),
    ).toBeInTheDocument();
  });

  it("does not cover the Time's Up modal", async () => {
    markFirstConversationStarted();
    markFirstCallEnded();
    mountIcon();
    useConvoStore.setState({ showEndModal: true, callStatus: "INACTIVE" });

    render(<AppTourHost />);

    await new Promise((resolve) => {
      window.setTimeout(resolve, 400);
    });
    expect(
      screen.queryByRole("dialog", { name: "Dashboard tour" }),
    ).not.toBeInTheDocument();
  });

  it("starts the dashboard tour after arriving from the first call", async () => {
    const user = userEvent.setup();
    markFirstConversationStarted();
    markFirstCallEnded();
    markAppTourSeen("dashboardIcon");
    pathnameState.value = "/dashboard";

    render(
      <>
        <div data-tour="dashboard-continue">Continue</div>
        <div data-tour="dashboard-search">Search</div>
        <div data-tour="dashboard-start-convo">Start Convo</div>
        <a data-tour="dashboard-create" href="/new">
          Create companion
        </a>
        <a data-tour="nav-create-sidebar" href="/new">
          Create
        </a>
        <a data-tour="nav-pricing-sidebar" href="/pricing">
          Pricing
        </a>
        <a data-tour="nav-profile-sidebar" href="/profile">
          Profile
        </a>
        <AppTourHost />
      </>,
    );

    stubRect(document.querySelector("[data-tour='dashboard-continue']")!, {
      top: 80,
      left: 180,
      width: 120,
      height: 32,
    });
    stubRect(document.querySelector("[data-tour='dashboard-search']")!, {
      top: 128,
      left: 160,
      width: 280,
      height: 48,
    });
    stubRect(document.querySelector("[data-tour='dashboard-start-convo']")!, {
      top: 220,
      left: 160,
      width: 160,
      height: 44,
    });
    stubRect(document.querySelector("[data-tour='dashboard-create']")!, {
      top: 80,
      left: 520,
      width: 160,
      height: 40,
    });
    stubRect(document.querySelector("[data-tour='nav-create-sidebar']")!, {
      top: 180,
      left: 24,
      width: 48,
      height: 48,
    });
    stubRect(document.querySelector("[data-tour='nav-pricing-sidebar']")!, {
      top: 244,
      left: 24,
      width: 48,
      height: 48,
    });
    stubRect(document.querySelector("[data-tour='nav-profile-sidebar']")!, {
      top: 308,
      left: 24,
      width: 48,
      height: 48,
    });

    expect(
      await screen.findByRole("dialog", { name: "Dashboard tour" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Keep going/)).toBeInTheDocument();
    expect(
      screen.getByText("Tap Continue convo to talk with them again."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(
        screen.getByText("Type a name or scene to find a companion."),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(
        screen.getByText(
          "Tap Start Convo on a companion when you want to talk.",
        ),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(
        screen.getByText("Make someone new to talk with from here."),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(
        screen.getByText("This sidebar button also opens Create companion."),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByText(/Open Pricing/)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(
        screen.getByText("Your profile shows usage, companions, and billing."),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Skip" }));
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Dashboard tour" }),
      ).not.toBeInTheDocument();
    });
  });

  it("does not start a page tour on create, pricing, or profile", async () => {
    markFirstCallEnded();

    for (const path of ["/new", "/pricing", "/profile"] as const) {
      pathnameState.value = path;
      const view = render(
        <>
          <div data-tour="create-limit">Limit reached</div>
          <div data-tour="pricing-plans">Plans</div>
          <div data-tour="profile-billing">Billing</div>
          <AppTourHost />
        </>,
      );
      stubRect(document.querySelector("[data-tour='create-limit']")!, {
        top: 120,
        left: 80,
        width: 320,
        height: 240,
      });
      stubRect(document.querySelector("[data-tour='pricing-plans']")!, {
        top: 160,
        left: 80,
        width: 320,
        height: 240,
      });
      stubRect(document.querySelector("[data-tour='profile-billing']")!, {
        top: 200,
        left: 80,
        width: 320,
        height: 240,
      });

      await new Promise((resolve) => {
        window.setTimeout(resolve, 200);
      });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      view.unmount();
    }
  });
});
