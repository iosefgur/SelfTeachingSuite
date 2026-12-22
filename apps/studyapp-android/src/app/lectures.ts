/**
 * Port of the pure text functions of apps/studyapp/lectures.py used by the Restudy screen:
 * restudy_md (lesson without check questions), spoken_text (what a voice says for a markdown
 * paragraph) and lesson_prose_parts (fallback lecture built from a lesson without a script).
 * Lecture scripts themselves are parsed on the PC; their parts arrive in the course package.
 *
 * Python `re` on str uses Unicode `\s` / `\w`; the classes below spell them out so the results
 * match byte for byte (tests/restudy.test.ts compares them with goldens made by lectures.py).
 */
import { PY_WS_CLASS, PY_WORD_CLASS, strip } from "../core/py";
import { mdToHtml } from "./markdown";

const S = `[${PY_WS_CLASS}]`; // \s
const NS = `[^${PY_WS_CLASS}]`; // \S
const W = `${PY_WORD_CLASS}`; // \w body

const FENCE_RE = new RegExp(`^${S}*(\`\`\`|~~~)`);
const HEADING_RE = new RegExp(`^(#{1,6})${S}+(.*?)${S}*#*${S}*$`);
const CITE_RE = new RegExp(`\\[${S}*S\\d{3}[^\\]]*\\]`, "g");
const DROP_SECTIONS = ["check question", "questions", "quiz"];
const LIST_MARK = `^${S}*(?:[-*+]|\\d+[.)])${S}+`;

export type LecturePart = { heading: string; paragraphs: { html: string; text: string }[] };

/** Python str.splitlines() */
export function splitlines(s: string): string[] {
  if (!s) return [];
  const lines = s.split(/\r\n|[\n\r\u000b\u000c\u001c-\u001e\u0085\u2028\u2029]/u);
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
}

const lstrip = (s: string) => s.replace(new RegExp(`^${S}+`, "u"), "");

/** What a voice says for one markdown paragraph: no [S###], no markdown, no tags. */
export function spokenText(md: string): string {
  let t = md.replace(/<[^>]+>/g, "");
  t = t.replace(CITE_RE, "");
  t = t.replace(/```[\s\S]*?```/g, " ");
  t = t.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  t = t.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  t = t.replace(/`+([^`]*)`+/g, "$1");
  t = t.replace(/(\*\*|__)(.+?)\1/g, "$2");
  t = t.replace(new RegExp(`(?<![${W}*])[*_](${NS}.*?${NS}|${NS})[*_](?![${W}*])`, "gu"), "$1");
  t = t.replace(new RegExp(`^${S}{0,3}#{1,6}${S}+`, "gmu"), "");
  t = t.replace(new RegExp(`^${S}*(?:[-*+]|\\d+[.)])${S}+`, "gmu"), "");
  t = t.replace(new RegExp(`^${S}*>${S}?`, "gmu"), "");
  t = t.replace(/[▶►✓✗🔊🎧•]/gu, " ");
  t = strip(t.replace(new RegExp(`${S}+`, "gu"), " "));
  return t.replace(new RegExp(`${S}+([.,;:!?])`, "gu"), "$1");
}

/** The lesson as theory + examples: drops the check-question section and every '▶ Check…' line. */
export function restudyMd(bodyMd: string): string {
  const out: string[] = [];
  let fence = false;
  let dropping = false;
  for (const line of splitlines(bodyMd)) {
    if (FENCE_RE.test(line)) fence = !fence;
    if (!fence) {
      const m = line.match(new RegExp(`^##${S}+(.*)$`, "u"));
      if (m) {
        const head = strip(m[1]).toLowerCase();
        dropping = DROP_SECTIONS.some((d) => head.startsWith(d));
      }
      const l = lstrip(line);
      if (l.startsWith("▶") || l.startsWith("►")) continue;
    }
    if (!dropping) out.push(line);
  }
  return strip(out.join("\n").replace(/\n{3,}/g, "\n\n")) + "\n";
}

export function restudyHtml(bodyMd: string): string {
  return mdToHtml(restudyMd(bodyMd));
}

/** Fallback lecture: the lesson's prose as parts; code and tables are skipped. */
export function lessonProseParts(bodyMd: string): LecturePart[] {
  const parts: LecturePart[] = [];
  let heading = "";
  let paragraphs: LecturePart["paragraphs"] = [];
  let buf: string[] = [];
  let fence = false;

  const flush = () => {
    if (buf.length) {
      const md = buf.map(strip).join(" ");
      const text = spokenText(md);
      if (Array.from(text).length > 1) paragraphs.push({ html: mdToHtml(md), text });
    }
    buf = [];
  };
  const closePart = () => {
    flush();
    if (paragraphs.length) parts.push({ heading, paragraphs: [...paragraphs] });
    paragraphs = [];
  };

  for (const line of splitlines(restudyMd(bodyMd))) {
    if (FENCE_RE.test(line)) {
      flush();
      fence = !fence;
      continue;
    }
    if (fence) continue;
    const h = line.match(HEADING_RE);
    if (h) {
      if (h[1].length <= 3) {
        closePart();
        heading = spokenText(h[2]);
      } else flush();
      continue;
    }
    if (!strip(line) || lstrip(line).startsWith("|")) {
      flush();
      continue;
    }
    if (new RegExp(LIST_MARK, "u").test(line)) flush();
    buf.push(line.replace(new RegExp(LIST_MARK, "u"), ""));
  }
  closePart();
  return parts;
}
