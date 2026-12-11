/**
 * Teacher feedback on the phone ("Get teacher feedback"): the teacher's PC writes
 * feedback/<student>/<course>.feedback.zip (apps/studyapp/drive.py write_feedback):
 *   manifest.json                       {kind: "study-feedback", v, course, student, generated_at, grades, notes,
 *                                        desktop_events, desktop_start_date (v2)}
 *   teacher/<course>/grades.jsonl       that student's `grade` events (events v1)
 *   teacher/<course>/notes.jsonl        that student's `note` events
 *   students/<s>/<course>/events-desktop.jsonl   (v2) the student's study on the PC, device "desktop"
 *                                        (applied by desktopEvents.ts; v1 files without it still work)
 * Applying them (platform-free, tests run it on node:sqlite):
 *  - grade → the local answer it references (answers.event_id) gets the teacher's score and
 *    feedback like the desktop `grade` (grader "teacher", shown as new feedback, progress recomputed);
 *    only the latest grade per answer counts;
 *  - note → a tutor note, shown next in the running session or at the start of the next one,
 *    as on the desktop.
 * Every applied event id is remembered (teacher_events), so importing a file twice changes nothing.
 */
import { unzipSync } from "fflate";
import { cmpEvents, DESKTOP_DEVICE, readJsonl, STUDENT_TYPES, type StudyEvent, TEACHER_TYPES } from "../core/events";
import { applyHintCap, VALID_SCORES } from "../core/grading";
import { sliceCp } from "../core/py";
import type { StudyEngine } from "../core/sessions";
import type { PackageFile } from "./packages";
import type { SqlStateStore } from "./sqlStore";

export interface FeedbackBundle {
  course: string;
  student: string;
  generated_at: string | null;
  events: StudyEvent[];
  /** the PC's study history of this student (v2; empty in v1 files) */
  desktop: StudyEvent[];
  /** the student's start date on the PC (v2) */
  desktopStart: string | null;
  /** the file it came from */
  file: string;
}

export interface ApplyResult {
  grades: number;
  notes: number;
  /** already applied by an earlier import */
  already: number;
  /** grades for answers that are not on this phone (made on another device) or for another student */
  skipped: number;
}

const SAFE_ENTRY = (n: string) => !n.startsWith("/") && !n.includes("\\") && !n.includes(":") && !n.split("/").some((p) => p === ".." || p === ".");
const MAX_FEEDBACK_BYTES = 10 << 20;

/** Read picked feedback files (*.feedback.zip). Problems are messages for the student. */
export function parseFeedbackFiles(files: PackageFile[]): { bundles: FeedbackBundle[]; problems: string[] } {
  const bundles: FeedbackBundle[] = [];
  const problems: string[] = [];
  for (const f of files) {
    if (f.bytes.length > MAX_FEEDBACK_BYTES) {
      problems.push(`${f.name}: too large for a feedback file`);
      continue;
    }
    let entries: Record<string, Uint8Array>;
    try {
      entries = unzipSync(f.bytes);
    } catch {
      problems.push(`${f.name}: not a readable .zip file — pick the .feedback.zip your teacher left in Drive`);
      continue;
    }
    let manifest: any = null;
    try {
      manifest = entries["manifest.json"] ? JSON.parse(new TextDecoder().decode(entries["manifest.json"])) : null;
    } catch {
      /* reported below */
    }
    if (!manifest || manifest.kind !== "study-feedback" || typeof manifest.course !== "string") {
      problems.push(`${f.name}: not a teacher feedback file${/\.study\.zip$/i.test(f.name) ? " (this is a course — use “Add a course”)" : ""}`);
      continue;
    }
    const course: string = manifest.course;
    const read = { events: [] as StudyEvent[], invalid: [] as string[], truncated: 0 };
    for (const [name, bytes] of Object.entries(entries)) {
      if (!SAFE_ENTRY(name) || !/^teacher\/[^/]+\/(grades|notes)\.jsonl$/.test(name)) continue;
      readJsonl(bytes, name, read);
    }
    const events = read.events.filter((e) => e.course === course && Object.prototype.hasOwnProperty.call(TEACHER_TYPES, e.type));
    const student = String(manifest.student ?? "");
    const desk = { events: [] as StudyEvent[], invalid: [] as string[], truncated: 0 };
    const member = `students/${student}/${course}/events-${DESKTOP_DEVICE}.jsonl`;
    if (student && entries[member] && SAFE_ENTRY(member)) readJsonl(entries[member], member, desk);
    const desktop = desk.events.filter(
      (e) => e.device === DESKTOP_DEVICE && e.course === course && e.student === student && Object.prototype.hasOwnProperty.call(STUDENT_TYPES, e.type),
    );
    const ds = typeof manifest.desktop_start_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(manifest.desktop_start_date) ? manifest.desktop_start_date : null;
    bundles.push({ course, student, generated_at: manifest.generated_at ?? null, events, desktop, desktopStart: ds, file: f.name });
  }
  return { bundles, problems };
}

/** Apply teacher grade/note events of one course to this phone's state. Caller flushes. */
export function applyTeacherEvents(engine: StudyEngine, state: SqlStateStore, course: string, events: StudyEvent[]): ApplyResult {
  const res: ApplyResult = { grades: 0, notes: 0, already: 0, skipped: 0 };
  const mine = events.filter((e) => e.course === course).sort(cmpEvents);
  const latest = new Map<string, StudyEvent>();
  for (const g of mine) if (g.type === "grade") latest.set(String(g.data.answer_event_id), g);
  const now = engine.clock.now();
  for (const e of mine) {
    if (state.teacherEventApplied(e.id)) {
      res.already++;
      continue;
    }
    if (e.type === "grade") {
      if (latest.get(String(e.data.answer_event_id)) !== e) {
        state.markTeacherEvent(e.id, e.type, now); // superseded by a later grade in the same file
        continue;
      }
      const aid = state.answerIdForEvent(String(e.data.answer_event_id));
      const row = aid !== null ? state.answer(aid) : null;
      const student = row ? state.students().find((s) => s.id === row.student_id) : undefined;
      if (!row || !student || student.slug !== e.student || engine.content.question(row.question_id) === null) {
        res.skipped++;
        continue;
      }
      const score = Number(e.data.score);
      const feedback = sliceCp(String(e.data.feedback ?? ""), 5000);
      if (VALID_SCORES.includes(score)) engine.gradeAnswer(row.id, score, feedback, "teacher");
      else {
        // not a desktop `grade` score: applied verbatim, as events.apply_grades does
        state.updateAnswer(row.id, { mirrored: row.mirrored === 1 ? 2 : row.mirrored, score: applyHintCap(score, Boolean(row.hint_used)), feedback, grader: "teacher", graded_at: now, feedback_seen: 0 });
        if (row.exam_attempt_id !== null) engine.recomputeAttempt(row.exam_attempt_id, row.student_id);
        engine.mirror(student.slug);
      }
      state.markTeacherEvent(e.id, e.type, now);
      res.grades++;
    } else if (e.type === "note") {
      const student = engine.getStudent(e.student);
      const body = String(e.data.body_md ?? "");
      if (!student || !body.trim()) {
        res.skipped++;
        continue;
      }
      const sub = typeof e.data.subtopic === "string" && e.data.subtopic ? e.data.subtopic : null;
      engine.addTutorNote(student, sub, body);
      state.markTeacherEvent(e.id, e.type, now);
      res.notes++;
    }
  }
  return res;
}

/**
 * Answers made before the phone remembered their event ids (app versions before feedback
 * support): match them to this device's `answer` events by question and response, in order.
 */
export function backfillAnswerEvents(state: SqlStateStore): number {
  let n = 0;
  for (const s of state.students()) {
    const evs = state.deviceEvents(s.slug).filter((e) => e.type === "answer");
    const mapped = new Set(state.answers(s.id).map((a) => state.answerEventId(a.id)).filter(Boolean));
    const free = state
      .answers(s.id)
      .filter((a) => state.answerEventId(a.id) === null)
      .sort((a, b) => a.id - b.id);
    for (const e of evs) {
      if (mapped.has(e.id)) continue;
      const i = free.findIndex((a) => a.question_id === e.data.question_id && sliceCp(a.response, 500) === String(e.data.answer ?? ""));
      if (i < 0) continue;
      state.setAnswerEvent(free[i].id, e.id);
      free.splice(i, 1);
      n++;
    }
  }
  return n;
}
