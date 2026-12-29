"use client";

import { AllergenCardIcon, hasAllergenIcon } from "@/components/allergies/AllergenIcon";
import { itemsByCategory, type AllergenCategory } from "@/lib/allergens/allergenList";
import { useT } from "@/lib/i18n/useT";

/** One category's two-column grid of allergen cards, red when selected. */
export function AllergenGrid({
  category,
  selected,
  onToggle,
}: {
  category: AllergenCategory;
  selected: ReadonlySet<string>;
  onToggle: (id: string) => void;
}) {
  const t = useT();

  return (
    <ul className="mt-2 grid grid-cols-2 gap-2 md:mt-[17px] md:gap-[13.7px]">
      {itemsByCategory(category)
        .filter((item) => hasAllergenIcon(item.id))
        .map((item) => {
          const isSelected = selected.has(item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onToggle(item.id)}
                aria-pressed={isSelected}
                className={`flex size-full flex-col items-center justify-center rounded-[20px] border px-2 py-[21px] transition-colors md:border-[1.7px] md:py-9 ${
                  isSelected
                    ? "border-[#c82323] bg-[#c82323] text-white"
                    : "border-[rgba(86,67,52,0.16)] bg-white text-[#e98b00] hover:bg-[#fafafa]"
                }`}
              >
                <AllergenCardIcon id={item.id} className="-mb-px size-[49px] md:-mb-[1.7px] md:size-[84px]" />
                <span
                  className={`text-center text-base leading-[19.6px] font-medium tracking-[0.28px] md:text-[27.3px] md:leading-[33.5px] ${
                    isSelected ? "text-white" : "text-[#564334]"
                  }`}
                >
                  {t(`allergies.items.${item.id}`)}
                </span>
              </button>
            </li>
          );
        })}
    </ul>
  );
}
