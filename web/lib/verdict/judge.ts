import { toAllergenId } from "@/lib/allergens/matchAllergens";
import type { FoodData, LocalizedText } from "@/lib/analyze/types";
import type { DietStyle, Nutrition } from "@/lib/settings/storage";

/** safe: nothing applies. check: an avoided item may be in the dish, or the
 *  limit lies within the dish's nutrient range. avoid: an avoided item is in
 *  the dish, or even the low end of the range is over the limit. */
export type Level = "safe" | "check" | "avoid";

export const NUTRIENTS = [
  { key: "calories", column: "calories_kcal", unit: "kcal" },
  { key: "protein", column: "protein_g", unit: "g" },
  { key: "fat", column: "fat_g", unit: "g" },
  { key: "carbs", column: "carbs_g", unit: "g" },
] as const;

export interface NutrientResult {
  key: (typeof NUTRIENTS)[number]["key"];
  unit: "kcal" | "g";
  /** As displayed ("350–450"); null when the database has none. */
  value: string | null;
  limit: number | null;
  /** Null when there is no limit or no value to compare. */
  level: Level | null;
}

/** Something the user avoids: an allergy code, or for a diet, a group of
 *  foods or an ingredient. */
export interface AvoidedItem {
  id: string;
  /** Set for an ingredient, which has no label of its own in the app. */
  name?: LocalizedText;
}

/** An avoided item that the dish has, or may have. */
export interface ItemHit extends AvoidedItem {
  level: "check" | "avoid";
  /** Why it is avoided; each is shown in its own group. */
  kind: "allergen" | "religion" | "diet";
}

export interface Verdict {
  level: Level;
  items: ItemHit[];
  nutrients: NutrientResult[];
  /** The database's information isn't enough to rule out avoided items. */
  noData: boolean;
  /** Everything the user avoids (selection plus diet). */
  avoided: AvoidedItem[];
}

export interface Preferences {
  selection: string[];
  diet: DietStyle | null;
  nutrition: Nutrition | null;
}

const RELIGION = new Set(["beef", "pork", "alcohol", "garlic", "onion", "leek_scallion", "chives", "rakkyo"]);

// The food groups each diet leaves out, for asking the staff. What a dish
// actually breaks is read from its ingredients' own flags.
const DIET_GROUPS: Record<DietStyle, string[]> = {
  vegetarian: ["meat", "seafood"],
  vegan: ["meat", "seafood", "egg", "milk"],
};

function judgeNutrient(value: string | null, limit: number | null): Level | null {
  const numbers = value?.match(/\d+(\.\d+)?/g)?.map(Number);
  if (limit === null || !numbers?.length) return null;
  if (Math.min(...numbers) > limit) return "avoid";
  return Math.max(...numbers) >= limit ? "check" : "safe";
}

export function judge(food: FoodData, { selection, diet, nutrition }: Preferences): Verdict {
  const contained = new Set(food.allergens.en.map((value) => toAllergenId(value) ?? value));
  const possible = new Set(food.possibleAllergens.map((value) => toAllergenId(value) ?? value));

  const items = selection.flatMap((id): ItemHit[] => {
    if (!contained.has(id) && !possible.has(id)) return [];
    return [{
      id,
      level: contained.has(id) ? "avoid" : "check",
      kind: RELIGION.has(id) ? "religion" : "allergen",
    }];
  });

  if (diet) {
    for (const ingredient of food.ingredientItems ?? []) {
      // Not named again if one of its allergens already is.
      if (ingredient[diet] || ingredient.allergens.some((id) => items.some((hit) => hit.id === id))) {
        continue;
      }
      items.push({
        id: ingredient.name.en,
        name: ingredient.name,
        level: ingredient.generallyIncluded ? "avoid" : "check",
        kind: "diet",
      });
    }
  }

  const avoided = [...new Set([...selection, ...(diet ? DIET_GROUPS[diet] : [])])].map((id) => ({ id }));

  const nutrients = NUTRIENTS.map(({ key, column, unit }): NutrientResult => {
    const value = food[key];
    const limit = nutrition?.[column] ?? null;
    return { key, unit, value, limit, level: judgeNutrient(value, limit) };
  });

  // No ingredient list at all means nothing is known about the dish's
  // contents.
  const noData = avoided.length > 0 && !food.ingredientItems?.length;
  const levels = [...items.map((item) => item.level), ...nutrients.map((n) => n.level)];
  const level = levels.includes("avoid")
    ? "avoid"
    : noData || levels.includes("check")
      ? "check"
      : "safe";

  return { level, items, nutrients, noData, avoided };
}
