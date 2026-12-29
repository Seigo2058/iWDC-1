"use client";

import { AllergenCardIcon } from "@/components/allergies/AllergenIcon";
import { PUNGENT_SPICE_IDS } from "@/lib/allergens/allergenList";
import { useT } from "@/lib/i18n/useT";

const FOODS = ["beef", "pork", "alcohol"];

export function ReligionFields({
  selected,
  onChange,
}: {
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
}) {
  const t = useT();
  const allSpices = PUNGENT_SPICE_IDS.every((id) => selected.has(id));

  const set = (ids: string[], on: boolean) => {
    const next = new Set(selected);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    onChange(next);
  };

  return (
    <>
      <ul className="grid grid-cols-3 gap-[13px]">
        {FOODS.map((id) => {
          const on = selected.has(id);
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => set([id], !on)}
                className={`flex h-[89px] w-full flex-col items-center justify-center rounded-[20px] border ${
                  on
                    ? "border-[#564334] bg-[#564334] text-white"
                    : "border-[rgba(86,67,52,0.16)] bg-white text-[#e98b00]"
                }`}
              >
                <AllergenCardIcon id={id} className="-mb-px size-10" />
                <span className={`text-sm leading-[19.6px] font-medium ${on ? "text-white" : "text-[#564334]"}`}>
                  {t(`allergies.items.${id}`)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <section className="mt-[34px] rounded-[20px] bg-white p-6 shadow-[0_0_20px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between gap-3">
          <h2 id="spices-title" className="text-lg font-semibold text-[#564334]">
            {t("setup.religion.spicesTitle")}
          </h2>
          <button
            type="button"
            role="switch"
            aria-checked={allSpices}
            aria-labelledby="spices-title"
            onClick={() => set(PUNGENT_SPICE_IDS, !allSpices)}
            className={`flex h-[30px] w-[50px] shrink-0 items-center rounded-full px-1 transition-colors ${
              allSpices ? "justify-end bg-[#ff8500]" : "justify-start bg-[#b5b5b5]"
            }`}
          >
            <span className="size-[22px] rounded-full bg-white" />
          </button>
        </div>
        <p className="mt-3 text-sm leading-6 text-[#6c6c6c]">{t("setup.religion.spicesBody")}</p>
        <ul className="mt-[18px] flex flex-wrap gap-2">
          {PUNGENT_SPICE_IDS.map((id) => {
            const on = selected.has(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => set([id], !on)}
                  className={`h-[38px] min-w-[68px] rounded-[23px] border px-3.5 text-sm font-medium ${
                    on ? "border-[#564334] bg-[#564334] text-white" : "border-[#b5b5b5] bg-white text-[#6a6a6a]"
                  }`}
                >
                  {t(`allergies.items.${id}`)}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
