/**
 * window.STUDYAPP_TTS — the part of the Web Speech API that app.js `readAloud()` uses
 * (getVoices, "voiceschanged", speak, cancel, pause, resume, paused, Utterance), backed by
 * Android's text-to-speech engine through @capacitor-community/text-to-speech. The WebView's
 * own speechSynthesis is missing or unreliable on Android (skill §7).
 *
 * Android TTS cannot pause in the middle of a sentence: pause() stops the current piece
 * and resume() says that piece again from its start (app.js speaks sentence-sized pieces).
 */
import { TextToSpeech } from "@capacitor-community/text-to-speech";

interface Voice {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
  default: boolean;
}

class Utterance {
  lang = "";
  voice: Voice | null = null;
  rate = 1;
  pitch = 1;
  volume = 1;
  onend: ((e: unknown) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  constructor(public text: string) {}
}

const LANG_FIX: Record<string, string> = { he: "he-IL", iw: "he-IL", ar: "ar-SA", ru: "ru-RU", en: "en-US" };

export function createTts() {
  let voices: Voice[] = [];
  const listeners: (() => void)[] = [];
  let current: Utterance | null = null;
  let token = 0;
  /**
   * The last native stop(). The next speak() waits for it: cancel() followed at once by speak() (the lecture
   * player does this on every jump, part change and speed change) must not let a late stop() cut the new piece.
   */
  let stopping: Promise<unknown> = Promise.resolve();
  const stopNative = () => {
    stopping = TextToSpeech.stop().catch(() => undefined);
  };

  const tts = {
    Utterance,
    paused: false,
    getVoices: () => voices,
    addEventListener(type: string, fn: () => void) {
      if (type === "voiceschanged") listeners.push(fn);
    },
    speak(u: Utterance) {
      current = u;
      tts.paused = false;
      run(u);
    },
    cancel() {
      token++;
      current = null;
      tts.paused = false;
      stopNative();
    },
    pause() {
      if (!current) return;
      token++;
      tts.paused = true;
      stopNative();
    },
    resume() {
      if (!tts.paused || !current) return;
      tts.paused = false;
      run(current);
    },
    missingVoice: (language: string) =>
      `No ${language} voice on this phone. Install one in Android Settings › Accessibility › Text-to-speech output (Speech Services by Google › Install voice data), then try again.`,
  };

  function run(u: Utterance) {
    const t = ++token;
    const lang = u.lang || (u.voice ? u.voice.lang : "en-US");
    const voiceIndex = u.voice ? voices.indexOf(u.voice) : -1;
    const options = {
      text: u.text,
      lang: LANG_FIX[lang.slice(0, 2).toLowerCase()] && lang.length === 2 ? LANG_FIX[lang] : lang,
      rate: u.rate || 1,
      pitch: u.pitch || 1,
      volume: u.volume ?? 1,
      voice: voiceIndex >= 0 ? voiceIndex : undefined,
      category: "playback" as const,
    };
    void (async () => {
      try {
        await stopping; // a cancel()/pause() just before must finish first
        if (t !== token) return;
        await TextToSpeech.speak(options);
      } catch (e) {
        if (t !== token || tts.paused) return;
        current = null;
        u.onerror?.({ error: String((e as Error)?.message ?? e) });
        return;
      }
      if (t !== token || tts.paused) return;
      current = null;
      u.onend?.({}); // the lecture player speaks the next piece / paragraph / part from here
    })();
  }

  TextToSpeech.getSupportedVoices()
    .then((r) => {
      voices = (r.voices ?? []) as Voice[];
      listeners.forEach((fn) => fn());
    })
    .catch(() => undefined);

  return tts;
}
