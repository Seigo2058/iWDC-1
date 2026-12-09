"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { ProgressText } from "@/components/ui/ProgressText";
import {
  sendChatMessage,
  type ChatFailureReason,
} from "@/lib/chat/sendChatMessage";
import { useT } from "@/lib/i18n/useT";

// Long enough for any real question; keeps a stray paste from being sent.
const MAX_QUESTION_LENGTH = 500;

const SUGGESTIONS = ["taste", "spicy", "howToEat"] as const;

type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; text: string }
  | { id: number; role: "error"; reason: ChatFailureReason; question: string };

/** The AI chat on a dish's page (ai-chat.md): a button fixed to the bottom
 *  right of the screen that opens a conversation about this dish. The
 *  conversation stays while the page is open, closed or not, and a reply
 *  that arrives after closing is kept for when it is reopened. Mount with a
 *  `key` per dish so another dish starts a new conversation. */
export function FoodChat({ dishName, displayName }: {
  /** English name, sent with each question for the backend's search. */
  dishName: string;
  /** Name in the page's language, for the panel's heading. */
  displayName: string;
}) {
  const t = useT();
  const titleId = useId();
  const inputId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  const mounted = useRef(true);

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Keep the newest message (or the "thinking" line) in view.
  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: "end" });
  }, [open, messages, pending]);

  const ask = async (question: string) => {
    const text = question.trim().slice(0, MAX_QUESTION_LENGTH);
    if (!text || pending) return;

    setMessages((current) => [
      // A retried question replaces its error rather than piling up.
      ...current.filter((message) => message.role !== "error"),
      { id: nextId.current++, role: "user", text },
    ]);
    setDraft("");
    setPending(true);

    const result = await sendChatMessage(text, dishName);
    if (!mounted.current) return;

    setPending(false);
    setMessages((current) => [
      ...current,
      result.outcome === "success"
        ? { id: nextId.current++, role: "assistant", text: result.reply }
        : { id: nextId.current++, role: "error", reason: result.reason, question: text },
    ]);
  };

  const retry = (question: string) => {
    // Drop the failed question too; ask() adds it back.
    setMessages((current) => {
      const lastUser = current.findLastIndex((message) => message.role === "user");
      return lastUser === -1 ? current : current.slice(0, lastUser);
    });
    void ask(question);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void ask(draft);
  };

  return (
    <>
      {/* Fixed to the screen's bottom right over the page, which keeps
          bottom padding so its last buttons can scroll clear of this. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 flex h-14 items-center gap-2 rounded-full bg-[#ff8500] pr-5 pl-4 font-brand text-base font-bold text-white shadow-[0_4px_12px_rgba(0,0,0,0.2)] transition-opacity hover:opacity-90 md:right-8 md:bottom-8 md:h-16 md:gap-2.5 md:pr-7 md:pl-5 md:text-xl"
      >
        <Image src="/images/icons/ai-sparkle.svg" alt="" width={28} height={28} className="size-7 md:size-8" />
        {t("foodChat.open")}
      </button>

      {/* Phones: a sheet over most of the screen. PC: a panel at the
          bottom right, where the button was. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          // Clicks on the dialog element itself land on the backdrop area.
          if (event.target === event.currentTarget) setOpen(false);
        }}
        className="m-0 mt-auto h-[85dvh] max-h-none w-full max-w-none overflow-visible bg-transparent p-0 backdrop:bg-black/40 md:mr-8 md:mb-8 md:ml-auto md:h-[min(680px,calc(100dvh-4rem))] md:w-[440px]"
      >
        <div className="flex h-full flex-col rounded-t-3xl bg-white font-brand text-[#564334] shadow-[0_0_4px_rgba(0,0,0,0.32),0_12px_16px_rgba(0,0,0,0.08)] md:rounded-3xl">
          <header className="flex items-center gap-3 border-b border-[rgba(86,67,52,0.12)] px-4 py-3">
            <span className="flex h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-[#ff8500] px-[11px] text-sm font-medium text-white uppercase">
              <Image src="/images/icons/ai-sparkle.svg" alt="" width={22} height={22} className="size-[22px]" />
              AI
            </span>
            <h2 id={titleId} className="min-w-0 flex-1 truncate text-lg font-medium">
              {t("foodChat.title", { name: displayName })}
            </h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("foodChat.close")}
              className="size-[38px] shrink-0 rounded-full transition-opacity hover:opacity-70"
            >
              <Image src="/images/icons/close-circle.svg" alt="" width={38} height={38} className="size-full" />
            </button>
          </header>

          <div aria-live="polite" className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
            <p className="max-w-[85%] self-start rounded-2xl rounded-tl-md bg-[#f4f4f4] px-4 py-2.5 text-base leading-6">
              {t("foodChat.greeting", { name: displayName })}
            </p>

            {messages.length === 0 && !pending && (
              <ul className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((key) => {
                  const question = t(`foodChat.suggestions.${key}`);
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        onClick={() => void ask(question)}
                        className="rounded-full border border-[#ff8500] bg-white px-3.5 py-1.5 text-sm font-medium text-[#ff8500] transition-colors hover:bg-[#fff3e6]"
                      >
                        {question}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {messages.map((message) => {
              if (message.role === "user") {
                return (
                  <p
                    key={message.id}
                    className="max-w-[85%] self-end rounded-2xl rounded-tr-md bg-[#ff8500] px-4 py-2.5 text-base leading-6 break-words whitespace-pre-wrap text-white"
                  >
                    {message.text}
                  </p>
                );
              }
              if (message.role === "assistant") {
                return (
                  <p
                    key={message.id}
                    className="max-w-[85%] self-start rounded-2xl rounded-tl-md bg-[#f4f4f4] px-4 py-2.5 text-base leading-6 break-words whitespace-pre-wrap"
                  >
                    {message.text}
                  </p>
                );
              }
              return (
                <div key={message.id} className="flex max-w-[85%] flex-col items-start gap-2 self-start">
                  <p role="alert" className="text-sm leading-5 text-[#c82323]">
                    {t(`foodChat.error.${message.reason}`)}
                  </p>
                  {/* No retry where it can't help: a misconfigured app, or
                      a request limit that only resets later in the day. */}
                  {message.reason !== "config" && message.reason !== "quota" && (
                    <button
                      type="button"
                      onClick={() => retry(message.question)}
                      className="rounded-full border border-[#564334] bg-white px-4 py-1.5 text-sm font-medium transition-colors hover:bg-[#ebebeb]"
                    >
                      {t("foodChat.retry")}
                    </button>
                  )}
                </div>
              );
            })}

            {pending && (
              <p className="self-start rounded-2xl rounded-tl-md bg-[#f4f4f4] px-4 py-2.5 text-base text-[#6a6a6a]">
                <ProgressText text={t("foodChat.thinking")} />
              </p>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-2 border-t border-[rgba(86,67,52,0.12)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-center gap-2">
              <label htmlFor={inputId} className="sr-only">
                {t("foodChat.inputLabel")}
              </label>
              <input
                id={inputId}
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  // Enter that confirms an IME conversion must not send.
                  if (event.key === "Enter" && event.nativeEvent.isComposing) {
                    event.preventDefault();
                  }
                }}
                maxLength={MAX_QUESTION_LENGTH}
                placeholder={t("foodChat.placeholder")}
                enterKeyHint="send"
                autoComplete="off"
                className="h-11 min-w-0 flex-1 rounded-full border border-[rgba(86,67,52,0.3)] bg-[#f9f9f9] px-4 text-base outline-none focus:border-[#ff8500]"
              />
              <button
                type="submit"
                disabled={pending || !draft.trim()}
                className="h-11 shrink-0 rounded-full bg-[#ff8500] px-5 text-base font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                {t("foodChat.send")}
              </button>
            </div>
            {/* Always shown: answers are AI-written and are not a basis for
                allergy decisions. */}
            <p className="text-xs leading-4 text-[#6a6a6a]">{t("foodChat.disclaimer")}</p>
          </form>
        </div>
      </dialog>
    </>
  );
}
