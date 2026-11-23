/**
 * File-based sharing on the phone (no Google API): "Send my progress" (zip name, contents,
 * unsent counter), "Get teacher feedback" (grades applied to the right answers, notes shown in
 * the session, idempotent), course upgrades keeping the student's state, and the full round trip
 * through the real desktop commands (phone events → export zip → sync-drive --inbox → grade →
 * feedback zip → applied on the phone).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { unzipSync, zipSync } from "fflate";
import { afterAll, describe, expect, it } from "vitest";
import { makeEvent, readJsonl, type StudyEvent, toJsonl } from "../src/core/events";
import { utf8 } from "../src/core/store";
import { sha256Hex } from "../src/core/sync";
import type { ContentDump } from "../src/core/store";
import { CourseRuntime } from "../src/app/courseRuntime";
import { parseFeedbackFiles } from "../src/app/feedback";
import { findPackages, upgradeDecision } from "../src/app/packages";
import { buildProgressZip, deviceShort, progressZipName, unsentCount } from "../src/app/progressExport";
import { golden, TestClock } from "./helpers";
import { contentDb, NodeSqlDriver } from "./sqlHelpers";

const content = golden<ContentDump>("content.json");
const DEVICE = "3f2b9c1e-aaaa-4bbb-8ccc-123456789abc";

async function open(stateDb: DatabaseSync, clock = new TestClock(), dump: ContentDump = content) {
  let n = 0;
  return CourseRuntime.open({
    content: new NodeSqlDriver(contentDb(dump)),
    state: new NodeSqlDriver(stateDb),
    slug: "demo",
    title: "Graph basics",
    device: DEVICE,
    clock,
    utc: () => `2026-11-02T09:${String(Math.floor(n / 60) % 60).padStart(2, "0")}:${String(n++ % 60).padStart(2, "0")}Z`,
  });
}

const EXPLAIN = "Because every edge has two ends, the degrees add up to twice the edges.";

/** Start a session and answer questions until the open (explain) question L01-Q4 is answered. */
async function studyUntilOpenAnswer(rt: CourseRuntime): Promise<{ sid: number; answerId: number }> {
  await rt.request("/api/students", { method: "POST", body: JSON.stringify({ name: "Ann" }) });
  const s: any = await rt.request("/api/students/ann/sessions", { method: "POST", body: "{}" }, "ann");
  for (let i = 0; i < 200; i++) {
    const it: any = await rt.request(`/api/sessions/${s.session_id}/next`, {}, "ann");
    if (it.kind === "done" || it.kind === "exam") break;
    if (it.kind === "question") {
      const q = it.question.id;
      const r: any = await rt.request(
        `/api/questions/${q}/answer`,
        { method: "POST", body: JSON.stringify({ session_id: s.session_id, item_id: it.item_id, response: q === "L01-Q4" ? EXPLAIN : "A" }) },
        "ann",
      );
      if (q === "L01-Q4") {
        expect(r.status).toBe("pending");
        return { sid: s.session_id, answerId: r.answer_id };
      }
    } else await rt.request(`/api/sessions/${s.session_id}/items/${it.item_id}/done`, { method: "POST" }, "ann");
  }
  throw new Error("L01-Q4 never came up");
}

function feedbackZip(events: StudyEvent[], student = "ann", course = "demo"): Uint8Array {
  return zipSync({
    "manifest.json": utf8.encode(JSON.stringify({ kind: "study-feedback", v: 1, course, student, generated_at: "2026-11-03T10:00:00Z" })),
    [`teacher/${course}/grades.jsonl`]: utf8.encode(toJsonl(events.filter((e) => e.type === "grade"))),
    [`teacher/${course}/notes.jsonl`]: utf8.encode(toJsonl(events.filter((e) => e.type === "note"))),
  });
}

const grade = (answerEventId: string, score: number, feedback: string, seq = 1, ts = "2026-11-03T10:00:00Z") =>
  makeEvent("grade", { course: "demo", student: "ann", device: "teacher", seq, ts, data: { answer_event_id: answerEventId, score, feedback } });
const note = (body: string, seq = 2) =>
  makeEvent("note", { course: "demo", student: "ann", device: "teacher", seq, ts: "2026-11-03T10:00:05Z", data: { note_id: 7, subtopic: "ST02", body_md: body } });

describe("teacher feedback on the phone", () => {
  it("remembers which event each answer was sent as", async () => {
    const rt = await open(new DatabaseSync(":memory:"));
    const { answerId } = await studyUntilOpenAnswer(rt);
    const ev = rt.log("ann").events.filter((e) => e.type === "answer").at(-1)!;
    expect(ev.data.question_id).toBe("L01-Q4");
    expect(rt.state.answerEventId(answerId)).toBe(ev.id);
    expect(rt.state.answerIdForEvent(ev.id)).toBe(answerId);
  });

  it("applies a grade and a note once; a second import changes nothing", async () => {
    const stateDb = new DatabaseSync(":memory:");
    const clock = new TestClock("2026-11-02T09:00:00");
    const rt = await open(stateDb, clock);
    const { sid, answerId } = await studyUntilOpenAnswer(rt);
    const evId = rt.state.answerEventId(answerId)!;
    const before: any = await rt.request("/api/students/ann", {}, "ann");
    expect(before.pending_grading).toBeGreaterThanOrEqual(1);

    const events = [grade(evId, 0.5, "First look.", 1, "2026-11-03T09:00:00Z"), grade(evId, 1, "Exactly right — well explained.", 3), note("Re-read the handshake lemma.")];
    const { bundles, problems } = parseFeedbackFiles([{ name: "demo.feedback.zip", bytes: feedbackZip(events) }]);
    expect(problems).toEqual([]);
    expect(bundles).toHaveLength(1);
    expect(bundles[0]).toMatchObject({ course: "demo", student: "ann" });
    clock.t = "2026-11-03T12:00:00";
    const r = await rt.applyTeacher(bundles[0].events);
    expect(r).toEqual({ grades: 1, notes: 1, already: 0, skipped: 0 });

    // the grade: the latest one wins, shown as teacher feedback, progress counts it
    const a = rt.state.answer(answerId)!;
    expect(a).toMatchObject({ score: 1, grader: "teacher", feedback: "Exactly right — well explained.", feedback_seen: 0 });
    const d: any = await rt.request("/api/students/ann", {}, "ann");
    expect(d.pending_grading).toBe(before.pending_grading - 1);
    expect(d.feedback.map((f: any) => f.question_id ?? f.id)).toContain("L01-Q4");
    const prog: any = await rt.request("/api/students/ann/progress", {}, "ann");
    expect(prog.summary.answers).toBe(before.progress.summary.answers + 1);

    // the note: next in the running session, like the desktop's `note`
    const next: any = await rt.request(`/api/sessions/${sid}/next`, {}, "ann");
    expect(next.kind).toBe("tutor_note");
    expect(JSON.stringify(next)).toContain("handshake lemma");

    // the same file again (also after an app restart): nothing changes
    const snapshot = JSON.stringify(await rt.request("/api/students/ann", {}, "ann"));
    expect(await rt.applyTeacher(bundles[0].events)).toEqual({ grades: 0, notes: 0, already: 3, skipped: 0 });
    const rt2 = await open(stateDb, clock);
    expect(await rt2.applyTeacher(bundles[0].events)).toEqual({ grades: 0, notes: 0, already: 3, skipped: 0 });
    expect(await rt2.request("/api/students/ann", {}, "ann")).toEqual(JSON.parse(snapshot));
    expect(rt2.state.notes(rt2.api.engine.getStudent("ann")!.id)).toHaveLength(1);
    // applying feedback adds nothing to the student's own event log
    expect(rt2.log("ann").events.some((e) => e.type === "grade" || e.type === "note")).toBe(false);
  });

  it("skips grades for answers that are not on this phone and files that are not feedback", async () => {
    const rt = await open(new DatabaseSync(":memory:"));
    await studyUntilOpenAnswer(rt);
    const r = await rt.applyTeacher([grade("00000000-0000-4000-8000-000000000000", 1, "x")]);
    expect(r).toEqual({ grades: 0, notes: 0, already: 0, skipped: 1 });
    const course = zipSync({ "manifest.json": utf8.encode('{"slug":"demo"}'), "study.db": utf8.encode("x") });
    const p = parseFeedbackFiles([
      { name: "demo.study.zip", bytes: course },
      { name: "junk.zip", bytes: utf8.encode("nope") },
    ]);
    expect(p.bundles).toEqual([]);
    expect(p.problems[0]).toMatch(/not a teacher feedback file.*Add a course/);
    expect(p.problems[1]).toMatch(/not a readable \.zip/);
  });

  it("finds the event of answers made before event ids were remembered", async () => {
    const stateDb = new DatabaseSync(":memory:");
    const rt = await open(stateDb);
    const { answerId } = await studyUntilOpenAnswer(rt);
    const evId = rt.state.answerEventId(answerId);
    stateDb.exec("UPDATE answers SET event_id = NULL");
    const rt2 = await open(stateDb);
    expect(rt2.state.answerEventId(answerId)).toBe(evId);
    expect((stateDb.prepare("SELECT COUNT(*) AS n FROM answers WHERE event_id IS NULL").get() as any).n).toBe(0);
  });
});

describe("Send my progress", () => {
  it("names the file <student>-<device8>-<date>.progress.zip and holds the whole log", async () => {
    const rt = await open(new DatabaseSync(":memory:"));
    await studyUntilOpenAnswer(rt);
    const rows = rt.log("ann").events.map((e) => ({ student: "ann", event: JSON.stringify(e) }));
    const z = buildProgressZip({ studentName: "Ann", studentSlug: "ann", device: DEVICE, utc: "2026-11-23T18:04:05Z", courses: [{ course: "demo", rows }] });
    expect(z.name).toBe("ann-3f2b9c1e-2026-11-23.progress.zip");
    expect(progressZipName("", "x-y", "2026-01-02T00:00:00Z")).toBe("student-xy-2026-01-02.progress.zip");
    expect(deviceShort("--")).toBe("device");
    const entries = unzipSync(z.bytes);
    expect(Object.keys(entries).sort()).toEqual(["manifest.json", "students/ann/demo/events-" + DEVICE + ".jsonl", "students/ann/profile.json"]);
    const read = readJsonl(entries[`students/ann/demo/events-${DEVICE}.jsonl`]);
    expect(read.invalid).toEqual([]);
    expect(read.events.length).toBe(rows.length);
    expect(z).toMatchObject({ files: 1, events: rows.length, counts: { "demo/ann": rows.length } });
    expect(JSON.parse(new TextDecoder().decode(entries["students/ann/profile.json"]))).toMatchObject({ name: "Ann", slug: "ann" });
    expect(JSON.parse(new TextDecoder().decode(entries["manifest.json"]))).toMatchObject({ kind: "study-progress", device: DEVICE, courses: { "demo/ann": rows.length } });
  });

  it("counts the updates made since the last send", async () => {
    const rt = await open(new DatabaseSync(":memory:"));
    const { sid } = await studyUntilOpenAnswer(rt);
    const n = rt.eventCount("ann");
    expect(unsentCount(n, {}, "demo", "ann")).toBe(n);
    const sent = { "demo/ann": n };
    expect(unsentCount(rt.eventCount("ann"), sent, "demo", "ann")).toBe(0);
    await rt.request(`/api/sessions/${sid}/finish`, { method: "POST" }, "ann");
    expect(unsentCount(rt.eventCount("ann"), sent, "demo", "ann")).toBeGreaterThan(0);
    expect(unsentCount(3, { "demo/ann": 5 }, "demo", "ann")).toBe(0);
  });
});

describe("course updates", () => {
  it("installs newer versions, keeps the same file, refuses older ones", async () => {
    const db = utf8.encode("SQLite format 3\0v2");
    const m = { slug: "demo", title: "Graph basics", version: 2, plan_hash: "h", published_at: "2026-11-23T10:00:00Z", sha256: await sha256Hex(db), schema_version: 4 };
    expect(upgradeDecision(null, m)).toBe("install");
    expect(upgradeDecision({ version: 1, sha256: "a".repeat(64) }, m)).toBe("install");
    expect(upgradeDecision({ version: 2, sha256: m.sha256 }, m)).toBe("up-to-date");
    expect(upgradeDecision({ version: 3, sha256: "b".repeat(64) }, m)).toBe("older");
    // the one-file package (.study.zip: manifest.json + study.db at the top) is found
    const r = findPackages([{ name: "demo.study.zip", bytes: zipSync({ "manifest.json": utf8.encode(JSON.stringify(m)), "study.db": db }) }]);
    expect(r.problems).toEqual([]);
    expect(r.packages[0].manifest.version).toBe(2);
  });

  it("keeps the student's state when the course content is replaced by a newer version", async () => {
    const stateDb = new DatabaseSync(":memory:");
    const rt = await open(stateDb);
    await studyUntilOpenAnswer(rt);
    const before: any = await rt.request("/api/students/ann/progress", {}, "ann");
    const v2: ContentDump = JSON.parse(JSON.stringify(content));
    (v2.lessons as any[])[0].title += " (revised)";
    const rt2 = await open(stateDb, new TestClock(), v2);
    expect(await rt2.request("/api/students/ann/progress", {}, "ann")).toEqual(before);
    expect(rt2.log("ann").events.length).toBe(rt.log("ann").events.length);
  });
});

// ---------------------------------------------------------------- the real desktop, end to end

function python(): string | null {
  for (const exe of ["python", "python3"]) {
    const r = spawnSync(exe, ["--version"], { encoding: "utf-8" });
    if (r.status === 0) return exe;
  }
  return null;
}
const PY = python();
const PROJECT_ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const work = mkdtempSync(join(tmpdir(), "studyapp-roundtrip-"));
afterAll(() => rmSync(work, { recursive: true, force: true }));

describe.skipIf(!PY)("round trip with the desktop: export → sync-drive --inbox → grade → feedback → phone", () => {
  it("shows the teacher's grade on the phone", async () => {
    const stateDb = new DatabaseSync(":memory:");
    const rt = await open(stateDb);
    const { answerId } = await studyUntilOpenAnswer(rt);
    const rows = rt.log("ann").events.map((e) => ({ student: "ann", event: JSON.stringify(e) }));
    const z = buildProgressZip({ studentName: "Ann", studentSlug: "ann", device: DEVICE, utc: "2026-11-02T10:00:00Z", courses: [{ course: "demo", rows }] });
    const downloads = join(work, "Downloads");
    mkdirSync(downloads, { recursive: true });
    writeFileSync(join(downloads, z.name), z.bytes);

    const out = JSON.parse(
      execFileSync(PY!, ["apps/studyapp-android/tests/roundtrip_teacher.py", work, downloads, "1", "Clear and complete."], {
        cwd: PROJECT_ROOT,
        encoding: "utf-8",
      }).trim().split("\n").at(-1)!,
    );
    expect(out.sync).toContain("1 imported");
    expect(out.student).toBe("ann");
    expect(out.graded).toContain(rt.state.answerEventId(answerId));

    const fb = parseFeedbackFiles([{ name: "demo.feedback.zip", bytes: new Uint8Array(readFileSync(out.feedback)) }]);
    expect(fb.problems).toEqual([]);
    expect(await rt.applyTeacher(fb.bundles[0].events)).toEqual({ grades: out.graded.length, notes: 0, already: 0, skipped: 0 });
    expect(rt.state.answer(answerId)).toMatchObject({ score: 1, grader: "teacher", feedback: "Clear and complete." });
    const d: any = await rt.request("/api/students/ann", {}, "ann");
    expect(d.pending_grading).toBe(0);
    expect(await rt.applyTeacher(fb.bundles[0].events)).toMatchObject({ grades: 0, already: out.graded.length });
  });
});
