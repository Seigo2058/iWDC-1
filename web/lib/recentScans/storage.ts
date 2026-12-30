import type { FoodData } from "@/lib/analyze/types";
import type { Locale } from "@/lib/locales";

/** The screens read the history from here. For signed-in users it is also kept
 *  in the database (components/auth/AuthSync.tsx, recent-scans.md 3.5). */
const STORAGE_KEY = "recentScans";
const MAX_SCANS = 20;
// The signed-in user the history belongs to, and the ids of the scans changed
// or removed here that the database doesn't have yet.
const OWNER_KEY = "recentScansOwner";
const PENDING_KEY = "recentScansPending";
/** Fired when the app changes the history, so it gets uploaded. */
export const RECENT_SCANS_SAVED_EVENT = "recentscans-saved";
// `storage` only fires in other tabs; this also notifies the current one.
const CHANGE_EVENT = "recentscans-change";

/** A dish as it was at scan time (recent-scans.md 3.2). */
export interface RecentScanFood {
  foodId: number;
  nameEn: string;
  nameTh: string;
  nameJp: string;
  /** The description in each language ("" when the dish has none), for the
   *  multi-dish list's cards. All null in history saved before descriptions
   *  were kept (see `hasRecentScanDescription`). */
  descriptionEn: string | null;
  descriptionTh: string | null;
  descriptionJp: string | null;
  imageUrl: string | null;
  /** Allergen ids at scan time, for the home card's badge; null in history
   *  saved before they were kept. */
  allergens: string[] | null;
}

/** One scan: every dish its analysis found, saved together. */
export interface RecentScan {
  id: string;
  scannedAt: string;
  foods: RecentScanFood[];
}

const EMPTY: RecentScan[] = [];

export function recentScanFoodName(food: RecentScanFood, lang: Locale): string {
  if (lang === "ja") return food.nameJp;
  if (lang === "th") return food.nameTh;
  return food.nameEn;
}

/** Whether the description was saved (history from before descriptions
 *  were kept has none, and is filled in by `saveRecentScanDescription`). */
export function hasRecentScanDescription(food: RecentScanFood): boolean {
  return food.descriptionEn !== null;
}

/** The description in the display language, falling back to English like
 *  the dish page does; null when there is none (or none saved). */
export function recentScanFoodDescription(
  food: RecentScanFood,
  lang: Locale,
): string | null {
  const localized =
    lang === "ja" ? food.descriptionJp : lang === "th" ? food.descriptionTh : food.descriptionEn;
  return localized || food.descriptionEn || null;
}

function parse(raw: string | null): RecentScan[] {
  if (raw === null) return EMPTY;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY;
  }
  if (!Array.isArray(parsed)) return EMPTY;
  return parsed.flatMap((item) => {
    const scan = toRecentScan(item);
    return scan ? [scan] : [];
  });
}

export function toRecentScan(value: unknown): RecentScan | null {
  const raw = asRecord(value);
  const scannedAt = typeof raw.scannedAt === "string" ? raw.scannedAt : null;
  if (!scannedAt || Number.isNaN(Date.parse(scannedAt))) return null;

  // History saved before scans were grouped holds one dish per entry; it is
  // read as a single-dish scan so existing history isn't lost.
  if (!Array.isArray(raw.foods)) {
    const food = toRecentScanFood(raw);
    return food
      ? { id: `legacy-${food.foodId}-${scannedAt}`, scannedAt, foods: [food] }
      : null;
  }

  const id = text(raw.id);
  const foods = raw.foods.flatMap((item) => {
    const food = toRecentScanFood(asRecord(item));
    return food ? [food] : [];
  });
  return id && foods.length > 0 ? { id, scannedAt, foods } : null;
}

function toRecentScanFood(raw: Record<string, unknown>): RecentScanFood | null {
  const nameEn = text(raw.nameEn);
  if (!Number.isInteger(raw.foodId) || !nameEn) return null;
  // "" is a saved-but-empty description; a missing field means it was
  // never saved (older history).
  const saved = typeof raw.descriptionEn === "string";
  return {
    foodId: raw.foodId as number,
    nameEn,
    nameTh: text(raw.nameTh) ?? nameEn,
    nameJp: text(raw.nameJp) ?? nameEn,
    descriptionEn: saved ? (raw.descriptionEn as string) : null,
    descriptionTh: saved ? (typeof raw.descriptionTh === "string" ? raw.descriptionTh : "") : null,
    descriptionJp: saved ? (typeof raw.descriptionJp === "string" ? raw.descriptionJp : "") : null,
    imageUrl: text(raw.imageUrl),
    allergens: Array.isArray(raw.allergens)
      ? raw.allergens.filter((item): item is string => typeof item === "string")
      : null,
  };
}

function descriptionFields(food: FoodData) {
  return {
    descriptionEn: food.description.en,
    descriptionTh: food.description.th,
    descriptionJp: food.description.jp,
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function read(): RecentScan[] {
  return parse(window.localStorage.getItem(STORAGE_KEY));
}

function store(scans: RecentScan[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scans));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** A change made by the app: stored, and queued for the database. */
function write(scans: RecentScan[]): void {
  const before = new Map(read().map((scan) => [scan.id, JSON.stringify(scan)]));
  const changed = scans
    .filter((scan) => before.get(scan.id) !== JSON.stringify(scan))
    .map((scan) => scan.id);
  const kept = new Set(scans.map((scan) => scan.id));
  const removed = [...before.keys()].filter((id) => !kept.has(id));
  setPendingRecentScanIds([...new Set([...getPendingRecentScanIds(), ...changed, ...removed])]);
  store(scans);
  window.dispatchEvent(new Event(RECENT_SCANS_SAVED_EVENT));
}

/** Newest first, one entry per single dish, at most 20 (recent-scans.md 3.3).
 *  Used to combine what different devices saved. */
export function tidyRecentScans(scans: RecentScan[]): RecentScan[] {
  const seen = new Set<number>();
  return [...scans]
    .sort((a, b) => Date.parse(b.scannedAt) - Date.parse(a.scannedAt))
    .filter((scan) => {
      if (scan.foods.length !== 1) return true;
      const [{ foodId }] = scan.foods;
      if (seen.has(foodId)) return false;
      seen.add(foodId);
      return true;
    })
    .slice(0, MAX_SCANS);
}

export function getStoredRecentScans(): RecentScan[] {
  return read();
}

/** Puts the database's history here; nothing is queued for upload. */
export function replaceStoredRecentScans(scans: RecentScan[]): void {
  store(scans);
}

export function getPendingRecentScanIds(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(PENDING_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function setPendingRecentScanIds(ids: string[]): void {
  if (ids.length > 0) window.localStorage.setItem(PENDING_KEY, JSON.stringify(ids));
  else window.localStorage.removeItem(PENDING_KEY);
}

export function getRecentScansOwner(): string | null {
  return window.localStorage.getItem(OWNER_KEY);
}

export function setRecentScansOwner(authUserId: string): void {
  window.localStorage.setItem(OWNER_KEY, authUserId);
}

/** Removes the history from this device only (sign-out, account change). */
export function clearStoredRecentScans(): void {
  for (const key of [STORAGE_KEY, OWNER_KEY, PENDING_KEY]) {
    window.localStorage.removeItem(key);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function newScanId(): string {
  // Not crypto.randomUUID: it is missing outside secure contexts (e.g. a
  // phone opening the dev server by LAN address), and uniqueness within
  // one device's history is all that's needed.
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Records one scan's dishes together at the front (recent-scans.md 3.1,
 *  3.3). Re-scanning the same single dish replaces its older single-dish
 *  entry; multi-dish scans are always kept as their own entry. */
export function saveRecentScan(foods: FoodData[], scannedAt: string): void {
  if (typeof window === "undefined") return;

  const scanFoods = foods.flatMap((food): RecentScanFood[] =>
    food.foodId === null
      ? []
      : [
          {
            foodId: food.foodId,
            nameEn: food.nameEn,
            nameTh: food.nameTh,
            nameJp: food.nameJp,
            ...descriptionFields(food),
            imageUrl: food.imageUrl,
            allergens: food.allergens.en,
          },
        ],
  );
  if (scanFoods.length === 0) return;

  const single = scanFoods.length === 1 ? scanFoods[0].foodId : null;
  const others = read().filter(
    (scan) =>
      single === null ||
      scan.foods.length !== 1 ||
      scan.foods[0].foodId !== single,
  );
  const entry: RecentScan = { id: newScanId(), scannedAt, foods: scanFoods };
  write([entry, ...others].slice(0, MAX_SCANS));
}

/** Saves a dish's description (as just loaded from the database) into
 *  every scan holding it that lacks one — history saved before descriptions
 *  were kept — so it is loaded only once. */
export function saveRecentScanDescription(food: FoodData): void {
  if (typeof window === "undefined" || food.foodId === null) return;
  let changed = false;
  const next = read().map((scan) => ({
    ...scan,
    foods: scan.foods.map((saved) => {
      if (saved.foodId !== food.foodId || hasRecentScanDescription(saved)) return saved;
      changed = true;
      return { ...saved, ...descriptionFields(food) };
    }),
  }));
  if (changed) write(next);
}

/** Drops a dish the database no longer has from every scan, and any scan
 *  left with no dishes (recent-scans.md 6.2). */
export function removeFoodFromRecentScans(foodId: number): void {
  if (typeof window === "undefined") return;
  const scans = read();
  const next = scans.flatMap((scan) => {
    const foods = scan.foods.filter((food) => food.foodId !== foodId);
    return foods.length > 0 ? [{ ...scan, foods }] : [];
  });
  const changed =
    next.length !== scans.length ||
    next.some((scan, index) => scan.foods.length !== scans[index].foods.length);
  if (changed) write(next);
}

let cachedRaw: string | null | undefined;
let cachedScans: RecentScan[] = EMPTY;

/** Snapshot getter for `useSyncExternalStore`, cached by the raw string so
 *  repeated calls return a stable reference while storage is unchanged. */
export function getRecentScansSnapshot(): RecentScan[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedScans = parse(raw);
  }
  return cachedScans;
}

/** Local Storage is unknown during SSR; null lets callers render a neutral
 *  placeholder instead of flashing the empty state before hydration. */
export function getServerRecentScansSnapshot(): RecentScan[] | null {
  return null;
}

export function subscribeRecentScans(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
