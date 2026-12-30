import type { SupabaseClient } from "@supabase/supabase-js";

import { toRecentScan, type RecentScan } from "@/lib/recentScans/storage";

const TABLE = "user_scan_history";

export async function loadScanHistory(supabase: SupabaseClient, userId: number): Promise<RecentScan[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("scan_id, scanned_at, foods")
    .eq("user_id", userId)
    .order("scanned_at", { ascending: false });
  if (error) throw error;
  return data.flatMap((row) => {
    const scan = toRecentScan({
      id: row.scan_id,
      scannedAt: new Date(row.scanned_at).toISOString(),
      foods: row.foods,
    });
    return scan ? [scan] : [];
  });
}

export async function saveScans(supabase: SupabaseClient, userId: number, scans: RecentScan[]): Promise<void> {
  if (scans.length === 0) return;
  const { error } = await supabase.from(TABLE).upsert(
    scans.map((scan) => ({
      user_id: userId,
      scan_id: scan.id,
      scanned_at: scan.scannedAt,
      foods: scan.foods,
    })),
    { onConflict: "user_id,scan_id" },
  );
  if (error) throw error;
}

export async function deleteScans(supabase: SupabaseClient, userId: number, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await supabase.from(TABLE).delete().eq("user_id", userId).in("scan_id", ids);
  if (error) throw error;
}
