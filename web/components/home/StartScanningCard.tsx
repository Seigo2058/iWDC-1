"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";

import { useLang } from "@/components/i18n/I18nProvider";
import { ProgressText } from "@/components/ui/ProgressText";
import { loadImageFile } from "@/lib/capture/loadImageFile";
import { useT } from "@/lib/i18n/useT";
import { useCaptureStore } from "@/lib/store/useCaptureStore";

// Narrow phones get less padding so the longer Japanese labels still fit.
const BUTTON =
  "flex h-[60px] items-center justify-center gap-2 whitespace-nowrap rounded-full text-lg font-bold tracking-[-0.02em] transition [@media(width<=391px)]:text-sm";

/** "Start scanning" hero of the home screen (Figma: Home 1577:12746). Phones
 *  stack the illustration over the centered text; from md (768px) the
 *  illustration sits left of the text. Upload and Camera are side by side
 *  on both. Camera opens the in-page camera; Upload picks an
 *  existing photo and goes straight to the photo check. */
export function StartScanningCard() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const reset = useCaptureStore((state) => state.reset);
  const setRawImage = useCaptureStore((state) => state.setRawImage);

  const inputRef = useRef<HTMLInputElement>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const openCamera = () => {
    reset();
    router.push(`/${lang}/capture`);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setErrorMessage(null);
    const result = await loadImageFile(file, () => setIsConverting(true));
    setIsConverting(false);
    if (!result.ok) {
      setErrorMessage(
        t(
          result.reason === "invalidFile"
            ? "capture.capturing.errorInvalidFile"
            : "capture.capturing.errorHeicConvert",
        ),
      );
      return;
    }

    // A fresh session that starts at the photo check (setRawImage moves the
    // flow there), so the capture page never opens the camera.
    reset();
    setRawImage(result.image);
    router.push(`/${lang}/capture`);
  };

  return (
    <section className="rounded-[32px] bg-white p-4 pb-[17px] shadow-[0_0_20px_rgba(0,0,0,0.08)] md:flex md:items-center md:gap-[6%] md:rounded-[40px] md:p-10">
      <Image
        src="/images/home/start-scanning-v2.png"
        alt=""
        width={1344}
        height={756}
        preload
        sizes="(min-width: 48rem) 40vw, (min-width: 33rem) 496px, calc(100vw - 80px)"
        className="aspect-[319/134] w-full rounded-2xl object-cover md:aspect-video md:w-1/2 md:shrink-0 md:rounded-[32px]"
      />

      <div className="flex min-w-0 flex-col md:flex-1">
        <div className="mt-[22px] flex flex-col gap-1.5 text-center md:mt-0 md:gap-4 md:text-left">
          <h1 className="text-[28px] font-bold text-[#564334] md:text-5xl">
            {t("capture.home.title")}
          </h1>
          <p className="whitespace-pre-line text-sm leading-5 text-[#6a6a6a] md:text-xl md:leading-[30px]">
            {t("capture.home.description")}
          </p>
        </div>

        {/* Camera comes first in the DOM (the primary action); it is shown
            to the right of Upload. */}
        <div className="mt-[23px] flex flex-row-reverse justify-between gap-2 md:mt-10 md:justify-end md:gap-4">
          <button
            type="button"
            onClick={openCamera}
            className={`${BUTTON} min-w-0 flex-1 bg-[#ff8500] px-4 text-white hover:opacity-90 md:flex-none md:px-10`}
          >
            <Image src="/images/home/camera.svg" alt="" width={24} height={24} className="shrink-0" />
            {t("capture.home.camera")}
          </button>

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={isConverting}
            className={`${BUTTON} min-w-[134px] shrink-0 border border-[#56433480] bg-white px-5 text-[#564334] hover:bg-[#f0f0f0] disabled:opacity-50 [@media(width<=391px)]:min-w-0 [@media(width<=391px)]:px-4`}
          >
            <Image src="/images/home/gallery-add.svg" alt="" width={24} height={24} className="shrink-0" />
            {t("capture.home.upload")}
          </button>
        </div>

        {isConverting && (
          <p className="mt-2 text-center text-sm text-[#564334] md:text-lg">
            <ProgressText text={t("capture.capturing.converting")} />
          </p>
        )}
        {errorMessage && (
          <p role="alert" className="mt-2 text-center text-sm text-red-600 md:text-lg">
            {errorMessage}
          </p>
        )}
      </div>
    </section>
  );
}
