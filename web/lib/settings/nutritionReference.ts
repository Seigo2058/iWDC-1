import type { SupabaseClient } from "@supabase/supabase-js";

import type { Nutrition } from "@/lib/settings/storage";

export type Gender = "male" | "female";
export type Activity = "low" | "moderate" | "high";

// Daily reference values are split evenly over three meals.
const MEALS_PER_DAY = 3;
const KCAL_PER_G_FAT = 9;
const KCAL_PER_G_CARBS = 4;

export interface AgeReference {
  ageGroup: string;
  /** kcal per day; null where the table has no value for that level. */
  energy: Record<Gender, Record<Activity, number | null>>;
  proteinG: Record<Gender, number>;
  fatPct: Record<Gender, number>;
  carbsPct: Record<Gender, number>;
}

type Row = Record<string, number | string | null>;

async function rows(supabase: SupabaseClient, table: string): Promise<Row[]> {
  const { data, error } = await supabase.from(table).select("*").order("id");
  if (error) throw error;
  return data as Row[];
}

/** Age groups that all five tables give values for (1-2 years and up; the
 *  infant and pregnancy/lactation rows are left out). */
export async function loadNutritionReference(supabase: SupabaseClient): Promise<AgeReference[]> {
  const [male, female, protein, fat, carbs] = await Promise.all(
    ["energy_male", "energy_female", "protein", "fat", "carbohydrate"].map((table) =>
      rows(supabase, table),
    ),
  );
  const num = (value: number | string | null | undefined) =>
    typeof value === "number" ? value : null;
  const levels = (row: Row): Record<Activity, number | null> => ({
    low: num(row.low_kcal),
    moderate: num(row.moderate_kcal),
    high: num(row.high_kcal),
  });

  return male!.flatMap((m): AgeReference[] => {
    const match = (table: Row[] | undefined) => table!.find((r) => r.age_group === m.age_group);
    const f = match(female);
    const p = match(protein);
    const a = match(fat);
    const c = match(carbs);
    if (!f || !p || !a || !c) return [];

    const values = [
      p.male_rda_g,
      p.female_rda_g,
      a.male_fat_dg_pct,
      a.female_fat_dg_pct,
      c.male_carb_dg_pct,
      c.female_carb_dg_pct,
    ].map(num);
    if (values.some((v) => v === null)) return [];
    const [pm, pf, fm, ff, cm, cf] = values as number[];

    return [
      {
        ageGroup: String(m.age_group),
        energy: { male: levels(m), female: levels(f) },
        proteinG: { male: pm!, female: pf! },
        fatPct: { male: fm!, female: ff! },
        carbsPct: { male: cm!, female: cf! },
      },
    ];
  });
}

export function perMealTargets(
  reference: AgeReference,
  gender: Gender,
  activity: Activity,
): Nutrition {
  const daily = reference.energy[gender][activity] ?? reference.energy[gender].moderate!;
  const meal = (value: number) => Math.round(value / MEALS_PER_DAY);
  return {
    calories_kcal: meal(daily),
    protein_g: meal(reference.proteinG[gender]),
    fat_g: meal((daily * reference.fatPct[gender]) / 100 / KCAL_PER_G_FAT),
    carbs_g: meal((daily * reference.carbsPct[gender]) / 100 / KCAL_PER_G_CARBS),
  };
}
