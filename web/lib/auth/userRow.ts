import type { SupabaseClient, User } from "@supabase/supabase-js";

/** The public.users.user_id of the signed-in user, creating the row on the
 *  first sign-in. An existing row (and its edited name) is left as is. */
export async function ensureUserId(supabase: SupabaseClient, user: User): Promise<number> {
  const { error: insertError } = await supabase.from("users").upsert(
    {
      auth_user_id: user.id,
      user_name: user.user_metadata.full_name ?? user.user_metadata.name ?? null,
    },
    { onConflict: "auth_user_id", ignoreDuplicates: true },
  );
  if (insertError) throw insertError;

  const { data, error } = await supabase
    .from("users")
    .select("user_id")
    .eq("auth_user_id", user.id)
    .single();
  if (error) throw error;
  return data.user_id as number;
}
