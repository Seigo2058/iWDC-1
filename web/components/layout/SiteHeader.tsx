"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { useLang } from "@/components/i18n/I18nProvider";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { isErrorScreenShown, subscribeErrorScreen } from "@/lib/errorScreen";
import { useT } from "@/lib/i18n/useT";
import { useCaptureStore } from "@/lib/store/useCaptureStore";

/** Orange navigation bar on every screen, pinned to the top while the page
 *  scrolls (Figma: Navigation Bar): the logo linking home on the left, the
 *  ALLERQUAL logotype centered, language menu on the right. A client
 *  component because the language can change in place (LanguageSwitcher),
 *  and the home link must follow it. */
export function SiteHeader() {
  const t = useT();
  const lang = useLang();
  const pathname = usePathname();
  const step = useCaptureStore((state) => state.step);
  const isError = useSyncExternalStore(subscribeErrorScreen, isErrorScreenShown, () => false);

  // Home, login, profile, the setup and error screens use the newer "Navigation Bar-v2"
  // design: one combined mark on the left, buttons on the right.
  const isLogin = pathname === `/${lang}/login`;
  const isHome = pathname === `/${lang}`;
  // Home and errors keep the bar as wide as their content on PC.
  const isWide = isHome || isError;
  const usesNewBar =
    isWide ||
    isLogin ||
    pathname === `/${lang}/profile` ||
    pathname === `/${lang}/setup` ||
    (pathname === `/${lang}/capture` && step === "allergy");
  if (usesNewBar) {
    return (
      <header className={`sticky top-0 z-30 bg-[#ff8500] ${isWide ? "px-[21px] md:px-[10%]" : "px-[21px]"}`}>
        <div className={`relative mx-auto flex h-(--site-header-height) items-center justify-between ${isWide ? "max-w-[560px] md:max-w-none" : "max-w-[560px]"}`}>
          <Link href={`/${lang}`} aria-label={t("nav.home")} className="shrink-0">
            <Image
              src="/images/auth/combination-mark.png"
              alt="ALLERQUAL"
              width={1412}
              height={312}
              preload
              sizes={isWide ? "(min-width: 48rem) 272px, 136px" : "136px"}
              className={`h-[30px] w-[136px] object-cover ${isWide ? "md:h-[60px] md:w-[272px]" : ""}`}
            />
          </Link>
          <div className="flex items-center gap-[13px]">
            <LanguageSwitcher pill underProfile={isWide} />
            {!isLogin && (
              <Link
                href={`/${lang}/profile`}
                aria-label={t("nav.profile")}
                aria-current={pathname === `/${lang}/profile` ? "page" : undefined}
              >
                <Image src="/images/auth/nav-user.svg" alt="" width={32} height={32} className={isWide ? "md:size-12" : ""} />
              </Link>
            )}
          </div>
        </div>
      </header>
    );
  }

  // The capture flow's screens before the allergy step and result (camera,
  // photo check, crop, final confirmation) are full height on phones with
  // their own top row (CaptureScreen's topBar) and a way back, so the
  // bar steps aside there.
  const isFullScreenOnPhone =
    pathname === `/${lang}/capture` &&
    (step === "capture" || step === "review" || step === "crop" || step === "confirm");

  return (
    // Sticky rather than fixed: it keeps its place in the layout, so pages
    // need no top padding for it (and those sized as "the viewport minus
    // the header" stay right). Above FixedBottomBar and page content.
    <header
      className={`sticky top-0 z-30 bg-[#e98b00] px-gutter ${isFullScreenOnPhone ? "max-md:hidden" : ""}`}
    >
      <div className="relative flex h-(--site-header-height) items-center justify-between">
        <Link href={`/${lang}`} aria-label={t("nav.home")} className="shrink-0">
          <Image
            src="/images/header/logo.png"
            alt=""
            width={303}
            height={312}
            preload
            sizes="(min-width: 48rem) 74px, 46px"
            className="h-[47px] w-auto md:h-[76px]"
          />
        </Link>

        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2">
          {/* White lettering with a check mark above it; as wide as the
              previous wordmark, so the lettering keeps about its size. */}
          <Image
            src="/images/header/logotype.png"
            alt="ALLERQUAL"
            width={1077}
            height={268}
            preload
            sizes="(min-width: 48rem) 224px, 120px"
            className="h-auto w-[120px] md:w-[224px]"
          />
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <LanguageSwitcher />
          {/* Profile when signed in; the profile page sends others to login. */}
          <Link href={`/${lang}/profile`} aria-label={t("nav.profile")} className="shrink-0">
            <Image src="/images/auth/nav-user.svg" alt="" width={32} height={32} className="md:size-12" />
          </Link>
        </div>
      </div>
    </header>
  );
}
