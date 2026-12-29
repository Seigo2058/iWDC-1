/** Personal settings other than allergies (lib/allergens/storage.ts). Signed-in
 *  users save them to the database; guests to Local Storage. */

export type DietStyle = "vegan" | "vegetarian";

/** Per-meal targets (user_nutrition). */
export interface Nutrition {
  calories_kcal: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
}

export interface Settings {
  name?: string;
  diet?: DietStyle | null;
  nutrition?: Nutrition | null;
  note?: string;
}

const STORAGE_KEY = "guestSettings";

export function getGuestSettings(): Settings {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return typeof value === "object" && value !== null ? (value as Settings) : {};
  } catch {
    return {};
  }
}

export function saveGuestSettings(patch: Settings): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...getGuestSettings(), ...patch }));
}

export function clearGuestSettings(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
