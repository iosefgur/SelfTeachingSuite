/**
 * Exact port of tools/progress.py `compute` / `due_list` / `level_for`.
 * Inputs are passed in (no filesystem); `today` (YYYY-MM-DD) and `updated` are parameters
 * so results are deterministic.
 */
import { addDays, cmpStr, cmpTuple, isoDate, pyRound, pySum, sliceCp } from "./py";

export const WINDOW = 10;
export const MAX_REPS = 5;
export const INTERVAL_DAYS: Record<string, number> = { struggling: 0, developing: 1, proficient: 3, mastered: 7 };
export const LEVEL_ORDER: Record<string, number> = { struggling: 0, developing: 1, proficient: 2, mastered: 3, "not-started": 4 };

export type Level = "not-started" | "struggling" | "developing" | "proficient" | "mastered";

/** plan/subtopics.json entry (only id/title/weight are used). */
export interface SubtopicMeta {
  id: string;
  title?: string;
  weight?: number;
  [k: string]: unknown;
}

/** One answers.jsonl record (scored). */
export interface AnswerRecord {
  ts: string;
  subtopic: string;
  score: number;
  difficulty?: number;
  question_id?: string;
  session?: number;
  lesson?: string;
  type?: string;
  answer?: string;
  feedback?: string;
  source?: string;
  answer_id?: number | string;
  [k: string]: unknown;
}

export interface SubtopicStats {
  title: string;
  weight: number;
  attempts: number;
  correct: number;
  overall_accuracy: number | null;
  recent_accuracy: number | null;
  level: Level;
  repetitions_required: number | null;
  last_attempt: string | null;
  next_review: string | null;
  due: boolean;
}

export interface Progress {
  updated: string;
  lessons_completed: string[];
  summary: { answers: number; mastery_pct: number; coverage_pct: number; overall_accuracy: number | null };
  subtopics: Record<string, SubtopicStats>;
}

export function levelFor(recent: number, attempts: number): Level {
  if (attempts === 0) return "not-started";
  if (recent < 0.5) return "struggling";
  if (recent < 0.7) return "developing";
  if (recent >= 0.85 && attempts >= 5) return "mastered";
  return "proficient";
}

const difficultyOf = (a: AnswerRecord): number => ("difficulty" in a && a.difficulty !== undefined ? (a.difficulty as number) : 2);

/**
 * progress.py apply_regrades: the log is append-only, so a changed grade is a later record with
 * `regrade: true` and the same (answer_id, question_id, ts); it replaces the original in place.
 */
export function applyRegrades(records: AnswerRecord[]): AnswerRecord[] {
  const out: AnswerRecord[] = [];
  const pos = new Map<string, number>();
  for (const r of records) {
    const key = JSON.stringify([r.answer_id ?? null, r.question_id ?? null, r.ts ?? null]);
    const at = r.regrade ? pos.get(key) : undefined;
    if (at !== undefined) {
      out[at] = r;
      continue;
    }
    if (r.answer_id !== undefined && r.answer_id !== null) pos.set(key, out.length);
    out.push(r);
  }
  return out;
}

export interface ComputeInput {
  subtopics: SubtopicMeta[];
  answers: AnswerRecord[];
  /** `lessons_completed` of the previous progress.json */
  lessonsCompleted?: string[];
  today: string;
  /** value for the `updated` field (Python: datetime.now().isoformat(timespec="seconds")) */
  updated?: string;
}

export function compute(input: ComputeInput): Progress {
  const { subtopics } = input;
  const answers = applyRegrades(input.answers);
  const today = isoDate(input.today);
  const meta = new Map<string, SubtopicMeta>();
  for (const s of subtopics) meta.set(s.id, s);
  const bySt = new Map<string, AnswerRecord[]>();
  for (const a of answers) {
    if (a.score === null || a.score === undefined) {
      // Python would raise TypeError here; answers.jsonl only ever holds scored answers.
      throw new TypeError(`answer without score in progress input (${a.question_id ?? "?"})`);
    }
    let l = bySt.get(a.subtopic);
    if (!l) bySt.set(a.subtopic, (l = []));
    l.push(a);
  }
  const extra = [...bySt.keys()].filter((k) => !meta.has(k)).sort(cmpStr);
  const ids = [...subtopics.map((s) => s.id), ...extra];

  const stats: Record<string, SubtopicStats> = {};
  const order: string[] = [];
  for (const sid of ids) {
    const hist = [...(bySt.get(sid) ?? [])].sort((x, y) => cmpStr(x.ts, y.ts));   // stable, like sorted()
    const attempts = hist.length;
    const win = hist.slice(Math.max(0, hist.length - WINDOW));
    const wsum = pySum(win.map(difficultyOf));
    const wscore = pySum(win.map((a) => difficultyOf(a) * a.score));
    const recent = (wscore + 1) / (wsum + 2);
    const level = levelFor(recent, attempts);
    let reps: number | null;
    if (level === "mastered") reps = 0;
    else if (level === "not-started") reps = null;
    else reps = Math.max(1, Math.ceil(MAX_REPS * (1 - recent)));
    const last = hist.length ? sliceCp(hist[hist.length - 1].ts, 10) : null;
    let nextReview: string | null = null;
    if (last && level in INTERVAL_DAYS) nextReview = addDays(last, INTERVAL_DAYS[level]);
    const m = meta.get(sid);
    const correct = pySum(hist.map((a) => a.score));
    if (!(sid in stats)) order.push(sid);
    stats[sid] = {
      title: m && "title" in m ? (m.title as string) : "(not in subtopics.json)",
      weight: m && "weight" in m ? (m.weight as number) : 1,
      attempts,
      correct,
      overall_accuracy: attempts ? pyRound(correct / attempts, 3) : null,
      recent_accuracy: attempts ? pyRound(recent, 3) : null,
      level,
      repetitions_required: reps,
      last_attempt: last,
      next_review: nextReview,
      due: Boolean(nextReview && isoDate(nextReview) <= today),
    };
  }

  const values = order.map((k) => stats[k]);
  const totalW = pySum(values.map((s) => s.weight)) || 1;
  const allScore = pySum(answers.map((a) => a.score));
  return {
    updated: input.updated ?? "",
    lessons_completed: [...(input.lessonsCompleted ?? [])],
    summary: {
      answers: answers.length,
      mastery_pct: pyRound((100 * pySum(values.filter((s) => s.level === "mastered").map((s) => s.weight))) / totalW, 1),
      coverage_pct: pyRound((100 * values.filter((s) => s.attempts).length) / (values.length || 1), 1),
      overall_accuracy: answers.length ? pyRound(allScore / answers.length, 3) : null,
    },
    subtopics: stats,
  };
}

/** progress.py due_list: due subtopics by level, then weight desc, then recent accuracy asc. */
export function dueList(progress: Progress): [string, SubtopicStats][] {
  const items = Object.entries(progress.subtopics).filter(([, v]) => v.due);
  const key = (v: SubtopicStats) => [LEVEL_ORDER[v.level], -v.weight, v.recent_accuracy || 0];
  return items.sort((a, b) => cmpTuple(key(a[1]), key(b[1])));
}

/** progress.py mark_lesson_done: recompute, then append the lesson if new. */
export function withLessonDone(progress: Progress, lesson: string): Progress {
  const out = { ...progress, lessons_completed: [...progress.lessons_completed] };
  if (!out.lessons_completed.includes(lesson)) out.lessons_completed.push(lesson);
  return out;
}
