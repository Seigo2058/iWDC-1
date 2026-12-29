"use client";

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
import { useT } from "@/lib/i18n/useT";
import { createClient } from "@/lib/supabase/client";

const NUTRITION_FIELDS = [
  { column: "calories_kcal", label: "calories", unit: "kcal", prefix: "" },
  { column: "protein_g", label: "protein", unit: "g", prefix: "P " },
  { column: "carbs_g", label: "carbs", unit: "g", prefix: "C " },
  { column: "fat_g", label: "fat", unit: "g", prefix: "F " },
] as const;

export type Nutrition = Record<(typeof NUTRITION_FIELDS)[number]["column"], number | null>;

interface ProfileViewProps {
  userId: number;
  email: string;
  name: string;
  note: string;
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

/** Inline editor: the designs have no separate edit screens. */
function Editor({
  onSubmit,
  onCancel,
  busy,
  failed,
  children,
}: {
  onSubmit: (form: FormData) => void;
  onCancel: () => void;
  busy: boolean;
  failed: boolean;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        onSubmit(new FormData(event.currentTarget));
      }}
      className="flex flex-col gap-3 px-[27px] pb-4"
    >
      {children}
      {failed && (
        <p role="alert" className="text-sm text-[#c00000]">
          {t("profile.saveError")}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-full px-4 py-2 text-sm font-bold text-[#564334]">
          {t("profile.cancel")}
        </button>
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-[#ff8500] px-5 py-2 text-sm font-bold text-white disabled:opacity-60"
        >
          {t("profile.save")}
        </button>
      </div>
    </form>
  );
}

/** Figma: "Profile" (1577:10650). */
export function ProfileView({ userId, email, name, note, nutrition }: ProfileViewProps) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const selection = useSyncExternalStore(subscribeAllergySelection, getStoredAllergySelectionSnapshot, () => null);

  const [saved, setSaved] = useState({ name, note, nutrition });
  const [editing, setEditing] = useState<"name" | "meal" | "notes" | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);

  const open = (target: typeof editing) => {
    setFailed(false);
    setEditing((current) => (current === target ? null : target));
  };

  const save = async (table: "users" | "user_nutrition", values: object, next: Partial<typeof saved>) => {
    setBusy(true);
    setFailed(false);
    const supabase = createClient();
    const query =
      table === "users"
        ? supabase.from(table).update(values).eq("user_id", userId).select("user_id").single()
        : supabase.from(table).upsert({ user_id: userId, ...values }).select("user_id").single();
    const { error } = await query;
    setBusy(false);
    if (error) {
      setFailed(true);
      return;
    }
    setSaved((current) => ({ ...current, ...next }));
    setEditing(null);
    router.refresh();
  };

  const signOut = async () => {
    setSignOutFailed(false);
    // This device only, not every device the account is signed in on.
    const { error } = await createClient().auth.signOut({ scope: "local" });
    if (error) {
      setSignOutFailed(true);
      return;
    }
    // Don't leave this account's allergies for the next person on the device.
    clearStoredAllergySelection();
    forgetGuest();
    router.replace(`/${lang}/login`);
    router.refresh();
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
      const value = saved.nutrition?.[column];
      return value == null ? [] : [`${prefix}${value} ${unit}`];
    }).join(" · ") || t("profile.notSet");

  const heading = "px-[3px] font-semibold text-[#422f11]";
  const card = "mt-4 rounded-[20px] bg-white";

  return (
    <div className="flex flex-1 flex-col bg-[#f0f0f0] px-5 pb-14 pt-[43px] font-brand">
      <div className="mx-auto w-full max-w-[560px]">
        <h1 className={heading}>{t("profile.profile")}</h1>
        <section className={card}>
          <div className="flex h-[92px] items-center gap-[17px] px-[31px]">
            <RowIcon glyph={{ src: "user.svg", width: 24, height: 24 }} />
            <p className="min-w-0 flex-1 truncate text-lg font-bold text-[#564334]">
              {saved.name || t("profile.noName")}
            </p>
            <button type="button" onClick={() => open("name")} aria-label={t("profile.editName")} aria-expanded={editing === "name"}>
              <Image src="/images/auth/edit-circle.svg" alt="" width={30} height={30} />
            </button>
          </div>
          {editing === "name" && (
            <Editor
              busy={busy}
              failed={failed}
              onCancel={() => setEditing(null)}
              onSubmit={(form) => {
                const value = String(form.get("name")).trim();
                save("users", { user_name: value || null }, { name: value });
              }}
            >
              <input name="name" defaultValue={saved.name} maxLength={100} aria-label={t("profile.name")} className={INPUT} />
            </Editor>
          )}
        </section>

        <h2 className={`${heading} mt-[55px]`}>{t("profile.safety")}</h2>
        <section className={`${card} pb-[11px] pt-1`}>
          <Link href={`/${lang}/allergies?from=profile`} className={`${ROW} h-[82px]`}>
            <RowContent
              icon={<RowIcon glyph={{ src: "nuts.svg", width: 16, height: 19 }} />}
              title={t("profile.allergies")}
              value={summary(false)}
            />
          </Link>
          {DIVIDER}
          {/* Religious restrictions are chosen on the allergy screen. */}
          <Link href={`/${lang}/allergies?from=profile`} className={`${ROW} h-[82px]`}>
            <RowContent
              icon={<RowIcon circle="religion-circle.svg" />}
              title={t("profile.religion")}
              value={summary(true)}
            />
          </Link>
          {DIVIDER}
          {/* Not editable yet: no column stores a dietary style. */}
          <div className={`${ROW} h-[82px]`}>
            <RowContent
              icon={<RowIcon glyph={{ src: "leaf.svg", width: 20, height: 22 }} />}
              title={t("profile.diet")}
              value={t("profile.none")}
            />
          </div>
          {DIVIDER}
          <button type="button" onClick={() => open("meal")} aria-expanded={editing === "meal"} className={`${ROW} h-[82px]`}>
            <RowContent icon={<RowIcon circle="meal-circle.svg" />} title={t("profile.meal")} value={mealSummary} />
          </button>
          {editing === "meal" && (
            <Editor
              busy={busy}
              failed={failed}
              onCancel={() => setEditing(null)}
              onSubmit={(form) => {
                const values = Object.fromEntries(
                  NUTRITION_FIELDS.map(({ column }) => {
                    const raw = String(form.get(column));
                    return [column, raw === "" ? null : Number(raw)];
                  }),
                ) as Nutrition;
                save("user_nutrition", values, { nutrition: values });
              }}
            >
              <div className="grid grid-cols-2 gap-3">
                {NUTRITION_FIELDS.map(({ column, label }) => (
                  <label key={column} className="text-sm text-[#6c6c6c]">
                    {t(`profile.${label}`)}
                    <input
                      name={column}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={100000}
                      step={1}
                      defaultValue={saved.nutrition?.[column] ?? ""}
                      className={INPUT}
                    />
                  </label>
                ))}
              </div>
            </Editor>
          )}
          {DIVIDER}
          <button type="button" onClick={() => open("notes")} aria-expanded={editing === "notes"} className={`${ROW} h-[82px]`}>
            <RowContent
              icon={<RowIcon glyph={{ src: "notebook-pen.svg", width: 19, height: 21 }} />}
              title={t("profile.notes")}
              value={saved.note || t("profile.notSet")}
            />
          </button>
          {editing === "notes" && (
            <Editor
              busy={busy}
              failed={failed}
              onCancel={() => setEditing(null)}
              onSubmit={(form) => {
                const value = String(form.get("note")).trim();
                save("users", { user_note: value || null }, { note: value });
              }}
            >
              <textarea name="note" rows={4} maxLength={1000} defaultValue={saved.note} aria-label={t("profile.notes")} className={INPUT} />
            </Editor>
          )}
        </section>

        <h2 className={`${heading} mt-[56px]`}>{t("profile.account")}</h2>
        <section className={card}>
          <div className={`${ROW} h-[81px]`}>
            <RowContent
              icon={<RowIcon glyph={{ src: "user-cog.svg", width: 21, height: 21 }} />}
              title={t("profile.myAccount")}
              value={email}
            />
          </div>
          {DIVIDER}
          <button type="button" onClick={signOut} className={`${ROW} h-[73px]`}>
            <RowContent icon={<RowIcon circle="signout-circle.svg" />} title={t("profile.signOut")} danger />
          </button>
        </section>
        {signOutFailed && (
          <p role="alert" className="mt-3 text-center text-sm text-[#c00000]">
            {t("profile.signOutError")}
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
