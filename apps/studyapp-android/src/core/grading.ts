/**
 * Port of apps/studyapp/grading.py plus the auto-grading branch of
 * progress_bridge.grade_answer (empty response → 0, hint cap, feedback text).
 */
import { PY_WORD_CLASS, PY_WS_CLASS, capitalize, rstripChars, splitWs, strip } from "./py";

/** The question columns grading needs (same names/JSON-text encoding as the SQLite rows). */
export interface GradableQuestion {
  type: string;
  answer_key: string;
  /** JSON text: ["…"] */
  accept?: string | null;
  /** JSON text: [{key, text}] */
  options?: string | null;
}

/** importer.LETTER_RE = ^\s*\(?([A-Ha-h])\b  (Python \b / \s semantics on str) */
const LETTER_RE = new RegExp(`^[${PY_WS_CLASS}]*\\(?([A-Ha-h])(?![${PY_WORD_CLASS}])`, "u");

export function normalize(s: string | null | undefined): string {
  const t = splitWs(strip((s || "").toLowerCase())).join(" ");
  return rstripChars(t, ".!;,");
}

export function keyLetter(answerKey: string | null | undefined): string | null {
  const m = LETTER_RE.exec(answerKey || "");
  return m ? m[1].toUpperCase() : null;
}

const TF: Record<string, string> = { true: "true", t: "true", yes: "true", false: "false", f: "false", no: "false" };

export function tfValue(s: string | null | undefined): string | null {
  const w = s && strip(s) ? normalize(s).split(" ")[0] : "";
  return Object.prototype.hasOwnProperty.call(TF, w) ? TF[w] : null;
}

/** 1 / 0 for auto-gradable answers, null when the teacher must grade. */
export function autoGrade(q: GradableQuestion, response: string | null | undefined): number | null {
  const qtype = q.type;
  if (qtype === "mcq") {
    const m = LETTER_RE.exec(response || "");
    return m && m[1].toUpperCase() === keyLetter(q.answer_key) ? 1.0 : 0.0;
  }
  if (qtype === "true-false") {
    const v = tfValue(response);
    return v !== null && v === tfValue(q.answer_key) ? 1.0 : 0.0;
  }
  if (qtype === "short") {
    const accept = new Set((JSON.parse(q.accept || "[]") as string[]).map(normalize));
    if (accept.size && accept.has(normalize(response))) return 1.0;
    return null;
  }
  return null;
}

export function applyHintCap(score: number | null, hintUsed: boolean): number | null {
  return score !== null && hintUsed ? Math.min(score, 0.5) : score;
}

export function autoFeedback(q: GradableQuestion, score: number): string {
  if (score >= 1) return "Correct.";
  if (score > 0) return "Correct, but a hint was used (max 0.5).";
  if (q.type === "mcq") {
    const letter = keyLetter(q.answer_key);
    const opts = JSON.parse(q.options as string) as { key: string; text: string }[];
    const opt = opts.find((o) => o.key === letter)?.text ?? "";
    return strip(`Not quite — the correct answer is ${letter ?? "None"}) ${opt}`);
  }
  if (q.type === "true-false") {
    const v = tfValue(q.answer_key);
    if (v === null) throw new TypeError("'NoneType' object has no attribute 'capitalize'");   // as Python
    return `Not quite — the statement is ${capitalize(v)}.`;
  }
  return "Not quite.";
}

export interface AutoGradeResult {
  /** null = pending (teacher grades it) */
  score: number | null;
  /** null while pending (Python leaves the column NULL) */
  feedback: string | null;
}

/** progress_bridge.grade_answer(grader="auto") without the DB: what the answer row ends up with. */
export function gradeResponse(q: GradableQuestion, response: string, hintUsed: boolean, feedback: string | null = null): AutoGradeResult {
  const empty = !strip(response);
  let score = empty ? 0.0 : autoGrade(q, response);
  if (score === null) return { score: null, feedback: null };
  score = applyHintCap(score, hintUsed) as number;
  const fb = feedback || (empty ? "No answer given." : autoFeedback(q, score));
  return { score, feedback: fb || "" };
}

export const VALID_SCORES = [0.0, 0.5, 1.0];
