import { afterEach, describe, expect, it } from "vitest";

import { dashboardSteps } from "@/components/ui/tour/appTourSteps";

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

function mount(selector: string, tag: "div" | "a" = "div") {
  const el = document.createElement(tag);
  const match = selector.match(/data-tour='([^']+)'/);
  if (!match) throw new Error(selector);
  el.setAttribute("data-tour", match[1]);
  document.body.appendChild(el);
  stubRect(el, { top: 40, left: 40, width: 80, height: 32 });
  return el;
}

describe("dashboardSteps", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("spotlights continue, search, start convo, create, and nav destinations", () => {
    mount("[data-tour='dashboard-continue']");
    mount("[data-tour='dashboard-search']");
    mount("[data-tour='dashboard-start-convo']");
    mount("[data-tour='dashboard-create']", "a");
    mount("[data-tour='nav-create-sidebar']", "a");
    mount("[data-tour='nav-pricing-sidebar']", "a");
    mount("[data-tour='nav-profile-sidebar']", "a");

    expect(dashboardSteps().map((step) => step.title)).toEqual([
      "Keep going",
      "Search",
      "Start a conversation",
      "Create a companion",
      "Create",
      "Pricing",
      "Profile",
    ]);
  });

  it("uses the dock create button when the board create control is hidden", () => {
    mount("[data-tour='dashboard-search']");
    mount("[data-tour='dashboard-start-convo']");
    mount("[data-tour='nav-create-dock']", "a");
    mount("[data-tour='nav-pricing-dock']", "a");
    mount("[data-tour='nav-profile-dock']", "a");

    expect(dashboardSteps().map((step) => step.title)).toEqual([
      "Search",
      "Start a conversation",
      "Create",
      "Pricing",
      "Profile",
    ]);
  });
});
