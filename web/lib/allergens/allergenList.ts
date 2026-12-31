/** Categories and items are defined in allergy-selection.md 4 (21 items in
 *  8 categories, plus the five pungent spices, as in the Figma allergy screen
 *  "Allergies(3)"), followed by the rest of the database's allergy table, so
 *  that anything a dish can carry can be picked. Those have no icon.
 *  Category/item labels live in the locale
 *  files under `allergies.categories` / `allergies.items`, keyed by id. */

export type AllergenCategory =
  | "seafood"
  | "meat"
  | "eggDairy"
  | "fruit"
  | "nutsLegumes"
  | "vegetable"
  | "other"
  | "religion";

export const ALLERGEN_CATEGORIES: readonly AllergenCategory[] = [
  "seafood",
  "meat",
  "eggDairy",
  "fruit",
  "nutsLegumes",
  "vegetable",
  "other",
  "religion",
];

export interface AllergenItem {
  id: string;
  category: AllergenCategory;
}

export const ALLERGEN_ITEMS: readonly AllergenItem[] = [
  { id: "shrimp", category: "seafood" },
  { id: "shellfish", category: "seafood" },
  { id: "crab", category: "seafood" },
  { id: "fish", category: "seafood" },
  { id: "crustaceans", category: "seafood" },
  { id: "chicken", category: "meat" },
  { id: "egg", category: "eggDairy" },
  { id: "milk", category: "eggDairy" },
  { id: "apple", category: "fruit" },
  { id: "banana", category: "fruit" },
  { id: "kiwi", category: "fruit" },
  { id: "treeNuts", category: "nutsLegumes" },
  { id: "peanuts", category: "nutsLegumes" },
  { id: "lupine", category: "nutsLegumes" },
  { id: "soy", category: "nutsLegumes" },
  { id: "cashew", category: "nutsLegumes" },
  { id: "walnut", category: "nutsLegumes" },
  { id: "sesame", category: "nutsLegumes" },
  { id: "mushroom", category: "vegetable" },
  { id: "celery", category: "vegetable" },
  { id: "gluten", category: "other" },
  { id: "gelatin", category: "other" },
  { id: "wheat", category: "other" },
  { id: "buckwheat", category: "other" },
  { id: "sulfite", category: "other" },
  // Dietary restrictions for religious reasons, picked like allergies.
  { id: "beef", category: "religion" },
  { id: "pork", category: "religion" },
  { id: "alcohol", category: "religion" },
  // The five pungent spices, chosen on the religion setup screen. They have
  // no card icon; the ids are allergy.allergy_code.
  { id: "garlic", category: "religion" },
  { id: "onion", category: "religion" },
  { id: "leek_scallion", category: "religion" },
  { id: "chives", category: "religion" },
  { id: "rakkyo", category: "religion" },
];

export const PUNGENT_SPICE_IDS = ["garlic", "onion", "leek_scallion", "chives", "rakkyo"];

export function itemsByCategory(
  category: AllergenCategory,
): readonly AllergenItem[] {
  return ALLERGEN_ITEMS.filter((item) => item.category === category);
}
