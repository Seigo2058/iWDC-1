"use client";

import Image from "next/image";
import type { ReactNode } from "react";

import { useT } from "@/lib/i18n/useT";

/** Frame shared by the setup screens (Figma: "User" 1577:10592 and siblings):
 *  progress bar, optional Skip, heading, content, and Back / Next after the
 *  content, at the bottom of the screen when the content is short. */
export function StepLayout({
  step,
  title,
  description,
  progress,
  onBack,
  backWithLabel = false,
  onNext,
  nextLabel,
  nextDisabled = false,
  onSkip,
  error = false,
  children,
}: {
  step: string;
  title: string;
  description: string;
  /** Null hides the bar (editing a single setting). */
  progress: { current: number; total: number } | null;
  onBack: () => void;
  /** The name screen's wider "< Back" button. */
  backWithLabel?: boolean;
  onNext: () => void;
  nextLabel: string;
  nextDisabled?: boolean;
  onSkip?: () => void;
  error?: boolean;
  children: ReactNode;
}) {
  const t = useT();

  return (
    <div className={`flex flex-1 flex-col bg-[#f0f0f0] px-[23px] font-brand ${progress ? "pt-[35px]" : "pt-9"}`}>
      <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col">
        {progress && (
          <div
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={progress.total}
            aria-valuenow={progress.current}
            aria-label={t("setup.progress", progress)}
            className="flex gap-3"
          >
            {Array.from({ length: progress.total }, (_, i) => (
              <span
                key={i}
                className={`h-2.5 flex-1 rounded-lg ${
                  i + 1 === progress.current
                    ? "bg-[#ff8500]"
                    : i + 1 < progress.current
                      ? "bg-[#9c9c9c]"
                      : "bg-[#6a6a6a33]"
                }`}
              />
            ))}
          </div>
        )}
        {progress && (
          // As tall as the Skip button plus the padding, even without it, so
          // headings line up.
          <div className="flex min-h-[54px] items-center justify-end pt-4">
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="flex items-center gap-1 rounded-full border border-[#6a6a6a99] bg-white py-1.5 pl-4 pr-2.5 font-bold text-[#564334]"
              >
                {t("setup.skip")}
                <Image src="/images/setup/skip-arrow.svg" alt="" width={14} height={14} className="-scale-x-100" />
              </button>
            )}
          </div>
        )}
        <h1 id={`setup-${step}`} className="text-2xl font-bold text-[#422f11]">
          {title}
        </h1>
        <p className="mt-2 leading-6 text-[#6c6c6c]">{description}</p>

        <div className="mt-[34px] flex-1">{children}</div>

        <div className="mt-6 pb-[45px] pt-6">
          {error && (
            <p role="alert" className="mb-2 text-center text-sm text-[#c00000]">
              {t("setup.saveError")}
            </p>
          )}
          <div className="flex items-center justify-between gap-[23px]">
            {backWithLabel ? (
              <button
                type="button"
                onClick={onBack}
                className="flex h-[60px] w-[134px] items-center justify-center gap-2 rounded-full border border-[#56433480] bg-white text-lg font-bold tracking-[-0.02em] text-[#564334]"
              >
                <Image src="/images/auth/arrow-left.svg" alt="" width={24} height={24} />
                {t("setup.back")}
              </button>
            ) : (
              <button
                type="button"
                onClick={onBack}
                aria-label={t("setup.back")}
                className="flex size-[60px] shrink-0 items-center justify-center rounded-full border border-[#56433480] bg-white"
              >
                <Image src="/images/setup/back.svg" alt="" width={25} height={25} />
              </button>
            )}
            <button
              type="button"
              onClick={onNext}
              disabled={nextDisabled}
              className={`flex h-[60px] items-center justify-center gap-2 rounded-full bg-[#ff8500] px-5 text-lg font-bold tracking-[-0.02em] text-white disabled:opacity-60 ${
                backWithLabel ? "w-[134px]" : "min-w-0 flex-1"
              }`}
            >
              {nextLabel}
              <Image src="/images/setup/next.svg" alt="" width={24} height={24} className="-scale-x-100" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
