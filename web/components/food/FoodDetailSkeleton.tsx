"use client";

import { FOOD_DETAIL_LAYOUT, InfoCard } from "@/components/capture/FoodDetail";
import { ProgressText } from "@/components/ui/ProgressText";
import { useT } from "@/lib/i18n/useT";

// A pulsing placeholder block; `className` gives it its size and shape.
function Bone({ className }: { className: string }) {
  return <div aria-hidden="true" className={`animate-pulse bg-[#e8e8e8] ${className}`} />;
}

/** The dish page while its data loads: the same layout, photo card and
 *  cards (titles included) as FoodDetail, with pulsing blocks where the
 *  photo, text, allergens, chips and values will be. The name shows at
 *  once when the history has it. */
export function FoodDetailSkeleton({ name }: { name: string | null }) {
  const t = useT();

  return (
    <div className={FOOD_DETAIL_LAYOUT.page}>
      <div className={FOOD_DETAIL_LAYOUT.grid}>
        <section className={FOOD_DETAIL_LAYOUT.photoCard}>
          <Bone className={FOOD_DETAIL_LAYOUT.photo} />
          <div className={FOOD_DETAIL_LAYOUT.photoText}>
            {name ? (
              <h1 className={FOOD_DETAIL_LAYOUT.name}>{name}</h1>
            ) : (
              <Bone className="h-8 w-3/5 rounded-lg md:h-11" />
            )}
            <div className="mt-2.5 flex flex-col gap-2 md:mt-5 md:max-w-[456px] md:gap-3">
              <Bone className="h-3.5 w-full rounded md:h-5" />
              <Bone className="h-3.5 w-4/5 rounded md:h-5" />
            </div>
            <p aria-live="polite" className="mt-4 text-sm text-[#6a6a6a] md:mt-6 md:text-xl">
              <ProgressText text={t("foodPage.loading")} />
            </p>
          </div>
        </section>

        <div className={FOOD_DETAIL_LAYOUT.cards}>
          <Bone className="h-44 rounded-[32px]" />
          {["capture.result.ingredients", "capture.result.nutrition", "capture.result.howToEat"].map(
            (title) => (
              <InfoCard key={title} title={t(title)}>
                <div className="flex flex-col gap-2">
                  <Bone className="h-3.5 w-full rounded" />
                  <Bone className="h-3.5 w-3/4 rounded" />
                </div>
              </InfoCard>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
