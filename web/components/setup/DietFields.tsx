"use client";

import Image from "next/image";

import { useT } from "@/lib/i18n/useT";
import type { DietStyle } from "@/lib/settings/storage";

const OPTIONS: DietStyle[] = ["vegan", "vegetarian"];

export function DietFields({
  value,
  onChange,
}: {
  value: DietStyle | null;
  onChange: (next: DietStyle | null) => void;
}) {
  const t = useT();

  return (
    <div className="flex flex-col gap-[17px] rounded-[20px] bg-white px-[18px] py-[21px] shadow-[0_0_20px_rgba(0,0,0,0.08)]">
      {OPTIONS.map((option) => {
        const on = value === option;
        return (
          // Choosing the selected one again clears it: neither is required.
          <button
            key={option}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? null : option)}
            className={`rounded-[20px] border px-[25px] py-[15px] text-left ${
              on ? "border-[#ff850066] bg-[#fffaf5]" : "border-transparent bg-[#f0f0f0]"
            }`}
          >
            <span className="flex items-center gap-1.5 text-lg font-bold text-[#564334]">
              <Image src={`/images/setup/radio-${on ? "on" : "off"}.svg`} alt="" width={24} height={24} />
              {t(`setup.diet.${option}`)}
            </span>
            <span className="mt-2 block text-sm leading-5 text-[#6c6c6c]">{t(`setup.diet.${option}Body`)}</span>
          </button>
        );
      })}
    </div>
  );
}
