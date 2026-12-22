/**
 * Storage interfaces of the core, plus in-memory implementations used by tests.
 *
 * - ContentStore: read-only course content (the published study.db content tables).
 *   Rows keep the SQLite column names and JSON-text columns of apps/studyapp/migrations,
 *   so the Android SQLite implementation can return rows as they are.
 * - StateStore: the student's local state (students, sessions, items, answers, attempts,
 *   notes, hints) + the answers.jsonl-style mirror and lessons_completed that progress uses.
 * - DriveStore: files by path (Drive folder layout of the android-app skill §3).
 *
 * LocalFolderStore (Node fs) lives in ./localFolderStore.ts so this module stays browser-safe.
 */
import type { AnswerRecord, SubtopicMeta } from "./progress";

// ------------------------------------------------------------------ content rows (SQLite schema)

export interface ContentMetaRow {
  id: number;
  topic: string;
  plan_hash: string;
  imported_at: string;
  period_days: number;
  daily_minutes: number;
  level: string | null;
}
export interface SubtopicRow {
  id: string;
  title: string;
  weight: number;
  minutes: number | null;
  prerequisites: string;
  ord: number;
  retired: number;
}
export interface LessonRow {
  id: string;
  title: string;
  subtopics: string; // JSON ["ST01", …]
  body_md: string;
  chunks: string; // JSON [{title, html, questions:[qid]}]
  summary_html: string;
  is_remedial: number;
  retired: number;
  /** lesson front matter `minutes` (migration 005; absent in older packages) */
  minutes?: number | null;
}
/** plan/lectures/L##-lecture.md (migration 005; absent in older packages) */
export interface LectureRow {
  lesson_id: string;
  title: string;
  minutes: number | null;
  sources: string; // JSON ["S001", …]
  parts: string; // JSON [{heading, paragraphs:[{html, text}]}]
  retired: number;
}
export interface ExamRow {
  id: string;
  kind: "quiz" | "review" | "final" | "remedial";
  title: string;
  lesson_id: string | null;
  retired: number;
}
export interface PlanDayRow {
  day: number;
  type: string;
  lessons: string; // JSON
  exam_id: string | null;
  notes: string | null;
}
export interface QuestionRow {
  id: string;
  lesson_id: string | null;
  exam_id: string | null;
  subtopic_id: string;
  type: string;
  difficulty: number;
  prompt_md: string;
  options: string;
  accept: string;
  answer_key: string;
  grading_notes: string;
  hint: string;
  ord: number;
  retired: number;
  language: string;
  starter: string;
  expected: string;
  solution: string;
}

export interface ContentStore {
  meta(): ContentMetaRow | null;
  /** plan/subtopics.json order — what tools/progress.py uses for the subtopic list. */
  planSubtopics(): SubtopicMeta[];
  subtopic(id: string): SubtopicRow | null;
  /** all subtopics in rowid order */
  subtopics(): SubtopicRow[];
  lesson(id: string): LessonRow | null;
  /** all lessons in rowid order */
  lessons(): LessonRow[];
  exam(id: string): ExamRow | null;
  /** all exams in rowid order */
  exams(): ExamRow[];
  question(id: string): QuestionRow | null;
  /** all questions in rowid order (the order SQLite returns ties in) */
  questions(): QuestionRow[];
  /** ordered by day */
  planDays(): PlanDayRow[];
  /** lecture scripts (empty for packages made before schema 5) */
  lectures(): LectureRow[];
}

// ------------------------------------------------------------------ state rows

export interface StudentRow {
  id: number;
  name: string;
  slug: string;
  start_date: string;
  profile: string;
  created_at: string;
}
export interface SessionRow {
  id: number;
  student_id: number;
  number: number;
  plan_day: number;
  started_at: string;
  ended_at: string | null;
  status: "active" | "finished";
  start_snapshot: string;
}
export type ItemKind = "repetition_intro" | "lesson_chunk" | "question" | "exam" | "tutor_note";
export interface SessionItemRow {
  id: number;
  session_id: number;
  seq: number;
  kind: ItemKind;
  ref_id: string;
  status: "todo" | "done" | "skipped";
  origin: string;
}
export interface ExamAttemptRow {
  id: number;
  student_id: number;
  exam_id: string;
  session_id: number | null;
  started_at: string;
  submitted_at: string | null;
  score: number | null;
}
export interface AnswerRow {
  id: number;
  student_id: number;
  session_id: number | null;
  question_id: string;
  subtopic_id: string;
  exam_attempt_id: number | null;
  response: string;
  hint_used: number;
  score: number | null;
  grader: string | null;
  feedback: string | null;
  answered_at: string;
  graded_at: string | null;
  mirrored: number;
  feedback_seen: number;
  run_result: string | null;
}
export interface TutorNoteRow {
  id: number;
  student_id: number;
  subtopic_id: string | null;
  body_md: string;
  created_at: string;
  seen_at: string | null;
}
/** repetition_snooze: not served as a repetition while `until` > today */
export interface SnoozeRow {
  student_id: number;
  subtopic_id: string;
  until: string;
  created_at: string;
}
export interface HintRow {
  student_id: number;
  session_id: number | null;
  question_id: string;
  requested_at: string;
}

type NoId<T> = Omit<T, "id">;

/**
 * Local student state. Lists are returned in id (insertion) order; the core does the
 * filtering/sorting so every implementation behaves the same.
 */
export interface StateStore {
  students(): StudentRow[];
  insertStudent(row: NoId<StudentRow>): StudentRow;
  /** optional: profile / start date changes */
  updateStudent?(id: number, patch: Partial<StudentRow>): void;

  sessions(studentId: number): SessionRow[];
  session(id: number): SessionRow | null;
  insertSession(row: NoId<SessionRow>): SessionRow;
  updateSession(id: number, patch: Partial<SessionRow>): void;

  items(sessionId: number): SessionItemRow[];
  insertItems(rows: NoId<SessionItemRow>[]): void;
  updateItem(id: number, patch: Partial<SessionItemRow>): void;

  answers(studentId: number): AnswerRow[];
  answer(id: number): AnswerRow | null;
  insertAnswer(row: NoId<AnswerRow>): AnswerRow;
  updateAnswer(id: number, patch: Partial<AnswerRow>): void;

  attempts(studentId: number): ExamAttemptRow[];
  attempt(id: number): ExamAttemptRow | null;
  insertAttempt(row: NoId<ExamAttemptRow>): ExamAttemptRow;
  updateAttempt(id: number, patch: Partial<ExamAttemptRow>): void;

  notes(studentId: number): TutorNoteRow[];
  insertNote(row: NoId<TutorNoteRow>): TutorNoteRow;
  updateNote(id: number, patch: Partial<TutorNoteRow>): void;

  hints(studentId: number): HintRow[];
  /** INSERT OR IGNORE on (student_id, session_id, question_id) */
  insertHint(row: HintRow): void;

  /** per-device repetition snoozes (never sent to Drive) */
  snoozes(studentId: number): SnoozeRow[];
  /** insert or replace on (student_id, subtopic_id) */
  setSnooze(row: SnoozeRow): void;
  deleteSnooze(studentId: number, subtopicId: string): void;

  /** students/<slug>/answers.jsonl equivalent (append-only) */
  mirrorRecords(slug: string): AnswerRecord[];
  appendMirror(slug: string, rec: AnswerRecord): void;
  /** progress.json lessons_completed */
  lessonsCompleted(slug: string): string[];
  setLessonsCompleted(slug: string, lessons: string[]): void;
}

// ------------------------------------------------------------------ in-memory implementations

export interface ContentDump {
  content_meta: ContentMetaRow[];
  subtopics: SubtopicRow[];
  lessons: LessonRow[];
  exams: ExamRow[];
  plan_days: PlanDayRow[];
  questions: QuestionRow[];
  /** plan/subtopics.json "subtopics" (optional; default = non-retired subtopics by ord) */
  plan_subtopics?: SubtopicMeta[];
  lectures?: LectureRow[];
}

export class MemoryContentStore implements ContentStore {
  private readonly byId: { s: Map<string, SubtopicRow>; l: Map<string, LessonRow>; e: Map<string, ExamRow>; q: Map<string, QuestionRow> };
  constructor(private readonly d: ContentDump) {
    this.byId = {
      s: new Map(d.subtopics.map((r) => [r.id, r])),
      l: new Map(d.lessons.map((r) => [r.id, r])),
      e: new Map(d.exams.map((r) => [r.id, r])),
      q: new Map(d.questions.map((r) => [r.id, r])),
    };
  }
  meta() {
    return this.d.content_meta.find((m) => m.id === 1) ?? null;
  }
  planSubtopics(): SubtopicMeta[] {
    if (this.d.plan_subtopics) return this.d.plan_subtopics;
    return [...this.d.subtopics]
      .filter((s) => !s.retired)
      .sort((a, b) => a.ord - b.ord)
      .map((s) => ({ id: s.id, title: s.title, weight: s.weight }));
  }
  subtopic(id: string) {
    return this.byId.s.get(id) ?? null;
  }
  subtopics() {
    return this.d.subtopics;
  }
  lesson(id: string) {
    return this.byId.l.get(id) ?? null;
  }
  lessons() {
    return this.d.lessons;
  }
  exam(id: string) {
    return this.byId.e.get(id) ?? null;
  }
  exams() {
    return this.d.exams;
  }
  question(id: string) {
    return this.byId.q.get(id) ?? null;
  }
  questions() {
    return this.d.questions;
  }
  planDays() {
    return [...this.d.plan_days].sort((a, b) => a.day - b.day);
  }
  lectures() {
    return this.d.lectures ?? [];
  }
}

export class MemoryStateStore implements StateStore {
  private seq = { student: 0, session: 0, item: 0, answer: 0, attempt: 0, note: 0 };
  private t = {
    students: [] as StudentRow[],
    sessions: [] as SessionRow[],
    items: [] as SessionItemRow[],
    answers: [] as AnswerRow[],
    attempts: [] as ExamAttemptRow[],
    notes: [] as TutorNoteRow[],
    hints: [] as HintRow[],
  };
  private snooze: SnoozeRow[] = [];
  private mirror = new Map<string, AnswerRecord[]>();
  private lessons = new Map<string, string[]>();

  snoozes(studentId: number) {
    return this.snooze.filter((z) => z.student_id === studentId).map((z) => ({ ...z }));
  }
  setSnooze(row: SnoozeRow) {
    this.snooze = this.snooze.filter((z) => !(z.student_id === row.student_id && z.subtopic_id === row.subtopic_id));
    this.snooze.push({ ...row });
  }
  deleteSnooze(studentId: number, subtopicId: string) {
    this.snooze = this.snooze.filter((z) => !(z.student_id === studentId && z.subtopic_id === subtopicId));
  }
  students() {
    return this.t.students.map((r) => ({ ...r }));
  }
  insertStudent(row: NoId<StudentRow>) {
    if (this.t.students.some((s) => s.slug === row.slug)) throw new Error("UNIQUE constraint failed: students.slug");
    const r = { ...row, id: ++this.seq.student };
    this.t.students.push(r);
    return { ...r };
  }
  updateStudent(id: number, patch: Partial<StudentRow>) {
    patchRow(this.t.students, id, patch);
  }
  sessions(studentId: number) {
    return this.t.sessions.filter((s) => s.student_id === studentId).map((r) => ({ ...r }));
  }
  session(id: number) {
    const r = this.t.sessions.find((s) => s.id === id);
    return r ? { ...r } : null;
  }
  insertSession(row: NoId<SessionRow>) {
    const r = { ...row, id: ++this.seq.session };
    this.t.sessions.push(r);
    return { ...r };
  }
  updateSession(id: number, patch: Partial<SessionRow>) {
    patchRow(this.t.sessions, id, patch);
  }
  items(sessionId: number) {
    return this.t.items.filter((i) => i.session_id === sessionId).map((r) => ({ ...r }));
  }
  insertItems(rows: NoId<SessionItemRow>[]) {
    for (const row of rows) this.t.items.push({ ...row, id: ++this.seq.item });
  }
  updateItem(id: number, patch: Partial<SessionItemRow>) {
    patchRow(this.t.items, id, patch);
  }
  answers(studentId: number) {
    return this.t.answers.filter((a) => a.student_id === studentId).map((r) => ({ ...r }));
  }
  answer(id: number) {
    const r = this.t.answers.find((a) => a.id === id);
    return r ? { ...r } : null;
  }
  insertAnswer(row: NoId<AnswerRow>) {
    const r = { ...row, id: ++this.seq.answer };
    this.t.answers.push(r);
    return { ...r };
  }
  updateAnswer(id: number, patch: Partial<AnswerRow>) {
    patchRow(this.t.answers, id, patch);
  }
  attempts(studentId: number) {
    return this.t.attempts.filter((a) => a.student_id === studentId).map((r) => ({ ...r }));
  }
  attempt(id: number) {
    const r = this.t.attempts.find((a) => a.id === id);
    return r ? { ...r } : null;
  }
  insertAttempt(row: NoId<ExamAttemptRow>) {
    const r = { ...row, id: ++this.seq.attempt };
    this.t.attempts.push(r);
    return { ...r };
  }
  updateAttempt(id: number, patch: Partial<ExamAttemptRow>) {
    patchRow(this.t.attempts, id, patch);
  }
  notes(studentId: number) {
    return this.t.notes.filter((n) => n.student_id === studentId).map((r) => ({ ...r }));
  }
  insertNote(row: NoId<TutorNoteRow>) {
    const r = { ...row, id: ++this.seq.note };
    this.t.notes.push(r);
    return { ...r };
  }
  updateNote(id: number, patch: Partial<TutorNoteRow>) {
    patchRow(this.t.notes, id, patch);
  }
  hints(studentId: number) {
    return this.t.hints.filter((h) => h.student_id === studentId).map((r) => ({ ...r }));
  }
  insertHint(row: HintRow) {
    // SQLite PRIMARY KEY (student_id, session_id, question_id): NULL session ids never conflict
    const dup = this.t.hints.some(
      (h) => row.session_id !== null && h.student_id === row.student_id && h.session_id === row.session_id && h.question_id === row.question_id,
    );
    if (!dup) this.t.hints.push({ ...row });
  }
  mirrorRecords(slug: string) {
    return [...(this.mirror.get(slug) ?? [])];
  }
  appendMirror(slug: string, rec: AnswerRecord) {
    const l = this.mirror.get(slug) ?? [];
    l.push({ ...rec });
    this.mirror.set(slug, l);
  }
  lessonsCompleted(slug: string) {
    return [...(this.lessons.get(slug) ?? [])];
  }
  setLessonsCompleted(slug: string, lessons: string[]) {
    this.lessons.set(slug, [...lessons]);
  }
}

function patchRow<T extends { id: number }>(rows: T[], id: number, patch: Partial<T>): void {
  const r = rows.find((x) => x.id === id);
  if (r) Object.assign(r, patch);
}

// ------------------------------------------------------------------ Drive

export interface FileInfo {
  /** path relative to the StudySuite root, '/'-separated */
  path: string;
  size: number;
  /** ISO timestamp or any monotonic version string the backend provides */
  modified: string;
}

/** Files by path inside the shared StudySuite folder (skill §3). One writer per file. */
export interface DriveStore {
  /** files whose path starts with `prefix` (recursive) */
  list(prefix: string): Promise<FileInfo[]>;
  read(path: string): Promise<Uint8Array | null>;
  /** create or overwrite the whole file */
  write(path: string, data: Uint8Array): Promise<void>;
  stat(path: string): Promise<FileInfo | null>;
}

export const utf8 = {
  encode: (s: string): Uint8Array => new TextEncoder().encode(s),
  decode: (b: Uint8Array): string => new TextDecoder("utf-8").decode(b),
};

export async function readText(drive: DriveStore, path: string): Promise<string | null> {
  const b = await drive.read(path);
  return b === null ? null : utf8.decode(b);
}

export async function writeText(drive: DriveStore, path: string, text: string): Promise<void> {
  await drive.write(path, utf8.encode(text));
}

export class MemoryDriveStore implements DriveStore {
  private files = new Map<string, { data: Uint8Array; modified: string }>();
  private clock = 0;
  /** number of write() calls, for tests */
  writes = 0;
  async list(prefix: string) {
    return [...this.files.entries()]
      .filter(([p]) => p.startsWith(prefix))
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([path, f]) => ({ path, size: f.data.length, modified: f.modified }));
  }
  async read(path: string) {
    const f = this.files.get(path);
    return f ? f.data.slice() : null;
  }
  async write(path: string, data: Uint8Array) {
    this.writes++;
    this.files.set(path, { data: data.slice(), modified: String(++this.clock).padStart(12, "0") });
  }
  async stat(path: string) {
    const f = this.files.get(path);
    return f ? { path, size: f.data.length, modified: f.modified } : null;
  }
}
