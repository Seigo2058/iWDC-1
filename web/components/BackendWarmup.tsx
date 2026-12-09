"use client";

import { useEffect } from "react";

// Same-origin path; next.config.ts rewrites it to the backend's root.
const WAKE_PATH = "/api/ai-wake";

// Render's free instances sleep after 15 minutes without requests, so one
// wake-up per 10 minutes of the app being in view keeps it awake while used.
const WAKE_INTERVAL_MS = 10 * 60 * 1000;

// Shared by every tab of this browser, so several open tabs send one request.
const STORAGE_KEY = "aiWakeAt";

function wake() {
  const now = Date.now();
  try {
    const last = Number(window.localStorage.getItem(STORAGE_KEY));
    if (last && now - last < WAKE_INTERVAL_MS) return;
    window.localStorage.setItem(STORAGE_KEY, String(now));
  } catch {
    // Storage unavailable: wake anyway, at worst once per page load.
  }

  // Fire and forget: nothing waits on it, and a failure (backend down, no
  // network) is reported by the feature the user actually uses.
  fetch(WAKE_PATH, { method: "HEAD", cache: "no-store" }).catch(() => {});
}

/** Wakes the AI backend (Render) as soon as the app is opened, and again
 *  when the user returns to it, so the ~50 s a sleeping instance needs to
 *  start passes while they look at the home screen or take a photo rather
 *  than during their first analysis (ai-chat.md 5). Renders nothing. */
export function BackendWarmup() {
  useEffect(() => {
    wake();

    const onVisible = () => {
      if (document.visibilityState === "visible") wake();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  return null;
}
