import { hasStoredAllergySelection } from "@/lib/allergens/storage";
import { loadAllergies } from "@/lib/auth/allergyDb";
import { ensureUserId } from "@/lib/auth/userRow";
import { getGuestSettings, type DietStyle, type Nutrition } from "@/lib/settings/storage";
import { createClient } from "@/lib/supabase/client";

export interface Rules {
  diet: DietStyle | null;
  nutrition: Nutrition | null;
  guest: boolean;
  /** The account's allergies, for a device that has no copy of them yet. */
  allergies: string[] | null;
}

/** A guest's rules are on this device; a signed-in user's are in the database. */
export async function loadRules(): Promise<Rules> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data.session) {
    const guest = getGuestSettings();
    return { guest: true, diet: guest.diet ?? null, nutrition: guest.nutrition ?? null, allergies: null };
  }

  const userId = await ensureUserId(supabase, data.session.user);
  const [profile, nutrition, allergies] = await Promise.all([
    supabase.from("users").select("diet_style").eq("user_id", userId).single(),
    supabase
      .from("user_nutrition")
      .select("calories_kcal, protein_g, carbs_g, fat_g")
      .eq("user_id", userId)
      .maybeSingle(),
    hasStoredAllergySelection() ? null : loadAllergies(supabase, userId),
  ]);
  if (profile.error) throw profile.error;
  if (nutrition.error) throw nutrition.error;
  return { guest: false, diet: profile.data.diet_style, nutrition: nutrition.data, allergies };
}
