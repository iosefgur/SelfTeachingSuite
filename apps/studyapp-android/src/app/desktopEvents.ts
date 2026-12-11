/**
 * Progress made on the PC, on the phone. The teacher's PC puts the student's desktop study history into
 * the feedback file (`students/<s>/<course>/events-desktop.jsonl`, v1 events with device "desktop",
 * apps/studyapp/drive.py desktop_events). "Get teacher feedback" applies them to the local state, so the
 * dashboard, mastery, due repetitions (same formulas: core/progress.ts), lessons done, exam results and
 * history show one progress across PC and phone:
 *  - session_start/finish → a finished session (history only, never resumed on the phone);
 *  - answer → an answer row (answers.event_id = the desktop event id, so teacher grades find it), mirrored
 *    like the desktop's answers.jsonl; a later file with a new score (graded on the PC) updates it;
 *  - hint, lesson_done, exam_submit (the exam's answers are linked, its score recomputed).
 * Applied ids are remembered (desktop_events), so importing a file again changes nothing, and none of
 * this goes into the phone's own device_events log — it is never sent back to the PC.
 */
import { DESKTOP_DEVICE, type StudyEvent, STUDENT_TYPES } from "../core/events";
import { cmpSqlText, sliceCp } from "../core/py";
import type { StudyEngine } from "../core/sessions";
import type { AnswerRow, StudentRow } from "../core/store";
import type { SqlStateStore } from "./sqlStore";

export interface DesktopApplyResult {
  sessions: number;
  answers: number;
  /** answers whose score changed since an earlier import (graded on the PC) */
  updated: number;
  exams: number;
  lessons: number;
  hints: number;
  /** already applied by an earlier import */
  already: number;
  /** not applicable (unknown question, foreign event, …) */
  skipped: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * An event timestamp (UTC "…Z") as the local time the desktop stored ("2026-11-23T10:00:00"), as the
 * phone's own rows are stored. `offsetMinutes` fixes the zone (tests); default: this phone's zone.
 */
export function utcToLocal(ts: string, offsetMinutes?: number): string {
  if (!/(Z|[+-]\d{2}:?\d{2})$/.test(ts)) return ts.slice(0, 19);
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts.slice(0, 19);
  if (offsetMinutes !== undefined) {
    const t = new Date(d.getTime() + offsetMinutes * 60_000);
    return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}T${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`;
  }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const answerSig = (d: Record<string, any>) => JSON.stringify([d.score ?? null, sliceCp(String(d.feedback ?? ""), 5000)]);

export interface DesktopApplyOptions {
  /** the student's start date on the PC (feedback manifest desktop_start_date) */
  startDate?: string | null;
  /** fixed UTC offset for the local times (tests); default: the phone's zone */
  offsetMinutes?: number;
}

/**
 * Apply one student's desktop events (from a feedback file) to this phone's state. The student must
 * exist (the caller creates it from the phone's profile name). Caller flushes.
 */
export function applyDesktopEvents(
  engine: StudyEngine,
  state: SqlStateStore,
  course: string,
  student: StudentRow,
  events: StudyEvent[],
  opts: DesktopApplyOptions = {},
): DesktopApplyResult {
  const res: DesktopApplyResult = { sessions: 0, answers: 0, updated: 0, exams: 0, lessons: 0, hints: 0, already: 0, skipped: 0 };
  const now = engine.clock.now();
  const local = (ts: string) => utcToLocal(ts, opts.offsetMinutes);
  const mine = events
    .filter((e) => e.device === DESKTOP_DEVICE && e.course === course && e.student === student.slug && Object.prototype.hasOwnProperty.call(STUDENT_TYPES, e.type))
    .sort((a, b) => a.seq - b.seq);
  res.skipped += events.length - mine.length;

  // start date / plan day: the earlier of the phone's and the PC's start
  const starts = [opts.startDate, ...mine.map((e) => local(e.ts).slice(0, 10))].filter((x): x is string => !!x && /^\d{4}-\d{2}-\d{2}$/.test(x));
  const earliest = starts.sort(cmpSqlText)[0];
  if (earliest && cmpSqlText(earliest, student.start_date) < 0) state.updateStudent(student.id, { start_date: earliest });

  // desktop session uuid → local session id (from earlier imports too)
  const sessionOf = (uuid: string | null): number | null => {
    if (!uuid) return null;
    const r = state.desktopEvent(`session:${uuid}`);
    return r ? r.row_id : null;
  };
  const touched = new Set<number>(); // attempts to recompute

  for (const e of mine) {
    const d = e.data;
    const applied = state.desktopEvent(e.id);
    if (e.type === "answer") {
      if (applied) {
        const sig = answerSig(d);
        const row = applied.row_id !== null ? state.answer(applied.row_id) : null;
        if (applied.sig === sig || !row) {
          res.already++;
          continue;
        }
        // graded on the PC since the last import
        const score = d.score === null || d.score === undefined ? null : Number(d.score);
        state.updateAnswer(row.id, {
          mirrored: row.mirrored === 1 && score !== null ? 2 : row.mirrored,
          score,
          feedback: sliceCp(String(d.feedback ?? ""), 5000),
          grader: score === null ? null : typeof d.grader === "string" && d.grader ? d.grader : row.score === null ? "teacher" : row.grader,
          graded_at: score === null ? null : now,
          // a new teacher grade is shown as new feedback; the student's own (self) grade is not
          feedback_seen: score !== null && row.score === null && d.grader !== "self" && d.grader !== "auto" ? 0 : row.feedback_seen,
        });
        if (row.exam_attempt_id !== null) touched.add(row.exam_attempt_id);
        state.markDesktopEvent(e.id, e.type, row.id, sig, now);
        res.updated++;
        continue;
      }
      const q = engine.content.question(String(d.question_id));
      if (!q) {
        res.skipped++; // a newer course version may have it: not marked, applied after the update
        continue;
      }
      const score = d.score === null || d.score === undefined ? null : Number(d.score);
      const row: Omit<AnswerRow, "id"> = {
        student_id: student.id,
        session_id: sessionOf(e.session),
        question_id: q.id,
        subtopic_id: String(d.subtopic || q.subtopic_id),
        exam_attempt_id: null,
        response: sliceCp(String(d.answer ?? ""), 5000),
        hint_used: d.hint_used ? 1 : 0,
        score,
        grader: score === null ? null : typeof d.grader === "string" && d.grader ? d.grader : "auto",
        feedback: sliceCp(String(d.feedback ?? ""), 5000),
        answered_at: local(e.ts),
        graded_at: score === null ? null : local(e.ts),
        mirrored: 0,
        feedback_seen: 1,
        run_result: null,
      };
      const a = state.insertAnswer(row);
      state.setAnswerEvent(a.id, e.id);
      state.markDesktopEvent(e.id, e.type, a.id, answerSig(d), now);
      res.answers++;
      continue;
    }
    if (applied) {
      res.already++;
      continue;
    }
    if (e.type === "session_start") {
      if (!e.session) {
        res.skipped++;
        continue;
      }
      const taken = new Set(state.sessions(student.id).map((s) => s.number));
      let number = Number.isInteger(d.number) && typeof d.number !== "boolean" ? (d.number as number) : 0;
      if (taken.has(number) || number < 1) number = Math.max(0, ...taken) + 1;
      const s = state.insertSession({
        student_id: student.id,
        number,
        plan_day: Number.isInteger(d.plan_day) ? (d.plan_day as number) : 1,
        started_at: local(e.ts),
        ended_at: null,
        status: "finished", // history: a PC session is never resumed on the phone
        start_snapshot: "{}",
      });
      state.markDesktopEvent(`session:${e.session}`, "session", s.id, "", now);
      state.markDesktopEvent(e.id, e.type, s.id, "", now);
      res.sessions++;
    } else if (e.type === "session_finish") {
      const sid = sessionOf(e.session);
      if (sid === null) {
        res.skipped++;
        continue;
      }
      const s = state.session(sid);
      if (s && s.ended_at === null) state.updateSession(sid, { ended_at: local(e.ts) });
      state.markDesktopEvent(e.id, e.type, sid, "", now);
    } else if (e.type === "hint") {
      state.insertHint({ student_id: student.id, session_id: sessionOf(e.session), question_id: String(d.question_id), requested_at: local(e.ts) });
      state.markDesktopEvent(e.id, e.type, null, "", now);
      res.hints++;
    } else if (e.type === "lesson_done") {
      engine.markLessonDone(student.slug, String(d.lesson));
      state.markDesktopEvent(e.id, e.type, null, "", now);
      res.lessons++;
    } else if (e.type === "exam_submit") {
      const examId = String(d.exam_id);
      if (!engine.content.exam(examId)) {
        res.skipped++;
        continue;
      }
      const sid = sessionOf(e.session);
      const at = state.insertAttempt({
        student_id: student.id,
        exam_id: examId,
        session_id: sid,
        started_at: local(e.ts),
        submitted_at: local(e.ts),
        score: typeof d.score === "number" ? d.score : null,
      });
      // link this exam's answers (same PC session, latest PC answer per question), as sync-drive does
      const desktopRows = new Set<number>();
      for (const a of state.answers(student.id)) {
        const eid = state.answerEventId(a.id);
        if (eid && state.desktopEvent(eid)?.row_id === a.id) desktopRows.add(a.id);
      }
      for (const qid of [...new Set((Array.isArray(d.answers) ? d.answers : []).map(String))]) {
        const cand = state
          .answers(student.id)
          .filter(
            (a) =>
              desktopRows.has(a.id) &&
              a.question_id === qid &&
              a.exam_attempt_id === null &&
              (a.session_id ?? 0) === (sid ?? 0) &&
              engine.content.question(qid)?.exam_id === examId,
          )
          .sort((x, y) => cmpSqlText(y.answered_at, x.answered_at) || y.id - x.id);
        if (cand.length) state.updateAnswer(cand[0].id, { exam_attempt_id: at.id });
      }
      touched.add(at.id);
      state.markDesktopEvent(e.id, e.type, at.id, "", now);
      res.exams++;
    } else {
      // `run` carries nothing the phone shows
      state.markDesktopEvent(e.id, e.type, null, "", now);
    }
  }
  for (const id of touched) engine.recomputeAttempt(id, student.id);
  if (res.answers || res.updated || res.lessons) engine.mirror(student.slug);
  return res;
}
