"use client";

import { useId, useSyncExternalStore } from "react";

import {
  getDevModeSnapshot,
  getServerDevModeSnapshot,
  setDevMode,
  subscribeDevMode,
} from "@/lib/devMode/storage";
import { useT } from "@/lib/i18n/useT";

/** The developer mode switch at the bottom of the home screen
 *  (dev-mode.md 2): while on, scanning lists every dish in the database
 *  instead of sending the photo to the AI. */
export function DeveloperModeToggle() {
  const t = useT();
  const labelId = useId();
  const descriptionId = useId();
  const on = useSyncExternalStore(
    subscribeDevMode,
    getDevModeSnapshot,
    getServerDevModeSnapshot,
  );

  return (
    <section className="flex items-center justify-between gap-4 rounded-[24px] border border-dashed border-[rgba(86,67,52,0.3)] bg-white/60 px-5 py-4 md:rounded-[32px] md:px-[61px] md:py-7">
      <div className="min-w-0">
        <h2 id={labelId} className="text-sm font-medium text-[#564334] md:text-xl">
          {t("home.devMode.title")}
        </h2>
        <p id={descriptionId} className="mt-1 text-xs leading-4 text-[#6a6a6a] md:text-base md:leading-6">
          {t("home.devMode.description")}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        onClick={() => setDevMode(!on)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors md:h-9 md:w-16 ${on ? "bg-[#ff8500]" : "bg-[#cbcbcb]"}`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-transform md:size-8 ${on ? "translate-x-5 md:translate-x-7" : ""}`}
        />
      </button>
    </section>
  );
}
