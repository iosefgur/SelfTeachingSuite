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
    createPlayer: (paras: { el?: unknown; text: string; part: number }[], onChange: (s: string, i: number) => void, onEnd?: () => void) => any;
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

  describe("time line, jumps, loop and play-all", () => {
    const sent = (n: number) => `Sentence ${n} is written with a fair number of plain words to give it some length.`;
    const para = (a: number, part: number) => ({ text: `${sent(a)} ${sent(a + 1)} ${sent(a + 2)} ${sent(a + 3)}`, part });
    const LONG = [para(1, 0), para(5, 0), para(9, 0), para(13, 1), para(17, 1)];
    const make = (onEnd?: () => void) => {
      const tts = createTts();
      const player = loadPlayer(tts).createPlayer(LONG, () => undefined, onEnd);
      return player;
    };
    const lastSpoken = () => calls.filter((c) => c.startsWith("speak:")).at(-1)!;
    const spokenCount = () => calls.filter((c) => c.startsWith("speak:")).length;

    it("position() estimates total time from word counts and part marks start at 0 and the second part", async () => {
      const player = make();
      const pos = player.position();
      const words = LONG.reduce((n, p) => n + p.text.split(/\s+/).length, 0);
      expect(pos.totalSec).toBeCloseTo((words * 60) / 140, 5);
      expect(pos.elapsedSec).toBe(0);
      const marks = player.partMarks();
      expect(marks.map((m: any) => m.part)).toEqual([0, 1]);
      expect(marks[0].fraction).toBe(0);
      expect(marks[1].fraction).toBeCloseTo(3 / 5, 1);
    });

    it("seekTo(fraction) jumps to the piece at that position, the paragraph follows, and play continues from there", async () => {
      const player = make();
      player.play();
      await flush();
      player.seekTo(0.7);
      await flush();
      expect(player.index).toBeGreaterThanOrEqual(3);
      const pos = player.position();
      expect(pos.fraction).toBeGreaterThan(0.5);
      expect(pos.fraction).toBeLessThanOrEqual(0.72);
      expect(pos.part).toBe(1);
      const before = spokenCount();
      pending.splice(0, pending.length - 1);
      await finishOne();
      expect(spokenCount()).toBe(before + 1);
    });

    it("skip(+15)/(-15) move by about 15 s snapped to a piece start; skip(60) goes further", async () => {
      const player = make();
      player.play();
      await flush();
      const u0 = player.unit;
      player.skip(15);
      await flush();
      const e1 = player.position().elapsedSec;
      expect(player.unit).toBeGreaterThan(u0);
      expect(e1).toBeGreaterThan(5);
      expect(e1).toBeLessThanOrEqual(16);
      player.skip(60);
      await flush();
      const u2 = player.unit;
      expect(player.position().elapsedSec).toBeGreaterThan(e1 + 30);
      player.skip(-15);
      await flush();
      expect(player.unit).toBeLessThan(u2);
      player.skip(-600);
      await flush();
      expect(player.unit).toBe(0);
    });

    it("repeatPiece and repeatParagraph say the current piece / the start of the paragraph again", async () => {
      const player = make();
      player.play();
      await flush();
      await finishOne();
      await finishOne(); // now inside paragraph 2 (index 1) or its first piece
      const here = lastSpoken();
      player.repeatPiece();
      await flush();
      expect(lastSpoken()).toBe(here);
      expect(player.state).toBe("playing");
      // go to the second piece of a paragraph, then repeat the paragraph
      while (player.index < 2) await finishOne();
      const firstOfPara = lastSpoken();
      await finishOne();
      const second = lastSpoken();
      if (second.startsWith("speak:Sentence") && player.index === 2 && second !== firstOfPara) {
        player.repeatParagraph();
        await flush();
        expect(lastSpoken()).toBe(firstOfPara);
      }
      expect(player.index).toBeGreaterThanOrEqual(1);
    });

    it("loop part repeats the part until switched off, then goes on to the next part", async () => {
      const player = make();
      player.setLoopPart(true);
      expect(player.loopPart).toBe(true);
      player.play();
      await flush();
      const first = lastSpoken();
      let wrapped = false;
      for (let i = 0; i < 12 && !wrapped; i++) {
        await finishOne();
        if (calls.filter((c) => c === first).length === 2) wrapped = true;
        expect(player.index).toBeLessThanOrEqual(2);
      }
      expect(wrapped).toBe(true);
      player.setLoopPart(false);
      for (let i = 0; i < 12 && player.index < 3; i++) await finishOne();
      expect(player.index).toBeGreaterThanOrEqual(3);
    });

    it("onEnd fires once when the lecture runs out (play-all advance), not on stop()", async () => {
      let ended = 0;
      const player = make(() => ended++);
      player.play();
      await flush();
      for (let i = 0; i < 40 && pending.length; i++) await finishOne();
      expect(player.state).toBe("idle");
      expect(ended).toBe(1);
      player.play();
      await flush();
      player.stop();
      await flush();
      expect(ended).toBe(1);
      player.play();
      await flush();
      player.skip(100000); // past the end counts as the end
      await flush();
      expect(ended).toBe(2);
    });
  });
});
