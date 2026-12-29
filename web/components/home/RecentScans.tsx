"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

import { DishPhoto } from "@/components/home/DishPhoto";
import { MultiDishIllustration } from "@/components/home/MultiDishIllustration";
import { useLang } from "@/components/i18n/I18nProvider";
import { matchAllergens } from "@/lib/allergens/matchAllergens";
import {
  getStoredAllergySelectionSnapshot,
  subscribeAllergySelection,
} from "@/lib/allergens/storage";
import { useT } from "@/lib/i18n/useT";
import { formatScannedAt } from "@/lib/recentScans/formatScannedAt";
import {
  getRecentScansSnapshot,
  getServerRecentScansSnapshot,
  recentScanFoodName,
  subscribeRecentScans,
  type RecentScan,
} from "@/lib/recentScans/storage";

// Figma: Home 1577:12746 / 1577:12788; md (768px) and up scales the cards.
const CARD_CLASS =
  "flex w-[206px] shrink-0 snap-start flex-col rounded-3xl border border-white/50 bg-white/70 p-4 shadow-[0_0_20px_rgba(0,0,0,0.08)] backdrop-blur-[6px] md:w-[320px] md:rounded-[32px] md:p-6";
const PHOTO_CLASS = "aspect-[173/110] w-full rounded-xl md:rounded-[18px]";

/** Home screen history of scans, newest on the left (recent-scans.md 4).
 *  A single-dish scan shows that dish; a multi-dish scan shows a dedicated
 *  illustration and "<first dish> and more". Rendered from Local Storage
 *  only; no API calls. */
export function RecentScans() {
  const t = useT();
  const lang = useLang();
  const scans = useSyncExternalStore(
    subscribeRecentScans,
    getRecentScansSnapshot,
    getServerRecentScansSnapshot,
  );

  const selection = useSyncExternalStore(
    subscribeAllergySelection,
    getStoredAllergySelectionSnapshot,
    () => null,
  );

  // Relative days ("today", "2 days ago") are computed per render of the
  // home screen, which only happens on the client once `scans` is known.
  const now = new Date();

  return (
    <section className="flex flex-col gap-[13px] md:gap-8">
      <h2 className="flex items-center gap-2 px-gutter text-lg font-bold text-[#564334] md:text-[26px]">
        <span className="relative flex size-10 shrink-0 items-center justify-center">
          <Image src="/images/home/clock-circle.svg" alt="" width={40} height={40} className="absolute inset-0" />
          <Image src="/images/icons/clock-sm.svg" alt="" width={24} height={24} className="relative" />
        </span>
        {t("recentScans.heading")}
      </h2>

      {scans !== null && scans.length === 0 ? (
        <div className="px-gutter pb-8 md:pb-24">
          <p className="flex h-[212px] items-center justify-center rounded-3xl bg-[#e2e2e2] px-4 text-center font-medium text-[#6a6a6a] md:h-[280px] md:text-xl">
            {t("recentScans.empty")}
          </p>
        </div>
      ) : (
        <ScrollRow>
          {scans === null ? (
            // Before hydration Local Storage is unknown; a neutral placeholder
            // avoids flashing the empty state for users who have history.
            <li className={CARD_CLASS} aria-hidden="true">
              <div className={`${PHOTO_CLASS} animate-pulse bg-black/[.06]`} />
              <div className="h-[60px]" />
            </li>
          ) : (
          scans.map((scan) => {
            const [first] = scan.foods;
            const isGroup = scan.foods.length > 1;
            const firstName = recentScanFoodName(first, lang);
            return (
              <li key={scan.id} className="shrink-0 snap-start">
                <Link
                  href={
                    isGroup
                      ? `/${lang}/scans/${encodeURIComponent(scan.id)}`
                      : `/${lang}/foods/${first.foodId}`
                  }
                  className={`${CARD_CLASS} h-full transition-opacity hover:opacity-80`}
                >
                  {isGroup ? (
                    <MultiDishIllustration
                      label={t("recentScans.multipleDishes")}
                      // The square drawing centered in the wide photo slot;
                      // the background continues its backdrop to the edges.
                      className={`${PHOTO_CLASS} overflow-hidden bg-amber-50`}
                    />
                  ) : (
                    <DishPhoto src={first.imageUrl} className={PHOTO_CLASS} />
                  )}
                  <span className="mt-3 flex flex-col gap-0.5">
                    <span className="flex min-h-[29px] items-center justify-between gap-2">
                      <span className="line-clamp-2 min-w-0 text-lg font-bold leading-[19.6px] tracking-[0.28px] text-[#564334] md:text-xl md:leading-[25px]">
                        {isGroup
                          ? t("recentScans.groupName", { name: firstName })
                          : firstName}
                      </span>
                      <SafetyBadge scan={scan} selection={selection} />
                    </span>
                    <span className="text-sm leading-5 text-[#6a6a6a] md:text-base">
                      {formatScannedAt(scan.scannedAt, lang, t, now)}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })
          )}
        </ScrollRow>
      )}
    </section>
  );
}

/** "Safe" or "Allergen" on a card, from the dishes' allergens at scan time
 *  against the selection now. Nothing is shown when that can't be judged: no
 *  allergies set, or a dish without allergen data — never "Safe" by default. */
function SafetyBadge({ scan, selection }: { scan: RecentScan; selection: string[] | null }) {
  const t = useT();
  if (!selection?.length) return null;
  const matched = scan.foods.some(
    (food) => matchAllergens(food.allergens ?? [], selection).length > 0,
  );
  if (!matched && !scan.foods.every((food) => food.allergens?.length)) return null;

  return (
    <span
      className={`flex h-[29px] min-w-[66px] shrink-0 items-center justify-center rounded-full px-2 text-xs font-bold ${
        matched ? "bg-[#fdf0f0] text-[#c82323]" : "bg-[#f4fcf2] text-[#009028]"
      }`}
    >
      {t(matched ? "recentScans.allergen" : "recentScans.safe")}
    </span>
  );
}

/** The horizontally scrolling card row, bleeding to the screen edge, with
 *  the design's small scroll indicator centered below it. The indicator is
 *  decorative (the row itself is the scrollable element) and only shows
 *  when the cards overflow. */
function ScrollRow({ children }: { children: ReactNode }) {
  const listRef = useRef<HTMLUListElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!list || !track || !thumb) return;

    // Written straight to the DOM: scroll events fire every frame, and
    // nothing else renders from these values.
    const update = () => {
      const { scrollLeft, scrollWidth, clientWidth } = list;
      const overflow = scrollWidth - clientWidth;
      track.style.visibility = overflow > 1 ? "visible" : "hidden";
      if (overflow <= 1) return;
      const trackWidth = track.clientWidth;
      const thumbWidth = Math.max(trackWidth * (clientWidth / scrollWidth), 12);
      const progress = Math.min(Math.max(scrollLeft / overflow, 0), 1);
      thumb.style.width = `${thumbWidth}px`;
      thumb.style.transform = `translateX(${progress * (trackWidth - thumbWidth)}px)`;
    };

    update();
    list.addEventListener("scroll", update, { passive: true });
    // Covers window resizes and cards being added or removed.
    const observer = new ResizeObserver(update);
    observer.observe(list);
    const mutations = new MutationObserver(update);
    mutations.observe(list, { childList: true });
    return () => {
      list.removeEventListener("scroll", update);
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  return (
    <div className="flex flex-col gap-[38px] pb-6 md:gap-12 md:pb-24">
      <ul
        ref={listRef}
        // py-5/-my-5: room for the card shadows, which overflow-x would
        // otherwise clip, without changing the spacing of the design.
        className="-my-5 flex snap-x snap-mandatory gap-[17px] overflow-x-auto px-gutter py-5 [scrollbar-width:none] md:gap-9 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      <div
        ref={trackRef}
        aria-hidden="true"
        className="invisible h-[5px] w-[69px] self-center overflow-hidden rounded-full bg-[#6a6a6a33] md:h-3 md:w-[408px]"
      >
        <div ref={thumbRef} className="h-full rounded-full bg-[#6a6a6acc]" />
      </div>
    </div>
  );
}
