/** Server only. The app talks to Google itself, rather than through
 *  Supabase's OAuth redirect, so Google's sign-in screen names this app's
 *  domain instead of <project>.supabase.co. */

/** Holds state, nonce and language between leaving for Google and coming back. */
export const OAUTH_COOKIE = "google_oauth";

export const CALLBACK_PATH = "/auth/google/callback";

/** The address the browser used. Behind a proxy or tunnel request.url can
 *  name the internal host. Google only accepts registered redirect URIs. */
export function publicOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1);
  return `${proto}://${host}`;
}
