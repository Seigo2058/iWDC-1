"use client";

import { Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";

import { useLang } from "@/components/i18n/I18nProvider";
import { ALLERGEN_ITEMS } from "@/lib/allergens/allergenList";
import {
  clearStoredAllergySelection,
  getStoredAllergySelectionSnapshot,
  subscribeAllergySelection,
} from "@/lib/allergens/storage";
import { forgetGuest } from "@/lib/auth/guest";
import { clearStoredRecentScans } from "@/lib/recentScans/storage";
import { clearGuestSettings, type DietStyle, type Nutrition } from "@/lib/settings/storage";
import { useT } from "@/lib/i18n/useT";
import { createClient } from "@/lib/supabase/client";

const NUTRITION_FIELDS = [
  { column: "calories_kcal", unit: "kcal", prefix: "" },
  { column: "protein_g", unit: "g", prefix: "P " },
  { column: "carbs_g", unit: "g", prefix: "C " },
  { column: "fat_g", unit: "g", prefix: "F " },
] as const;

interface ProfileViewProps {
  /** null for a guest, who has no name or account: they're offered sign-in. */
  account: { userId: number; email: string; name: string } | null;
  note: string;
  diet: DietStyle | null;
  nutrition: Nutrition | null;
}

const ROW = "flex w-full items-center gap-[17px] pl-[27px] pr-[27px] text-left";
const DIVIDER = (
  <Image src="/images/auth/divider.svg" alt="" width={308} height={1} className="mx-auto h-px w-[calc(100%-54px)]" />
);
const INPUT = "w-full rounded-xl border border-[#d4d4d4] bg-white px-3 py-2 text-base text-[#564334]";

/** A 40px round icon: either one baked SVG, or a glyph over the plain circle. */
function RowIcon({ circle, glyph }: { circle?: string; glyph?: { src: string; width: number; height: number } }) {
  return (
    <span className="relative flex size-10 shrink-0 items-center justify-center">
      <Image
        src={`/images/auth/${circle ?? "icon-circle.svg"}`}
        alt=""
        width={40}
        height={40}
        className="absolute inset-0"
      />
      {glyph && (
        <Image src={`/images/auth/${glyph.src}`} alt="" width={glyph.width} height={glyph.height} className="relative" />
      )}
    </span>
  );
}

function RowContent({
  icon,
  title,
  value,
  danger = false,
}: {
  icon: ReactNode;
  title: string;
  value?: string;
  danger?: boolean;
}) {
  return (
    <>
      {icon}
      <span className="min-w-0 flex-1">
        <span className={`block font-semibold ${danger ? "text-[#c00000]" : "text-[#422f11]"}`}>{title}</span>
        {value !== undefined && <span className="mt-1 block truncate text-sm text-[#6c6c6c]">{value}</span>}
      </span>
      <Image
        src={`/images/auth/${danger ? "arrow-right-red.svg" : "arrow-right.svg"}`}
        alt=""
        width={24}
        height={24}
        className="shrink-0"
      />
    </>
  );
}

/** Figma: "Profile" (1577:10650). */
export function ProfileView({ account, note, diet, nutrition }: ProfileViewProps) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const selection = useSyncExternalStore(subscribeAllergySelection, getStoredAllergySelectionSnapshot, () => null);

  const [savedName, setSavedName] = useState(account?.name ?? "");
  const [editingName, setEditingName] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [accountError, setAccountError] = useState<"signOutError" | "deleteError" | null>(null);

  const saveName = async (value: string) => {
    if (!account) return;
    setBusy(true);
    setFailed(false);
    const { error } = await createClient()
      .from("users")
      .update({ user_name: value || null })
      .eq("user_id", account.userId)
      .select("user_id")
      .single();
    setBusy(false);
    if (error) {
      setFailed(true);
      return;
    }
    setSavedName(value);
    setEditingName(false);
    router.refresh();
  };

  // Each setting is edited on its setup screen, which returns here.
  const edit = (step: string) => `/${lang}/setup?step=${step}`;

  /** Don't leave this account's data for the next person on the device. */
  const leaveAccount = () => {
    clearStoredAllergySelection();
    clearGuestSettings();
    clearStoredRecentScans();
    forgetGuest();
    router.replace(`/${lang}/login`);
    router.refresh();
  };

  const signOut = async () => {
    setAccountError(null);
    // This device only, not every device the account is signed in on.
    const { error } = await createClient().auth.signOut({ scope: "local" });
    if (error) {
      setAccountError("signOutError");
      return;
    }
    leaveAccount();
  };

  const deleteAccount = async () => {
    setAccountError(null);
    setDeleting(true);
    const deleted = await fetch("/auth/account", { method: "DELETE" }).then(
      (response) => response.ok,
      () => false,
    );
    if (!deleted) {
      setDeleting(false);
      setAccountError("deleteError");
      return;
    }
    // Drops the session left in this browser; the account is already gone.
    await createClient().auth.signOut({ scope: "local" });
    leaveAccount();
  };

  const summary = (religion: boolean) => {
    if (selection === null) return "";
    const names = ALLERGEN_ITEMS.filter(
      (item) => (item.category === "religion") === religion && selection.includes(item.id),
    ).map((item) => t(`allergies.items.${item.id}`));
    if (names.length === 0) return t("profile.none");
    const shown = names.slice(0, 2).join(", ");
    return names.length > 2 ? `${shown} ${t("profile.more", { count: names.length - 2 })}` : shown;
  };

  const mealSummary =
    NUTRITION_FIELDS.flatMap(({ column, unit, prefix }) => {
      const value = nutrition?.[column];
      return value == null ? [] : [`${prefix}${value} ${unit}`];
    }).join(" · ") || t("profile.notSet");

  const heading = "px-[3px] font-semibold text-[#422f11]";
  const card = "mt-4 rounded-[20px] bg-white";

  return (
    <div className="flex flex-1 flex-col bg-[#f0f0f0] px-5 pb-14 pt-[43px] font-brand">
      <div className="mx-auto w-full max-w-[560px]">
        {account && (
          <>
            <h1 className={heading}>{t("profile.profile")}</h1>
            <section className={card}>
              <div className="flex h-[92px] items-center gap-[17px] px-[31px]">
                <RowIcon glyph={{ src: "user.svg", width: 24, height: 24 }} />
                <p className="min-w-0 flex-1 truncate text-lg font-bold text-[#564334]">
                  {savedName || t("profile.noName")}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFailed(false);
                    setEditingName((current) => !current);
                  }}
                  aria-label={t("profile.editName")}
                  aria-expanded={editingName}
                >
                  <Image src="/images/auth/edit-circle.svg" alt="" width={30} height={30} />
                </button>
              </div>
              {editingName && (
                <form
                  onSubmit={(event: FormEvent<HTMLFormElement>) => {
                    event.preventDefault();
                    void saveName(String(new FormData(event.currentTarget).get("name")).trim());
                  }}
                  className="flex flex-col gap-3 px-[27px] pb-4"
                >
                  <input name="name" defaultValue={savedName} maxLength={100} aria-label={t("profile.name")} className={INPUT} />
                  {failed && (
                    <p role="alert" className="text-sm text-[#c00000]">
                      {t("profile.saveError")}
                    </p>
                  )}
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingName(false)} className="rounded-full px-4 py-2 text-sm font-bold text-[#564334]">
                      {t("profile.cancel")}
                    </button>
                    <button type="submit" disabled={busy} className="rounded-full bg-[#ff8500] px-5 py-2 text-sm font-bold text-white disabled:opacity-60">
                      {t("profile.save")}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </>
        )}

        <h2 className={`${heading} ${account ? "mt-[55px]" : ""}`}>{t("profile.safety")}</h2>
        <section className={`${card} pb-[11px] pt-1`}>
          <Link href={edit("allergy")} className={`${ROW} h-[82px]`}>
            <RowContent
              icon={<RowIcon glyph={{ src: "nuts.svg", width: 16, height: 19 }} />}
              title={t("profile.allergies")}
              value={summary(false)}
            />
          </Link>
          {DIVIDER}
          <Link href={edit("religion")} className={`${ROW} h-[82px]`}>
            <RowContent
              icon={<RowIcon circle="religion-circle.svg" />}
              title={t("profile.religion")}
              value={summary(true)}
            />
          </Link>
          {DIVIDER}
          <Link href={edit("diet")} className={`${ROW} h-[82px]`}>
            <RowContent
              icon={<RowIcon glyph={{ src: "leaf.svg", width: 20, height: 22 }} />}
              title={t("profile.diet")}
              value={diet ? t(`setup.diet.${diet}`) : t("profile.none")}
            />
          </Link>
          {DIVIDER}
          <Link href={edit("nutrition")} className={`${ROW} h-[82px]`}>
            <RowContent icon={<RowIcon circle="meal-circle.svg" />} title={t("profile.meal")} value={mealSummary} />
          </Link>
          {DIVIDER}
          <Link href={edit("notes")} className={`${ROW} h-[82px]`}>
            <RowContent
              icon={<RowIcon glyph={{ src: "notebook-pen.svg", width: 19, height: 21 }} />}
              title={t("profile.notes")}
              value={note || t("profile.notSet")}
            />
          </Link>
        </section>

        <h2 className={`${heading} mt-[56px]`}>{t("profile.account")}</h2>
        {account ? (
          <section className={card}>
            <div className={`${ROW} h-[81px]`}>
              <RowIcon glyph={{ src: "user-cog.svg", width: 21, height: 21 }} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-[#422f11]">{t("profile.myAccount")}</span>
                <span className="mt-1 block truncate text-sm text-[#6c6c6c]">{account.email}</span>
              </span>
            </div>
            {DIVIDER}
            <button type="button" onClick={signOut} disabled={deleting} className={`${ROW} h-[73px]`}>
              <RowContent icon={<RowIcon circle="signout-circle.svg" />} title={t("profile.signOut")} danger />
            </button>
            {DIVIDER}
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              aria-expanded={confirmingDelete}
              disabled={deleting}
              className={`${ROW} h-[73px]`}
            >
              <RowContent
                icon={
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#c00000]/5">
                    <Trash2 aria-hidden className="size-5 text-[#c00000]" />
                  </span>
                }
                title={t("profile.deleteAccount")}
                danger
              />
            </button>
            {confirmingDelete && (
              <div className="px-[27px] pb-5 pt-1">
                <p className="text-sm text-[#564334]">{t("profile.deleteConfirm")}</p>
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={deleting}
                    className="rounded-full px-4 py-2 text-sm font-bold text-[#564334]"
                  >
                    {t("profile.cancel")}
                  </button>
                  <button
                    type="button"
                    onClick={deleteAccount}
                    disabled={deleting}
                    className="rounded-full bg-[#c00000] px-5 py-2 text-sm font-bold text-white disabled:opacity-60"
                  >
                    {t("profile.deleteSubmit")}
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : (
          <section className={card}>
            <Link href={`/${lang}/login`} className={`${ROW} h-[81px]`}>
              <RowContent
                icon={<RowIcon glyph={{ src: "user-cog.svg", width: 21, height: 21 }} />}
                title={t("profile.signIn")}
                value={t("profile.signInHint")}
              />
            </Link>
          </section>
        )}
        {accountError && (
          <p role="alert" className="mt-3 text-center text-sm text-[#c00000]">
            {t(`profile.${accountError}`)}
          </p>
        )}

        <Link
          href={`/${lang}`}
          className="mx-auto mt-[55px] flex h-[60px] w-fit min-w-[134px] items-center justify-center gap-2 rounded-full border border-[#56433480] bg-white px-5 text-lg font-bold tracking-[-0.02em] text-[#564334]"
        >
          <Image src="/images/auth/arrow-left.svg" alt="" width={24} height={24} />
          {t("profile.back")}
        </Link>
      </div>
    </div>
  );
}
