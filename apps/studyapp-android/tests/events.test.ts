import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  answerRecords,
  applyGrades,
  DeviceLog,
  engineEventSink,
  eventErrors,
  lessonsCompleted,
  makeEvent,
  merge,
  pendingAnswers,
  readJsonl,
  readStudent,
  readTeacher,
  type StudyEvent,
  TEACHER_DEVICE,
  toJsonl,
} from "../src/core/events";
import { compute } from "../src/core/progress";
import { StudyEngine } from "../src/core/sessions";
import { type ContentDump, MemoryContentStore, MemoryStateStore } from "../src/core/store";
import { golden, goldenPath, TestClock } from "./helpers";

const C = "demo";
const S = "ann-lee";

function clockFrom(start = "2026-11-20T08:00:00Z") {
  let t = Date.parse(start);
  return () => {
    t += 30_000;
    return new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");
  };
}
let idn = 0;
const ids = () => `id-${String(++idn).padStart(4, "0")}`;

const answer = (qid: string, sub: string, score: number | null, extra: Record<string, unknown> = {}) => ({
  subtopic: sub, question_id: qid, type: "mcq", difficulty: 1, score, answer: "A", feedback: "", source: "android", lesson: "L01", hint_used: false, ...extra,
});

describe("event schema v1", () => {
  it("makeEvent validates like events.py", () => {
    const e = makeEvent("answer", { course: C, student: S, device: "d", seq: 1, data: answer("Q", "ST01", 1), ts: "2026-11-20T08:00:00Z" });
    expect(eventErrors(e)).toEqual([]);
    expect(e.session).toBeNull();
    expect(() => makeEvent("answer", { course: C, student: S, device: "d", seq: 1, data: { question_id: "Q" } })).toThrow(/data.subtopic missing/);
    expect(() => makeEvent("grade", { course: C, student: S, device: TEACHER_DEVICE, seq: 1, data: { answer_event_id: "x", score: null, feedback: "" } })).toThrow(/cannot be null/);
    expect(eventErrors({ ...e, v: 2 })).toEqual(["unsupported schema version v=2"]);
    expect(eventErrors({ ...e, seq: -1 })).toContain("'seq' must be a non-negative integer");
    expect(eventErrors({ ...e, ts: "yesterday" })).toContain("'ts' is not an ISO-8601 timestamp");
    expect(eventErrors({ ...e, type: "zzz" })).toEqual(["unknown type 'zzz'"]);
    expect(eventErrors({ ...e, data: { ...e.data, score: 2 } })).toContain("data.score must be null or a number 0..1");
    expect(eventErrors({ ...e, data: { ...e.data, difficulty: 4 } })).toContain("data.difficulty must be 1, 2 or 3");
  });

  it("a teacher grade on a hinted answer is capped at 0.5 (flag or hint event)", () => {
    const d = new DeviceLog("phone-a", S, C, clockFrom(), ids);
    d.startSession(1, 1);
    const flagged = d.append("answer", answer("L01-Q4", "ST02", null, { hint_used: true }));
    d.append("hint", { question_id: "L01-Q3" });
    const byEvent = d.append("answer", answer("L01-Q3", "ST02", null));
    const plain = d.append("answer", answer("L01-Q1", "ST01", null));
    const grades = [flagged, byEvent, plain].map((e, i) =>
      makeEvent("grade", { course: C, student: S, device: TEACHER_DEVICE, seq: i + 1, data: { answer_event_id: e.id, score: 1, feedback: "" } }));
    const log = readStudent(S, C, [{ name: "events-phone-a.jsonl", content: d.toJsonl() }], grades);
    expect(log.events.filter((e) => e.type === "answer").map((e) => e.data.score)).toEqual([0.5, 0.5, 1]);
  });

  it("two devices: merge, dedupe, order, truncated line, invalid line, latest grade wins", () => {
    const now = clockFrom();
    const a = new DeviceLog("phone-a", S, C, now, ids);
    const b = new DeviceLog("tablet-b", S, C, now, ids);
    a.startSession(1, 1);
    b.startSession(1, 1);
    a.append("answer", answer("L01-Q1", "ST01", 1));
    const pend = b.append("answer", answer("L01-Q4", "ST02", null, { type: "explain", difficulty: 2 }));
    a.append("lesson_done", { lesson: "L01" });
    b.append("lesson_done", { lesson: "L01" });
    a.finishSession({});
    const grades = [
      makeEvent("grade", { course: C, student: S, device: TEACHER_DEVICE, seq: 2, ts: "2026-11-21T09:00:00Z", session: pend.session, data: { answer_event_id: pend.id, score: 1, feedback: "late" } }),
      makeEvent("grade", { course: C, student: S, device: TEACHER_DEVICE, seq: 1, ts: "2026-11-21T08:00:00Z", session: pend.session, data: { answer_event_id: pend.id, score: 0.5, feedback: "early" } }),
    ];
    const aText = a.toJsonl() + '{"v":1,"id":"trunc';                              // caught mid-upload
    const bLines = b.toJsonl().split("\n");
    const bText = [bLines[0], bLines[1], "{bad}", bLines[1], ...bLines.slice(2)].join("\n");   // dup + invalid
    const foreign = makeEvent("hint", { course: "other", student: S, device: "x", seq: 1, data: { question_id: "Q" } });
    const log = readStudent(S, C, [
      { name: "events-tablet-b.jsonl", content: bText },
      { name: "events-phone-a.jsonl", content: aText + "" },
      { name: "events-x.jsonl", content: toJsonl([foreign]) },
    ], grades);
    expect(log.files).toBe(3);
    expect(log.truncated).toBe(1);
    expect(log.invalid).toEqual(["events-tablet-b.jsonl:3: not valid JSON"]);
    expect(log.duplicates).toBe(1);
    expect(log.foreign).toBe(1);
    expect(log.events.length).toBe(a.events.length + b.events.length);
    const order = log.events.map((e) => [e.ts, e.device, e.seq].join("|"));
    expect(order).toEqual([...order].sort());
    const graded = log.events.find((e) => e.id === pend.id)!;
    expect(graded.data.score).toBe(1);
    expect(graded.data.feedback).toBe("late");
    expect(graded._grade).toBe(grades[0].id);
    expect(pendingAnswers(log.events)).toEqual([]);
    expect(lessonsCompleted(log.events)).toEqual(["L01"]);
    const recs = answerRecords(log.events);
    expect(recs.map((r) => [r.question_id, r.score, r.session])).toEqual([["L01-Q1", 1, 1], ["L01-Q4", 1, 2]]);   // b's colliding "session 1" becomes 2, as on the desktop
    // idempotent: merging the same files twice changes nothing
    const again = merge([...log.events, ...log.events]);
    expect(again.events).toEqual(log.events);
    expect(again.duplicates).toBe(log.events.length);
  });

  it("grades only touch answer events", () => {
    const e = makeEvent("hint", { course: C, student: S, device: "d", seq: 1, data: { question_id: "Q" } });
    const g = makeEvent("grade", { course: C, student: S, device: TEACHER_DEVICE, seq: 1, data: { answer_event_id: e.id, score: 1, feedback: "" } });
    expect(applyGrades([e], [g])).toEqual([e]);
  });
});

describe("desktop parity (apps/studyapp/tests/drive_sim.py → events.py / drive.py sync_course)", () => {
  const g = golden<any>("drive_sim.json");
  const root = goldenPath("drive_sim");
  const read = (p: string) => readFileSync(join(root, ...p.split("/")));
  const evDir = `students/${g.student}/${g.course}`;
  const files = readdirSync(join(root, ...evDir.split("/"))).map((name) => ({ name, content: read(`${evDir}/${name}`) }));
  const teacher = readTeacher(["grades.jsonl", "notes.jsonl"].map((n) => ({ name: n, content: read(`teacher/${g.course}/${n}`) })));
  const log = readStudent(g.student, g.course, files, teacher.events.filter((e) => e.student === g.student));

  it("reads the teacher files like events.read_teacher", () => {
    expect({ events: teacher.events, invalid: teacher.invalid, truncated: teacher.truncated }).toEqual(g.teacher);
  });
  it("reads the student's device files like events.read_student", () => {
    expect({ events: log.events, files: log.files, duplicates: log.duplicates, invalid: log.invalid, truncated: log.truncated, foreign: log.foreign }).toEqual(g.log);
  });
  it("progress from merged events equals the desktop's progress after sync-drive", () => {
    const recs = answerRecords(log.events, new MemoryContentStore(golden<ContentDump>("content.json")));
    expect(recs.length).toBe(g.desktop_mirror.length);
    const pick = (r: any) => [r.ts, r.question_id, r.subtopic, r.type, r.difficulty, r.score, r.lesson, r.session];
    expect(recs.map(pick)).toEqual(g.desktop_mirror.map(pick));
    const p = compute({ subtopics: g.plan_subtopics, answers: recs, lessonsCompleted: lessonsCompleted(log.events), today: g.today, updated: g.updated });
    expect(p.subtopics).toEqual(g.desktop_progress.subtopics);
    expect(p.summary).toEqual(g.desktop_progress.summary);
  });
});

function python(): string | null {
  for (const exe of ["python", "python3"]) {
    const r = spawnSync(exe, ["--version"], { encoding: "utf-8" });
    if (r.status === 0) return exe;
  }
  return null;
}
const PY = python();
const PROJECT_ROOT = fileURLToPath(new URL("../../../", import.meta.url));

describe.skipIf(!PY)("cross-check: events written by the TS engine parse with the Python reader", () => {
  it("apps.studyapp.events.read_jsonl accepts every line and sees the same events", () => {
    const content = golden<ContentDump>("content.json");
    const clock = new TestClock("2026-11-20T09:00:00");
    const log = new DeviceLog("phone-a", S, C, clockFrom());
    const sink = engineEventSink(log);
    const eng = new StudyEngine(new MemoryContentStore(content), new MemoryStateStore(), clock, { onEvent: (e) => void sink(e) });
    const [st] = eng.ensureStudent("Ann Lee");
    const { session } = eng.startOrResume(st, true);
    eng.requestHint(st, session.id, "L01-Q3");
    for (let i = 0; i < 100; i++) {
      const it = eng.nextItem(session.id);
      if (!it) break;
      if (it.kind === "question") eng.answerItem(session.id, it.id, i % 3 ? "A" : "free text");
      else if (it.kind === "exam") {
        const a = eng.startExam(st, session.id, it.ref_id);
        eng.submitExam(a.attempt_id, Object.fromEntries(a.questions.map((q) => [q, "true"])));
      } else eng.completeItem(session.id, it.id);
    }
    eng.finishSession(session.id);
    const evs: StudyEvent[] = log.events;
    expect(new Set(evs.map((e) => e.type))).toEqual(new Set(["session_start", "hint", "answer", "exam_submit", "lesson_done", "session_finish"]));
    const dir = mkdtempSync(join(tmpdir(), "studyapp-ev-"));
    const file = join(dir, "events-phone-a.jsonl");
    writeFileSync(file, log.toJsonl(), "utf-8");
    const code = [
      "import json, sys",
      "from pathlib import Path",
      "from apps.studyapp import events as ev",
      "r = ev.read_jsonl(Path(sys.argv[1]))",
      "m, d = ev.merge(r.events)",
      "print(json.dumps({'invalid': r.invalid, 'truncated': r.truncated, 'ids': [e['id'] for e in m], 'dups': d}))",
    ].join("\n");
    const out = JSON.parse(execFileSync(PY!, ["-c", code, file], { cwd: PROJECT_ROOT, encoding: "utf-8" }));
    expect(out.invalid).toEqual([]);
    expect(out.truncated).toBe(0);
    expect(out.dups).toBe(0);
    expect(out.ids).toEqual(merge(readJsonl(log.toJsonl()).events).events.map((e) => e.id));
    expect(out.ids.length).toBe(evs.length);
  });
});
