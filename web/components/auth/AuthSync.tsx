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
import { ensureUserId } from "@/lib/auth/userRow";
import { createClient } from "@/lib/supabase/client";

/** Keeps the signed-in user's allergy selection the same in Local Storage and
 *  the database. The database wins, except for a local edit not yet uploaded,
 *  or a guest's selection when the account has none. Renders nothing. */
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

    const request = () => {
      queue = queue
        .then(async () => {
          const { data } = await supabase.auth.getSession();
          if (data.session) await sync(data.session.user);
        })
        // The edit stays marked as pending and is retried on the next visit.
        .catch((error) => console.error("[AuthSync] allergy sync failed", error));
    };

    request();
    window.addEventListener(ALLERGY_SAVED_EVENT, request);
    return () => window.removeEventListener(ALLERGY_SAVED_EVENT, request);
  }, []);

  return null;
}
