import { aiUnavailableReason } from "@/lib/analyze/aiStatus";

// Same-origin path; next.config.ts rewrites it to the FastAPI backend.
const CHAT_PATH = "/api/chat";

// The backend translates the question, then waits up to 45 s for the local
// Ollama model before falling back to Gemini, and a sleeping Render instance
// needs ~50 s to wake. Matches the proxy's timeout in next.config.ts.
const TIMEOUT_MS = 120_000;

/** `busy` / `quota`: the backend's 503 / 429, as for analysis. */
export type ChatFailureReason =
  | "network"
  | "timeout"
  | "config"
  | "busy"
  | "quota"
  | "server";

export type ChatResult =
  | { outcome: "success"; reply: string }
  | { outcome: "error"; reason: ChatFailureReason };

/** Asks the RAG chat about one dish. The backend keeps no history, so each
 *  question stands alone; the dish's English name (the language its search
 *  index is written in) is put in front so "is it spicy?" finds this dish.
 *  The backend answers in the language it detects in the message (Thai, then
 *  Japanese script, else English), which the user's own words decide. */
export async function sendChatMessage(
  question: string,
  dishName: string,
): Promise<ChatResult> {
  let body: unknown;
  try {
    const response = await fetch(CHAT_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: `[Dish: ${dishName}] ${question}` }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    // The path only exists through the rewrite, so a 404 means AI_API_ORIGIN
    // is unset or points somewhere without the chat route.
    if (response.status === 404) {
      return { outcome: "error", reason: "config" };
    }

    if (!response.ok) {
      const unavailable = aiUnavailableReason(response.status);
      if (unavailable) return { outcome: "error", reason: unavailable };
      console.error(
        `[chat] request failed (${response.status})`,
        await response.text().catch(() => ""),
      );
      return { outcome: "error", reason: "server" };
    }

    body = await response.json().catch(() => null);
  } catch (error) {
    const timedOut =
      error instanceof DOMException && error.name === "TimeoutError";
    return { outcome: "error", reason: timedOut ? "timeout" : "network" };
  }

  const reply = toReply(body);
  return reply
    ? { outcome: "success", reply }
    : { outcome: "error", reason: "server" };
}

/** `{ "status": "success", "reply": "..." }`. When both AI providers fail the
 *  backend still answers 200, with a reply starting "Error: " that names
 *  internal details (ai/app/services/rag.py generate_answer), so that is
 *  treated as a failure rather than shown. */
function toReply(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const { status, reply } = body as Record<string, unknown>;
  if (status !== "success" || typeof reply !== "string") return null;
  const text = reply.trim();
  if (!text || text.startsWith("Error: ")) {
    if (text) console.error("[chat] backend reported an AI failure", text);
    return null;
  }
  return text;
}
