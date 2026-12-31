"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { useLang } from "@/components/i18n/I18nProvider";
import { DishPhoto } from "@/components/home/DishPhoto";
import { useT } from "@/lib/i18n/useT";
import type { Level, Verdict } from "@/lib/verdict/judge";
import { verdictReasons } from "@/lib/verdict/labels";

export interface DishCardItem {
  key: string;
  name: string;
  /** Null for none; undefined while it is still loading (a placeholder). */
  description: string | null | undefined;
  imageUrl: string | null;
  /** Null until the dish and the user's settings are both loaded. */
  verdict: Verdict | null;
  /** A link to the dish page, or a callback (e.g. to open it in place). */
  href?: string;
  onSelect?: () => void;
}

const ORDER: Record<Level, number> = { safe: 0, check: 1, avoid: 2 };

/** A dish with no verdict (it couldn't be loaded) goes after all the others. */
const rank = ({ verdict }: DishCardItem) => (verdict ? ORDER[verdict.level] : 3);

const BORDER: Record<Level, string> = {
  safe: "border-[#009028]",
  check: "border-[#9d7711]",
  avoid: "border-[#c00000]",
};

const TONE: Record<Level, { badge: string; chip: string }> = {
  safe: { badge: "bg-[#f4fcf2] text-[#009028]", chip: "border-[#00902880] bg-[#f4fcf2] text-[#009028]" },
  check: { badge: "bg-[#fffbeb] text-[#ac7900]", chip: "border-[#ac790080] bg-[#fffbeb] text-[#ac7900]" },
  avoid: { badge: "bg-[#fcf2f2] text-[#c00000]", chip: "border-[#c0000080] bg-[#fcf2f2] text-[#c00000]" },
};

function CardBody({ item }: { item: DishCardItem }) {
  const t = useT();
  const lang = useLang();
  const { verdict } = item;

  return (
    <>
      <span className="flex items-start gap-4">
        <DishPhoto src={item.imageUrl} className="h-[70px] w-[73px] shrink-0 rounded-xl" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-xl font-medium break-words text-[#422f11]">{item.name}</span>
          {item.description === undefined ? (
            <span aria-hidden="true" className="h-2.5 w-4/5 animate-pulse rounded bg-black/[.06]" />
          ) : (
            item.description && (
              <span className="line-clamp-1 text-xs leading-[1.3] tracking-[-0.24px] text-[#6a6a6a]">
                {item.description}
              </span>
            )
          )}
        </span>
        {verdict && (
          <span
            className={`flex h-[29px] min-w-[66px] shrink-0 items-center justify-center rounded-full px-2 text-xs font-bold ${TONE[verdict.level].badge}`}
          >
            {t(`verdict.level.${verdict.level}`)}
          </span>
        )}
      </span>
      {verdict && (
        <span className="mt-2 flex flex-col items-start gap-1 border-t border-[#d9d9d9] pt-2">
          {verdictReasons(t, lang, verdict).map((reason) => (
            <span
              key={reason.text}
              className={`flex min-h-[29px] items-center gap-2 rounded-lg border px-2 py-1 text-xs leading-5 font-bold ${TONE[reason.level].chip}`}
            >
              <Image src={`/images/icons/verdict/${reason.icon}.svg`} alt="" width={16} height={16} className="size-4 shrink-0" />
              {reason.text}
            </span>
          ))}
        </span>
      )}
    </>
  );
}

/** A page of dishes found in one photo (Figma: "Information"): a title with
 *  the count over a card per dish, bordered and labelled by its verdict
 *  (Safe / Check / Avoid) with the reasons, listed in that order, each opening that dish, and Back
 *  at the end. One column on phones, two on PC. Used right after a scan
 *  (FoodList) and for a multi-dish scan from the history (ScanGroupView). */
export function DishCardList({
  title,
  meta,
  subtitle,
  items,
  pending = false,
  alert,
  backLabel,
  onBack,
}: {
  title: string;
  /** An extra line under the title (e.g. when the scan was made). */
  meta?: ReactNode;
  subtitle: string;
  items: DishCardItem[];
  /** Some dishes are still loading: the order is left as it is until all
   *  are, so cards don't move under the reader's finger one by one. */
  pending?: boolean;
  /** Why the cards have no verdict. */
  alert?: string | null;
  backLabel: string;
  onBack: () => void;
}) {
  // The sort is stable: dishes with the same verdict keep the photo's order.
  const shown = pending ? items : [...items].sort((a, b) => rank(a) - rank(b));

  return (
    <div className="flex flex-1 flex-col bg-[#f0f0f0] px-gutter pb-8 pt-[42px] font-brand">
      <h1 className="text-2xl font-bold text-[#422f11]">{title}</h1>
      {meta && <p className="mt-1 text-sm text-[#6a6a6a]">{meta}</p>}
      <p className="mt-2 leading-6 text-[#6c6c6c]">{subtitle}</p>
      {alert && (
        <p role="alert" className="mt-2 text-sm text-[#c00000]">
          {alert}
        </p>
      )}

      <ul className="mt-6 grid gap-6 md:grid-cols-2 md:items-start">
        {shown.map((item) => {
          const className = `flex w-full flex-col rounded-3xl border-[1.5px] bg-white px-[21px] pb-3 pt-3 text-left transition-colors hover:bg-[#fafafa] ${item.verdict ? BORDER[item.verdict.level] : "border-[rgba(86,67,52,0.16)]"}`;
          return (
            <li key={item.key}>
              {item.href ? (
                <Link href={item.href} className={className}>
                  <CardBody item={item} />
                </Link>
              ) : (
                <button type="button" onClick={item.onSelect} className={className}>
                  <CardBody item={item} />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex justify-center pt-[94px]">
        <button
          type="button"
          onClick={onBack}
          className="flex h-[60px] w-full max-w-[319px] items-center justify-center gap-2 rounded-full border border-[#56433480] bg-white text-lg font-bold text-[#564334] transition-opacity hover:opacity-85"
        >
          <Image src="/images/icons/verdict/back.svg" alt="" width={24} height={24} />
          {backLabel}
        </button>
      </div>
    </div>
  );
}
