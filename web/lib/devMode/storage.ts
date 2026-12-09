/** Developer mode (dev-mode.md): while on, the capture flow lists every
 *  dish in the database instead of sending the photo for AI analysis, so
 *  the result screens can be worked on without the AI backend. Kept in
 *  Local Storage, for this browser only. */
const STORAGE_KEY = "devMode";

// Same-tab changes; `storage` only reports other tabs.
const CHANGE_EVENT = "devmodechange";

export function isDevMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

export function setDevMode(on: boolean): void {
  try {
    if (on) window.localStorage.setItem(STORAGE_KEY, "on");
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable: the switch can't stay on.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Snapshot getters and subscribe for `useSyncExternalStore`. */
export const getDevModeSnapshot = isDevMode;

/** Off until hydrated: Local Storage is client-only. */
export function getServerDevModeSnapshot(): boolean {
  return false;
}

export function subscribeDevMode(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}
