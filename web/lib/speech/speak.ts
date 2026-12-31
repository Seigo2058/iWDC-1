// The browser's speech synthesis fails differently from device to device,
// often without saying so; this works around the known cases.

/** Longest wait for a voice to start before it counts as failed. */
const START_TIMEOUT_MS = 4000;

// Kept referenced while it plays: a collected utterance can stop part way
// and never report back.
let current: SpeechSynthesisUtterance | null = null;
let timer: number | undefined;

/** Asks for the voice list early: the first call often returns nothing while
 *  the browser is still loading it. */
export function preloadVoices(): void {
  window.speechSynthesis?.getVoices();
}

export function stopSpeaking(): void {
  window.clearTimeout(timer);
  current = null;
  window.speechSynthesis?.cancel();
}

/** Reads `text` aloud in `lang` (e.g. "th-TH"). Call it from a tap. `onFail`
 *  runs if the device can't: no speech support, no voice for the language,
 *  or nothing starting. */
export function speak(text: string, lang: string, onFail: () => void): void {
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") return onFail();

  const prefix = lang.slice(0, 2);
  const voices = synth.getVoices();
  const matching = voices.filter((voice) => voice.lang.toLowerCase().startsWith(prefix));
  // An empty list can just mean the voices aren't loaded yet.
  if (voices.length > 0 && matching.length === 0) return onFail();

  const busy = synth.speaking || synth.pending;
  stopSpeaking();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  // Some browsers ignore `lang` without a voice. An installed one is
  // preferred, as it needs no network.
  const voice = matching.find((v) => v.localService) ?? matching[0];
  if (voice) utterance.voice = voice;

  const fail = () => {
    stopSpeaking();
    onFail();
  };
  utterance.onstart = () => window.clearTimeout(timer);
  utterance.onend = () => window.clearTimeout(timer);
  utterance.onerror = (event) => {
    // Being replaced or stopped on purpose is not a failure.
    if (current === utterance && event.error !== "canceled" && event.error !== "interrupted") fail();
  };
  current = utterance;

  const start = () => {
    if (current !== utterance) return;
    synth.speak(utterance);
    // A queue left paused (e.g. after switching tabs) never starts.
    synth.resume();
    timer = window.setTimeout(fail, START_TIMEOUT_MS);
  };
  // Speaking straight after cancelling something is silently dropped by some
  // browsers.
  if (busy) window.setTimeout(start, 100);
  else start();
}
