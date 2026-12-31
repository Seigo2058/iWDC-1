"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { useLang } from "@/components/i18n/I18nProvider";
import i18n from "@/i18n";
import { localFoodName } from "@/lib/analyze/localize";
import type { FoodData } from "@/lib/analyze/types";
import { useT } from "@/lib/i18n/useT";
import type { Locale } from "@/lib/locales";
import { preloadVoices, speak, stopSpeaking } from "@/lib/speech/speak";
import type { AvoidedItem } from "@/lib/verdict/judge";
import { itemLabel } from "@/lib/verdict/labels";

const SPEECH_LANG: Record<Locale, string> = { en: "en-US", ja: "ja-JP", th: "th-TH" };

/** The language of the dish's country; English where the app has none. */
function staffLocale(food: FoodData): Locale {
  const country = food.country?.trim().toLowerCase() ?? "thailand";
  return country === "thailand" ? "th" : country === "japan" ? "ja" : "en";
}

function question(food: FoodData, locale: Locale, items: AvoidedItem[]): string {
  const t = i18n.getFixedT(locale, "common");
  const dish = (locale === "en" ? null : localFoodName(food)) ?? food.nameEn;
  return t("verdict.staffQuestion", {
    dish,
    items: new Intl.ListFormat(locale, { type: "disjunction" }).format(
      items.map((item) => itemLabel(t, locale, item)),
    ),
    interpolation: { escapeValue: false },
  });
}

/** A question to show or play to the restaurant's staff, in the language of
 *  the dish's country: whether it has the items the user avoids (Figma:
 *  "Show to staff"). Read aloud by the browser's own speech synthesis. */
export function ShowToStaff({ food, items }: { food: FoodData; items: AvoidedItem[] }) {
  const t = useT();
  const lang = useLang();
  const locale = staffLocale(food);
  const text = question(food, locale, items);
  const [noVoice, setNoVoice] = useState(false);

  useEffect(() => {
    preloadVoices();
    return stopSpeaking;
  }, []);

  const play = () => {
    setNoVoice(false);
    speak(text, SPEECH_LANG[locale], () => setNoVoice(true));
  };

  return (
    <section className="rounded-[32px] border border-[rgba(86,67,52,0.16)] bg-white p-5 shadow-[0_0_20px_rgba(0,0,0,0.08)]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-[#564334]">{t("verdict.showToStaff")}</h2>
        <button type="button" onClick={play} aria-label={t("verdict.play")} className="-m-2 p-2">
          <Image src="/images/icons/verdict/speaker.svg" alt="" width={32} height={32} className="-m-[3px] size-8 max-w-none" />
        </button>
      </div>
      <div className="mt-3 rounded-2xl bg-[#f4f4f4] px-4 py-3.5">
        <p lang={locale} className="text-sm leading-5 font-medium text-[#564334]">
          {text}
        </p>
        {locale !== lang && (
          <p className="mt-2 text-xs leading-[18px] text-[#6a6a6a]">{question(food, lang, items)}</p>
        )}
      </div>
      {noVoice && (
        <p role="alert" className="mt-2 text-sm text-[#c00000]">
          {t("verdict.noVoice")}
        </p>
      )}
    </section>
  );
}
