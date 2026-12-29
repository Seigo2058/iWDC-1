import { ensureUserId } from "@/lib/auth/userRow";
import { clearGuestSettings, saveGuestSettings, type Settings } from "@/lib/settings/storage";
import { createClient } from "@/lib/supabase/client";

/** Saves to the signed-in user's rows, or on this device for a guest.
 *  `completed` marks first-time setup as done. Throws if saving fails. */
export async function saveSettings(patch: Settings, completed = false): Promise<void> {
  const supabase = createClient();
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!data.session) {
    saveGuestSettings(patch);
    return;
  }

  const userId = await ensureUserId(supabase, data.session.user);
  const user = {
    ...(patch.name !== undefined && { user_name: patch.name }),
    ...(patch.note !== undefined && { user_note: patch.note || null }),
    ...(patch.diet !== undefined && { diet_style: patch.diet }),
    ...(completed && { onboarded_at: new Date().toISOString() }),
  };
  if (Object.keys(user).length > 0) {
    const { error } = await supabase
      .from("users")
      .update(user)
      .eq("user_id", userId)
      .select("user_id")
      .single();
    if (error) throw error;
  }
  if (patch.nutrition) {
    const { error } = await supabase
      .from("user_nutrition")
      .upsert({ user_id: userId, ...patch.nutrition });
    if (error) throw error;
  }
  // The account has them now; don't offer the guest's values again.
  if (completed) clearGuestSettings();
}
