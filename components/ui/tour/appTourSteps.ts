import type { HoleShape } from "./tour-geometry";
import { isVisibleTourTarget } from "./tour-geometry";

export type AppTourStep = {
  target: string | string[];
  shape: HoleShape;
  title: string;
  body: string;
  clickThrough?: boolean;
};

export const DASHBOARD_ICON_TARGETS = [
  "[data-tour='nav-dashboard-sidebar']",
  "[data-tour='nav-dashboard-dock']",
];

export const DASHBOARD_CREATE_TARGETS = [
  "[data-tour='dashboard-create']",
  "[data-tour='dashboard-empty-create']",
];

export const NAV_CREATE_TARGETS = [
  "[data-tour='nav-create-sidebar']",
  "[data-tour='nav-create-dock']",
];

export const NAV_PRICING_TARGETS = [
  "[data-tour='nav-pricing-sidebar']",
  "[data-tour='nav-pricing-dock']",
];

export const NAV_PROFILE_TARGETS = [
  "[data-tour='nav-profile-sidebar']",
  "[data-tour='nav-profile-dock']",
];

export const DASHBOARD_READY_TARGETS = [
  "[data-tour='dashboard-continue']",
  "[data-tour='dashboard-search']",
  "[data-tour='dashboard-start-convo']",
  "[data-tour='dashboard-empty-create']",
];

function firstVisible(targets: string[]) {
  return targets.find((selector) => isVisibleTourTarget(selector)) ?? null;
}

function pushIfVisible(
  steps: AppTourStep[],
  target: string | string[],
  step: Omit<AppTourStep, "target">,
) {
  const selectors = Array.isArray(target) ? target : [target];
  if (!firstVisible(selectors)) return;
  steps.push({ ...step, target });
}

export function dashboardIconSteps(): AppTourStep[] {
  return [
    {
      target: DASHBOARD_ICON_TARGETS,
      shape: "circle",
      title: "Your dashboard",
      body: "Open this to see your companions and pick up from here.",
      clickThrough: true,
    },
  ];
}

export function isDashboardTourReady() {
  return Boolean(firstVisible(DASHBOARD_READY_TARGETS));
}

export function dashboardSteps(): AppTourStep[] {
  const steps: AppTourStep[] = [];

  pushIfVisible(steps, "[data-tour='dashboard-continue']", {
    shape: "pill",
    title: "Keep going",
    body: "Tap Continue convo to talk with them again.",
  });
  pushIfVisible(steps, "[data-tour='dashboard-search']", {
    shape: "panel",
    title: "Search",
    body: "Type a name or scene to find a companion.",
  });
  pushIfVisible(steps, "[data-tour='dashboard-start-convo']", {
    shape: "pill",
    title: "Start a conversation",
    body: "Tap Start Convo on a companion when you want to talk.",
  });

  const boardCreate = firstVisible(DASHBOARD_CREATE_TARGETS);
  if (boardCreate) {
    steps.push({
      target: boardCreate,
      shape: "pill",
      title: "Create a companion",
      body: "Make someone new to talk with from here.",
    });
  }

  const sidebarCreate = isVisibleTourTarget("[data-tour='nav-create-sidebar']");
  if (sidebarCreate) {
    steps.push({
      target: "[data-tour='nav-create-sidebar']",
      shape: "circle",
      title: "Create",
      body: "This sidebar button also opens Create companion.",
    });
  } else if (!boardCreate) {
    pushIfVisible(steps, "[data-tour='nav-create-dock']", {
      shape: "circle",
      title: "Create",
      body: "Tap Create whenever you want a new companion.",
    });
  }

  pushIfVisible(steps, NAV_PRICING_TARGETS, {
    shape: "circle",
    title: "Pricing",
    body: "Open Pricing to compare plans and upgrade if you want more time.",
  });
  pushIfVisible(steps, NAV_PROFILE_TARGETS, {
    shape: "circle",
    title: "Profile",
    body: "Your profile shows usage, companions, and billing.",
  });

  return steps;
}
