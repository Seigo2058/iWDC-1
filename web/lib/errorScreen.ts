/** Whether an error screen is showing. SiteHeader picks its design by URL,
 *  which can't tell this: errors appear on many routes. */
let shown = 0;
const listeners = new Set<() => void>();

function change(by: number) {
  shown += by;
  for (const listener of listeners) listener();
}

/** For an error screen's effect: marks it shown until the cleanup runs. */
export function showErrorScreen(): () => void {
  change(1);
  return () => change(-1);
}

export function isErrorScreenShown(): boolean {
  return shown > 0;
}

export function subscribeErrorScreen(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
