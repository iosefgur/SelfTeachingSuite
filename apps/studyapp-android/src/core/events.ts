/**
 * Drive sync protocol v1 — TypeScript side of apps/studyapp/events.py (android-app skill §4).
 *
 * Envelope: {"v":1, "id", "ts", "device", "seq", "type", "course", "student", "session", "data"}.
 * Merge rule: union all files, dedupe by `id` (first copy wins), order by (ts, device, seq);
 * the latest `grade` (by that order) overrides `score` and `feedback` of the answer it references.
 * Readers skip invalid lines and tolerate an unterminated (truncated) last line.
 * Changing the schema means bumping V here AND in apps/studyapp/events.py.
 */
import { applyHintCap } from "./grading";
import type { AnswerRecord } from "./progress";
import { cmpStr, sliceCp, strip } from "./py";

export const V = 1;
export const TEACHER_DEVICE = "teacher";
/** The PC's own study history (feedback zip member students/<s>/<course>/events-desktop.jsonl). Reserved for the PC. */
export const DESKTOP_DEVICE = "desktop";

export const STUDENT_TYPES: Record<string, string[]> = {
  session_start: ["number", "plan_day"],
  session_finish: ["summary"],
  answer: ["subtopic", "question_id", "type", "difficulty", "score", "answer"],
  hint: ["question_id"],
  lesson_done: ["lesson"],
  exam_submit: ["exam_id", "answers", "score"],
  run: ["question_id", "status", "matches_expected"],
  // self-teaching mode: the student graded an open answer of their own (this device's answer event)
  self_grade: ["answer_event_id", "score", "feedback"],
};
export const TEACHER_TYPES: Record<string, string[]> = {
  grade: ["answer_event_id", "score", "feedback"],
  note: ["body_md"],
};
export const TYPES: Record<string, string[]> = { ...STUDENT_TYPES, ...TEACHER_TYPES };
export const ENVELOPE = ["v", "id", "ts", "device", "seq", "type", "course", "student", "session", "data"] as const;

export type EventType = keyof typeof STUDENT_TYPES | keyof typeof TEACHER_TYPES;

export interface StudyEvent {
  v: number;
  id: string;
  ts: string;
  device: string;
  seq: number;
  type: string;
  course: string;
  student: string;
  session: string | null;
  data: Record<string, any>;
  /** local annotation set by applyGrades (id of the grade event); never written to Drive */
  _grade?: string;
}

export class EventError extends Error {}

/** UTC timestamp "2026-11-23T18:04:05Z" */
export function utcNow(d: Date = new Date()): string {
  return d.toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function newId(): string {
  return globalThis.crypto.randomUUID();
}

export function makeEvent(
  type: string,
  o: { course: string; student: string; device: string; seq: number; data: Record<string, unknown>; session?: string | null; ts?: string; id?: string },
): StudyEvent {
  const ev: StudyEvent = {
    v: V,
    id: o.id || newId(),
    ts: o.ts || utcNow(),
    device: o.device,
    seq: o.seq,
    type,
    course: o.course,
    student: o.student,
    session: o.session ?? null,
    data: { ...o.data },
  };
  validate(ev);
  return ev;
}

// datetime.fromisoformat(ts.replace("Z", "+00:00")) — the forms Python 3.11+ accepts that matter here
const ISO_RE = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}(?::?\d{2}(?::?\d{2}(?:[.,]\d{1,6})?)?)?(?:[+-]\d{2}(?::?\d{2}(?::?\d{2}(?:\.\d{1,6})?)?)?)?)?$/;

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isNonEmptyStr = (x: unknown) => typeof x === "string" && x.length > 0;

/** Problems with one event (empty list = valid v1 event). Same messages as events.errors(). */
export function eventErrors(ev: unknown): string[] {
  if (!isObj(ev)) return ["not a JSON object"];
  let out = ENVELOPE.filter((k) => !(k in ev)).map((k) => `missing '${k}'`);
  if (out.length) return out;
  if (ev.v !== V) return [`unsupported schema version v=${JSON.stringify(ev.v)}`];
  for (const k of ["id", "ts", "device", "type", "course", "student"]) {
    if (!isNonEmptyStr(ev[k])) out.push(`'${k}' must be a non-empty string`);
  }
  if (typeof ev.seq !== "number" || !Number.isInteger(ev.seq) || ev.seq < 0) out.push("'seq' must be a non-negative integer");
  if (ev.session !== null && typeof ev.session !== "string") out.push("'session' must be a string or null");
  if (typeof ev.ts === "string" && !ISO_RE.test(ev.ts.replace("Z", "+00:00"))) out.push("'ts' is not an ISO-8601 timestamp");
  const data = ev.data;
  if (!isObj(data)) return [...out, "'data' must be an object"];
  const type = ev.type as string;
  if (!Object.prototype.hasOwnProperty.call(TYPES, type)) return [...out, `unknown type '${type}'`];
  out = [...out, ...TYPES[type].filter((k) => !(k in data)).map((k) => `data.${k} missing`)];
  if ((type === "answer" || type === "grade" || type === "self_grade" || type === "exam_submit") && "score" in data) {
    const s = data.score;
    if (s !== null && (typeof s !== "number" || !(s >= 0 && s <= 1))) out.push("data.score must be null or a number 0..1");
  }
  if ((type === "grade" || type === "self_grade") && (data.score === null || data.score === undefined)) out.push(`data.score of a ${type} cannot be null`);
  if (type === "answer" && "difficulty" in data && ![1, 2, 3].includes(data.difficulty as number)) out.push("data.difficulty must be 1, 2 or 3");
  if (type === "exam_submit" && !Array.isArray(data.answers ?? [])) out.push("data.answers must be a list of question ids");
  return out;
}

export function validate(ev: unknown): void {
  const e = eventErrors(ev);
  if (e.length) throw new EventError(e.join("; "));
}

/** order by (ts, device, seq) */
export function cmpEvents(a: StudyEvent, b: StudyEvent): number {
  return cmpStr(a.ts, b.ts) || cmpStr(a.device, b.device) || a.seq - b.seq;
}

// ---------------------------------------------------------------- reading

export interface ReadResult {
  events: StudyEvent[];
  /** "file:line: reason" */
  invalid: string[];
  /** unfinished last lines (file still uploading) */
  truncated: number;
}

export const emptyRead = (): ReadResult => ({ events: [], invalid: [], truncated: 0 });

/** events.read_jsonl over already-loaded text (or bytes, decoded with replacement like Python). */
export function readJsonl(content: string | Uint8Array, name = "events.jsonl", into?: ReadResult): ReadResult {
  const res = into ?? emptyRead();
  const text = typeof content === "string" ? content : new TextDecoder("utf-8", { fatal: false }).decode(content);
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    const n = i + 1;
    if (!strip(line)) return;
    const lastUnterminated = n === lines.length;
    let ev: unknown;
    try {
      ev = JSON.parse(line);
    } catch {
      if (lastUnterminated) res.truncated += 1;
      else res.invalid.push(`${name}:${n}: not valid JSON`);
      return;
    }
    const e = eventErrors(ev);
    if (e.length) res.invalid.push(`${name}:${n}: ${e.join("; ")}`);
    else res.events.push(ev as StudyEvent);
  });
  return res;
}

/** One line per event, envelope keys in protocol order, trailing newline. */
export function toJsonl(events: StudyEvent[]): string {
  return events.map((e) => JSON.stringify(Object.fromEntries(ENVELOPE.map((k) => [k, e[k]]))) + "\n").join("");
}

/** Dedupe by id (first copy wins) and order by (ts, device, seq). */
export function merge(events: Iterable<StudyEvent>): { events: StudyEvent[]; duplicates: number } {
  const seen = new Map<string, StudyEvent>();
  let duplicates = 0;
  for (const ev of events) {
    if (seen.has(ev.id)) duplicates++;
    else seen.set(ev.id, ev);
  }
  return { events: [...seen.values()].sort(cmpEvents), duplicates };
}

/** Answer events with teacher grades applied (latest grade per answer wins; hint used → max 0.5). */
export function applyGrades(events: StudyEvent[], grades: Iterable<StudyEvent>): StudyEvent[] {
  const latest = new Map<string, StudyEvent>();
  for (const g of [...grades].sort(cmpEvents)) if (g.type === "grade") latest.set(g.data.answer_event_id, g);
  const hints = new Set<string>();
  const hintKey = (ev: StudyEvent) => JSON.stringify([ev.session ?? null, ev.data.question_id]);
  return events.map((ev) => {
    if (ev.type === "hint") hints.add(hintKey(ev));
    const g = ev.type === "answer" ? latest.get(ev.id) : undefined;
    const hinted = g !== undefined && (Boolean(ev.data.hint_used) || hints.has(hintKey(ev)));
    return g ? { ...ev, data: { ...ev.data, score: applyHintCap(g.data.score, hinted), feedback: g.data.feedback }, _grade: g.id } : ev;
  });
}

// ---------------------------------------------------------------- Drive layout (skill §3)

export const layout = {
  index: () => "courses/index.json",
  manifest: (course: string) => `courses/${course}/manifest.json`,
  package: (course: string) => `courses/${course}/study.db`,
  profile: (student: string) => `students/${student}/profile.json`,
  eventsDir: (student: string, course: string) => `students/${student}/${course}/`,
  eventsFile: (student: string, course: string, device: string) => `students/${student}/${course}/events-${device}.jsonl`,
  desktopEvents: (student: string, course: string) => `students/${student}/${course}/events-${DESKTOP_DEVICE}.jsonl`,
  grades: (course: string) => `teacher/${course}/grades.jsonl`,
  notes: (course: string) => `teacher/${course}/notes.jsonl`,
};

/** A device log (events-*.jsonl), not the PC's own events-desktop.jsonl. */
export const isEventsFile = (path: string): boolean => /\/events-[^/]+\.jsonl$/.test(path) && !path.endsWith(`/events-${DESKTOP_DEVICE}.jsonl`);

export interface StudentLog {
  student: string;
  /** merged, deduped, ordered, grades applied */
  events: StudyEvent[];
  files: number;
  duplicates: number;
  invalid: string[];
  truncated: number;
  /** valid events whose course/student do not match the folder (ignored) */
  foreign: number;
}

/** events.read_teacher: grades + notes, merged. */
export function readTeacher(files: { name: string; content: string | Uint8Array }[]): ReadResult {
  const res = emptyRead();
  for (const f of files) readJsonl(f.content, f.name, res);
  res.events = merge(res.events).events;
  return res;
}

/** events.read_student over the contents of students/<student>/<course>/events-*.jsonl (sorted by name). */
export function readStudent(
  student: string,
  course: string,
  files: { name: string; content: string | Uint8Array }[],
  grades: Iterable<StudyEvent> = [],
): StudentLog {
  const res = emptyRead();
  const sorted = [...files].filter((f) => !f.name.endsWith(`events-${DESKTOP_DEVICE}.jsonl`)).sort((a, b) => cmpStr(a.name, b.name));
  for (const f of sorted) readJsonl(f.content, f.name, res);
  const mine = res.events.filter(
    (e) => e.course === course && e.student === student && e.device !== DESKTOP_DEVICE && Object.prototype.hasOwnProperty.call(STUDENT_TYPES, e.type),
  );
  const m = merge(mine);
  return {
    student,
    events: applyGrades(m.events, grades),
    files: sorted.length,
    duplicates: m.duplicates,
    invalid: res.invalid,
    truncated: res.truncated,
    foreign: res.events.length - mine.length,
  };
}

// ---------------------------------------------------------------- derived inputs for progress

/** The content lookups answerRecords needs (a ContentStore satisfies it). */
export interface QuestionLookup {
  question(id: string): { subtopic_id: string; type: string; difficulty: number; lesson_id: string | null; exam_id: string | null } | null;
  exam(id: string): { lesson_id: string | null } | null;
}

/**
 * answers.jsonl-style records from merged (grade-applied) events, as the desktop
 * `sync-drive` mirrors them: scored answers only (pending score:null answers count once
 * graded), `ts` = event ts (UTC), `answer_id` = event id.
 * With `content`, type/difficulty/lesson come from the course content (as the desktop takes
 * them from its DB) and answers to unknown questions are skipped; without it, from the event data.
 */
export function answerRecords(
  events: StudyEvent[],
  content?: QuestionLookup,
  sessionNumbers: Map<string, number> = sessionNumbersOf(events),
): AnswerRecord[] {
  const out: AnswerRecord[] = [];
  for (const e of events) {
    if (e.type !== "answer" || e.data.score === null || e.data.score === undefined) continue;
    const d = e.data;
    let type = d.type;
    let difficulty = d.difficulty;
    let lesson = d.lesson || "";
    let subtopic = d.subtopic;
    if (content) {
      const q = content.question(d.question_id);
      if (!q) continue;
      type = q.type;
      difficulty = q.difficulty;
      lesson = q.lesson_id || (q.exam_id ? content.exam(q.exam_id)?.lesson_id : null) || "";
      subtopic = d.subtopic || q.subtopic_id;
    }
    out.push({
      ts: e.ts,
      session: (e.session && sessionNumbers.get(e.session)) || 0,
      lesson,
      subtopic,
      question_id: d.question_id,
      type,
      difficulty,
      score: d.score,
      answer: sliceCp(String(d.answer ?? ""), 500),
      feedback: sliceCp(d.feedback || "", 300),
      source: d.source || "android",
      answer_id: e.id,
    });
  }
  return out;
}

/**
 * session uuid → session number, as the desktop sync-drive assigns them: in merged order,
 * a number already taken (two devices started "session 1") or < 1 becomes max + 1.
 */
export function sessionNumbersOf(events: StudyEvent[], taken: Iterable<number> = []): Map<string, number> {
  const m = new Map<string, number>();
  const used = new Set(taken);
  for (const e of events) {
    if (e.type !== "session_start" || !e.session || m.has(e.session)) continue;
    let n = Number.isInteger(e.data.number) && typeof e.data.number !== "boolean" ? (e.data.number as number) : 0;
    if (used.has(n) || n < 1) n = Math.max(0, ...used) + 1;
    used.add(n);
    m.set(e.session, n);
  }
  return m;
}

export function lessonsCompleted(events: StudyEvent[]): string[] {
  const out: string[] = [];
  for (const e of events) if (e.type === "lesson_done" && !out.includes(e.data.lesson)) out.push(e.data.lesson);
  return out;
}

/** Answers still awaiting the teacher (score null after grades). */
export function pendingAnswers(events: StudyEvent[]): StudyEvent[] {
  return events.filter((e) => e.type === "answer" && (e.data.score === null || e.data.score === undefined));
}

// ---------------------------------------------------------------- the device's own log

/**
 * The local, authoritative event log of one device for one (student, course).
 * seq increases by 1 per event; `session` is the uuid of the running session (or null).
 */
export class DeviceLog {
  private evs: StudyEvent[] = [];
  session: string | null = null;

  constructor(
    readonly device: string,
    readonly student: string,
    readonly course: string,
    private readonly now: () => string = () => utcNow(),
    private readonly idgen: () => string = newId,
    existing: StudyEvent[] = [],
  ) {
    this.evs = [...existing];
  }

  get events(): StudyEvent[] {
    return [...this.evs];
  }

  get seq(): number {
    return this.evs.reduce((m, e) => Math.max(m, e.seq), 0);
  }

  append(type: string, data: Record<string, unknown>, session: string | null = this.session): StudyEvent {
    const ev = makeEvent(type, {
      course: this.course,
      student: this.student,
      device: this.device,
      seq: this.seq + 1,
      data,
      session,
      ts: this.now(),
      id: this.idgen(),
    });
    this.evs.push(ev);
    return ev;
  }

  startSession(number: number, planDay: number): StudyEvent {
    this.session = this.idgen();
    return this.append("session_start", { number, plan_day: planDay });
  }

  finishSession(summary: unknown): StudyEvent {
    const e = this.append("session_finish", { summary });
    this.session = null;
    return e;
  }

  toJsonl(): string {
    return toJsonl(this.evs);
  }
}

/** local answer id → id of the `answer` event it went out as, per device log */
const answerEventsOf = new WeakMap<DeviceLog, Map<number, string>>();

/**
 * Connect StudyEngine.onEvent to a DeviceLog: the engine's local session numbers become
 * session uuids; answer data drops the local-only keys (ts, session, answer_id); a `self_grade`
 * refers to its answer by that answer's event id (`resolve` finds answers sent before a restart).
 * Returns null for a self_grade whose answer event is unknown (nothing is logged).
 */
export function engineEventSink(
  log: DeviceLog,
  resolve?: (answerId: number) => string | null,
): (e: { type: string; session: number | null; data: Record<string, unknown> }) => StudyEvent | null {
  let sent = answerEventsOf.get(log);
  if (!sent) answerEventsOf.set(log, (sent = new Map()));
  return (e) => {
    if (e.type === "session_start") return log.startSession(e.data.number as number, e.data.plan_day as number);
    if (e.type === "session_finish") return log.finishSession(e.data.summary);
    if (e.type === "self_grade") {
      const id = e.data.answer_id as number;
      const ref = sent.get(id) ?? resolve?.(id) ?? null;
      return ref ? log.append("self_grade", { answer_event_id: ref, score: e.data.score, feedback: e.data.feedback ?? "" }) : null;
    }
    let data = e.data;
    if (e.type === "answer") {
      const { ts: _ts, session: _s, answer_id: id, ...rest } = data;
      data = rest;
      const ev = log.append(e.type, data);
      if (typeof id === "number") sent.set(id, ev.id);
      return ev;
    }
    return log.append(e.type, data);
  };
}
