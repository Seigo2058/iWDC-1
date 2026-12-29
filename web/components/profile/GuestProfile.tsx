"use client";

import { useSyncExternalStore } from "react";

import { ProfileView } from "@/components/profile/ProfileView";
import { getGuestSettings } from "@/lib/settings/storage";

const subscribe = () => () => {};

/** The profile for someone not signed in: the settings saved on this device. */
export function GuestProfile() {
  // Local Storage is only readable in the browser.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  if (!mounted) return <div className="flex-1 bg-[#f0f0f0]" />;

  const settings = getGuestSettings();
  return (
    <ProfileView
      account={null}
      note={settings.note ?? ""}
      diet={settings.diet ?? null}
      nutrition={settings.nutrition ?? null}
    />
  );
}
