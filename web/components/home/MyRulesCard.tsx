"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

import { AllergenMaskIcon } from "@/components/allergies/AllergenIcon";
import { useLang } from "@/components/i18n/I18nProvider";
import { FitRow } from "@/components/ui/FitRow";
import { ALLERGEN_ITEMS } from "@/lib/allergens/allergenList";
import {
  getStoredAllergySelectionSnapshot,
  hasStoredAllergySelection,
  subscribeAllergySelection,
} from "@/lib/allergens/storage";
import { loadAllergies } from "@/lib/auth/allergyDb";
import { ensureUserId } from "@/lib/auth/userRow";
import { useT } from "@/lib/i18n/useT";
import { getGuestSettings, type DietStyle, type Nutrition } from "@/lib/settings/storage";
import { createClient } from "@/lib/supabase/client";

const NUTRIENTS = [
  { column: "calories_kcal", label: "calories", unit: "kcal" },
  { column: "protein_g", label: "protein", unit: "g" },
  { column: "fat_g", label: "fat", unit: "g" },
  { column: "carbs_g", label: "carbs", unit: "g" },
] as const;

interface Rules {
  diet: DietStyle | null;
  nutrition: Nutrition | null;
  guest: boolean;
  /** The account's allergies, for a device that has no copy of them yet. */
  allergies: string[] | null;
}

/** A guest's rules are on this device; a signed-in user's are in the database. */
async function loadRules(): Promise<Rules> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data.session) {
    const guest = getGuestSettings();
    return { guest: true, diet: guest.diet ?? null, nutrition: guest.nutrition ?? null, allergies: null };
  }

  const userId = await ensureUserId(supabase, data.session.user);
  const [profile, nutrition, allergies] = await Promise.all([
    supabase.from("users").select("diet_style").eq("user_id", userId).single(),
    supabase
      .from("user_nutrition")
      .select("calories_kcal, protein_g, carbs_g, fat_g")
      .eq("user_id", userId)
      .maybeSingle(),
    hasStoredAllergySelection() ? null : loadAllergies(supabase, userId),
  ]);
  if (profile.error) throw profile.error;
  if (nutrition.error) throw nutrition.error;
  return { guest: false, diet: profile.data.diet_style, nutrition: nutrition.data, allergies };
}

/** The home screen's summary of the user's settings (Figma: Home 1595:12204,
 *  with blanks 1595:12542, nothing set 1595:12873). Edited from the profile;
 *  a guest with nothing set starts the whole setup instead. */
export function MyRulesCard() {
  const t = useT();
  const lang = useLang();
  const selection = useSyncExternalStore(subscribeAllergySelection, getStoredAllergySelectionSnapshot, () => null);
  // undefined while loading.
  const [rules, setRules] = useState<Rules | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    loadRules().then(
      (loaded) => {
        if (!cancelled) setRules(loaded);
      },
      (error) => {
        console.error("[MyRulesCard] load failed", error);
        if (!cancelled) setRules(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const profileHref = `/${lang}/profile`;
  const selected = selection?.length ? selection : (rules?.allergies ?? []);
  const chosen = ALLERGEN_ITEMS.filter((item) => selected.includes(item.id));
  const allergies = chosen.filter((item) => item.category !== "religion");
  const religion = chosen.filter((item) => item.category === "religion");
  const name = (id: string) => t(`allergies.items.${id}`);

  const isEmpty =
    !!rules &&
    chosen.length === 0 &&
    !rules.diet &&
    NUTRIENTS.every(({ column }) => rules.nutrition?.[column] == null);

  return (
    <section className="rounded-[32px] bg-white px-4 pt-[18px] pb-[18px] shadow-[0_0_20px_rgba(0,0,0,0.08)] md:rounded-[40px] md:px-10 md:pt-8 md:pb-10">
      <div className="flex min-h-10 items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[#564334] md:text-[26px]">
          <Image src="/images/home/my-rules.svg" alt="" width={40} height={40} className="shrink-0" />
          {t("myRules.heading")}
        </h2>
        {rules && !isEmpty && (
          <Link
            href={profileHref}
            className="flex shrink-0 items-center gap-2 rounded-full border border-[#56433480] bg-white py-1.5 pr-2.5 pl-3 text-sm font-medium text-[#564334] hover:bg-[#f0f0f0]"
          >
            <Image src="/images/home/edit-pencil.svg" alt="" width={11} height={11} />
            {t("myRules.edit")}
          </Link>
        )}
      </div>

      {rules === undefined ? (
        <div aria-hidden="true" className="mt-[13px] h-[182px] animate-pulse rounded-3xl bg-[#6a6a6a1a]" />
      ) : rules === null ? (
        // Never "None" for settings that couldn't be read.
        <p role="alert" className="mt-[13px] py-6 text-center text-sm text-[#c00000]">
          {t("myRules.loadError")}
        </p>
      ) : isEmpty ? (
        <Link
          href={rules.guest ? `/${lang}/setup` : profileHref}
          className="mt-[13px] flex min-h-[182px] flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-[#6a6a6a] bg-[#6a6a6a1a] py-6 text-center"
        >
          <span className="text-lg font-bold leading-5 text-[#564334]">{t("myRules.emptyTitle")}</span>
          <span className="whitespace-pre-line text-sm leading-5 text-[#6a6a6a]">{t("myRules.emptyBody")}</span>
          <span className="whitespace-pre rounded-full bg-[#ff8500] px-[18px] py-1.5 text-sm font-bold text-white">
            {`+  ${t("myRules.setUp")}`}
          </span>
        </Link>
      ) : (
        <>
          {allergies.length === 0 ? (
            <Row label={t("myRules.allergies")} className="mt-[17px]">
              <Chip>{t("profile.none")}</Chip>
            </Row>
          ) : (
            <div className="mt-[19px] border-b border-[#6a6a6a80] pb-[17px]">
              <h3 className="text-base font-bold text-[#6a6a6a]">{t("myRules.allergies")}</h3>
              <div className="mt-[11px] flex h-[37px] items-center rounded-full bg-[#c823231a] pr-2 pl-[9px] text-[#c82323]">
                <FitRow
                  className="flex-1"
                  items={allergies.map((item) => ({
                    id: item.id,
                    name: name(item.id),
                    node: (
                      <>
                        <AllergenMaskIcon id={item.id} className="size-6" />
                        <span className="sr-only">{name(item.id)}</span>
                      </>
                    ),
                  }))}
                />
              </div>
            </div>
          )}

          <Row label={t("myRules.religion")}>
            {religion.length === 0 ? (
              <Chip>{t("profile.none")}</Chip>
            ) : (
              // Right-aligned like the other rows' pills.
              <FitRow
                className="flex flex-1 justify-end [&>ul]:justify-end"
                items={religion.map((item) => ({
                  id: item.id,
                  name: name(item.id),
                  node: <Chip tone="alert">{name(item.id)}</Chip>,
                }))}
              />
            )}
          </Row>
          <Row label={t("myRules.diet")}>
            {rules.diet ? <Chip tone="set">{t(`setup.diet.${rules.diet}`)}</Chip> : <Chip>{t("profile.none")}</Chip>}
          </Row>

          <h3 className="mt-[15px] text-base font-bold text-[#6a6a6a]">{t("myRules.nutrition")}</h3>
          <dl className="mt-2.5 grid grid-cols-2 gap-x-[13px] gap-y-2.5 md:grid-cols-4">
            {NUTRIENTS.map(({ column, label, unit }) => (
              <div key={column} className="flex h-10 items-center justify-between gap-1 rounded-lg bg-[#6a6a6a1a] px-2 md:px-3">
                <dt className="min-w-0 truncate text-xs font-bold tracking-[0.2px] text-[#6a6a6a] uppercase">
                  {t(`setup.nutrition.${label}`)}
                </dt>
                <dd className="flex shrink-0 items-baseline gap-1">
                  <span className="font-bold text-[#564334]">{rules.nutrition?.[column] ?? "-"}</span>
                  <span className="text-xs font-medium text-[#6a6a6a]">{unit}</span>
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}

function Row({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={`flex min-h-[58px] items-center justify-between gap-3 border-b border-[#6a6a6a80] ${className}`}>
      <h3 className="shrink-0 text-base font-bold text-[#6a6a6a]">{label}</h3>
      {children}
    </div>
  );
}

const CHIP_TONES = {
  none: "bg-[#6a6a6a26] px-2.5 text-[#6a6a6a]",
  set: "bg-[#6a6a6a1a] px-3.5 text-[#6a6a6a]",
  alert: "bg-[#c823231a] px-3.5 text-[#c82323]",
};

function Chip({ tone = "none", children }: { tone?: keyof typeof CHIP_TONES; children: ReactNode }) {
  return (
    <span className={`block whitespace-nowrap rounded-full py-1 text-right text-sm font-semibold ${CHIP_TONES[tone]}`}>{children}</span>
  );
}
