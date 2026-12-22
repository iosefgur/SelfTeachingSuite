/**
 * Port of apps/studyapp/sessions.py (session builder + item flow + exams + finish) and the
 * DB half of apps/studyapp/progress_bridge.py (save/grade/mirror answers), over the abstract
 * ContentStore / StateStore. HTML rendering (md_to_html) and code running are left to the
 * app layer (LocalApi): results carry ids and raw fields instead of *_html.
 *
 * Python SQL semantics mirrored here:
 *  - rows without ORDER BY come back in rowid (insertion) order; ORDER BY ties keep that order
 *  - LIKE is ASCII case-insensitive with % and _ wildcards
 *  - MAX/MIN over TEXT compare by code point (BINARY collation)
 */
import { applyHintCap, autoFeedback, autoGrade, VALID_SCORES } from "./grading";
import { compute, dueList, INTERVAL_DAYS, LEVEL_ORDER, type AnswerRecord, type Progress, type SubtopicStats } from "./progress";
import { addDays, cmpSqlText, cmpStr, cmpTuple, daysBetween, sliceCp, slugify, splitWs, strip } from "./py";
import type {
  AnswerRow,
  ContentStore,
  ExamAttemptRow,
  QuestionRow,
  SessionItemRow,
  SessionRow,
  StateStore,
  StudentRow,
} from "./store";

export const MAX_STRUGGLING_FOR_NEW = 4;
/** progress_bridge.GRADERS: auto (closed questions), teacher (`grade`), self (self-teaching mode) */
export const GRADERS = ["auto", "teacher", "self"] as const;
/** progress_bridge.SELF_FEEDBACK */
export const SELF_FEEDBACK: Record<string, string> = { "1": "Self-graded: got it.", "0.5": "Self-graded: partly.", "0": "Self-graded: missed." };
export const REUSE_AFTER_SESSIONS = 3;

// ---------------------------------------------------------------- repetition settings (sessions.py, student control)
export const REPETITION_MODES = ["normal", "light", "off"] as const;
export type RepetitionMode = (typeof REPETITION_MODES)[number];
export interface RepetitionSettings {
  repetition_mode: RepetitionMode;
  session_repetition_cap: number;
  block_new_when_struggling: boolean;
}
export const DEFAULT_SETTINGS: RepetitionSettings = { repetition_mode: "normal", session_repetition_cap: 8, block_new_when_struggling: false };
export const LIGHT_MAX_QUESTIONS = 2;
export const MAX_SNOOZE_DAYS = 30;

/** Python truthiness of a JSON value */
function pyBool(v: unknown): boolean {
  if (Array.isArray(v)) return v.length > 0;
  if (v && typeof v === "object") return Object.keys(v).length > 0;
  return Boolean(v);
}

/** sessions.repetition_settings: the student's profile with defaults for anything missing or invalid. */
export function repetitionSettings(student: StudentRow | null): RepetitionSettings {
  let prof: Record<string, unknown> = {};
  if (student) {
    try {
      const p = JSON.parse(student.profile || "{}");
      if (p && typeof p === "object" && !Array.isArray(p)) prof = p;
    } catch {
      /* defaults */
    }
  }
  const mode = prof.repetition_mode;
  const cap = prof.session_repetition_cap;
  return {
    repetition_mode: (REPETITION_MODES as readonly unknown[]).includes(mode) ? (mode as RepetitionMode) : DEFAULT_SETTINGS.repetition_mode,
    session_repetition_cap: typeof cap === "number" && Number.isInteger(cap) && cap >= 0 ? cap : DEFAULT_SETTINGS.session_repetition_cap,
    // Python bool(): only truthy values count
    block_new_when_struggling: pyBool(prof.block_new_when_struggling),
  };
}

/** Light mode: review intervals doubled; a struggling subtopic every 2nd day instead of every session. */
export function lightIntervalDays(level: string): number {
  return level === "struggling" ? 2 : 2 * INTERVAL_DAYS[level];
}

/** Subtopics to repeat, worst first (same order as progress.dueList): off → none, normal → dueList, light → doubled intervals. */
export function dueForMode(prog: Progress, mode: string, today: string): [string, SubtopicStats][] {
  if (mode === "off") return [];
  if (mode !== "light") return dueList(prog);
  const items = Object.entries(prog.subtopics).filter(([, v]) => {
    if (!v.last_attempt || !(v.level in INTERVAL_DAYS)) return false;
    return addDays(v.last_attempt, lightIntervalDays(v.level)) <= today;
  });
  const key = (v: SubtopicStats) => [LEVEL_ORDER[v.level], -v.weight, v.recent_accuracy || 0];
  return items.sort((a, b) => cmpTuple(key(a[1]), key(b[1])));
}

/** How many repetition questions one subtopic gets, given mode and what is left of the session cap (null = no cap). */
export function questionsFor(required: number | null | undefined, mode: string, budget: number | null): number {
  let n = Math.max(1, required || 1);
  if (mode === "light") n = Math.min(n, LIGHT_MAX_QUESTIONS);
  return budget === null ? n : Math.max(0, Math.min(n, budget));
}

export interface Clock {
  /** local time, ISO seconds: "2026-11-23T10:00:00" (Python db.now()) */
  now(): string;
  /** "2026-11-23" (Python date.today()) */
  today(): string;
}

export const systemClock: Clock = {
  now() {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  },
  today() {
    return this.now().slice(0, 10);
  },
};

/** Things that happened, for the event log (events.ts wraps them in the v1 envelope). */
export interface EngineEvent {
  type: "session_start" | "session_finish" | "answer" | "hint" | "lesson_done" | "exam_submit" | "self_grade";
  student: string;
  /** local session number (the app maps it to its session uuid) */
  session: number | null;
  data: Record<string, unknown>;
}

export interface EngineOptions {
  maxStrugglingForNew?: number;
  reuseAfterSessions?: number;
  onEvent?: (e: EngineEvent) => void;
}

export type ItemTuple = [kind: SessionItemRow["kind"], ref: string, origin: string];

export class KeyError extends Error {}
export class ValueError extends Error {}

export interface AnswerResult {
  answer_id: number;
  status: "graded" | "pending";
  score: number | null;
  feedback: string | null;
  hint_used: boolean;
  reteach: boolean;
  run_result: null;
}

export interface ExamResults {
  attempt_id: number;
  exam: { id: string; title: string; kind: string };
  score: number | null;
  passed: boolean | null;
  pending: number;
  by_subtopic: Record<string, { questions: number; points: number; pending: number }>;
  items: { question_id: string; subtopic_id: string; response: string; score: number | null; status: string; feedback: string | null; run_result: null }[];
}

/** SQLite `value LIKE pattern` (ASCII case-insensitive, % and _ wildcards, no ESCAPE). */
export function sqlLike(value: string, pattern: string): boolean {
  let re = "";
  for (const ch of pattern) {
    if (ch === "%") re += "[\\s\\S]*";
    else if (ch === "_") re += "[\\s\\S]";
    else if (/[A-Za-z]/.test(ch)) re += `[${ch.toLowerCase()}${ch.toUpperCase()}]`;
    else re += ch.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  }
  return new RegExp(`^${re}$`, "u").test(value);
}

const stableSort = <T>(xs: T[], cmp: (a: T, b: T) => number): T[] => [...xs].sort(cmp);

export class StudyEngine {
  readonly maxStrugglingForNew: number;
  readonly reuseAfterSessions: number;

  constructor(
    readonly content: ContentStore,
    readonly state: StateStore,
    readonly clock: Clock = systemClock,
    private readonly opts: EngineOptions = {},
  ) {
    this.maxStrugglingForNew = opts.maxStrugglingForNew ?? MAX_STRUGGLING_FOR_NEW;
    this.reuseAfterSessions = opts.reuseAfterSessions ?? REUSE_AFTER_SESSIONS;
  }

  private emit(e: EngineEvent): void {
    this.opts.onEvent?.(e);
  }

  // ---------------------------------------------------------------- students / progress

  getStudent(slug: string): StudentRow | null {
    return this.state.students().find((s) => s.slug === slug) ?? null;
  }

  private studentById(id: number): StudentRow {
    const s = this.state.students().find((x) => x.id === id);
    if (!s) throw new KeyError(`student ${id} not found`);
    return s;
  }

  /** progress_bridge.ensure_student: start (create) or continue. */
  ensureStudent(name: string, profile: Record<string, unknown> = {}): [StudentRow, boolean] {
    name = splitWs(name).join(" ");
    if (!name) throw new ValueError("name is required");
    const slug = slugify(name);
    const row = this.getStudent(slug);
    if (row) return [row, false];
    const prof = Object.fromEntries(Object.entries(profile).filter(([, v]) => v !== null && v !== undefined && v !== ""));
    const s = this.state.insertStudent({
      name,
      slug,
      start_date: this.clock.today(),
      profile: JSON.stringify(prof),
      created_at: this.clock.now(),
    });
    return [s, true];
  }

  /** progress_bridge.progress = tools/progress.py cmd_update over the mirrored answers. */
  progress(slug: string): Progress {
    return compute({
      subtopics: this.content.planSubtopics(),
      answers: this.state.mirrorRecords(slug),
      lessonsCompleted: this.state.lessonsCompleted(slug),
      today: this.clock.today(),
      updated: this.clock.now(),
    });
  }

  markLessonDone(slug: string, lessonId: string): void {
    const l = this.state.lessonsCompleted(slug);
    if (!l.includes(lessonId)) {
      l.push(lessonId);
      this.state.setLessonsCompleted(slug, l);
    }
  }

  // ---------------------------------------------------------------- repetition control (settings, snooze)

  snoozedIds(studentId: number): Set<string> {
    const today = this.clock.today();
    return new Set(this.state.snoozes(studentId).filter((z) => z.until > today).map((z) => z.subtopic_id));
  }

  /** due list for the student's mode, without snoozed subtopics */
  effectiveDue(student: StudentRow, prog: Progress): [string, SubtopicStats][] {
    const due = dueForMode(prog, repetitionSettings(student).repetition_mode, this.clock.today());
    const snoozed = this.snoozedIds(student.id);
    return due.filter(([k]) => !snoozed.has(k));
  }

  snoozeList(studentId: number): { subtopic_id: string; title: string | null; until: string }[] {
    const today = this.clock.today();
    return this.state
      .snoozes(studentId)
      .filter((z) => z.until > today)
      .sort((a, b) => cmpSqlText(a.until, b.until) || cmpSqlText(a.subtopic_id, b.subtopic_id))
      .map((z) => ({ subtopic_id: z.subtopic_id, title: this.content.subtopic(z.subtopic_id)?.title ?? null, until: z.until }));
  }

  /** Do not serve this subtopic as a repetition for `days` days (1 = skip today); its unanswered repetition items leave the session. */
  snoozeSubtopic(student: StudentRow, subtopicId: string, days: number): { subtopic_id: string; until: string; skipped_items: number } {
    if (!this.content.subtopic(subtopicId)) throw new KeyError(`subtopic '${subtopicId}' not found`);
    if (!Number.isInteger(days) || days < 1 || days > MAX_SNOOZE_DAYS) throw new ValueError(`days must be 1..${MAX_SNOOZE_DAYS}`);
    const until = addDays(this.clock.today(), days);
    this.state.setSnooze({ student_id: student.id, subtopic_id: subtopicId, until, created_at: this.clock.now() });
    let skipped = 0;
    const sess = this.activeSession(student.id);
    if (sess) {
      const subOf = (qid: string) => this.content.question(qid)?.subtopic_id;
      for (const i of this.state.items(sess.id)) {
        if (i.status !== "todo" || i.origin !== "repetition") continue;
        if ((i.kind === "repetition_intro" && i.ref_id === subtopicId) || (i.kind === "question" && subOf(i.ref_id) === subtopicId)) {
          this.state.updateItem(i.id, { status: "skipped" });
          skipped++;
        }
      }
    }
    return { subtopic_id: subtopicId, until, skipped_items: skipped };
  }

  unsnoozeSubtopic(student: StudentRow, subtopicId: string): void {
    this.state.deleteSnooze(student.id, subtopicId);
  }

  // ---------------------------------------------------------------- helpers

  planDayFor(student: StudentRow): number {
    const m = this.content.meta();
    const period = m ? m.period_days : 7;
    const elapsed = daysBetween(this.clock.today(), student.start_date) + 1;
    return Math.max(1, Math.min(elapsed, period));
  }

  activeSession(studentId: number): SessionRow | null {
    const act = this.state.sessions(studentId).filter((s) => s.status === "active");
    return act.length ? act.reduce((a, b) => (b.id > a.id ? b : a)) : null;
  }

  submittedExams(studentId: number): Set<string> {
    return new Set(this.state.attempts(studentId).filter((a) => a.submitted_at !== null).map((a) => a.exam_id));
  }

  recentQuestionIds(studentId: number, sessionNumber: number): Set<string> {
    const numbers = new Map(this.state.sessions(studentId).map((s) => [s.id, s.number]));
    const floor = sessionNumber - 1 - this.reuseAfterSessions;
    const out = new Set<string>();
    for (const a of this.state.answers(studentId)) {
      if (a.session_id === null) continue;
      const n = numbers.get(a.session_id);
      if (n !== undefined && n > floor) out.add(a.question_id);
    }
    return out;
  }

  pickQuestions(studentId: number, subtopicId: string, n: number, level: string, exclude: Set<string>): string[] {
    const answers = this.state.answers(studentId);
    const rows = this.content
      .questions()
      .filter((q) => {
        if (q.subtopic_id !== subtopicId || q.retired !== 0) return false;
        if (q.exam_id === null) return true;
        const e = this.content.exam(q.exam_id);
        return e !== null && (e.kind === "quiz" || e.kind === "remedial");
      })
      .map((q) => {
        const mine = answers.filter((a) => a.question_id === q.id);
        let last: string | null = null;
        for (const a of mine) if (last === null || cmpSqlText(a.answered_at, last) > 0) last = a.answered_at;
        return { id: q.id, difficulty: q.difficulty, ord: q.ord, seen: mine.length, last_seen: last };
      });
    type R = (typeof rows)[number];
    const key =
      level === "struggling"
        ? (r: R) => [r.difficulty, r.seen, r.ord]
        : (r: R) => [r.difficulty === 1 ? 1 : 0, r.difficulty, r.seen, r.ord];
    const sorted = stableSort(rows, (a, b) => {
      const ka = key(a);
      const kb = key(b);
      for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
      return 0;
    });
    const fresh = sorted.filter((r) => !exclude.has(r.id)).map((r) => r.id);
    const picked = fresh.slice(0, n);
    if (picked.length < n) {
      const reuse = stableSort(
        sorted.filter((r) => !picked.includes(r.id)),
        (a, b) => cmpStr(a.last_seen || "", b.last_seen || ""),
      );
      picked.push(...reuse.map((r) => r.id).slice(0, n - picked.length));
    }
    return picked;
  }

  nextLesson(planDay: number, completed: Set<string>, ahead: boolean): string | null {
    for (const d of this.content.planDays()) {
      if (d.day > planDay && !ahead) break;
      for (const lid of JSON.parse(d.lessons) as string[]) {
        const l = this.content.lesson(lid);
        if (!completed.has(lid) && l !== null && !l.retired) return lid;
      }
    }
    return null;
  }

  /** First review/final exam scheduled up to today whose preceding lessons are all completed. */
  dueExam(planDay: number, completed: Set<string>, submitted: Set<string>, ahead: boolean): string | null {
    const required = new Set<string>();
    for (const d of this.content.planDays()) {
      if (d.day > planDay && !ahead) break;
      if (d.exam_id && !submitted.has(d.exam_id)) {
        const e = this.content.exam(d.exam_id);
        if (e && !e.retired && [...required].every((x) => completed.has(x))) return d.exam_id;
        return null;
      }
      for (const lid of JSON.parse(d.lessons) as string[]) required.add(lid);
    }
    return null;
  }

  lessonItems(lessonId: string, origin: string): ItemTuple[] {
    const l = this.content.lesson(lessonId);
    if (!l) throw new TypeError(`lesson ${lessonId} not found`);
    const items: ItemTuple[] = [];
    (JSON.parse(l.chunks) as { questions: string[] }[]).forEach((ch, idx) => {
      items.push(["lesson_chunk", `${lessonId}#${idx}`, origin]);
      for (const qid of ch.questions) {
        const q = this.content.question(qid);
        if (q && !q.retired) items.push(["question", qid, origin]);
      }
    });
    return items;
  }

  // ---------------------------------------------------------------- start / resume

  startOrResume(student: StudentRow, ahead = false): { session: SessionRow; resumed: boolean } {
    const s = this.activeSession(student.id);
    if (s) return { session: s, resumed: true };
    const prog = this.progress(student.slug);
    const number = Math.max(0, ...this.state.sessions(student.id).map((x) => x.number)) + 1;
    const day = this.planDayFor(student);
    const snapshot = Object.fromEntries(
      Object.entries(prog.subtopics).map(([k, v]) => [k, { level: v.level, recent: v.recent_accuracy }]),
    );
    const session = this.state.insertSession({
      student_id: student.id,
      number,
      plan_day: day,
      started_at: this.clock.now(),
      ended_at: null,
      status: "active",
      start_snapshot: JSON.stringify(snapshot),
    });
    const items = this.buildItems(student, number, day, prog, ahead);
    this.state.insertItems(
      items.map(([kind, ref_id, origin], i) => ({ session_id: session.id, seq: i + 1, kind, ref_id, status: "todo", origin })),
    );
    this.emit({ type: "session_start", student: student.slug, session: number, data: { number, plan_day: day } });
    return { session, resumed: false };
  }

  buildItems(student: StudentRow, number: number, planDay: number, prog: Progress, ahead: boolean): ItemTuple[] {
    const items: ItemTuple[] = [];
    for (const n of this.state.notes(student.id).filter((x) => x.seen_at === null).sort((a, b) => a.id - b.id)) {
      items.push(["tutor_note", String(n.id), "tutor"]);
    }
    const recent = this.recentQuestionIds(student.id, number);
    const used = new Set<string>();
    const cfg = repetitionSettings(student);
    const cap = cfg.session_repetition_cap;
    let budget: number | null = cap > 0 ? cap : null; // repetition questions still allowed in this session
    for (const [subId, v] of this.effectiveDue(student, prog)) {
      if (budget !== null && budget <= 0) break;
      const st = this.content.subtopic(subId);
      if (!st || st.retired) continue;
      const n = questionsFor(v.repetitions_required, cfg.repetition_mode, budget);
      const qs = this.pickQuestions(student.id, subId, n, v.level, new Set([...recent, ...used]));
      if (!qs.length) continue;
      qs.forEach((q) => used.add(q));
      if (budget !== null) budget -= qs.length;
      items.push(["repetition_intro", subId, "repetition"]);
      items.push(...qs.map((q): ItemTuple => ["question", q, "repetition"]));
    }

    const struggling = Object.values(prog.subtopics).filter((v) => v.level === "struggling").length;
    const completed = new Set(prog.lessons_completed ?? []);
    const submitted = this.submittedExams(student.id);
    if (struggling <= this.maxStrugglingForNew || !cfg.block_new_when_struggling) {
      const lid = this.nextLesson(planDay, completed, ahead);
      if (lid) {
        items.push(...this.lessonItems(lid, "plan").filter((it) => !(it[0] === "question" && used.has(it[1]))));
        const quiz = this.content.exams().find((e) => e.kind === "quiz" && e.lesson_id === lid && e.retired === 0);
        if (quiz && !submitted.has(quiz.id)) items.push(["exam", quiz.id, "plan"]);
      } else {
        const eid = this.dueExam(planDay, completed, submitted, ahead);
        if (eid) items.push(["exam", eid, "plan"]);
      }
    }
    return items;
  }

  // ---------------------------------------------------------------- item flow

  sessionProgress(sessionId: number): { total: number; done: number } {
    const items = this.state.items(sessionId);
    return { total: items.length, done: items.filter((i) => i.status !== "todo").length };
  }

  /** The next todo item (raw row) or null when the session has nothing left. */
  nextItem(sessionId: number): SessionItemRow | null {
    const todo = stableSort(
      this.state.items(sessionId).filter((i) => i.status === "todo"),
      (a, b) => a.seq - b.seq,
    );
    return todo[0] ?? null;
  }

  getItem(sessionId: number, itemId: number): SessionItemRow {
    const item = this.state.items(sessionId).find((i) => i.id === itemId);
    if (!item) throw new KeyError("item not found in this session");
    return item;
  }

  completeItem(sessionId: number, itemId: number): void {
    const item = this.getItem(sessionId, itemId);
    if (item.kind === "question" || item.kind === "exam") throw new ValueError("questions and exams are completed by answering / submitting");
    this.state.updateItem(itemId, { status: "done" });
    if (item.kind === "tutor_note") {
      const nid = Number(item.ref_id);
      const s = this.state.session(sessionId)!;
      const note = this.state.notes(s.student_id).find((n) => n.id === nid);
      if (note && note.seen_at === null) this.state.updateNote(nid, { seen_at: this.clock.now() });
    }
  }

  // ---------------------------------------------------------------- answering (progress_bridge)

  hintUsed(studentId: number, sessionId: number | null, qid: string): boolean {
    return this.state.hints(studentId).some((h) => (h.session_id ?? 0) === (sessionId ?? 0) && h.question_id === qid);
  }

  saveAnswer(studentId: number, sessionId: number | null, q: QuestionRow, response: string, examAttemptId: number | null = null): number {
    response = sliceCp(response || "", 5000);
    const used = this.hintUsed(studentId, sessionId, q.id) ? 1 : 0;
    if (examAttemptId !== null) {
      const row = this.state.answers(studentId).find((a) => a.exam_attempt_id === examAttemptId && a.question_id === q.id);
      if (row) {
        this.state.updateAnswer(row.id, { response, hint_used: used, answered_at: this.clock.now() });
        return row.id;
      }
    }
    return this.state.insertAnswer({
      student_id: studentId,
      session_id: sessionId,
      question_id: q.id,
      subtopic_id: q.subtopic_id,
      exam_attempt_id: examAttemptId,
      response,
      hint_used: used,
      score: null,
      grader: null,
      feedback: null,
      answered_at: this.clock.now(),
      graded_at: null,
      mirrored: 0,
      feedback_seen: 0,
      run_result: null,
    }).id;
  }

  /** Auto-grade (score undefined) or apply a teacher grade. Pending answers stay score = null. */
  gradeAnswer(answerId: number, score: number | null = null, feedback: string | null = null, grader = "auto", mirrorNow = true): AnswerRow {
    if (!(GRADERS as readonly string[]).includes(grader)) throw new ValueError(`grader must be one of ${GRADERS.join(", ")}`);
    const a = this.state.answer(answerId);
    if (!a) throw new KeyError(`answer ${answerId} not found`);
    const q = this.content.question(a.question_id)!;
    if (grader === "auto") {
      const empty = !strip(a.response);
      score = empty ? 0.0 : autoGrade(q, a.response);
      if (score === null) return a;
      score = applyHintCap(score, Boolean(a.hint_used));
      feedback = feedback || (empty ? "No answer given." : autoFeedback(q, score as number));
    } else {
      if (score === null || !VALID_SCORES.includes(score)) throw new ValueError("score must be 0, 0.5 or 1");
      score = applyHintCap(score, Boolean(a.hint_used));
    }
    this.state.updateAnswer(answerId, {
      mirrored: a.mirrored === 1 && (a.score !== score || (a.feedback || "") !== (feedback || "")) ? 2 : a.mirrored,
      score,
      feedback: feedback || "",
      grader,
      graded_at: this.clock.now(),
      feedback_seen: grader === "teacher" ? 0 : 1,
    });
    if (a.exam_attempt_id !== null && grader !== "auto") this.recomputeAttempt(a.exam_attempt_id, a.student_id);
    if (mirrorNow) this.mirror(this.studentById(a.student_id).slug);
    return this.state.answer(answerId)!;
  }

  /**
   * progress_bridge.self_grade (self-teaching mode; the caller checks the mode and that the answer was
   * made on this device): Got it 1 / Partly 0.5 / Missed 0, hint cap applied, progress recomputed.
   * Emits `self_grade` so the PC gets the score too.
   */
  selfGrade(answerId: number, score: unknown): AnswerRow {
    const a = this.state.answer(answerId);
    if (!a) throw new KeyError(`answer ${answerId} not found`);
    if (a.exam_attempt_id !== null && !this.state.attempt(a.exam_attempt_id)?.submitted_at) throw new ValueError("submit the exam first");
    if (a.score !== null && a.grader !== "self") throw new ValueError("this answer is already graded");
    const s = typeof score === "number" ? score : Number.NaN;
    if (!VALID_SCORES.includes(s)) throw new ValueError("score must be 0, 0.5 or 1");
    const r = this.gradeAnswer(answerId, s, SELF_FEEDBACK[String(s)], "self");
    const sess = r.session_id !== null ? this.state.session(r.session_id) : null;
    this.emit({
      type: "self_grade",
      student: this.studentById(r.student_id).slug,
      session: sess?.number ?? null,
      data: { answer_id: r.id, score: r.score, feedback: r.feedback },
    });
    return r;
  }

  recordAnswer(student: StudentRow, sessionId: number | null, q: QuestionRow, response: string): AnswerRow {
    const aid = this.saveAnswer(student.id, sessionId, q, response);
    return this.gradeAnswer(aid);
  }

  recomputeAttempt(attemptId: number, studentId: number): void {
    const att = this.state.attempt(attemptId);
    if (!att || !att.submitted_at) return;
    const scores = this.state
      .answers(studentId)
      .filter((a) => a.exam_attempt_id === attemptId && a.score !== null)
      .map((a) => a.score as number);
    const avg = scores.length ? scores.reduce((x, y) => x + y, 0) / scores.length : null;
    this.state.updateAttempt(attemptId, { score: avg });
  }

  /** answers.jsonl record for an answer row (progress_bridge.mirror). */
  answerRecord(a: AnswerRow): AnswerRecord {
    const q = this.content.question(a.question_id)!;
    const examLesson = q.exam_id ? (this.content.exam(q.exam_id)?.lesson_id ?? null) : null;
    const sess = a.session_id !== null ? this.state.session(a.session_id) : null;
    return {
      ts: a.answered_at,
      session: sess?.number || 0,
      lesson: q.lesson_id || examLesson || "",
      subtopic: a.subtopic_id,
      question_id: a.question_id,
      type: q.type,
      difficulty: q.difficulty,
      score: a.score as number,
      answer: sliceCp(a.response, 500),
      feedback: sliceCp(a.feedback || "", 300),
      source: "studyapp",
      answer_id: a.id,
    };
  }

  /**
   * Append every scored, not-yet-mirrored answer to the mirror, then recompute progress.
   * mirrored: 0 = not logged yet, 1 = logged, 2 = logged but re-graded since (appended as a `regrade` record).
   */
  mirror(slug: string): Progress {
    const st = this.getStudent(slug)!;
    const rows = stableSort(
      this.state.answers(st.id).filter((a) => a.score !== null && a.mirrored !== 1 && this.content.question(a.question_id) !== null),
      (x, y) => cmpSqlText(x.answered_at, y.answered_at) || x.id - y.id,
    );
    for (const r of rows) {
      const rec = this.answerRecord(r);
      this.state.appendMirror(slug, r.mirrored === 2 ? { ...rec, regrade: true, regraded_at: r.graded_at } : rec);
    }
    for (const r of rows) this.state.updateAnswer(r.id, { mirrored: 1 });
    return this.progress(slug);
  }

  answerItem(sessionId: number, itemId: number, response: string): AnswerResult {
    const session = this.state.session(sessionId);
    if (!session) throw new KeyError("session not found");
    const student = this.studentById(session.student_id);
    const item = this.getItem(sessionId, itemId);
    if (item.kind !== "question") throw new ValueError("item is not a question");
    if (item.status !== "todo") throw new ValueError("question already answered");
    const q = this.content.question(item.ref_id)!;
    const a = this.recordAnswer(student, sessionId, q, response);
    this.state.updateItem(itemId, { status: "done" });
    this.emit({ type: "answer", student: student.slug, session: session.number, data: { ...this.answerRecord(a), score: a.score, hint_used: Boolean(a.hint_used) } });
    let reteach = false;
    if (a.score === 0 && repetitionSettings(student).repetition_mode !== "off") {
      reteach = this.maybeInsertRemedial(session, student, q, item);
    }
    return {
      answer_id: a.id,
      status: a.score !== null ? "graded" : "pending",
      score: a.score,
      feedback: a.feedback,
      hint_used: Boolean(a.hint_used),
      reteach,
      run_result: null,
    };
  }

  /** Two consecutive 0 scores on a subtopic in this session → insert re-teaching + an easier question (once). */
  maybeInsertRemedial(session: SessionRow, student: StudentRow, q: QuestionRow, item: SessionItemRow): boolean {
    const sessAnswers = this.state.answers(student.id).filter((a) => a.session_id === session.id);
    const last = sessAnswers
      .filter((a) => a.subtopic_id === q.subtopic_id && a.exam_attempt_id === null && a.score !== null)
      .sort((a, b) => b.id - a.id)
      .slice(0, 2);
    if (last.length < 2 || last.some((r) => r.score !== 0)) return false;
    const items = this.state.items(session.id);
    if (items.some((i) => i.origin === "remedial" && sqlLike(i.ref_id, `%${q.subtopic_id}%`))) return false;
    const remedial = stableSort(
      this.content
        .lessons()
        .filter((l) => l.is_remedial === 1 && l.retired === 0 && (JSON.parse(l.subtopics) as unknown[]).includes(q.subtopic_id)),
      (a, b) => cmpSqlText(a.id, b.id),
    )[0];
    const newItems: ItemTuple[] = [["repetition_intro", q.subtopic_id, "remedial"]];
    if (remedial) newItems.push(...this.lessonItems(remedial.id, "remedial").filter((it) => it[0] === "lesson_chunk"));
    const answered = new Set(sessAnswers.map((a) => a.question_id));
    const queued = new Set(items.filter((i) => i.kind === "question").map((i) => i.ref_id));
    const easier = this.pickQuestions(student.id, q.subtopic_id, 1, "struggling", new Set([...answered, ...queued]));
    newItems.push(...easier.map((qid): ItemTuple => ["question", qid, "remedial"]));
    const later = items.filter((i) => i.seq > item.seq).map((i) => i.seq);
    const upper = later.length ? Math.min(...later) : item.seq + 1;
    const step = (upper - item.seq) / (newItems.length + 1);
    this.state.insertItems(
      newItems.map(([kind, ref_id, origin], i) => ({ session_id: session.id, seq: item.seq + step * (i + 1), kind, ref_id, status: "todo", origin })),
    );
    return true;
  }

  requestHint(student: StudentRow, sessionId: number | null, qid: string): { available: boolean; hint_md: string; note?: string } {
    const q = this.content.question(qid);
    if (!q) throw new KeyError("question not found");
    if (!q.hint) return { hint_md: "", available: false };
    this.state.insertHint({ student_id: student.id, session_id: sessionId, question_id: qid, requested_at: this.clock.now() });
    const sess = sessionId !== null ? this.state.session(sessionId) : null;
    this.emit({ type: "hint", student: student.slug, session: sess?.number ?? null, data: { question_id: qid } });
    return { hint_md: q.hint, available: true, note: "Using a hint caps this answer at 0.5." };
  }

  // ---------------------------------------------------------------- exams

  examQuestions(examId: string): QuestionRow[] {
    return stableSort(
      this.content.questions().filter((q) => q.exam_id === examId && q.retired === 0),
      (a, b) => a.ord - b.ord,
    );
  }

  startExam(student: StudentRow, sessionId: number | null, examId: string) {
    const e = this.content.exam(examId);
    if (!e || e.retired) throw new KeyError("exam not found");
    let att: ExamAttemptRow | undefined = this.state.attempts(student.id).find((a) => a.exam_id === examId && a.submitted_at === null);
    if (!att) {
      att = this.state.insertAttempt({ student_id: student.id, exam_id: examId, session_id: sessionId, started_at: this.clock.now(), submitted_at: null, score: null });
    }
    const saved: Record<string, string> = {};
    for (const a of this.state.answers(student.id)) if (a.exam_attempt_id === att.id) saved[a.question_id] = a.response;
    return {
      attempt_id: att.id,
      exam: { id: e.id, title: e.title, kind: e.kind },
      questions: this.examQuestions(examId).map((q) => q.id),
      saved,
    };
  }

  getAttempt(attemptId: number): ExamAttemptRow {
    const a = this.state.attempt(attemptId);
    if (!a) throw new KeyError("attempt not found");
    return a;
  }

  saveExamAnswer(attemptId: number, qid: string, response: string): void {
    const att = this.getAttempt(attemptId);
    if (att.submitted_at) throw new ValueError("exam already submitted");
    const q = this.content.question(qid);
    if (!q || q.exam_id !== att.exam_id || q.retired !== 0) throw new KeyError("question is not part of this exam");
    this.saveAnswer(att.student_id, att.session_id, q, response, attemptId);
  }

  submitExam(attemptId: number, responses: Record<string, string> = {}): ExamResults {
    const att = this.getAttempt(attemptId);
    if (att.submitted_at) return this.examResults(attemptId);
    for (const [qid, resp] of Object.entries(responses)) this.saveExamAnswer(attemptId, qid, resp);
    for (const q of this.examQuestions(att.exam_id)) {
      const row = this.state.answers(att.student_id).find((a) => a.exam_attempt_id === attemptId && a.question_id === q.id);
      const aid = row ? row.id : this.saveAnswer(att.student_id, att.session_id, q, "", attemptId);
      this.gradeAnswer(aid, null, null, "auto", false);
    }
    this.state.updateAttempt(attemptId, { submitted_at: this.clock.now() });
    this.recomputeAttempt(attemptId, att.student_id);
    const sessionIds = new Set(this.state.sessions(att.student_id).map((s) => s.id));
    for (const sid of sessionIds) {
      for (const i of this.state.items(sid)) {
        if (i.kind === "exam" && i.ref_id === att.exam_id && i.status === "todo") this.state.updateItem(i.id, { status: "done" });
      }
    }
    const student = this.studentById(att.student_id);
    this.mirror(student.slug);
    const res = this.examResults(attemptId);
    const sess = att.session_id !== null ? this.state.session(att.session_id) : null;
    for (const a of this.state.answers(att.student_id).filter((x) => x.exam_attempt_id === attemptId)) {
      this.emit({
        type: "answer",
        student: student.slug,
        session: sess?.number ?? null,
        data: { ...this.answerRecord(a), score: a.score, hint_used: Boolean(a.hint_used), exam_id: att.exam_id },
      });
    }
    this.emit({
      type: "exam_submit",
      student: student.slug,
      session: sess?.number ?? null,
      data: { exam_id: att.exam_id, answers: res.items.map((i) => i.question_id), score: res.score },
    });
    return res;
  }

  examResults(attemptId: number): ExamResults {
    const att = this.getAttempt(attemptId);
    if (!att.submitted_at) throw new ValueError("exam not submitted yet");
    const e = this.content.exam(att.exam_id)!;
    const rows = stableSort(
      this.state
        .answers(att.student_id)
        .filter((a) => a.exam_attempt_id === attemptId && this.content.question(a.question_id) !== null),
      (x, y) => this.content.question(x.question_id)!.ord - this.content.question(y.question_id)!.ord,
    );
    const items: ExamResults["items"] = [];
    const bySub: ExamResults["by_subtopic"] = {};
    for (const a of rows) {
      const q = this.content.question(a.question_id)!;
      items.push({
        question_id: a.question_id,
        subtopic_id: q.subtopic_id,
        response: a.response,
        score: a.score,
        status: a.score !== null ? "graded" : "pending",
        feedback: a.feedback,
        run_result: null,
      });
      const s = (bySub[q.subtopic_id] ??= { questions: 0, points: 0.0, pending: 0 });
      s.questions += 1;
      if (a.score === null) s.pending += 1;
      else s.points += a.score;
    }
    const score = this.state.attempt(attemptId)!.score;
    return {
      attempt_id: attemptId,
      exam: { id: e.id, title: e.title, kind: e.kind },
      score,
      passed: score === null ? null : score >= 0.7,
      pending: items.filter((i) => i.status === "pending").length,
      by_subtopic: bySub,
      items,
    };
  }

  // ---------------------------------------------------------------- finish

  finishSession(sessionId: number): { session: number; already_finished?: true; lessons_completed?: string[]; summary?: Progress["summary"] } {
    const session = this.state.session(sessionId);
    if (!session) throw new KeyError("session not found");
    if (session.status === "finished") return { session: session.number, already_finished: true };
    const student = this.studentById(session.student_id);
    const now = this.clock.now();
    for (const i of this.state.items(sessionId)) if (i.status === "todo") this.state.updateItem(i.id, { status: "skipped" });
    this.state.updateSession(sessionId, { status: "finished", ended_at: now });
    const lessons = new Map<string, string[]>();
    for (const r of this.state.items(sessionId)) {
      if (r.kind !== "lesson_chunk" || r.origin !== "plan") continue;
      const lid = r.ref_id.split("#")[0];
      if (!lessons.has(lid)) lessons.set(lid, []);
      lessons.get(lid)!.push(r.status);
    }
    const completed = [...lessons.entries()].filter(([, st]) => st.every((s) => s === "done")).map(([lid]) => lid);
    for (const lid of completed) {
      this.markLessonDone(student.slug, lid);
      this.emit({ type: "lesson_done", student: student.slug, session: session.number, data: { lesson: lid } });
    }
    const prog = this.mirror(student.slug);
    this.emit({ type: "session_finish", student: student.slug, session: session.number, data: { summary: prog.summary } });
    return { session: session.number, lessons_completed: completed, summary: prog.summary };
  }

  /** `studyapp note`: queue a re-teaching note (shown next in an active session). */
  addTutorNote(student: StudentRow, subtopicId: string | null, body: string): number {
    if (!strip(body)) throw new ValueError("Note is empty");
    const note = this.state.insertNote({ student_id: student.id, subtopic_id: subtopicId, body_md: body, created_at: this.clock.now(), seen_at: null });
    const active = this.activeSession(student.id);
    if (active) {
      const todo = this.state.items(active.id).filter((i) => i.status === "todo").map((i) => i.seq);
      const seq = todo.length ? Math.min(...todo) - 0.5 : 1e6;
      this.state.insertItems([{ session_id: active.id, seq, kind: "tutor_note", ref_id: String(note.id), status: "todo", origin: "tutor" }]);
    }
    return note.id;
  }

  /** Remediation flag of the session file: struggling subtopics answered in ≥ 2 sessions. */
  remediationNeeded(studentId: number, prog: Progress): string[] {
    const out: string[] = [];
    for (const [sid, v] of Object.entries(prog.subtopics)) {
      if (v.level !== "struggling") continue;
      const sessions = new Set(this.state.answers(studentId).filter((a) => a.subtopic_id === sid).map((a) => a.session_id));
      sessions.delete(null);
      if (sessions.size >= 2) out.push(sid);
    }
    return out;
  }
}
