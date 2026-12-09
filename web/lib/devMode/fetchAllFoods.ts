import { asRecord, toFoodData } from "@/lib/analyze/parseFood";
import type {
  AnalyzeFailureReason,
  AnalyzeResult,
  FoodData,
} from "@/lib/analyze/types";
import { fetchFood } from "@/lib/food/fetchFood";

// Same-origin path; next.config.ts rewrites it to the FastAPI backend.
const LIST_FOODS_PATH = "/api/foods";

// One database query for every dish, so more than a single lookup (10 s).
const TIMEOUT_MS = 30_000;

// The per-id fallback: ids are tried from 1 in batches until a whole batch
// is missing (a batch rather than the first gap, so a deleted dish doesn't
// end the list early), up to a guard far above the 40 dishes there are.
const BATCH_SIZE = 10;
const MAX_ID = 1000;

type ListResult =
  | { outcome: "success"; foods: FoodData[] }
  | { outcome: "missing" }
  | { outcome: "error"; reason: AnalyzeFailureReason };

/** Every dish in the database, in id order, shaped like an analysis result
 *  so the capture flow shows it as a multi-dish list (developer mode,
 *  dev-mode.md 3). Uses only the database routes, never the AI. */
export async function fetchAllFoods(): Promise<AnalyzeResult> {
  const listed = await listFoods();
  if (listed.outcome === "error") return listed;

  // A backend deployed before GET /api/foods existed: one dish at a time.
  const foods =
    listed.outcome === "success" ? listed.foods : await fetchFoodsById();
  if (!Array.isArray(foods)) return foods;

  return foods.length > 0
    ? { outcome: "success", foods }
    : { outcome: "notFound" };
}

/** GET /api/foods: `{ "status": "success", "data": [dish, ...] }`. */
async function listFoods(): Promise<ListResult> {
  let body: unknown;
  try {
    const response = await fetch(LIST_FOODS_PATH, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // A backend without this route yet (Render not redeployed). Also what a
    // missing rewrite gives; the per-id fallback then reports that as a
    // configuration error.
    if (response.status === 404) return { outcome: "missing" };
    if (!response.ok) return { outcome: "error", reason: "server" };
    body = await response.json().catch(() => null);
  } catch (error) {
    const timedOut =
      error instanceof DOMException && error.name === "TimeoutError";
    return { outcome: "error", reason: timedOut ? "timeout" : "network" };
  }

  const root = asRecord(body);
  if (root.status !== "success" || !Array.isArray(root.data)) {
    return { outcome: "error", reason: "server" };
  }
  // A malformed dish is left out rather than failing the whole list.
  const foods = root.data
    .map((item) => toFoodData(item))
    .filter((food): food is FoodData => food !== null);
  return { outcome: "success", foods };
}

async function fetchFoodsById(): Promise<
  FoodData[] | { outcome: "error"; reason: AnalyzeFailureReason }
> {
  const foods: FoodData[] = [];

  for (let start = 1; start <= MAX_ID; start += BATCH_SIZE) {
    const ids = Array.from({ length: BATCH_SIZE }, (_, index) => start + index);
    const results = await Promise.all(ids.map((id) => fetchFood(id)));

    const failure = results.find((result) => result.outcome === "error");
    if (failure?.outcome === "error") {
      return { outcome: "error", reason: failure.reason };
    }

    let found = 0;
    for (const result of results) {
      if (result.outcome === "success") {
        foods.push(result.food);
        found++;
      }
    }
    if (found === 0) break;
  }

  return foods;
}
