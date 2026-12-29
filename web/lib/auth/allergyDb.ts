import type { SupabaseClient } from "@supabase/supabase-js";

// user_allergy has columns allergy_1 … allergy_30, each an allergy.allergy_id.
const SLOTS = Array.from({ length: 30 }, (_, i) => `allergy_${i + 1}`);

interface AllergyRow {
  allergy_id: number;
  allergy_code: string;
}

async function fetchAllergyCodes(supabase: SupabaseClient): Promise<AllergyRow[]> {
  const { data, error } = await supabase.from("allergy").select("allergy_id, allergy_code");
  if (error) throw error;
  if (!data?.length) throw new Error("allergy table returned no rows");
  return data as AllergyRow[];
}

/** The app's allergen ids saved for this user; null if never saved. */
export async function loadAllergies(
  supabase: SupabaseClient,
  userId: number,
): Promise<string[] | null> {
  const { data, error } = await supabase
    .from("user_allergy")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const codes = new Map(
    (await fetchAllergyCodes(supabase)).map((row) => [row.allergy_id, row.allergy_code]),
  );
  return SLOTS.flatMap((slot) => {
    const code = codes.get((data as Record<string, number>)[slot]);
    return code ? [code] : [];
  });
}

export async function saveAllergies(
  supabase: SupabaseClient,
  userId: number,
  selected: string[],
): Promise<void> {
  const ids = new Map(
    (await fetchAllergyCodes(supabase)).map((row) => [row.allergy_code, row.allergy_id]),
  );
  const unknown = selected.filter((code) => !ids.has(code));
  // Never store a shorter list than the user chose.
  if (unknown.length > 0 || selected.length > SLOTS.length) {
    throw new Error(`Cannot store allergies: ${unknown.join(", ") || "too many"}`);
  }
  const row = Object.fromEntries(
    SLOTS.map((slot, i) => [slot, i < selected.length ? ids.get(selected[i]!)! : null]),
  );
  const { error } = await supabase.from("user_allergy").upsert({ user_id: userId, ...row });
  if (error) throw error;
}
