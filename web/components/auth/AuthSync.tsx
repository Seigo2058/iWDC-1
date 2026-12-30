"use client";

import type { User } from "@supabase/supabase-js";
import { useEffect } from "react";

import {
  ALLERGY_SAVED_EVENT,
  clearStoredAllergySelection,
  getAllergySelectionOwner,
  getStoredAllergySelection,
  hasStoredAllergySelection,
  isAllergySelectionPending,
  markAllergySelectionSynced,
  replaceStoredAllergySelection,
  setAllergySelectionOwner,
} from "@/lib/allergens/storage";
import { loadAllergies, saveAllergies } from "@/lib/auth/allergyDb";
import { deleteScans, loadScanHistory, saveScans } from "@/lib/auth/scanHistoryDb";
import { ensureUserId } from "@/lib/auth/userRow";
import {
  clearStoredRecentScans,
  getPendingRecentScanIds,
  getRecentScansOwner,
  getStoredRecentScans,
  RECENT_SCANS_SAVED_EVENT,
  replaceStoredRecentScans,
  setPendingRecentScanIds,
  setRecentScansOwner,
  tidyRecentScans,
} from "@/lib/recentScans/storage";
import { createClient } from "@/lib/supabase/client";

/** Keeps the signed-in user's allergy selection and scan history the same in
 *  Local Storage and the database. Allergies: the database wins, except for a
 *  local edit not yet uploaded, or a guest's selection when the account has
 *  none. Scan history: local changes are uploaded (a guest's whole history on
 *  sign-in), then the database's history replaces the local one. Renders
 *  nothing. */
export function AuthSync() {
  useEffect(() => {
    const supabase = createClient();
    // One sync at a time, so two quick saves can't finish out of order.
    let queue = Promise.resolve();

    const sync = async (user: User) => {
      const owner = getAllergySelectionOwner();
      if (owner && owner !== user.id) clearStoredAllergySelection();

      const userId = await ensureUserId(supabase, user);
      const saved = isAllergySelectionPending() ? null : await loadAllergies(supabase, userId);
      setAllergySelectionOwner(user.id);

      if (saved) {
        // An edit made while loading is newer than what was loaded.
        if (!isAllergySelectionPending()) replaceStoredAllergySelection(saved);
      } else if (hasStoredAllergySelection()) {
        const selected = getStoredAllergySelection();
        await saveAllergies(supabase, userId, selected);
        if (JSON.stringify(selected) === JSON.stringify(getStoredAllergySelection())) {
          markAllergySelectionSynced();
        }
      }
    };

    const syncScans = async (user: User) => {
      const owner = getRecentScansOwner();
      if (owner && owner !== user.id) clearStoredRecentScans();
      // Scans made before signing in join the account.
      else if (!owner) setPendingRecentScanIds(getStoredRecentScans().map((scan) => scan.id));
      setRecentScansOwner(user.id);

      const userId = await ensureUserId(supabase, user);
      const ids = getPendingRecentScanIds();
      const local = new Map(getStoredRecentScans().map((scan) => [scan.id, scan]));
      await saveScans(supabase, userId, ids.flatMap((id) => local.get(id) ?? []));
      await deleteScans(supabase, userId, ids.filter((id) => !local.has(id)));

      const saved = await loadScanHistory(supabase, userId);
      const history = tidyRecentScans(saved);
      const kept = new Set(history.map((scan) => scan.id));
      await deleteScans(supabase, userId, saved.filter((scan) => !kept.has(scan.id)).map((scan) => scan.id));

      // Signed out while this was running: don't put the history back.
      if (getRecentScansOwner() !== user.id) return;
      // Changes made meanwhile stay queued for the sync they requested.
      const now = new Map(getStoredRecentScans().map((scan) => [scan.id, scan]));
      const pending = getPendingRecentScanIds().filter(
        (id) => !ids.includes(id) || JSON.stringify(now.get(id)) !== JSON.stringify(local.get(id)),
      );
      setPendingRecentScanIds(pending);
      if (pending.length === 0) replaceStoredRecentScans(history);
    };

    const request = () => {
      queue = queue
        .then(async () => {
          const { data } = await supabase.auth.getSession();
          if (!data.session) return;
          // Independent: one failing doesn't stop the other. Changes stay
          // marked as pending and are retried on the next visit.
          await sync(data.session.user).catch((error) =>
            console.error("[AuthSync] allergy sync failed", error),
          );
          await syncScans(data.session.user);
        })
        .catch((error) => console.error("[AuthSync] scan history sync failed", error));
    };

    request();
    const events = [ALLERGY_SAVED_EVENT, RECENT_SCANS_SAVED_EVENT];
    for (const name of events) window.addEventListener(name, request);
    return () => {
      for (const name of events) window.removeEventListener(name, request);
    };
  }, []);

  return null;
}
