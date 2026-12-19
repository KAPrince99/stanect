export const APP_TOUR_PENDING_KEY = "stanect:appTourPending";
export const APP_TOUR_FIRST_CONVERSATION_KEY = "stanect:tour:firstConversation";
export const APP_TOUR_FIRST_CALL_ENDED_KEY = "stanect:tour:firstCallEnded";
export const APP_TOUR_REPLAY_EVENT = "stanect:tour-replay";

export const APP_TOUR_SEEN_KEYS = {
  dashboardIcon: "stanect:tour:dashboardIcon",
  dashboard: "stanect:tour:dashboard",
} as const;

export type AppTourSurface = keyof typeof APP_TOUR_SEEN_KEYS;

const listeners = new Set<() => void>();
let appTourOpen = false;

function emit() {
  for (const listener of listeners) listener();
}

function readFlag(key: string) {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeFlag(key: string, on: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (on) window.localStorage.setItem(key, "1");
    else window.localStorage.removeItem(key);
  } catch {
    // Ignore private-mode / quota failures.
  }
  emit();
}

export function subscribeAppTour(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStoreChange);
  }
  return () => {
    listeners.delete(onStoreChange);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStoreChange);
    }
  };
}

export function isFirstConversationStarted() {
  return readFlag(APP_TOUR_FIRST_CONVERSATION_KEY);
}

export function markFirstConversationStarted() {
  writeFlag(APP_TOUR_FIRST_CONVERSATION_KEY, true);
}

export function isFirstCallEnded() {
  return readFlag(APP_TOUR_FIRST_CALL_ENDED_KEY);
}

export function markFirstCallEnded() {
  writeFlag(APP_TOUR_FIRST_CALL_ENDED_KEY, true);
  writeFlag(APP_TOUR_PENDING_KEY, true);
}

export function isAppTourPending() {
  return readFlag(APP_TOUR_PENDING_KEY);
}

export function clearAppTourPending() {
  writeFlag(APP_TOUR_PENDING_KEY, false);
}

export function isAppTourSeen(surface: AppTourSurface) {
  return readFlag(APP_TOUR_SEEN_KEYS[surface]);
}

export function markAppTourSeen(surface: AppTourSurface) {
  writeFlag(APP_TOUR_SEEN_KEYS[surface], true);
}

export function requestAppTourReplay(surface: AppTourSurface) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(APP_TOUR_REPLAY_EVENT, { detail: { surface } }),
  );
}

export function resetAppTourState() {
  setAppTourOpen(false);
  writeFlag(APP_TOUR_PENDING_KEY, false);
  writeFlag(APP_TOUR_FIRST_CONVERSATION_KEY, false);
  writeFlag(APP_TOUR_FIRST_CALL_ENDED_KEY, false);
  for (const key of Object.values(APP_TOUR_SEEN_KEYS)) {
    writeFlag(key, false);
  }
}

export function isConversationPath(pathname: string) {
  return /^\/dashboard\/[^/]+$/.test(pathname);
}

export function isAppTourOpen() {
  return appTourOpen;
}

export function setAppTourOpen(open: boolean) {
  if (appTourOpen === open) return;
  appTourOpen = open;
  emit();
}
