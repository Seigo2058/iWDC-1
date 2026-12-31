"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { AllergenCardIcon } from "@/components/allergies/AllergenIcon";
import { IngredientDetailModal } from "@/components/capture/IngredientDetailModal";
import { FoodChat } from "@/components/food/FoodChat";
import { DishPhoto } from "@/components/home/DishPhoto";
import { useLang } from "@/components/i18n/I18nProvider";
import { ShowToStaff } from "@/components/food/ShowToStaff";
import { NutritionCard, VerdictBanner } from "@/components/food/VerdictSections";
import { toAllergenId } from "@/lib/allergens/matchAllergens";
import {
  audienceGroups,
  foodIngredients,
  foodName,
  localFoodName,
  localizedText,
} from "@/lib/analyze/localize";
import type { FoodData } from "@/lib/analyze/types";
import { useT } from "@/lib/i18n/useT";
import { itemLabel } from "@/lib/verdict/labels";
import { useJudge } from "@/lib/verdict/useJudge";

interface FoodDetailProps {
  food: FoodData;
  /** The user's own photo, shown when the dish has no reference photo.
   *  Omitted when it shows several dishes (a menu or a shared table), since
   *  it wouldn't depict this one. */
  capturedPhotoUrl?: string | null;
  /** Adds a Back button beside Home (e.g. back to the list of dishes). */
  onBack?: () => void;
}

/** The page's layout, shared with FoodDetailSkeleton so the loading
 *  placeholder matches it: the page, its photo-card + cards grid, the photo
 *  card, its photo, the name/description area below it, and the card
 *  column. */
export const FOOD_DETAIL_LAYOUT = {
  // The bottom padding leaves room for the AI chat button fixed to the
  // screen's bottom right (FoodChat), so Home can scroll clear of it.
  page: "flex flex-1 flex-col bg-[#f0f0f0] px-gutter pb-28 pt-[46px] font-brand md:h-[calc(100dvh-var(--site-header-height))] md:flex-none md:overflow-y-auto md:pb-32 md:pt-[55px]",
  grid: "grid grid-cols-1 gap-[19px] md:grid-cols-2 md:items-start md:gap-9",
  photoCard: "md:sticky md:top-0",
  photo: "mx-auto size-[217px] rounded-[20px] md:size-[min(100%,420px)] md:aspect-square",
  photoText: "pt-[19px] text-center",
  name: "text-2xl font-bold break-words text-[#564334]",
  cards: "flex flex-col gap-[19px]",
} as const;

/** One white rounded card of the detail with its title (also used by
 *  FoodDetailSkeleton). `aside` sits at the title's right. */
export function InfoCard({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="rounded-[32px] border border-[rgba(86,67,52,0.16)] bg-white px-6 py-5 shadow-[0_0_20px_rgba(0,0,0,0.08)]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-[#564334]">{title}</h2>
        {aside}
      </div>
      {children && <div className="mt-3">{children}</div>}
    </section>
  );
}

const CHIP_CLASS =
  "flex min-h-8 items-center gap-1.5 rounded-full border border-[#b5b5b5] bg-white py-1 pl-3 pr-2 text-sm text-[#564334]";

/** A dish's details (Figma: "Information"): the photo with name and
 *  description, the verdict against the user's settings, the other
 *  allergens, a question to show staff, ingredients, whether it suits
 *  children, nutrition against the user's limits, how to eat and the source
 *  — one column on phones; on PC the photo stays on the left. Home (and
 *  Back, when given) at the end. Sections without data are left out. An AI
 *  chat about the dish opens from a button fixed to the bottom right. */
export function FoodDetail({ food, capturedPhotoUrl, onBack }: FoodDetailProps) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const [openIngredient, setOpenIngredient] = useState<string | null>(null);
  const [ingredientsOpen, setIngredientsOpen] = useState(true);
  const [howToEatOpen, setHowToEatOpen] = useState(false);
  const { judgeFood, failed } = useJudge();
  const verdict = judgeFood(food);

  const name = foodName(food, lang);
  // The name in the dish's own language alongside, as on the design
  // ("Som Tum (ส้มตำ)"), for ordering by name; skipped when it is what's
  // already shown or only the English fallback.
  const localName = localFoodName(food);
  const shownLocalName =
    localName && localName !== food.nameEn && localName !== name
      ? localName
      : null;
  const description = localizedText(food.description, lang);
  const howToEat = localizedText(food.howToEat, lang);
  const ingredients =
    food.ingredientItems?.map((item) => ({
      name: localizedText(item.name, lang),
      sometimes: !item.generallyIncluded,
    })) ?? foodIngredients(food, lang).map((name) => ({ name, sometimes: false }));
  const groups = food.audience ? audienceGroups(food.audience) : null;

  // The dish's allergens that the banner doesn't already show.
  const hitIds = new Set(verdict?.items.map((item) => item.id));
  const otherAllergens = [
    ...food.allergens.en.map((value) => ({ value, sometimes: false })),
    ...food.possibleAllergens.map((value) => ({ value, sometimes: true })),
  ].filter(({ value }) => !hitIds.has(toAllergenId(value) ?? value));
  const noAllergens = food.allergens.en.length === 0 && food.possibleAllergens.length === 0;
  // Staff are asked about what the dish has or may have; if nothing was
  // found, about everything the user avoids.
  const staffItems = verdict
    ? verdict.items.length > 0
      ? verdict.items
      : verdict.avoided
    : [];

  const chevron = (open: boolean) => (
    <Image
      src="/images/icons/verdict/arrow-down.svg"
      alt=""
      width={24}
      height={24}
      className={open ? "rotate-180" : ""}
    />
  );

  return (
    <div className={FOOD_DETAIL_LAYOUT.page}>
      <div className={FOOD_DETAIL_LAYOUT.grid}>
        <section className={FOOD_DETAIL_LAYOUT.photoCard}>
          <DishPhoto
            src={food.imageUrl ?? capturedPhotoUrl ?? null}
            className={FOOD_DETAIL_LAYOUT.photo}
          />
          <div className={FOOD_DETAIL_LAYOUT.photoText}>
            <h1 className={FOOD_DETAIL_LAYOUT.name}>
              {name}
              {shownLocalName && ` (${shownLocalName})`}
            </h1>
            {description && (
              <p className="mt-2 leading-5 text-[#6a6a6a]">{description}</p>
            )}
          </div>
        </section>

        <div className={FOOD_DETAIL_LAYOUT.cards}>
          {verdict && <VerdictBanner verdict={verdict} />}
          {failed && (
            <p role="alert" className="text-sm text-[#c00000]">
              {t("verdict.settingsError")}
            </p>
          )}

          {(otherAllergens.length > 0 || noAllergens) && (
            <InfoCard title={t("verdict.otherAllergens")}>
              {otherAllergens.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {otherAllergens.map(({ value, sometimes }) => {
                    const id = toAllergenId(value);
                    return (
                      <li key={value} className={`flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#b5b5b5] px-3.5 text-sm font-semibold text-[#6a6a6a] ${sometimes ? "border-dashed" : ""}`}>
                        {id && <AllergenCardIcon id={id} className="size-6" />}
                        {id ? itemLabel(t, lang, { id }) : value}
                        {sometimes && <span className="text-xs">({t("verdict.maybe")})</span>}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-[#564334]">{t("capture.result.allergyNoData")}</p>
              )}
            </InfoCard>
          )}

          {staffItems.length > 0 && <ShowToStaff food={food} items={staffItems} />}

          {ingredients.length > 0 && (
            <InfoCard
              title={t("capture.result.ingredients")}
              aside={
                <button
                  type="button"
                  onClick={() => setIngredientsOpen((open) => !open)}
                  aria-expanded={ingredientsOpen}
                  aria-label={t("capture.result.ingredients")}
                  className="-m-2 p-2"
                >
                  {chevron(ingredientsOpen)}
                </button>
              }
            >
              {ingredientsOpen && (
                <ul className="flex flex-wrap gap-2">
                  {ingredients.map(({ name: ingredient, sometimes }) => (
                    <li key={ingredient}>
                      <button type="button" onClick={() => setOpenIngredient(ingredient)} className={`${CHIP_CLASS} ${sometimes ? "border-dashed" : ""}`}>
                        {ingredient}
                        {sometimes && <span className="text-xs text-[#6a6a6a]">({t("verdict.maybe")})</span>}
                        <Image src="/images/icons/verdict/plus.svg" alt="" width={9} height={9} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </InfoCard>
          )}

          {groups && (
            <InfoCard
              title={t("verdict.forKids")}
              aside={
                <span
                  className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${groups.includes("child") ? "bg-[#f4fcf2] text-[#009028]" : "bg-[#fffbeb] text-[#60522c]"}`}
                >
                  {!groups.includes("child") && (
                    <Image src="/images/icons/verdict/warning-amber.svg" alt="" width={14} height={14} />
                  )}
                  {t(groups.includes("child") ? "verdict.kidsOk" : "verdict.kidsNot")}
                </span>
              }
            >
              {localizedText(food.notForKidsReason, lang) && (
                <p className="leading-6 text-[#6a6a6a]">
                  {localizedText(food.notForKidsReason, lang)}
                </p>
              )}
            </InfoCard>
          )}

          {verdict && <NutritionCard nutrients={verdict.nutrients} />}

          {howToEat && (
            <InfoCard
              title={t("capture.result.howToEat")}
              aside={
                <button
                  type="button"
                  onClick={() => setHowToEatOpen((open) => !open)}
                  aria-expanded={howToEatOpen}
                  aria-label={t("capture.result.howToEat")}
                  className="-m-2 p-2"
                >
                  {chevron(howToEatOpen)}
                </button>
              }
            >
              {howToEatOpen && <p className="text-sm leading-5 text-[#6a6a6a]">{howToEat}</p>}
            </InfoCard>
          )}

          {food.sourceUrl && (
            <a
              href={food.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-[72px] items-center justify-between gap-3 rounded-[32px] bg-white px-[29px] text-xl font-bold text-[#564334] shadow-[0_0_20px_rgba(0,0,0,0.08)]"
            >
              {t("capture.result.openSource")}
              <Image src="/images/icons/food/arrow-up-right.svg" alt="" width={12} height={12} />
            </a>
          )}

          <div className="mt-[18px] flex justify-center gap-[9px]">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="flex h-[60px] flex-1 items-center justify-center gap-2 rounded-full border border-[#56433480] bg-white text-lg font-bold text-[#564334] transition-opacity hover:opacity-85"
              >
                <Image src="/images/icons/verdict/back.svg" alt="" width={24} height={24} />
                {t("capture.result.back")}
              </button>
            )}
            <button
              type="button"
              onClick={() => router.push(`/${lang}`)}
              className="flex h-[60px] w-full max-w-[319px] flex-1 items-center justify-center rounded-full bg-[#ff8500] text-lg font-bold text-white transition-opacity hover:opacity-90"
            >
              {t("capture.result.home")}
            </button>
          </div>
        </div>
      </div>

      {/* A new conversation per dish. */}
      <FoodChat key={food.nameEn} dishName={food.nameEn} displayName={name} />

      {openIngredient && (
        <IngredientDetailModal
          key={openIngredient}
          ingredient={openIngredient}
          onClose={() => setOpenIngredient(null)}
        />
      )}
    </div>
  );
}
