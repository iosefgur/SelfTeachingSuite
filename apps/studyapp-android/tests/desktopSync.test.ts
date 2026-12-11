/**
 * Progress made on the PC reaches the phone (feedback zip v2, member events-desktop.jsonl):
 * parity with the PC's own progress (golden from the real Python code), idempotent re-import,
 * never in the phone's own log, grades for PC answers, v1 files still accepted, and the full round
 * trip through the real desktop commands (phone + PC study → sync-drive → feedback zip → phone).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { zipSync } from "fflate";
import { afterAll, describe, expect, it } from "vitest";
import { makeEvent, readStudent, type StudyEvent, toJsonl } from "../src/core/events";
import { type ContentDump, utf8 } from "../src/core/store";
import { CourseRuntime } from "../src/app/courseRuntime";
import { utcToLocal } from "../src/app/desktopEvents";
import { parseFeedbackFiles } from "../src/app/feedback";
import { buildProgressZip } from "../src/app/progressExport";
import { golden, TestClock } from "./helpers";
import { contentDb, NodeSqlDriver } from "./sqlHelpers";

const content = golden<ContentDump>("content.json");
const G = golden("desktop_sync.json");
const DEVICE = "3f2b9c1e-aaaa-4bbb-8ccc-123456789abc";
const opts = { startDate: G.student.start_date, offsetMinutes: G.offset_minutes };

async function open(stateDb: DatabaseSync, clock = new TestClock(G.now)) {
  let n = 0;
  return CourseRuntime.open({
    content: new NodeSqlDriver(contentDb(content)),
    state: new NodeSqlDriver(stateDb),
    slug: "demo",
    title: "Graph basics",
    device: DEVICE,
    clock,
    utc: () => `2026-11-02T08:${String(Math.floor(n / 60) % 60).padStart(2, "0")}:${String(n++ % 60).padStart(2, "0")}Z`,
  });
}

const progressView = (p: any) => ({ lessons_completed: [...p.lessons_completed].sort(), summary: p.summary, subtopics: p.subtopics });
const noId = (r: any) => {
  const { answer_id: _a, ...rest } = r;
  return rest;
};

function v2Zip(student: string, events: StudyEvent[], desktop: StudyEvent[], start: string | null = null, course = "demo"): Uint8Array {
  return zipSync({
    "manifest.json": utf8.encode(JSON.stringify({ kind: "study-feedback", v: 2, course, student, generated_at: "2026-11-05T10:00:00Z", desktop_events: desktop.length, desktop_start_date: start })),
    [`teacher/${course}/grades.jsonl`]: utf8.encode(toJsonl(events.filter((e) => e.type === "grade"))),
    [`teacher/${course}/notes.jsonl`]: utf8.encode(toJsonl(events.filter((e) => e.type === "note"))),
    [`students/${student}/${course}/events-desktop.jsonl`]: utf8.encode(toJsonl(desktop)),
  });
}

describe("PC progress on the phone (golden from the real desktop)", () => {
  it("reproduces the PC's progress, mirror, sessions and exams exactly", async () => {
    const rt = await open(new DatabaseSync(":memory:"));
    const r = await rt.applyDesktop("ann-lee", "Ann Lee", G.events, opts);
    const types = (t: string) => G.events.filter((e: StudyEvent) => e.type === t).length;
    expect(r).toEqual({
      sessions: types("session_start"), answers: types("answer"), updated: 0, exams: types("exam_submit"),
      lessons: types("lesson_done"), hints: types("hint"), already: 0, skipped: 0,
    });
    const prog: any = await rt.request("/api/students/ann-lee/progress", {}, "ann-lee");
    expect(progressView(prog)).toEqual(progressView(G.desktop_progress));
    const s = rt.api.engine.getStudent("ann-lee")!;
    // the same records (append order may differ: the PC appends a later-graded answer when it is graded)
    const byTs = (a: any, b: any) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : a.question_id < b.question_id ? -1 : 1);
    expect(rt.state.mirrorRecords("ann-lee").map(noId).sort(byTs)).toEqual(G.desktop_mirror.map(noId).sort(byTs));
    expect(rt.state.sessions(s.id).map((x) => ({ number: x.number, plan_day: x.plan_day, started_at: x.started_at, ended_at: x.ended_at })))
      .toEqual(G.sessions);
    expect(rt.state.attempts(s.id).map((a) => ({ exam_id: a.exam_id, started_at: a.submitted_at, submitted_at: a.submitted_at, score: a.score })))
      .toEqual(G.attempts.map((a: any) => ({ ...a, started_at: a.submitted_at })));
    expect(rt.state.hints(s.id)).toHaveLength(G.hints);
    const d: any = await rt.request("/api/students/ann-lee", {}, "ann-lee");
    expect(d.pending_grading).toBe(G.pending);
    expect(d.student.start_date).toBe(G.student.start_date);
    expect(d.active_session).toBeNull(); // PC sessions are history, never resumed here
    const h: any = await rt.request("/api/students/ann-lee/history", {}, "ann-lee");
    expect(h.exams.map((e: any) => e.score)).toEqual(G.attempts.map((a: any) => a.score).reverse());
  });

  it("is idempotent, never enters the phone's own log, and survives a restart", async () => {
    const stateDb = new DatabaseSync(":memory:");
    const rt = await open(stateDb);
    await rt.applyDesktop("ann-lee", "Ann Lee", G.events, opts);
    const snap = JSON.stringify(await rt.request("/api/students/ann-lee", {}, "ann-lee"));
    const again = await rt.applyDesktop("ann-lee", "Ann Lee", G.events, opts);
    expect(again).toMatchObject({ sessions: 0, answers: 0, updated: 0, exams: 0, lessons: 0, hints: 0, already: G.events.length });
    const rt2 = await open(stateDb);
    expect((await rt2.applyDesktop("ann-lee", "Ann Lee", G.events, opts)).already).toBe(G.events.length);
    expect(JSON.stringify(await rt2.request("/api/students/ann-lee", {}, "ann-lee"))).toBe(snap);
    expect(rt2.log("ann-lee").events).toEqual([]);
    expect(rt2.state.deviceEvents("ann-lee")).toEqual([]);
    expect(rt2.eventFiles().every((f) => f.count === 0)).toBe(true);
  });

  it("merges with the phone's own study: numbers don't clash, the phone session is untouched", async () => {
    const rt = await open(new DatabaseSync(":memory:"), new TestClock("2026-11-01T08:00:00"));
    await rt.request("/api/students", { method: "POST", body: JSON.stringify({ name: "Ann Lee" }) });
    const s0: any = await rt.request("/api/students/ann-lee/sessions", { method: "POST", body: "{}" }, "ann-lee");
    const own = rt.log("ann-lee").events.length;
    await rt.applyDesktop("ann-lee", "Ann Lee", G.events, opts);
    const s = rt.api.engine.getStudent("ann-lee")!;
    const numbers = rt.state.sessions(s.id).map((x) => x.number);
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(rt.api.engine.activeSession(s.id)!.id).toBe(s0.session_id);
    expect(rt.log("ann-lee").events.length).toBe(own);
    // the earlier start (the phone's, 2026-11-01) is kept
    expect(s.start_date).toBe("2026-11-01");
  });

  it("takes the PC's earlier start date for the plan day", async () => {
    const rt = await open(new DatabaseSync(":memory:"), new TestClock("2026-11-05T08:00:00"));
    await rt.request("/api/students", { method: "POST", body: JSON.stringify({ name: "Ann Lee" }) });
    await rt.applyDesktop("ann-lee", "Ann Lee", G.events, opts);
    const d: any = await rt.request("/api/students/ann-lee", {}, "ann-lee");
    expect(d.student.start_date).toBe(G.student.start_date);
    expect(d.plan_day).toBe(4);
  });

  it("updates an answer graded on the PC later, and applies grades that reference PC answers", async () => {
    const rt = await open(new DatabaseSync(":memory:"));
    await rt.applyDesktop("ann-lee", "Ann Lee", G.events, opts);
    const pend = G.events.find((e: StudyEvent) => e.type === "answer" && e.data.score === null)!;
    const before: any = await rt.request("/api/students/ann-lee/progress", {}, "ann-lee");
    // a later file: the same event id, now scored on the PC
    const later = G.events.map((e: StudyEvent) => (e.id === pend.id ? { ...e, data: { ...e.data, score: 1, feedback: "Good." } } : e));
    const r = await rt.applyDesktop("ann-lee", "Ann Lee", later, opts);
    expect(r.updated).toBe(1);
    const aid = rt.state.answerIdForEvent(pend.id)!;
    expect(rt.state.answer(aid)).toMatchObject({ score: 1, grader: "teacher", feedback_seen: 0 });
    const after: any = await rt.request("/api/students/ann-lee/progress", {}, "ann-lee");
    expect(after.summary.answers).toBe(before.summary.answers + 1);
    // a teacher grade event for a PC answer works like one for a phone answer
    const g = makeEvent("grade", { course: "demo", student: "ann-lee", device: "teacher", seq: 1, ts: "2026-11-05T10:00:00Z", data: { answer_event_id: pend.id, score: 0.5, feedback: "Half." } });
    expect(await rt.applyTeacher([g])).toEqual({ grades: 1, notes: 0, already: 0, skipped: 0 });
    expect(rt.state.answer(aid)).toMatchObject({ score: 0.5, grader: "teacher", feedback: "Half." });
    // the re-grade replaces the old score in progress and does not count as another answer
    const mine = rt.state.mirrorRecords("ann-lee").filter((r) => r.answer_id === aid);
    expect(mine.map((r) => [r.score, r.regrade ?? false])).toEqual([[1, false], [0.5, true]]);
    const regraded: any = await rt.request("/api/students/ann-lee/progress", {}, "ann-lee");
    expect(regraded.summary.answers).toBe(after.summary.answers);
    expect(regraded.summary.overall_accuracy).toBeLessThan(after.summary.overall_accuracy);
  });

  it("reads v2 feedback files and still accepts v1 files", () => {
    const g = makeEvent("grade", { course: "demo", student: "ann-lee", device: "teacher", seq: 1, ts: "2026-11-05T10:00:00Z", data: { answer_event_id: "x", score: 1, feedback: "ok" } });
    const fake = makeEvent("answer", { course: "demo", student: "ann-lee", device: "phone", seq: 1, ts: "2026-11-05T10:00:00Z", data: G.events.find((e: StudyEvent) => e.type === "answer")!.data });
    const v2 = parseFeedbackFiles([{ name: "demo.feedback.zip", bytes: v2Zip("ann-lee", [g], [...G.events, fake], "2026-11-02") }]);
    expect(v2.problems).toEqual([]);
    expect(v2.bundles[0].desktop).toHaveLength(G.events.length); // only device "desktop" events
    expect(v2.bundles[0].desktopStart).toBe("2026-11-02");
    expect(v2.bundles[0].events).toHaveLength(1);
    const v1 = zipSync({
      "manifest.json": utf8.encode(JSON.stringify({ kind: "study-feedback", v: 1, course: "demo", student: "ann-lee", generated_at: "x" })),
      "teacher/demo/grades.jsonl": utf8.encode(toJsonl([g])),
      "teacher/demo/notes.jsonl": utf8.encode(""),
    });
    const p1 = parseFeedbackFiles([{ name: "demo.feedback.zip", bytes: v1 }]);
    expect(p1.problems).toEqual([]);
    expect(p1.bundles[0]).toMatchObject({ desktop: [], desktopStart: null });
    expect(p1.bundles[0].events).toHaveLength(1);
  });

  it("refuses another student's PC history, and readers never take PC events as a device log", async () => {
    const rt = await open(new DatabaseSync(":memory:"));
    await expect(rt.applyDesktop("ann-lee", "Bob", G.events, opts)).rejects.toThrow(/not the student/);
    const r = await rt.applyDesktop("ann-lee", "Ann Lee", G.events.map((e: StudyEvent) => ({ ...e, student: "bob" })), opts);
    expect(r.answers).toBe(0);
    expect(r.skipped).toBe(G.events.length);
    const log = readStudent("ann-lee", "demo", [{ name: "students/ann-lee/demo/events-desktop.jsonl", content: toJsonl(G.events.map((e: StudyEvent) => ({ ...e, student: "ann-lee" }))) }]);
    expect(log.events).toEqual([]);
  });

  it("converts UTC event times to the local time the PC stored", () => {
    expect(utcToLocal("2026-12-03T23:30:00Z", 120)).toBe("2026-12-04T01:30:00");
    expect(utcToLocal("2026-12-04T01:30:00", 120)).toBe("2026-12-04T01:30:00");
  });
});

// ---------------------------------------------------------------- the real desktop, end to end

function python(): string | null {
  for (const exe of ["python", "python3"]) if (spawnSync(exe, ["--version"], { encoding: "utf-8" }).status === 0) return exe;
  return null;
}
const PY = python();
const PROJECT_ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const work = mkdtempSync(join(tmpdir(), "studyapp-desktop-"));
afterAll(() => rmSync(work, { recursive: true, force: true }));

describe.skipIf(!PY)("round trip: phone + PC study → sync-drive → feedback zip → phone shows the PC's progress", () => {
  it("ends with the same progress on the phone as on the PC", async () => {
    const stateDb = new DatabaseSync(":memory:");
    const clock = new TestClock("2026-11-02T09:00:00");
    const rt = await open(stateDb, clock);
    // the phone: a few answers
    await rt.request("/api/students", { method: "POST", body: JSON.stringify({ name: "Ann" }) });
    const s: any = await rt.request("/api/students/ann/sessions", { method: "POST", body: "{}" }, "ann");
    for (let i = 0, answered = 0; i < 50 && answered < 2; i++) {
      const it: any = await rt.request(`/api/sessions/${s.session_id}/next`, {}, "ann");
      if (it.kind === "done" || it.kind === "exam") break;
      if (it.kind === "question") {
        await rt.request(`/api/questions/${it.question.id}/answer`, { method: "POST", body: JSON.stringify({ session_id: s.session_id, item_id: it.item_id, response: "A" }) }, "ann");
        answered++;
      } else await rt.request(`/api/sessions/${s.session_id}/items/${it.item_id}/done`, { method: "POST" }, "ann");
    }
    const ownLog = rt.log("ann").events.length;
    const rows = rt.log("ann").events.map((e) => ({ student: "ann", event: JSON.stringify(e) }));
    const z = buildProgressZip({ studentName: "Ann", studentSlug: "ann", device: DEVICE, utc: "2026-11-02T10:00:00Z", courses: [{ course: "demo", rows }] });
    const downloads = join(work, "Downloads");
    mkdirSync(downloads, { recursive: true });
    writeFileSync(join(downloads, z.name), z.bytes);

    // the PC: sync the phone's file, study the same course on the PC as "Ann", sync again
    const out = JSON.parse(
      execFileSync(PY!, ["apps/studyapp-android/tests/roundtrip_desktop.py", work, downloads, "Ann"], { cwd: PROJECT_ROOT, encoding: "utf-8" })
        .trim().split("\n").at(-1)!,
    );
    expect(out.desktop_events).toBeGreaterThan(0);
    const fb = parseFeedbackFiles([{ name: "demo.feedback.zip", bytes: new Uint8Array(readFileSync(out.feedback)) }]);
    expect(fb.problems).toEqual([]);
    expect(fb.bundles[0].desktop.length).toBe(out.desktop_events);

    clock.t = out.now; // compare on the same day
    const r = await rt.applyDesktop("ann", "Ann", fb.bundles[0].desktop, { startDate: fb.bundles[0].desktopStart });
    expect(r.answers).toBe(out.desktop_answers);
    await rt.applyTeacher(fb.bundles[0].events);
    const prog: any = await rt.request("/api/students/ann/progress", {}, "ann");
    expect(progressView(prog)).toEqual(progressView(out.progress));
    expect(rt.log("ann").events.length).toBe(ownLog); // nothing goes back to the PC
  });
});
