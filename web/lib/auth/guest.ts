/** Set by "Continue as guest" so Home stops sending this browser to the
 *  login screen (docs/requirements-auth.md). */
export const GUEST_COOKIE = "guest";

export function rememberGuest() {
  document.cookie = `${GUEST_COOKIE}=1; path=/; max-age=31536000; samesite=lax`;
}

export function forgetGuest() {
  document.cookie = `${GUEST_COOKIE}=; path=/; max-age=0; samesite=lax`;
}
