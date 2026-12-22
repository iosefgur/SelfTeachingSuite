/**
 * Replays the atomic steps recorded by make_golden.py (run on the real sessions.py /
 * progress_bridge.py over the fixture course) and compares every output and the next item.
 */
import { describe, expect, it } from "vitest";
import { type EngineEvent, repetitionSettings, StudyEngine, sqlLike } from "../src/core/sessions";
import { type ContentDump, MemoryContentStore, MemoryStateStore, type SessionItemRow, type SessionRow, type StudentRow } from "../src/core/store";
import { golden, TestClock } from "./helpers";

const content = golden<ContentDump>("content.json");
const scenarios = golden<{ name: string; steps: { step: any; out: any; next: any }[] }[]>("sessions.json");

const view = (r: SessionItemRow | null) => (r ? { seq: r.seq, kind: r.kind, ref_id: r.ref_id, origin: r.origin, status: r.status } : null);

function replay(steps: { step: any; out: any; next: any }[], events: EngineEvent[] = []) {
  const clock = new TestClock();
  const state = new MemoryStateStore();
  const eng = new StudyEngine(new MemoryContentStore(content), state, clock, { onEvent: (e) => events.push(e) });
  let student: StudentRow | null = null;
  let session: SessionRow | null = null;
  let attempt: number | null = null;
  const items = () => state.items(session!.id).sort((a, b) => a.seq - b.seq || a.id - b.id).map(view);

  steps.forEach(({ step, out, next }, i) => {
    const where = `step ${i} ${JSON.stringify(step)}`;
    let got: unknown = null;
    if (student) student = eng.getStudent(student.slug); // settings may have changed the profile
    switch (step.op) {
      case "clock":
        clock.t = step.now;
        break;
      case "student": {
        const [row, created] = eng.ensureStudent(step.name);
        student = row;
        got = { slug: row.slug, created, start_date: row.start_date };
        break;
      }
      case "start": {
        const r = eng.startOrResume(student!, step.ahead ?? false);
        session = r.session;
        got = { number: r.session.number, plan_day: r.session.plan_day, resumed: r.resumed, status: r.session.status, snapshot: JSON.parse(r.session.start_snapshot), items: items() };
        break;
      }
      case "complete":
        eng.completeItem(session!.id, eng.nextItem(session!.id)!.id);
        break;
      case "answer": {
        const r = eng.answerItem(session!.id, eng.nextItem(session!.id)!.id, step.response);
        got = { status: r.status, score: r.score, feedback: r.feedback, hint_used: r.hint_used, reteach: r.reteach };
        break;
      }
      case "hint":
        got = { available: eng.requestHint(student!, session ? session.id : null, step.qid).available };
        break;
      case "exam_start": {
        const r = eng.startExam(student!, session ? session.id : null, step.exam);
        attempt = r.attempt_id;
        got = { exam: r.exam, questions: r.questions, saved: r.saved };
        break;
      }
      case "exam_save":
        eng.saveExamAnswer(attempt!, step.qid, step.response);
        break;
      case "exam_submit": {
        const r = eng.submitExam(attempt!, step.responses ?? {});
        got = {
          exam: r.exam, score: r.score, passed: r.passed, pending: r.pending, by_subtopic: r.by_subtopic,
          items: r.items.map(({ run_result: _r, ...x }) => x),
        };
        break;
      }
      case "finish":
        got = eng.finishSession(session!.id);
        break;
      case "note":
        got = { note_id: eng.addTutorNote(student!, step.subtopic ?? null, step.text) };
        break;
      case "grade": {
        const a = state.answers(student!.id).filter((x) => x.question_id === step.qid).sort((x, y) => y.id - x.id)[0];
        const r = eng.gradeAnswer(a.id, step.score, step.feedback, "teacher");
        got = { answer_id: a.id, score: r.score, grader: r.grader };
        break;
      }
      case "self_mode":
        state.updateStudent(student!.id, { profile: JSON.stringify({ self_teaching: step.on }) });
        break;
      case "self_grade": {
        const a = state.answers(student!.id).filter((x) => x.question_id === step.qid).sort((x, y) => y.id - x.id)[0];
        const r = eng.selfGrade(a.id, step.score);
        got = { answer_id: a.id, score: r.score, grader: r.grader, feedback: r.feedback };
        break;
      }
      case "insert_item":
        state.insertItems([{ session_id: session!.id, seq: step.seq, kind: step.kind, ref_id: step.ref, status: "todo", origin: step.origin }]);
        break;
      case "settings": {
        const prof = { ...JSON.parse(student!.profile || "{}"), ...step.changes };
        state.updateStudent(student!.id, { profile: JSON.stringify(prof) });
        break;
      }
      case "snooze":
        got = eng.snoozeSubtopic(student!, step.subtopic, step.days);
        break;
      case "unsnooze":
        eng.unsnoozeSubtopic(student!, step.subtopic);
        break;
      case "max_struggling":
        (eng as { maxStrugglingForNew: number }).maxStrugglingForNew = step.n;
        break;
      case "due": {
        const p = eng.progress(student!.slug);
        got = {
          settings: repetitionSettings(student),
          snoozed: eng.snoozeList(student!.id),
          due: eng.effectiveDue(student!, p).map(([k, v]) => [k, v.level, v.repetitions_required]),
        };
        break;
      }
      case "progress": {
        const p = eng.progress(student!.slug);
        got = { lessons_completed: p.lessons_completed, summary: p.summary, subtopics: p.subtopics, updated: p.updated };
        break;
      }
      case "items":
        got = items();
        break;
      case "mirror":
        got = state.mirrorRecords(student!.slug);
        break;
      default:
        throw new Error(`unknown op ${step.op}`);
    }
    expect(got, where).toEqual(out);
    if (session) session = state.session(session.id);
    expect(session ? view(eng.nextItem(session.id)) : null, `${where} → next`).toEqual(next);
  });
  return { eng, state };
}

describe("session builder parity with sessions.py (fixture course)", () => {
  for (const sc of scenarios) {
    it(`${sc.name} (${sc.steps.length} steps)`, () => {
      replay(sc.steps);
    });
  }

  it("emits events for the log (answers, hints, lessons, exams, sessions)", () => {
    const events: EngineEvent[] = [];
    replay(scenarios.find((s) => s.name === "pending_hints_notes_grades")!.steps, events);
    const types = new Set(events.map((e) => e.type));
    expect([...types].sort()).toEqual(["answer", "exam_submit", "hint", "lesson_done", "session_finish", "session_start"]);
    expect(events.some((e) => e.type === "answer" && e.data.score === null)).toBe(true);
    expect(events.filter((e) => e.type === "answer" && e.data.exam_id).length).toBeGreaterThan(0);
  });

  it("errors like Python", () => {
    const { eng, state } = replay(scenarios[0].steps.slice(0, 4));
    const st = state.students()[0];
    const s = eng.activeSession(st.id) ?? eng.startOrResume(st).session;
    expect(() => eng.getItem(s.id, 99999)).toThrow("item not found");
    expect(() => eng.requestHint(st, s.id, "nope")).toThrow("question not found");
    expect(() => eng.startExam(st, s.id, "nope")).toThrow("exam not found");
  });

  it("SQLite LIKE semantics", () => {
    expect(sqlLike("st02", "%ST02%")).toBe(true);
    expect(sqlLike("L01R#0", "%ST02%")).toBe(false);
    expect(sqlLike("STx02", "%ST_02%")).toBe(true);
    expect(sqlLike("a.b", "a.b")).toBe(true);
    expect(sqlLike("axb", "a.b")).toBe(false);
  });
});
