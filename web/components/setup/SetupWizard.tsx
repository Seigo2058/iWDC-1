"use client";

import { useState } from "react";

import { AllergenGrid } from "@/components/allergies/AllergenGrid";
import { DietFields } from "@/components/setup/DietFields";
import { NutritionFields } from "@/components/setup/NutritionFields";
import { ReligionFields } from "@/components/setup/ReligionFields";
import { StepLayout } from "@/components/setup/StepLayout";
import { ALLERGEN_CATEGORIES } from "@/lib/allergens/allergenList";
import { getStoredAllergySelection, saveAllergySelection } from "@/lib/allergens/storage";
import { useT } from "@/lib/i18n/useT";
import { saveSettings } from "@/lib/settings/save";
import type { SetupStep } from "@/lib/settings/steps";
import { getGuestSettings, type Settings } from "@/lib/settings/storage";

/** The signed-in account's current values; omitted for guests. */
export interface AccountSettings {
  name: string;
  note: string;
  diet: Settings["diet"];
  nutrition: Settings["nutrition"];
  allergies: string[] | null;
}

interface SetupWizardProps {
  steps: readonly SetupStep[];
  account?: AccountSettings;
  /** Editing one setting from the profile: no progress bar, "Save". */
  editing?: boolean;
  onFinish: () => void;
  /** Back on the first screen. */
  onExit: () => void;
}

/** The setup screens in order. Client-only: it reads Local Storage on its
 *  first render. */
export function SetupWizard({ steps, account, editing = false, onFinish, onExit }: SetupWizardProps) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // An empty account value falls back to what was chosen here as a guest.
  const [values, setValues] = useState(() => {
    // Not when editing an account, so a value cleared there stays cleared.
    const local: Settings = editing && account ? {} : getGuestSettings();
    return {
      name: account?.name || local.name || "",
      note: account?.note || local.note || "",
      diet: account?.diet ?? local.diet ?? null,
      nutrition: account?.nutrition ?? local.nutrition ?? null,
    };
  });
  const [selected, setSelected] = useState(
    () => new Set(account?.allergies ?? getStoredAllergySelection()),
  );
  // Stable, as NutritionFields depends on it in an effect.
  const [setNutrition] = useState(
    () => (nutrition: NonNullable<Settings["nutrition"]>) =>
      setValues((current) => ({ ...current, nutrition })),
  );

  const step = steps[index]!;
  const last = index === steps.length - 1;

  const advance = async (patch: Settings) => {
    setBusy(true);
    setFailed(false);
    try {
      // Saved once both halves of the selection have been asked, so a setup
      // abandoned in between asks again.
      if (step === "religion" || (step === "allergy" && steps[index + 1] !== "religion")) {
        saveAllergySelection([...selected]);
      }
      const completed = last && !editing;
      if (Object.keys(patch).length > 0 || completed) await saveSettings(patch, completed);
    } catch (error) {
      console.error("[SetupWizard] save failed", error);
      setFailed(true);
      setBusy(false);
      return;
    }
    if (last) {
      onFinish();
    } else {
      setIndex(index + 1);
      setBusy(false);
      window.scrollTo(0, 0);
    }
  };

  // Without the account's values (the capture flow), an empty field is not an
  // instruction to erase what a signed-in user saved before. A guest editing
  // does see their saved values, so clearing one there counts.
  const unknownAndEmpty =
    !account &&
    !editing &&
    ((step === "diet" && values.diet === null) || (step === "notes" && !values.note.trim()));

  const patch: Settings = unknownAndEmpty
    ? {}
    : step === "name"
      ? { name: values.name.trim() }
      : step === "diet"
        ? { diet: values.diet }
        : step === "nutrition"
          ? { nutrition: values.nutrition }
          : step === "notes"
            ? { note: values.note.trim() }
            : {};

  const skippable = !editing && (step === "diet" || step === "nutrition" || step === "notes");
  const card = "rounded-[20px] bg-white p-4";

  return (
    <StepLayout
      step={step}
      title={t(`setup.${step}.title`)}
      description={t(`setup.${step}.description`)}
      progress={editing ? null : { current: index + 1, total: steps.length }}
      onBack={() => {
        setFailed(false);
        if (index === 0) onExit();
        else setIndex(index - 1);
      }}
      backWithLabel={step === "name"}
      onNext={() => void advance(patch)}
      nextLabel={t(editing ? "setup.save" : "setup.next")}
      nextDisabled={busy || (step === "name" && !values.name.trim())}
      onSkip={skippable && !busy ? () => void advance({}) : undefined}
      error={failed}
    >
      {step === "name" && (
        <>
          <div className={`${card} pb-6 pt-8`}>
            <label className="block text-xl font-bold text-[#564334]">
              {t("setup.name.label")}
              <input
                value={values.name}
                maxLength={100}
                autoComplete="nickname"
                placeholder={t("setup.name.placeholder")}
                onChange={(event) => setValues({ ...values, name: event.target.value })}
                className="mt-4 h-14 w-full rounded-xl border border-[#56433480] px-[15px] text-base font-normal placeholder:text-[#6c6c6c99]"
              />
            </label>
          </div>
          <p className="mt-[18px] px-[5px] text-sm leading-6 text-[#564334] opacity-60">{t("setup.name.hint")}</p>
        </>
      )}
      {step === "allergy" && (
        <div className="flex flex-col gap-6">
          {/* Religious restrictions have their own screen, next. */}
          {ALLERGEN_CATEGORIES.filter((category) => category !== "religion").map((category) => (
            <section key={category}>
              <h2 className="text-xl leading-[31.2px] font-medium text-[#422f11]">
                {t(`allergies.categories.${category}`)}
              </h2>
              <AllergenGrid
                category={category}
                selected={selected}
                onToggle={(id) =>
                  setSelected((current) => {
                    const next = new Set(current);
                    if (!next.delete(id)) next.add(id);
                    return next;
                  })
                }
              />
            </section>
          ))}
        </div>
      )}
      {step === "religion" && <ReligionFields selected={selected} onChange={setSelected} />}
      {step === "diet" && (
        <DietFields value={values.diet} onChange={(diet) => setValues({ ...values, diet })} />
      )}
      {step === "nutrition" && <NutritionFields value={values.nutrition} onChange={setNutrition} />}
      {step === "notes" && (
        <div className={`${card} pt-6`}>
          <label className="block text-xl font-bold text-[#564334]">
            {t("setup.notes.label")}
            <textarea
              value={values.note}
              maxLength={1000}
              placeholder={t("setup.notes.placeholder")}
              onChange={(event) => setValues({ ...values, note: event.target.value })}
              className="mt-4 h-[172px] w-full resize-none rounded-2xl bg-[#ebebeb] p-[17px] text-base leading-6 font-normal placeholder:text-[#6c6c6c99]"
            />
          </label>
        </div>
      )}
    </StepLayout>
  );
}
