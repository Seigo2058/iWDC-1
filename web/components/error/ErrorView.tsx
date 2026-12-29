"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useLang } from "@/components/i18n/I18nProvider";
import { showErrorScreen } from "@/lib/errorScreen";
import { useT } from "@/lib/i18n/useT";

export interface ErrorViewAction {
  label: string;
  onClick: () => void;
}

// Figma 1577:12872 / 1577:12874.
const BUTTON =
  "flex h-[60px] w-full items-center justify-center gap-2 rounded-full px-5 text-lg font-bold tracking-[-0.02em] transition";

/** The error screen design (Figma: "Error" 1577:12862), shared by every error
 *  in the app: a white card with the status code, the illustration, a title
 *  and message, then the orange primary action over an outlined Back. From md
 *  the illustration sits left of the rest. Fills the viewport below the
 *  header, which switches to "Navigation Bar-v2" while this is shown. */
export function ErrorView({
  code,
  title,
  message,
  back,
  primary,
}: {
  code: string;
  title: string;
  message: string;
  back: ErrorViewAction;
  primary: ErrorViewAction;
}) {
  useEffect(showErrorScreen, []);

  return (
    <div className="flex min-h-[calc(100dvh-var(--site-header-height))] flex-col items-center bg-[#f0f0f0] px-gutter pb-8 pt-20 font-brand md:justify-center md:py-12">
      {/* A grid so that on phones the code sits above the illustration, and
          from md the illustration takes a column of its own. */}
      <div className="grid w-full grid-cols-1 rounded-[32px] bg-white px-4 pb-5 pt-[41px] text-center md:max-w-[960px] md:grid-cols-2 md:items-center md:gap-x-12 md:p-12">
        <p className="text-5xl font-bold leading-5 tracking-[0.06em] text-[#ff8500] md:col-start-2 md:text-7xl md:leading-none">
          {code}
        </p>
        <Image
          src="/images/errors/recipe-not-found-v2.png"
          alt=""
          width={1344}
          height={756}
          preload
          sizes="(min-width: 48rem) min(408px, 36vw), (min-width: 33rem) 496px, calc(100vw - 80px)"
          className="mt-[30px] aspect-[319/134] w-full rounded-2xl object-cover md:col-start-1 md:row-span-3 md:row-start-1 md:mt-0 md:aspect-video"
        />
        <div className="mt-[22px] flex min-w-0 flex-col gap-1.5 md:col-start-2 md:mt-6">
          <h1 className="text-[28px] font-bold leading-[normal] text-[#564334]">{title}</h1>
          <p className="text-sm leading-5 text-[#6a6a6a] md:text-base">{message}</p>
        </div>
        <div className="mt-[30px] flex flex-col gap-4 md:col-start-2">
          <button
            type="button"
            onClick={primary.onClick}
            className={`${BUTTON} bg-[#ff8500] text-white hover:opacity-90`}
          >
            {primary.label}
          </button>
          <button
            type="button"
            onClick={back.onClick}
            className={`${BUTTON} border border-[#56433480] bg-white text-[#564334] hover:bg-[#f0f0f0]`}
          >
            <Image src="/images/auth/arrow-left.svg" alt="" width={24} height={24} />
            {back.label}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Back (to the previous page, or home when this page was opened directly)
 *  and Home, the actions most error screens offer. */
export function useErrorActions(): { back: ErrorViewAction; home: ErrorViewAction } {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  return {
    back: {
      label: t("errorPage.back"),
      onClick: () => {
        if (window.history.length > 1) router.back();
        else router.push(`/${lang}`);
      },
    },
    home: { label: t("errorPage.home"), onClick: () => router.push(`/${lang}`) },
  };
}
