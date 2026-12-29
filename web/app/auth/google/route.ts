import { createHash, randomBytes } from "node:crypto";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { CALLBACK_PATH, OAUTH_COOKIE, publicOrigin } from "@/lib/auth/google";
import { DEFAULT_LOCALE, isSupportedLocale } from "@/lib/locales";

/** "Sign in with Google": sends the browser to Google. */
export async function GET(request: Request) {
  const requested = new URL(request.url).searchParams.get("lang") ?? "";
  const lang = isSupportedLocale(requested) ? requested : DEFAULT_LOCALE;

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    console.error("[auth/google] GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET is not set");
    redirect(`/${lang}/login?error=auth`);
  }

  const origin = publicOrigin(request);
  const state = randomBytes(32).toString("base64url");
  const nonce = randomBytes(32).toString("base64url");
  (await cookies()).set(OAUTH_COOKIE, JSON.stringify({ state, nonce, lang }), {
    httpOnly: true,
    secure: origin.startsWith("https:"),
    sameSite: "lax",
    path: "/auth/google",
    maxAge: 600,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${origin}${CALLBACK_PATH}`,
    response_type: "code",
    scope: "openid email profile",
    state,
    // Google gets the hash; Supabase checks it against the raw value.
    nonce: createHash("sha256").update(nonce).digest("hex"),
    prompt: "select_account",
  });
  redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}
