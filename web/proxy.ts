import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { GUEST_COOKIE } from "./lib/auth/guest";
import { isSupportedLocale, localeFromAcceptLanguage } from "./lib/locales";

/** Sends "/" to the visitor's language, keeps the Supabase session cookie
 *  fresh, and shows the login screen before Home to visitors who are neither
 *  signed in nor continuing as guest. */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/") {
    const locale = localeFromAcceptLanguage(request.headers.get("accept-language"));
    return NextResponse.redirect(new URL(`/${locale}`, request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          for (const [key, value] of Object.entries(headers ?? {})) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  const [, lang = "", ...rest] = pathname.split("/");
  if (!isSupportedLocale(lang)) return response;

  const page = rest.join("/");
  const target =
    page === "" && !signedIn && !request.cookies.has(GUEST_COOKIE)
      ? `/${lang}/login`
      : page === "login" && signedIn
        ? `/${lang}`
        : null;
  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: "/((?!api|auth|_next/static|_next/image|favicon.ico|images|.*\\..*).*)",
};
