import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { CALLBACK_PATH, OAUTH_COOKIE, publicOrigin } from "@/lib/auth/google";
import { ensureUserId } from "@/lib/auth/userRow";
import { DEFAULT_LOCALE, isSupportedLocale } from "@/lib/locales";
import { createClient } from "@/lib/supabase/server";

interface Pending {
  state: string;
  nonce: string;
  lang: string;
}

function parsePending(raw: string | undefined): Pending | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<Pending>;
    return value.state && value.nonce && value.lang ? (value as Pending) : null;
  } catch {
    return null;
  }
}

/** Exchanges Google's code for an ID token and signs in to Supabase with it.
 *  Returns where to go next, or null if sign-in failed. */
async function signIn(
  code: string,
  redirectUri: string,
  nonce: string,
): Promise<"home" | "setup" | null> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const body = (await response.json()) as {
    id_token?: string;
    access_token?: string;
    error?: string;
  };
  if (!response.ok || !body.id_token) {
    console.error("[auth/google] token exchange failed", response.status, body.error);
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token: body.id_token,
    access_token: body.access_token,
    nonce,
  });
  if (error) {
    console.error("[auth/google] Supabase sign-in failed", error.message);
    return null;
  }
  // AuthSync tries again if this fails; don't undo the sign-in over it.
  try {
    const userId = await ensureUserId(supabase, data.user);
    const profile = await supabase
      .from("users")
      .select("onboarded_at")
      .eq("user_id", userId)
      .single();
    if (profile.error) throw profile.error;
    return profile.data.onboarded_at ? "home" : "setup";
  } catch (e) {
    console.error("[auth/google] could not read the user row", e);
    return "home";
  }
}

/** Where Google returns after sign-in. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const cookieStore = await cookies();
  const pending = parsePending(cookieStore.get(OAUTH_COOKIE)?.value);
  cookieStore.delete({ name: OAUTH_COOKIE, path: "/auth/google" });

  const lang = pending && isSupportedLocale(pending.lang) ? pending.lang : DEFAULT_LOCALE;
  const code = params.get("code");
  // state must match the cookie, so another site can't complete a sign-in here.
  const next =
    code !== null && pending !== null && params.get("state") === pending.state
      ? await signIn(code, `${publicOrigin(request)}${CALLBACK_PATH}`, pending.nonce)
      : null;

  if (!next) redirect(`/${lang}/login?error=auth`);
  redirect(next === "setup" ? `/${lang}/setup` : `/${lang}`);
}
