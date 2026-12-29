/** Local Storage is what the screens read (allergy-selection.md 1, 3.3). For
 *  signed-in users it is mirrored to the database; guests stay local only. */
const STORAGE_KEY = "allergySelection";
// Signed-in users only: whose selection this is, and whether it still has to
// be copied to the database (components/auth/AuthSync.tsx).
const OWNER_KEY = "allergySelectionOwner";
const PENDING_KEY = "allergySelectionPending";
// `storage` only fires in other tabs; these notify the current one.
const CHANGE_EVENT = "allergyselection-change";
export const ALLERGY_SAVED_EVENT = "allergyselection-saved";

const EMPTY_SELECTION: string[] = [];

function parseSelection(raw: string | null): string[] {
  if (raw === null) return EMPTY_SELECTION;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : EMPTY_SELECTION;
  } catch {
    return EMPTY_SELECTION;
  }
}

/** Whether an allergy selection has ever been saved, regardless of whether it
 *  is empty. This is how "first time" is detected (allergy-selection.md 3.1,
 *  3.3) — an empty array still counts as "configured". */
export function hasStoredAllergySelection(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STORAGE_KEY) !== null;
}

export function getStoredAllergySelection(): string[] {
  if (typeof window === "undefined") return EMPTY_SELECTION;
  return parseSelection(window.localStorage.getItem(STORAGE_KEY));
}

export function saveAllergySelection(ids: string[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  window.localStorage.setItem(PENDING_KEY, "1");
  window.dispatchEvent(new Event(CHANGE_EVENT));
  window.dispatchEvent(new Event(ALLERGY_SAVED_EVENT));
}

/** Writes the database's copy into Local Storage (not a user edit). */
export function replaceStoredAllergySelection(ids: string[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  window.localStorage.removeItem(PENDING_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearStoredAllergySelection(): void {
  for (const key of [STORAGE_KEY, OWNER_KEY, PENDING_KEY]) {
    window.localStorage.removeItem(key);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function getAllergySelectionOwner(): string | null {
  return window.localStorage.getItem(OWNER_KEY);
}

export function setAllergySelectionOwner(authUserId: string): void {
  window.localStorage.setItem(OWNER_KEY, authUserId);
}

export function isAllergySelectionPending(): boolean {
  return window.localStorage.getItem(PENDING_KEY) !== null;
}

export function markAllergySelectionSynced(): void {
  window.localStorage.removeItem(PENDING_KEY);
}

let cachedRaw: string | null | undefined;
let cachedSelection: string[] = EMPTY_SELECTION;

/** Snapshot getter for `useSyncExternalStore` — cached by the raw string's
 *  identity so repeated calls return a stable array reference when storage
 *  hasn't actually changed, as `useSyncExternalStore` requires. */
export function getStoredAllergySelectionSnapshot(): string[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSelection = parseSelection(raw);
  }
  return cachedSelection;
}

export function getServerAllergySelectionSnapshot(): string[] {
  return EMPTY_SELECTION;
}

export function subscribeAllergySelection(
  onStoreChange: () => void,
): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}
