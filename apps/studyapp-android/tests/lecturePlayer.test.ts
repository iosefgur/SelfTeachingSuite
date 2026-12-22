/**
 * The lecture player (createPlayer in apps/studyapp/static/app.js, the code the phone reuses) running on the
 * phone's tts.ts adapter with a mocked Android TextToSpeech plugin: it must continue across sentence pieces,
 * paragraphs and parts, pause/resume, jump and change speed without a late stop() cutting the next piece.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];
const pending: { text: string; resolve: () => void; reject: (e: Error) => void }[] = [];
let stopDelay = 0;

vi.mock("@capacitor-community/text-to-speech", () => ({
  TextToSpeech: {
    getSupportedVoices: async () => ({ voices: [{ voiceURI: "en", name: "English", lang: "en-US", localService: true, default: true }] }),
    // a native stop() that finishes late: the next speak() must wait for it
    stop: () =>
      new Promise<void>((r) => {
        calls.push("stop");
        setTimeout(r, stopDelay);
      }),
    speak: (o: { text: string }) =>
      new Promise<void>((resolve, reject) => {
        calls.push(`speak:${o.text}`);
        pending.push({ text: o.text, resolve, reject });
      }),
  },
}));

import { createTts } from "../src/platform/tts";

const APP_JS = fileURLToPath(new URL("../../studyapp/static/app.js", import.meta.url));

/** the readAloud block of app.js up to the card-level Listen code, run against the given tts */
function loadPlayer(tts: unknown) {
  const src = readFileSync(APP_JS, "utf-8");
  const a = src.indexOf("  const load = (k)", src.indexOf("const readAloudApi"));
  const b = src.indexOf("  function speakNext()");
  expect(a).toBeGreaterThan(0);
  expect(b).toBeGreaterThan(a);
  const body = `const tts = window.STUDYAPP_TTS; const synth = tts; const Utterance = tts.Utterance;\n${src.slice(a, b)}\nreturn { createPlayer };`;
  const store: Record<string, string> = {};
  const win = { STUDYAPP_TTS: tts };
  const ls = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => void (store[k] = v) };
  return new Function("window", "localStorage", "toast", "document", body)(win, ls, () => undefined, {}) as {
    createPlayer: (paras: { el?: unknown; text: string; part: number }[], onChange: (s: string, i: number) => void) => any;
  };
}

const tick = () => new Promise((r) => setTimeout(r, 5));
const flush = async () => {
  for (let i = 0; i < 6; i++) await tick();
};
/** finish the piece being spoken */
async function finishOne() {
  const p = pending.shift();
  expect(p).toBeDefined();
  p!.resolve();
  await flush();
  return p!.text;
}

const PARAS = [
  { text: "Part one heading.", part: 0 },
  { text: "First paragraph is short.", part: 0 },
  { text: "Second paragraph has two sentences. It is a bit longer than the first one.", part: 0 },
  { text: "Recap heading.", part: 1 },
  { text: "Recap text.", part: 1 },
];

beforeEach(() => {
  calls.length = 0;
  pending.length = 0;
  stopDelay = 0;
});

describe("lecture player on the Android TTS adapter", () => {
  it("speaks every paragraph of every part in order and ends idle", async () => {
    const tts = createTts();
    const states: string[] = [];
    const player = loadPlayer(tts).createPlayer(PARAS, (s) => states.push(s));
    player.play();
    await flush();
    const spoken: string[] = [];
    for (let i = 0; i < 20 && pending.length; i++) spoken.push(await finishOne());
    expect(spoken.join(" ")).toBe(PARAS.map((p) => p.text).join(" "));
    expect(player.state).toBe("idle");
    expect(pending).toHaveLength(0);
    expect(states.at(-1)).toBe("idle");
  });

  it("pause stops the piece, resume says it again from its start, and playback goes on", async () => {
    const tts = createTts();
    const player = loadPlayer(tts).createPlayer(PARAS, () => undefined);
    player.play();
    await flush();
    await finishOne(); // heading
    expect(pending[0].text).toBe("First paragraph is short.");
    player.pause();
    await flush();
    expect(player.state).toBe("paused");
    expect(tts.paused).toBe(true);
    pending.shift()!.resolve(); // the stopped native call settles late: it must be ignored
    await flush();
    expect(player.state).toBe("paused");
    player.play();
    await flush();
    expect(player.state).toBe("playing");
    expect(calls.filter((c) => c === "speak:First paragraph is short.")).toHaveLength(2);
    expect(await finishOne()).toBe("First paragraph is short.");
    expect(pending.at(-1)!.text).toMatch(/^Second paragraph has two sentences\./);
  });

  it("next part / previous part jump while speaking; a slow stop() never cuts the new piece", async () => {
    stopDelay = 30;
    const tts = createTts();
    const player = loadPlayer(tts).createPlayer(PARAS, () => undefined);
    player.play();
    await flush();
    player.nextPart();
    await new Promise((r) => setTimeout(r, 60));
    const afterJump = calls.slice(calls.lastIndexOf("stop"));
    expect(afterJump[0]).toBe("stop");
    expect(afterJump).toContain("speak:Recap heading.");
    expect(player.index).toBe(3);
    pending.shift(); // the cancelled piece
    await finishOne(); // Recap heading
    expect(pending.at(-1)!.text).toBe("Recap text.");
    player.prevPart();
    await new Promise((r) => setTimeout(r, 60));
    expect(player.index).toBe(0);
    expect(calls.at(-1)).toBe("speak:Part one heading.");
  });

  it("a failing piece is skipped (not 'interrupted'), a cancelled one is not", async () => {
    const tts = createTts();
    const player = loadPlayer(tts).createPlayer(PARAS, () => undefined);
    player.play();
    await flush();
    pending.shift()!.reject(new Error("synthesis error"));
    await flush();
    expect(calls.at(-1)).toBe("speak:First paragraph is short.");
    player.stop();
    await flush();
    expect(player.state).toBe("idle");
    expect(tts.paused).toBe(false);
  });

  it("long paragraphs are cut into sentence-sized pieces and spoken as one stream", async () => {
    const tts = createTts();
    const long = Array.from({ length: 12 }, (_, i) => `This is sentence number ${i + 1} of a long paragraph.`).join(" ");
    const player = loadPlayer(tts).createPlayer([{ text: long, part: 0 }, { text: "The end.", part: 1 }], () => undefined);
    player.play();
    await flush();
    const spoken: string[] = [];
    for (let i = 0; i < 30 && pending.length; i++) spoken.push(await finishOne());
    expect(spoken.length).toBeGreaterThan(2);
    expect(spoken.every((p) => p.length < 230)).toBe(true);
    expect(spoken.join(" ")).toBe(`${long} The end.`);
  });
});
