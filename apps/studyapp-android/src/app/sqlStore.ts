/**
 * SQLite persistence for the phone, behind a tiny async `SqlDriver` (the Capacitor SQLite
 * plugin on the device, node:sqlite in tests).
 *
 * The core (StudyEngine) works over the synchronous ContentStore / StateStore interfaces, so:
 *  - content: the course package (`study.db`, opened read-only) is read once into a
 *    MemoryContentStore (`loadContent`) — a course is ~1 MB;
 *  - state:   `SqlStateStore` keeps the student tables in memory, queues one SQL statement
 *    per change and `flush()` writes the queue in one transaction. LocalApi flushes after
 *    every request, before answering, so nothing the page has seen can be lost.
 *
 * The state DB has the desktop's student tables (apps/studyapp/migrations, same columns)
 * plus the answers.jsonl mirror, lessons_completed and this device's own event log.
 */
import type { StudyEvent } from "../core/events";
import type { AnswerRecord } from "../core/progress";
import type {
  AnswerRow,
  ContentDump,
  ExamAttemptRow,
  HintRow,
  SessionItemRow,
  SessionRow,
  SnoozeRow,
  StateStore,
  StudentRow,
  TutorNoteRow,
} from "../core/store";

export interface SqlStatement {
  sql: string;
  values?: unknown[];
}

export interface SqlDriver {
  query(sql: string, values?: unknown[]): Promise<Record<string, any>[]>;
  /** run the statements in one transaction */
  execute(statements: SqlStatement[]): Promise<void>;
}

/** Newest content DB schema (apps/studyapp/migrations) this app can read. */
export const MAX_SCHEMA_VERSION = 5;

// ---------------------------------------------------------------- content

const CONTENT_TABLES = ["content_meta", "subtopics", "lessons", "exams", "plan_days", "questions"] as const;
const QUESTION_DEFAULTS = { language: "", starter: "", expected: "", solution: "" };

/** Read a published course package into the shape MemoryContentStore takes. */
export async function loadContent(db: SqlDriver): Promise<ContentDump> {
  const out: Record<string, unknown[]> = {};
  for (const t of CONTENT_TABLES) out[t] = await db.query(`SELECT * FROM ${t} ORDER BY rowid`);
  out.questions = (out.questions as Record<string, unknown>[]).map((q) => ({ ...QUESTION_DEFAULTS, ...q }));
  // schema 5 (migration 005): lessons.minutes and the lectures table; older packages have neither
  out.lessons = (out.lessons as Record<string, unknown>[]).map((l) => ({ minutes: null, ...l }));
  const hasLectures = (await db.query("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'lectures'")).length > 0;
  out.lectures = hasLectures ? await db.query("SELECT * FROM lectures ORDER BY rowid") : [];
  return out as unknown as ContentDump;
}

// ---------------------------------------------------------------- state schema

export const STATE_SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, start_date TEXT NOT NULL,
    profile TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL, number INTEGER NOT NULL, plan_day INTEGER NOT NULL,
    started_at TEXT NOT NULL, ended_at TEXT, status TEXT NOT NULL DEFAULT 'active', start_snapshot TEXT NOT NULL DEFAULT '{}',
    event_id TEXT, UNIQUE (student_id, number))`,
  `CREATE TABLE IF NOT EXISTS session_items (
    id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL, seq REAL NOT NULL, kind TEXT NOT NULL, ref_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'todo', origin TEXT NOT NULL DEFAULT 'plan')`,
  `CREATE TABLE IF NOT EXISTS exam_attempts (
    id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL, exam_id TEXT NOT NULL, session_id INTEGER,
    started_at TEXT NOT NULL, submitted_at TEXT, score REAL, event_id TEXT)`,
  `CREATE TABLE IF NOT EXISTS answers (
    id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL, session_id INTEGER, question_id TEXT NOT NULL,
    subtopic_id TEXT NOT NULL, exam_attempt_id INTEGER, response TEXT NOT NULL DEFAULT '', hint_used INTEGER NOT NULL DEFAULT 0,
    score REAL, grader TEXT, feedback TEXT, answered_at TEXT NOT NULL, graded_at TEXT, mirrored INTEGER NOT NULL DEFAULT 0,
    feedback_seen INTEGER NOT NULL DEFAULT 0, run_result TEXT, event_id TEXT)`,
  `CREATE TABLE IF NOT EXISTS tutor_notes (
    id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL, subtopic_id TEXT, body_md TEXT NOT NULL,
    created_at TEXT NOT NULL, seen_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS hint_requests (
    student_id INTEGER NOT NULL, session_id INTEGER, question_id TEXT NOT NULL, requested_at TEXT NOT NULL,
    PRIMARY KEY (student_id, session_id, question_id))`,
  // migration 005 repetition_snooze: this device only (not part of the Drive event schema v1)
  `CREATE TABLE IF NOT EXISTS repetition_snooze (
    student_id INTEGER NOT NULL, subtopic_id TEXT NOT NULL, until TEXT NOT NULL, created_at TEXT NOT NULL,
    PRIMARY KEY (student_id, subtopic_id))`,
  // students/<slug>/answers.jsonl and progress.json lessons_completed of the desktop
  `CREATE TABLE IF NOT EXISTS mirror (n INTEGER PRIMARY KEY, slug TEXT NOT NULL, record TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS lessons_completed (slug TEXT NOT NULL, ord INTEGER NOT NULL, lesson TEXT NOT NULL, PRIMARY KEY (slug, ord))`,
  // this device's own append-only event log (events v1), one row per event
  `CREATE TABLE IF NOT EXISTS device_events (student TEXT NOT NULL, seq INTEGER NOT NULL, id TEXT NOT NULL UNIQUE,
    event TEXT NOT NULL, PRIMARY KEY (student, seq))`,
  // teacher grade/note events already applied from a feedback file (importing it again changes nothing)
  `CREATE TABLE IF NOT EXISTS teacher_events (id TEXT PRIMARY KEY, type TEXT NOT NULL, applied_at TEXT NOT NULL)`,
  // the PC's own study history (events-desktop.jsonl in a feedback file) already applied: event id → local row
  // (session / answer / attempt id) + a signature of the content that can still change (an answer's score)
  `CREATE TABLE IF NOT EXISTS desktop_events (id TEXT PRIMARY KEY, type TEXT NOT NULL, row_id INTEGER, sig TEXT NOT NULL DEFAULT '',
    applied_at TEXT NOT NULL)`,
];

export interface AppliedDesktopEvent {
  type: string;
  row_id: number | null;
  sig: string;
}

const COLS = {
  students: ["id", "name", "slug", "start_date", "profile", "created_at"],
  sessions: ["id", "student_id", "number", "plan_day", "started_at", "ended_at", "status", "start_snapshot"],
  session_items: ["id", "session_id", "seq", "kind", "ref_id", "status", "origin"],
  exam_attempts: ["id", "student_id", "exam_id", "session_id", "started_at", "submitted_at", "score"],
  answers: [
    "id", "student_id", "session_id", "question_id", "subtopic_id", "exam_attempt_id", "response", "hint_used", "score",
    "grader", "feedback", "answered_at", "graded_at", "mirrored", "feedback_seen", "run_result",
  ],
  tutor_notes: ["id", "student_id", "subtopic_id", "body_md", "created_at", "seen_at"],
} as const;
type Table = keyof typeof COLS;

const pick = <T>(row: Record<string, any>, cols: readonly string[]): T => Object.fromEntries(cols.map((c) => [c, row[c] ?? null])) as T;

// ---------------------------------------------------------------- state store

type NoId<T> = Omit<T, "id">;

export class SqlStateStore implements StateStore {
  private t = {
    students: [] as StudentRow[],
    sessions: [] as SessionRow[],
    session_items: [] as SessionItemRow[],
    answers: [] as AnswerRow[],
    exam_attempts: [] as ExamAttemptRow[],
    tutor_notes: [] as TutorNoteRow[],
    hints: [] as HintRow[],
  };
  private snooze: SnoozeRow[] = [];
  private mirror = new Map<string, AnswerRecord[]>();
  private lessons = new Map<string, string[]>();
  private events = new Map<string, StudyEvent[]>();
  /** answers.id → id of the `answer` event it was sent as (answers.event_id; grades reference it) */
  private answerEvents = new Map<number, string>();
  private teacherApplied = new Set<string>();
  private desktopApplied = new Map<string, AppliedDesktopEvent>();
  private pending: SqlStatement[] = [];
  private flushing: Promise<void> = Promise.resolve();

  private constructor(private readonly db: SqlDriver) {}

  static async open(db: SqlDriver): Promise<SqlStateStore> {
    await db.execute(STATE_SCHEMA.map((sql) => ({ sql })));
    const s = new SqlStateStore(db);
    for (const table of Object.keys(COLS) as Table[]) {
      const rows = await db.query(`SELECT * FROM ${table} ORDER BY id`);
      (s.t[table] as unknown[]) = rows.map((r) => pick(r, COLS[table]));
    }
    s.t.hints = (await db.query("SELECT * FROM hint_requests ORDER BY rowid")).map((r) => pick<HintRow>(r, ["student_id", "session_id", "question_id", "requested_at"]));
    s.snooze = (await db.query("SELECT * FROM repetition_snooze ORDER BY rowid")).map((r) =>
      pick<SnoozeRow>(r, ["student_id", "subtopic_id", "until", "created_at"]),
    );
    for (const r of await db.query("SELECT slug, record FROM mirror ORDER BY n")) {
      if (!s.mirror.has(r.slug)) s.mirror.set(r.slug, []);
      s.mirror.get(r.slug)!.push(JSON.parse(r.record));
    }
    for (const r of await db.query("SELECT slug, lesson FROM lessons_completed ORDER BY slug, ord")) {
      if (!s.lessons.has(r.slug)) s.lessons.set(r.slug, []);
      s.lessons.get(r.slug)!.push(r.lesson);
    }
    for (const r of await db.query("SELECT id, event_id FROM answers WHERE event_id IS NOT NULL")) s.answerEvents.set(r.id, r.event_id);
    for (const r of await db.query("SELECT id FROM teacher_events")) s.teacherApplied.add(r.id);
    for (const r of await db.query("SELECT id, type, row_id, sig FROM desktop_events")) {
      s.desktopApplied.set(r.id, { type: r.type, row_id: r.row_id ?? null, sig: r.sig ?? "" });
    }
    for (const r of await db.query("SELECT student, event FROM device_events ORDER BY student, seq")) {
      if (!s.events.has(r.student)) s.events.set(r.student, []);
      s.events.get(r.student)!.push(JSON.parse(r.event));
    }
    return s;
  }

  /** statements waiting to be written */
  get dirty(): number {
    return this.pending.length;
  }

  /** Write every queued change in one transaction (serialised: calls never overlap). */
  flush(): Promise<void> {
    this.flushing = this.flushing.then(async () => {
      if (!this.pending.length) return;
      const batch = this.pending;
      this.pending = [];
      try {
        await this.db.execute(batch);
      } catch (e) {
        this.pending = [...batch, ...this.pending];
        throw e;
      }
    });
    return this.flushing;
  }

  private q(sql: string, values: unknown[]): void {
    this.pending.push({ sql, values });
  }

  private nextId(table: Table): number {
    return (this.t[table] as { id: number }[]).reduce((m, r) => Math.max(m, r.id), 0) + 1;
  }

  private insert<T extends { id: number }>(table: Table, row: NoId<T>): T {
    const r = { ...row, id: this.nextId(table) } as unknown as T;
    (this.t[table] as unknown as T[]).push(r);
    const cols = COLS[table];
    this.q(`INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`, cols.map((c) => (r as any)[c] ?? null));
    return { ...r };
  }

  private update<T extends { id: number }>(table: Table, id: number, patch: Partial<T>): void {
    const r = (this.t[table] as unknown as T[]).find((x) => x.id === id);
    if (!r) return;
    Object.assign(r, patch);
    const keys = Object.keys(patch).filter((k) => k !== "id" && (COLS[table] as readonly string[]).includes(k));
    if (!keys.length) return;
    this.q(`UPDATE ${table} SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`, [...keys.map((k) => (patch as any)[k] ?? null), id]);
  }

  private find<T extends { id: number }>(table: Table, id: number): T | null {
    const r = (this.t[table] as unknown as T[]).find((x) => x.id === id);
    return r ? { ...r } : null;
  }

  private where<T>(table: Table, pred: (r: T) => boolean): T[] {
    return (this.t[table] as unknown as T[]).filter(pred).map((r) => ({ ...r }));
  }

  students() {
    return this.t.students.map((r) => ({ ...r }));
  }
  insertStudent(row: NoId<StudentRow>) {
    if (this.t.students.some((s) => s.slug === row.slug)) throw new Error("UNIQUE constraint failed: students.slug");
    return this.insert<StudentRow>("students", row);
  }
  updateStudent(id: number, patch: Partial<StudentRow>) {
    this.update("students", id, patch);
  }
  sessions(studentId: number) {
    return this.where<SessionRow>("sessions", (s) => s.student_id === studentId);
  }
  session(id: number) {
    return this.find<SessionRow>("sessions", id);
  }
  insertSession(row: NoId<SessionRow>) {
    return this.insert<SessionRow>("sessions", row);
  }
  updateSession(id: number, patch: Partial<SessionRow>) {
    this.update("sessions", id, patch);
  }
  items(sessionId: number) {
    return this.where<SessionItemRow>("session_items", (i) => i.session_id === sessionId);
  }
  insertItems(rows: NoId<SessionItemRow>[]) {
    for (const r of rows) this.insert<SessionItemRow>("session_items", r);
  }
  updateItem(id: number, patch: Partial<SessionItemRow>) {
    this.update("session_items", id, patch);
  }
  answers(studentId: number) {
    return this.where<AnswerRow>("answers", (a) => a.student_id === studentId);
  }
  answer(id: number) {
    return this.find<AnswerRow>("answers", id);
  }
  insertAnswer(row: NoId<AnswerRow>) {
    return this.insert<AnswerRow>("answers", row);
  }
  updateAnswer(id: number, patch: Partial<AnswerRow>) {
    this.update("answers", id, patch);
  }
  attempts(studentId: number) {
    return this.where<ExamAttemptRow>("exam_attempts", (a) => a.student_id === studentId);
  }
  attempt(id: number) {
    return this.find<ExamAttemptRow>("exam_attempts", id);
  }
  insertAttempt(row: NoId<ExamAttemptRow>) {
    return this.insert<ExamAttemptRow>("exam_attempts", row);
  }
  updateAttempt(id: number, patch: Partial<ExamAttemptRow>) {
    this.update("exam_attempts", id, patch);
  }
  notes(studentId: number) {
    return this.where<TutorNoteRow>("tutor_notes", (n) => n.student_id === studentId);
  }
  insertNote(row: NoId<TutorNoteRow>) {
    return this.insert<TutorNoteRow>("tutor_notes", row);
  }
  updateNote(id: number, patch: Partial<TutorNoteRow>) {
    this.update("tutor_notes", id, patch);
  }
  hints(studentId: number) {
    return this.t.hints.filter((h) => h.student_id === studentId).map((r) => ({ ...r }));
  }
  insertHint(row: HintRow) {
    // PRIMARY KEY (student_id, session_id, question_id): NULL session ids never conflict
    const dup = this.t.hints.some(
      (h) => row.session_id !== null && h.student_id === row.student_id && h.session_id === row.session_id && h.question_id === row.question_id,
    );
    if (dup) return;
    this.t.hints.push({ ...row });
    this.q("INSERT OR IGNORE INTO hint_requests (student_id, session_id, question_id, requested_at) VALUES (?, ?, ?, ?)", [
      row.student_id, row.session_id, row.question_id, row.requested_at,
    ]);
  }
  snoozes(studentId: number) {
    return this.snooze.filter((z) => z.student_id === studentId).map((z) => ({ ...z }));
  }
  setSnooze(row: SnoozeRow) {
    this.snooze = this.snooze.filter((z) => !(z.student_id === row.student_id && z.subtopic_id === row.subtopic_id));
    this.snooze.push({ ...row });
    this.q("INSERT OR REPLACE INTO repetition_snooze (student_id, subtopic_id, until, created_at) VALUES (?, ?, ?, ?)", [
      row.student_id, row.subtopic_id, row.until, row.created_at,
    ]);
  }
  deleteSnooze(studentId: number, subtopicId: string) {
    this.snooze = this.snooze.filter((z) => !(z.student_id === studentId && z.subtopic_id === subtopicId));
    this.q("DELETE FROM repetition_snooze WHERE student_id = ? AND subtopic_id = ?", [studentId, subtopicId]);
  }
  mirrorRecords(slug: string) {
    return (this.mirror.get(slug) ?? []).map((r) => ({ ...r }));
  }
  appendMirror(slug: string, rec: AnswerRecord) {
    if (!this.mirror.has(slug)) this.mirror.set(slug, []);
    this.mirror.get(slug)!.push({ ...rec });
    this.q("INSERT INTO mirror (slug, record) VALUES (?, ?)", [slug, JSON.stringify(rec)]);
  }
  lessonsCompleted(slug: string) {
    return [...(this.lessons.get(slug) ?? [])];
  }
  setLessonsCompleted(slug: string, lessons: string[]) {
    this.lessons.set(slug, [...lessons]);
    this.q("DELETE FROM lessons_completed WHERE slug = ?", [slug]);
    lessons.forEach((l, i) => this.q("INSERT INTO lessons_completed (slug, ord, lesson) VALUES (?, ?, ?)", [slug, i, l]));
  }

  // ---------------------------------------------------------------- the device's event log

  /** stored events of one student on this device, in seq order */
  deviceEvents(student: string): StudyEvent[] {
    return [...(this.events.get(student) ?? [])];
  }

  /** queue the events of `log` that are not stored yet (by seq) */
  saveEvents(student: string, events: StudyEvent[]): number {
    const have = this.events.get(student) ?? [];
    const maxSeq = have.reduce((m, e) => Math.max(m, e.seq), 0);
    const fresh = events.filter((e) => e.seq > maxSeq);
    for (const e of fresh) this.q("INSERT INTO device_events (student, seq, id, event) VALUES (?, ?, ?, ?)", [student, e.seq, e.id, JSON.stringify(e)]);
    this.events.set(student, [...have, ...fresh]);
    return fresh.length;
  }

  // ---------------------------------------------------------------- teacher feedback support

  /** remember which `answer` event a local answer row was sent as */
  setAnswerEvent(answerId: number, eventId: string): void {
    if (this.answerEvents.get(answerId) === eventId) return;
    this.answerEvents.set(answerId, eventId);
    this.q("UPDATE answers SET event_id = ? WHERE id = ?", [eventId, answerId]);
  }

  answerEventId(answerId: number): string | null {
    return this.answerEvents.get(answerId) ?? null;
  }

  /** the local answer row a teacher grade refers to (by answer event id) */
  answerIdForEvent(eventId: string): number | null {
    for (const [aid, eid] of this.answerEvents) if (eid === eventId) return aid;
    return null;
  }

  teacherEventApplied(id: string): boolean {
    return this.teacherApplied.has(id);
  }

  markTeacherEvent(id: string, type: string, at: string): void {
    if (this.teacherApplied.has(id)) return;
    this.teacherApplied.add(id);
    this.q("INSERT OR IGNORE INTO teacher_events (id, type, applied_at) VALUES (?, ?, ?)", [id, type, at]);
  }

  // ---------------------------------------------------------------- the PC's history (desktop events)

  desktopEvent(id: string): AppliedDesktopEvent | null {
    const r = this.desktopApplied.get(id);
    return r ? { ...r } : null;
  }

  markDesktopEvent(id: string, type: string, rowId: number | null, sig: string, at: string): void {
    const old = this.desktopApplied.get(id);
    if (old && old.row_id === rowId && old.sig === sig) return;
    this.desktopApplied.set(id, { type, row_id: rowId, sig });
    this.q("INSERT OR REPLACE INTO desktop_events (id, type, row_id, sig, applied_at) VALUES (?, ?, ?, ?, ?)", [id, type, rowId, sig, at]);
  }

  /** students with events on this device */
  eventStudents(): string[] {
    return [...this.events.keys()];
  }
}
