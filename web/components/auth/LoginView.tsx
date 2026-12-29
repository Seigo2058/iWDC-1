"use client";

import Image from "next/image";
import Link from "next/link";

import { useLang } from "@/components/i18n/I18nProvider";
import { rememberGuest } from "@/lib/auth/guest";
import { useT } from "@/lib/i18n/useT";

const FEATURES = [
  { key: "snap", icon: "camera.svg", width: 19, height: 16 },
  { key: "spot", icon: "shield-check.svg", width: 16, height: 20 },
  { key: "show", icon: "message.svg", width: 24, height: 24 },
] as const;

function OrLine() {
  return <Image src="/images/auth/or-line.svg" alt="" width={145} height={1} className="min-w-0 flex-1" />;
}

/** Figma: "Sign in" (1577:10434). */
export function LoginView({ failed }: { failed: boolean }) {
  const t = useT();
  const lang = useLang();
  return (
    <div className="flex flex-1 flex-col bg-[#ff8500] font-brand">
      <div className="flex flex-1 flex-col items-center rounded-t-[24px] bg-[#f0f0f0] px-6 pb-10 pt-[73px] shadow-[0_0_10px_rgba(0,0,0,0.08)]">
        <h1 className="text-center text-2xl leading-8 font-bold text-[#564334]">
          {t("auth.headline1")}
          <br />
          {t("auth.headline2")}
        </h1>

        <ul className="mt-[31px] flex w-full max-w-[354px] flex-col gap-4">
          {FEATURES.map(({ key, icon, width, height }) => (
            <li
              key={key}
              className="flex min-h-[106px] items-start gap-[22px] rounded-[20px] bg-white py-[18px] pl-[26px] pr-4 shadow-[0_0_20px_rgba(0,0,0,0.08)]"
            >
              <span className="relative flex size-10 shrink-0 items-center justify-center">
                <Image src="/images/auth/icon-circle.svg" alt="" width={40} height={40} className="absolute inset-0" />
                <Image src={`/images/auth/${icon}`} alt="" width={width} height={height} className="relative" />
              </span>
              <div className="min-w-0">
                <h2 className="text-lg leading-6 font-bold text-[#564334]">{t(`auth.${key}Title`)}</h2>
                <p className="mt-2 max-w-[227px] text-sm leading-5 text-[#6a6a6a]">{t(`auth.${key}Body`)}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-[71px] flex w-full max-w-[330px] flex-col items-center">
          {failed && (
            <p role="alert" className="mb-3 text-center text-sm text-[#c00000]">
              {t("auth.error")}
            </p>
          )}
          {/* A plain link: it leaves the app for Google (app/auth/google). */}
          <a
            href={`/auth/google?lang=${lang}`}
            className="flex h-14 w-full items-center justify-center gap-2.5 rounded-[45px] border border-[#6a6a6a80] bg-white px-3 text-sm font-bold text-[#564334] transition-colors hover:bg-[#fafafa]"
          >
            <Image src="/images/auth/google.svg" alt="" width={24} height={24} />
            {t("auth.google")}
          </a>
          <div className="mt-[7px] flex w-full items-center">
            <OrLine />
            <span className="min-w-10 px-2 text-center leading-6 text-[#6c6c6c]">{t("auth.or")}</span>
            <OrLine />
          </div>
          <Link
            href={`/${lang}`}
            onClick={rememberGuest}
            prefetch={false}
            className="flex h-14 flex-col items-center justify-center px-3 font-bold text-[#564334]"
          >
            {t("auth.guest")}
            <Image src="/images/auth/guest-underline.svg" alt="" width={146} height={1} />
          </Link>
        </div>
      </div>
    </div>
  );
}
