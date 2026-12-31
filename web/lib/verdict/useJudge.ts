import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import {
  getServerAllergySelectionSnapshot,
  getStoredAllergySelectionSnapshot,
  subscribeAllergySelection,
} from "@/lib/allergens/storage";
import type { FoodData } from "@/lib/analyze/types";
import { loadRules, type Rules } from "@/lib/settings/loadRules";
import { judge, type Verdict } from "@/lib/verdict/judge";

/** Judges dishes against the user's saved settings. `judgeFood` returns null
 *  until they are read, and `failed` is set if they can't be: a dish is
 *  never called safe without them. */
export function useJudge() {
  const selection = useSyncExternalStore(
    subscribeAllergySelection,
    getStoredAllergySelectionSnapshot,
    getServerAllergySelectionSnapshot,
  );
  const [rules, setRules] = useState<Rules | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadRules().then(
      (loaded) => {
        if (!cancelled) setRules(loaded);
      },
      (error) => {
        console.error("[useJudge] settings load failed", error);
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const judgeFood = useCallback(
    (food: FoodData): Verdict | null =>
      rules &&
      judge(food, {
        selection: selection.length > 0 ? selection : (rules.allergies ?? []),
        diet: rules.diet,
        nutrition: rules.nutrition,
      }),
    [rules, selection],
  );

  return { judgeFood, failed };
}
