import { createClient as createAdminClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/server";

/** Deletes the signed-in user's account and everything saved under it. */
export async function DELETE() {
  const supabase = await createClient();
  // getUser asks Supabase, so a forged cookie can't name someone else.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response(null, { status: 401 });

  // Removing an auth user needs the service role key (server only).
  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  try {
    const row = await admin.from("users").select("user_id").eq("auth_user_id", user.id).maybeSingle();
    if (row.error) throw row.error;
    // These two don't cascade from users, so they go first.
    if (row.data) {
      for (const table of ["user_allergy", "user_nutrition"]) {
        const { error } = await admin.from(table).delete().eq("user_id", row.data.user_id);
        if (error) throw error;
      }
    }
    // The users row cascades from the auth user.
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw error;
  } catch (e) {
    console.error("[auth/account] delete failed", e);
    return new Response(null, { status: 500 });
  }
  return new Response(null, { status: 204 });
}
