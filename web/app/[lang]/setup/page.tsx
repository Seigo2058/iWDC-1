import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { SetupScreen } from "@/components/setup/SetupScreen";
import { loadAllergies } from "@/lib/auth/allergyDb";
import { GUEST_COOKIE } from "@/lib/auth/guest";
import { ensureUserId } from "@/lib/auth/userRow";
import { isSetupStep } from "@/lib/settings/steps";
import { createClient } from "@/lib/supabase/server";

export default async function SetupPage({ params, searchParams }: PageProps<"/[lang]/setup">) {
  const { lang } = await params;
  const { step } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    // Guests have no name. With a step they edit that one setting (from the
    // profile); without, they do the whole setup (from Home's "My Rules").
    if (step === "name" || !(await cookies()).has(GUEST_COOKIE)) redirect(`/${lang}/login`);
    return <SetupScreen editStep={isSetupStep(step) ? step : null} />;
  }

  const userId = await ensureUserId(supabase, user);
  const [profile, nutrition, allergies] = await Promise.all([
    supabase.from("users").select("user_name, user_note, diet_style").eq("user_id", userId).single(),
    supabase
      .from("user_nutrition")
      .select("calories_kcal, protein_g, carbs_g, fat_g")
      .eq("user_id", userId)
      .maybeSingle(),
    loadAllergies(supabase, userId),
  ]);
  if (profile.error) throw profile.error;
  if (nutrition.error) throw nutrition.error;

  return (
    <SetupScreen
      editStep={isSetupStep(step) ? step : null}
      account={{
        name: profile.data.user_name ?? "",
        note: profile.data.user_note ?? "",
        diet: profile.data.diet_style,
        nutrition: nutrition.data,
        allergies,
      }}
    />
  );
}
