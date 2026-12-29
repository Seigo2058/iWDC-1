import { redirect } from "next/navigation";

import { ProfileView } from "@/components/profile/ProfileView";
import { ensureUserId } from "@/lib/auth/userRow";
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage({ params }: PageProps<"/[lang]/profile">) {
  const { lang } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${lang}/login`);

  const userId = await ensureUserId(supabase, user);
  const [profile, nutrition] = await Promise.all([
    supabase.from("users").select("user_name, user_note, diet_style").eq("user_id", userId).single(),
    supabase
      .from("user_nutrition")
      .select("calories_kcal, protein_g, carbs_g, fat_g")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);
  if (profile.error) throw profile.error;
  if (nutrition.error) throw nutrition.error;

  return (
    <ProfileView
      userId={userId}
      email={user.email ?? ""}
      name={profile.data.user_name ?? ""}
      note={profile.data.user_note ?? ""}
      diet={profile.data.diet_style}
      nutrition={nutrition.data}
    />
  );
}
