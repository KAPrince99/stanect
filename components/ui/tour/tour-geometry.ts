export const TOUR_PAD = 8;

export type HoleShape = "circle" | "pill" | "chip" | "panel";

export type Hole = {
  top: number;
  left: number;
  width: number;
  height: number;
  shape: HoleShape;
};

export type TipPos = {
  top: number;
  left: number;
  x: string | number;
  y: string | number;
};

function isElementVisible(el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 2 || rect.height <= 2) return false;

  if (typeof el.checkVisibility === "function") {
    return el.checkVisibility({
      checkOpacity: false,
      checkVisibilityCSS: true,
    });
  }

  let node: HTMLElement | null = el;
  while (node) {
    const style = window.getComputedStyle(node);
    if (style.display === "none" || style.visibility === "hidden") {
      return false;
    }
    node = node.parentElement;
  }
  return true;
}

export function isVisibleTourTarget(selector: string) {
  if (typeof document === "undefined") return false;
  const nodes = document.querySelectorAll(selector);
  for (const node of nodes) {
    if (!(node instanceof HTMLElement)) continue;
    if (isElementVisible(node)) return true;
  }
  return false;
}

export function resolveVisibleTarget(target: string | string[]) {
  const selectors = Array.isArray(target) ? target : [target];
  return selectors.find((selector) => isVisibleTourTarget(selector)) ?? null;
}

export function queryVisibleTourTarget(selector: string) {
  if (typeof document === "undefined") return null;
  const nodes = document.querySelectorAll(selector);
  for (const node of nodes) {
    if (!(node instanceof HTMLElement)) continue;
    if (isElementVisible(node)) return node;
  }
  return null;
}

export function readHoleFromElement(el: HTMLElement, shape: HoleShape): Hole | null {
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return null;

  if (shape === "circle") {
    const size = Math.max(rect.width, rect.height) + TOUR_PAD * 2;
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return {
      top: Math.max(0, centerY - size / 2),
      left: Math.max(0, centerX - size / 2),
      width: size,
      height: size,
      shape,
    };
  }

  const inset = shape === "panel" ? 6 : shape === "chip" ? 4 : TOUR_PAD;
  return {
    top: Math.max(0, rect.top - inset),
    left: Math.max(0, rect.left - inset),
    width: rect.width + inset * 2,
    height: Math.min(rect.height + inset * 2, window.innerHeight - 24),
    shape,
  };
}

export function readHole(selector: string, shape: HoleShape): Hole | null {
  const el = queryVisibleTourTarget(selector);
  return el ? readHoleFromElement(el, shape) : null;
}

export function holesEqual(a: Hole | null, b: Hole | null) {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height &&
    a.shape === b.shape
  );
}

function clampTipLeft(left: number, tipWidth: number) {
  const margin = 16;
  return Math.min(
    Math.max(margin, left),
    Math.max(margin, window.innerWidth - tipWidth - margin),
  );
}

export function tipPlacement(hole: Hole): TipPos {
  const tipWidth = Math.min(22 * 16, window.innerWidth - 32);
  const gap = 14;
  const margin = 16;
  const spaceRight = window.innerWidth - (hole.left + hole.width) - margin;
  const spaceLeft = hole.left - margin;
  const spaceBelow = window.innerHeight - (hole.top + hole.height) - margin;
  const spaceAbove = hole.top - margin;
  const besideLeft = hole.left + hole.width + gap;
  const besideFitsRight = spaceRight >= tipWidth + gap;
  const besideFitsLeft =
    spaceLeft >= tipWidth + gap && hole.left - gap - tipWidth >= margin;
  const wideHole = hole.width >= tipWidth * 0.85;
  const nearLeftRail = hole.left < 160;

  if ((nearLeftRail || !wideHole) && besideFitsRight) {
    return {
      top: hole.top + hole.height / 2,
      left: besideLeft,
      x: 0,
      y: "-50%",
    };
  }

  if (!wideHole && besideFitsLeft) {
    return {
      top: hole.top + hole.height / 2,
      left: hole.left - gap,
      x: "-100%",
      y: "-50%",
    };
  }

  const centeredLeft = clampTipLeft(
    hole.left + hole.width / 2 - tipWidth / 2,
    tipWidth,
  );

  if (spaceBelow >= 168 || spaceBelow >= spaceAbove) {
    return {
      top: Math.min(hole.top + hole.height + gap, window.innerHeight - 180),
      left: centeredLeft,
      x: 0,
      y: 0,
    };
  }

  return {
    top: Math.max(margin, hole.top - gap),
    left: centeredLeft,
    x: 0,
    y: "-100%",
  };
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function subscribePrefersReducedMotion(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}
