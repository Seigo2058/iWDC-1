import type { TFunction } from "i18next";

import { toAllergenId } from "@/lib/allergens/matchAllergens";
import { localizedText } from "@/lib/analyze/localize";
import type { Locale } from "@/lib/locales";
import type { AvoidedItem, NutrientResult, Verdict } from "@/lib/verdict/judge";

/** An item's name: the ingredient's own, or the allergy list's, or for a
 *  diet's food group, the verdict strings'. */
export function itemLabel(t: TFunction, lang: Locale, item: AvoidedItem): string {
  if (item.name) {
    // The database writes ingredients in lower case; shown beside the
    // allergy list's names, they are capitalized like them.
    const name = localizedText(item.name, lang);
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
  return t(toAllergenId(item.id) ? `allergies.items.${item.id}` : `verdict.dietItems.${item.id}`);
}

function nutrientText(t: TFunction, n: NutrientResult): string {
  return t(`verdict.${n.level === "avoid" ? "exceeds" : "near"}`, {
    nutrient: t(`capture.result.${n.key}`),
    value: n.value,
    limit: n.limit,
    unit: n.unit,
  });
}

export interface Reason {
  icon: string;
  level: Verdict["level"];
  text: string;
}

/** The short reasons on a dish's card in the list. */
export function verdictReasons(t: TFunction, lang: Locale, verdict: Verdict): Reason[] {
  const reasons: Reason[] = [];
  for (const level of ["avoid", "check"] as const) {
    const hits = verdict.items.filter((item) => item.level === level);
    if (hits.length === 0) continue;
    const names = new Intl.ListFormat(lang, { type: "unit", style: "short" }).format(
      hits.slice(0, 2).map((item) => itemLabel(t, lang, item)),
    );
    const more = hits.length > 2 ? ` +${hits.length - 2}` : "";
    reasons.push({
      icon: level,
      level,
      text: t(`verdict.${level === "avoid" ? "contains" : "mayContain"}`, { items: names + more }),
    });
  }
  for (const n of verdict.nutrients) {
    if (n.level === "avoid" || n.level === "check") {
      reasons.push({ icon: `chart-${n.level}`, level: n.level, text: nutrientText(t, n) });
    }
  }
  if (verdict.noData) reasons.push({ icon: "check", level: "check", text: t("verdict.noData") });
  if (reasons.length === 0) reasons.push({ icon: "safe", level: "safe", text: t("verdict.allClear") });
  return reasons;
}
