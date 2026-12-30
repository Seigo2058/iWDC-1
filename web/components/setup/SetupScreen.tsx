"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";

import { useLang } from "@/components/i18n/I18nProvider";
import { SetupWizard, type AccountSettings } from "@/components/setup/SetupWizard";
import { forgetGuest } from "@/lib/auth/guest";
import { clearStoredRecentScans } from "@/lib/recentScans/storage";
import { SETUP_STEP_IDS, type SetupStep } from "@/lib/settings/steps";
import { createClient } from "@/lib/supabase/client";

const subscribe = () => () => {};

/** /[lang]/setup: first-time setup, or with `editStep` one setting opened
 *  from the profile. `account` is omitted for guests. */
export function SetupScreen({ account, editStep }: { account?: AccountSettings; editStep: SetupStep | null }) {
  const lang = useLang();
  const router = useRouter();
  // The wizard reads Local Storage, so render it in the browser only.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  if (!mounted) return <div className="flex-1 bg-[#f0f0f0]" />;

  const leave = (path: string) => {
    router.push(path);
    router.refresh();
  };

  // Guests have no name to set.
  const allSteps = account ? SETUP_STEP_IDS : SETUP_STEP_IDS.filter((step) => step !== "name");

  return (
    <SetupWizard
      steps={editStep ? [editStep] : allSteps}
      account={account}
      editing={editStep !== null}
      onFinish={() => leave(editStep ? `/${lang}/profile` : `/${lang}`)}
      onExit={async () => {
        if (editStep) {
          router.push(`/${lang}/profile`);
          return;
        }
        // A guest came from Home.
        if (!account) {
          router.push(`/${lang}`);
          return;
        }
        // The screen before the first one is sign-in.
        const { error } = await createClient().auth.signOut({ scope: "local" });
        if (error) return;
        clearStoredRecentScans();
        forgetGuest();
        leave(`/${lang}/login`);
      }}
    />
  );
}
