"use client";

import Image from "next/image";
import Link from "next/link";

import { AllergenCardIcon } from "@/components/allergies/AllergenIcon";
import { useLang } from "@/components/i18n/I18nProvider";
import { useT } from "@/lib/i18n/useT";
import type { ItemHit, Level, NutrientResult, Verdict } from "@/lib/verdict/judge";
import { itemLabel, verdictReasons } from "@/lib/verdict/labels";

const COLOR: Record<Level, string> = { safe: "#009028", check: "#ac7900", avoid: "#c82323" };

function ItemGroup({ title, items, color }: { title: string; items: ItemHit[]; color: string }) {
  const t = useT();
  const lang = useLang();
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl bg-white px-4 pb-3 pt-4">
      <h3 className="font-bold uppercase" style={{ color }}>{title}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {items.map((item) => (
          <li
            key={item.id}
            style={{ borderColor: COLOR[item.level], color: COLOR[item.level] }}
            className="flex min-h-[45px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-semibold"
          >
            <AllergenCardIcon id={item.id} className="size-[33px]" />
            {itemLabel(t, lang, item)}
            {item.level === "check" && <span className="text-xs">({t("verdict.maybe")})</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The colored band with the dish's verdict and what led to it: avoided
 *  allergens, religious restrictions and nutrients over or near a limit. */
export function VerdictBanner({ verdict }: { verdict: Verdict }) {
  const t = useT();
  const lang = useLang();
  const { level } = verdict;
  const color = COLOR[level];
  const nutrition = verdictReasons(t, lang, { ...verdict, items: [], noData: false }).filter(
    (reason) => reason.level !== "safe",
  );
  const note = level === "safe" ? t("verdict.allClear") : verdict.noData ? t("verdict.noData") : null;

  return (
    <section
      style={{ backgroundColor: color }}
      className="px-[19px] py-6 max-md:relative max-md:left-1/2 max-md:w-screen max-md:-translate-x-1/2 md:rounded-[32px]"
    >
      <div className="mx-auto flex max-w-[33rem] flex-col gap-4">
        <h2 className="flex items-center gap-2 px-3 text-[28px] font-bold tracking-[1px] text-white">
          <Image
            src={`/images/icons/verdict/${level === "safe" ? "safe" : "warning-white"}.svg`}
            alt=""
            width={31}
            height={31}
            className={`size-[31px] ${level === "safe" ? "brightness-0 invert" : ""}`}
          />
          {t(`verdict.level.${level}`)}
        </h2>
        {(["allergen", "religion", "diet"] as const).map((kind) => (
          <ItemGroup
            key={kind}
            title={t(`verdict.groups.${kind}`)}
            items={verdict.items.filter((item) => item.kind === kind)}
            color={color}
          />
        ))}
        {(nutrition.length > 0 || note) && (
          <div className="rounded-xl bg-white px-4 py-3 text-sm font-bold">
            {note && <p style={{ color }}>{note}</p>}
            {nutrition.map((reason) => (
              <p key={reason.text} style={{ color: COLOR[reason.level] }}>
                {reason.text}
              </p>
            ))}
          </div>
        )}
        <p className="px-3 text-xs text-white">{t("capture.result.allergyCheckNote")}</p>
      </div>
    </section>
  );
}

function Ring({ nutrient }: { nutrient: NutrientResult }) {
  const t = useT();
  const high = Math.max(...(nutrient.value?.match(/\d+(\.\d+)?/g)?.map(Number) ?? [0]));
  // How much of the limit the dish's upper value takes up.
  const share = nutrient.limit === null ? 0 : nutrient.limit === 0 ? 1 : Math.min(high / nutrient.limit, 1);
  const color = nutrient.level ? COLOR[nutrient.level] : "#b5b5b5";

  return (
    <div className="flex flex-col items-center text-center">
      {/* With no limit set there is nothing to chart: only the value shows. */}
      {nutrient.limit !== null && (
        <div className="relative flex size-[78px] items-center justify-center">
          <svg aria-hidden="true" viewBox="0 0 78 78" className="absolute inset-0 -rotate-90">
            <circle cx="39" cy="39" r="35.5" fill="none" stroke="#d9d9d9" strokeWidth="7" />
            <circle cx="39" cy="39" r="35.5" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" pathLength="100" strokeDasharray={`${share * 100} 100`} />
          </svg>
          {nutrient.level && (
            <Image src={`/images/icons/verdict/ring-${nutrient.level}.svg`} alt={t(`verdict.level.${nutrient.level}`)} width={20} height={20} className="size-5" />
          )}
        </div>
      )}
      <dt className={`${nutrient.limit === null ? "" : "mt-2.5"} text-sm font-bold tracking-[0.2px] text-[#6a6a6a] uppercase`}>
        {t(`capture.result.${nutrient.key}`)}
      </dt>
      <dd className="text-[22px] font-bold text-[#422f11]">
        {nutrient.value ?? "—"}
        {nutrient.value !== null && (
          // With no limit the unit is small and grey, set apart from the value.
          <span className={nutrient.limit === null ? "text-sm font-medium text-[#6a6a6a]" : ""}> {nutrient.unit}</span>
        )}
      </dd>
      {nutrient.limit !== null && (
        <dd className="text-sm font-medium text-[#6a6a6a]">
          / {nutrient.limit} {nutrient.unit}
        </dd>
      )}
    </div>
  );
}

/** Each nutrient's estimated range against the user's per-meal limit. */
export function NutritionCard({ nutrients }: { nutrients: NutrientResult[] }) {
  const t = useT();
  const lang = useLang();

  return (
    <section className="rounded-[32px] border border-[rgba(86,67,52,0.16)] bg-white p-5 shadow-[0_0_20px_rgba(0,0,0,0.08)]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[22px] font-bold text-[#564334]">{t("capture.result.nutrition")}</h2>
        <Link
          href={`/${lang}/profile`}
          className="flex items-center gap-1 rounded-full border border-[#564334] py-2.5 pl-4 pr-2.5 font-medium text-[#564334]"
        >
          {t("verdict.editLimits")}
          <Image src="/images/icons/verdict/arrow-right.svg" alt="" width={24} height={24} className="rotate-180" />
        </Link>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-y-6">
        {nutrients.map((nutrient) => (
          <Ring key={nutrient.key} nutrient={nutrient} />
        ))}
      </dl>
      <p className="mt-6 text-xs leading-[18px] text-[#6a6a6a]">{t("verdict.nutritionNote")}</p>
    </section>
  );
}
