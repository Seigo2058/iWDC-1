"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { useT } from "@/lib/i18n/useT";
import {
  loadNutritionReference,
  perMealTargets,
  type Activity,
  type AgeReference,
  type Gender,
} from "@/lib/settings/nutritionReference";
import type { Nutrition } from "@/lib/settings/storage";
import { createClient } from "@/lib/supabase/client";

const DEFAULT_AGE = "18-29 years";
const FIELDS = [
  { column: "calories_kcal", label: "calories", unit: "kcal" },
  { column: "protein_g", label: "protein", unit: "g" },
  { column: "fat_g", label: "fat", unit: "g" },
  { column: "carbs_g", label: "carbs", unit: "g" },
] as const;

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  isDisabled,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  isDisabled?: (value: T) => boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="mt-1 flex h-[55px] gap-1 rounded-2xl border border-[#56433466] bg-[#6a6a6a0d] p-[5px]"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          disabled={isDisabled?.(option.value)}
          onClick={() => onChange(option.value)}
          className={`flex-1 rounded-xl font-semibold disabled:opacity-35 ${
            option.value === value ? "bg-[#ff8500] text-white shadow-[0_0_20px_rgba(0,0,0,0.08)]" : "text-[#6a6a6a]"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Choosing sex, age or activity fills the four per-meal targets from the
 *  reference tables; each can then be typed over. */
export function NutritionFields({
  value,
  onChange,
}: {
  value: Nutrition | null;
  onChange: (next: Nutrition) => void;
}) {
  const t = useT();
  const [reference, setReference] = useState<AgeReference[]>([]);
  const [failed, setFailed] = useState(false);
  const [gender, setGender] = useState<Gender>("male");
  const [ageGroup, setAgeGroup] = useState(DEFAULT_AGE);
  const [activity, setActivity] = useState<Activity>("moderate");
  const [help, setHelp] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadNutritionReference(createClient()).then(
      (rows) => {
        if (cancelled) return;
        if (rows.length === 0) setFailed(true);
        setReference(rows);
      },
      (error) => {
        console.error("[NutritionFields] reference load failed", error);
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const row = reference.find((r) => r.ageGroup === ageGroup);

  // With nothing saved yet, start from the preselected choices.
  useEffect(() => {
    if (!value && row) onChange(perMealTargets(row, gender, activity));
  }, [value, row, gender, activity, onChange]);

  const choose = (next: { gender?: Gender; ageGroup?: string; activity?: Activity }) => {
    const g = next.gender ?? gender;
    const age = next.ageGroup ?? ageGroup;
    const found = reference.find((r) => r.ageGroup === age);
    let a = next.activity ?? activity;
    if (found && found.energy[g][a] === null) a = "moderate";
    setGender(g);
    setAgeGroup(age);
    setActivity(a);
    if (found) onChange(perMealTargets(found, g, a));
  };

  const ageLabel = (group: string) => {
    const range = group.match(/^(\d+-\d+) years$/)?.[1];
    if (range) return t("setup.nutrition.ageOption", { range });
    return group === "75+ years" ? t("setup.nutrition.ageOver") : group;
  };

  const heading = "text-lg leading-8 font-semibold text-[#564334]";

  return (
    <div className="rounded-[30px] bg-white px-6 pb-6 pt-9 shadow-[0_0_20px_rgba(0,0,0,0.08)]">
      <h2 className={heading}>{t("setup.nutrition.gender")}</h2>
      <Segmented
        label={t("setup.nutrition.gender")}
        options={(["male", "female"] as const).map((v) => ({ value: v, label: t(`setup.nutrition.${v}`) }))}
        value={gender}
        onChange={(v) => choose({ gender: v })}
      />

      <label className={`${heading} mt-4 block`}>
        {t("setup.nutrition.age")}
        <span className="relative mt-1 block">
          <select
            value={ageGroup}
            onChange={(event) => choose({ ageGroup: event.target.value })}
            className="h-[53px] w-full appearance-none rounded-2xl border border-[#56433466] bg-white px-[21px] text-base font-normal"
          >
            {reference.length === 0 && <option value={DEFAULT_AGE}>{ageLabel(DEFAULT_AGE)}</option>}
            {reference.map((r) => (
              <option key={r.ageGroup} value={r.ageGroup}>
                {ageLabel(r.ageGroup)}
              </option>
            ))}
          </select>
          <Image
            src="/images/setup/arrow-down.svg"
            alt=""
            width={24}
            height={24}
            className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2"
          />
        </span>
      </label>

      <div className="mt-6 flex items-center gap-2">
        <h2 className={heading}>{t("setup.nutrition.activity")}</h2>
        <button type="button" aria-expanded={help} aria-label={t("setup.nutrition.activityHelp")} onClick={() => setHelp((v) => !v)}>
          <Image src="/images/setup/question.svg" alt="" width={16} height={16} />
        </button>
      </div>
      {help && <p className="text-xs leading-[18px] text-[#6a6a6a]">{t("setup.nutrition.activityHelp")}</p>}
      <Segmented
        label={t("setup.nutrition.activity")}
        options={(["low", "moderate", "high"] as const).map((v) => ({ value: v, label: t(`setup.nutrition.${v}`) }))}
        value={activity}
        onChange={(v) => choose({ activity: v })}
        isDisabled={(v) => row !== undefined && row.energy[gender][v] === null}
      />

      {failed && (
        <p role="alert" className="mt-4 text-sm text-[#c00000]">
          {t("setup.nutrition.loadError")}
        </p>
      )}

      <div className="mt-10 grid grid-cols-2 gap-x-11 gap-y-9">
        {FIELDS.map(({ column, label, unit }) => (
          <label key={column} className="block text-center text-sm font-bold tracking-[0.2px] text-[#6a6a6a]">
            {t(`setup.nutrition.${label}`)}
            <span className="mt-1.5 flex h-10 items-center gap-1 rounded-lg border border-[#56433466] px-2">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100000}
                value={value?.[column] ?? ""}
                onChange={(event) => {
                  const raw = event.target.value;
                  const number = raw === "" ? null : Math.min(100000, Math.max(0, Math.round(Number(raw))));
                  onChange({
                    calories_kcal: null,
                    protein_g: null,
                    carbs_g: null,
                    fat_g: null,
                    ...value,
                    [column]: number,
                  });
                }}
                className="w-full min-w-0 bg-transparent text-right text-xl font-bold text-[#422f11] outline-none"
              />
              <span className="font-normal">{unit}</span>
            </span>
          </label>
        ))}
      </div>

      <p className="mt-9 text-xs leading-[18px] text-[#6a6a6a]">{t("setup.nutrition.note")}</p>
    </div>
  );
}
