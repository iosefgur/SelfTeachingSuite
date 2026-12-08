/**
 * Self-teaching mode on the phone ("I'm teaching myself", Settings): open answers are graded by the
 * student right after the model answer is shown; the score counts at once (grader "self") and goes
 * to the PC as a `self_grade` event. Off = today's behaviour. Also the start-screen wording and a
 * round trip through the real desktop sync.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { eventErrors, type StudyEvent } from "../src/core/events";
import type { ContentDump } from "../src/core/store";
import { CourseRuntime } from "../src/app/courseRuntime";
import { buildProgressZip } from "../src/app/progressExport";
import { feedbackCard, gradingStatus } from "../src/ui/labels";
import { golden, TestClock } from "./helpers";
import { contentDb, NodeSqlDriver } from "./sqlHelpers";

const content = golden<ContentDump>("content.json");
const G = golden("desktop_sync.json");
const DEVICE = "5a5a5a5a-aaaa-4bbb-8ccc-123456789abc";
const EXPLAIN = "Every edge adds two to the degree sum.";

/** a correct response from the course content (like conftest.key_for) */
function keyFor(qid: string): string {
  const q = content.questions.find((x) => x.id === qid)!;
  if (q.type === "mcq") return q.answer_key.trim()[0];
  if (q.type === "true-false") return q.answer_key.split(/\s+/)[0].toLowerCase();
  const acc = JSON.parse(q.accept || "[]") as string[];
  return acc[0] ?? q.answer_key;
}

async function open(stateDb: DatabaseSync, selfTeaching?: boolean) {
  let n = 0;
  return CourseRuntime.open({
    content: new NodeSqlDriver(contentDb(content)),
    state: new NodeSqlDriver(stateDb),
    slug: "demo",
    title: "Graph basics",
    device: DEVICE,
    clock: new TestClock("2026-11-02T09:00:00"),
    utc: () => `2026-11-02T07:${String(Math.floor(n / 60) % 60).padStart(2, "0")}:${String(n++ % 60).padStart(2, "0")}Z`,
    selfTeaching,
  });
}

/** Answer questions (closed ones right) until `target`; returns its answer JSON. */
async function answerUntil(rt: CourseRuntime, slug: string, target: string, opts: { hint?: boolean } = {}) {
  await rt.request("/api/students", { method: "POST", body: JSON.stringify({ name: slug }) });
  const s: any = await rt.request(`/api/students/${slug}/sessions`, { method: "POST", body: "{}" }, slug);
  for (let i = 0; i < 200; i++) {
    const it: any = await rt.request(`/api/sessions/${s.session_id}/next`, {}, slug);
    if (it.kind === "done" || it.kind === "exam") break;
    if (it.kind !== "question") {
      await rt.request(`/api/sessions/${s.session_id}/items/${it.item_id}/done`, { method: "POST" }, slug);
      continue;
    }
    const q = it.question.id;
    if (q === target && opts.hint) await rt.request(`/api/questions/${q}/hint?session_id=${s.session_id}`, {}, slug);
    const r: any = await rt.request(
      `/api/questions/${q}/answer`,
      { method: "POST", body: JSON.stringify({ session_id: s.session_id, item_id: it.item_id, response: q === target ? EXPLAIN : keyFor(q) }) },
      slug,
    );
    if (q === target) return { ...r, session_id: s.session_id };
  }
  throw new Error(`${target} never came up`);
}

const post = (rt: CourseRuntime, path: string, body: unknown, slug: string) => rt.request(path, { method: "POST", body: JSON.stringify(body) }, slug);

describe("self-teaching mode on the phone", () => {
  it("on by default (no device setting, no profile flag)", async () => {
    const rt = await open(new DatabaseSync(":memory:"));
    const r = await answerUntil(rt, "ann", "L01-Q4");
    expect(r).toMatchObject({ status: "pending", self_grade: true });
    const d: any = await rt.request("/api/students/ann", {}, "ann");
    expect(d).toMatchObject({ self_teaching: true });
    expect(d.self_teaching_editable).toBeUndefined();
  });

  it("off: open answers wait for the teacher, no self-grading", async () => {
    const rt = await open(new DatabaseSync(":memory:"), false);
    const r = await answerUntil(rt, "ann", "L01-Q4");
    expect(r).toMatchObject({ status: "pending", self_grade: false });
    const d: any = await rt.request("/api/students/ann", {}, "ann");
    expect(d).toMatchObject({ self_teaching: false, to_self_grade: [], pending_grading: 1, self_teaching_editable: false });
    await expect(post(rt, `/api/answers/${r.answer_id}/self-grade`, { score: 1 }, "ann")).rejects.toThrow(/self-teaching/);
  });

  it("on: model answer at once, self-grade scores immediately and is sent as a self_grade event", async () => {
    const stateDb = new DatabaseSync(":memory:");
    const rt = await open(stateDb, true);
    const r = await answerUntil(rt, "jo", "L01-Q4");
    expect(r).toMatchObject({ status: "pending", self_grade: true });
    expect(r.answer_html).toBeTruthy();
    expect(r.explanation_html).toBeTruthy();
    let d: any = await rt.request("/api/students/jo", {}, "jo");
    expect(d).toMatchObject({ self_teaching: true, self_teaching_editable: false });
    expect(d.to_self_grade.map((x: any) => x.answer_id)).toEqual([r.answer_id]);
    const before = d.progress.summary.answers;
    await expect(post(rt, `/api/answers/${r.answer_id}/self-grade`, { score: 0.7 }, "jo")).rejects.toThrow(/0, 0.5 or 1/);
    const g: any = await post(rt, `/api/answers/${r.answer_id}/self-grade`, { score: 0.5 }, "jo");
    expect(g).toMatchObject({ status: "graded", score: 0.5, grader: "self" });
    d = await rt.request("/api/students/jo", {}, "jo");
    expect(d).toMatchObject({ to_self_grade: [], pending_grading: 0, feedback: [] });
    expect(d.progress.summary.answers).toBe(before + 1);
    // the event log: the answer (pending) then a self_grade referencing it; all valid v1
    const log = rt.log("jo").events;
    const ans = log.filter((e) => e.type === "answer").at(-1)!;
    const sg = log.filter((e) => e.type === "self_grade");
    expect(sg).toHaveLength(1);
    expect(sg[0].data).toEqual({ answer_event_id: ans.id, score: 0.5, feedback: "Self-graded: partly." });
    for (const e of log) expect(eventErrors(e)).toEqual([]);
    // the phone's setting lives in Settings, not on the course page
    await expect(rt.request("/api/students/jo/settings", { method: "PUT", body: JSON.stringify({ self_teaching: false }) }, "jo")).rejects.toThrow(/Settings/);
    // after a restart the answer is still found by its event id
    const rt2 = await open(stateDb, true);
    await post(rt2, `/api/answers/${r.answer_id}/self-grade`, { score: 1 }, "jo");
    expect(rt2.log("jo").events.filter((e) => e.type === "self_grade").at(-1)!.data.answer_event_id).toBe(ans.id);
  });

  it("keeps the hint cap", async () => {
    const rt = await open(new DatabaseSync(":memory:"), true);
    const r = await answerUntil(rt, "jo", "L01-Q4", { hint: true });
    const g: any = await post(rt, `/api/answers/${r.answer_id}/self-grade`, { score: 1 }, "jo");
    expect(g.score).toBe(0.5);
  });

  it("exams: self-grading after the submit updates the score", async () => {
    const rt = await open(new DatabaseSync(":memory:"), true);
    await rt.request("/api/students", { method: "POST", body: JSON.stringify({ name: "Jo" }) });
    const att: any = await post(rt, "/api/exams/Q-L01/attempts", { student: "jo" }, "jo");
    const open_ = att.questions.filter((q: any) => !["mcq", "true-false"].includes(q.type));
    expect(open_.length).toBeGreaterThan(0);
    await rt.request(`/api/exam-attempts/${att.attempt_id}/answers/${open_[0].id}`, { method: "PUT", body: JSON.stringify({ response: "x" }) }, "jo");
    const draft = rt.state.answers(rt.api.engine.getStudent("jo")!.id)[0];
    await expect(post(rt, `/api/answers/${draft.id}/self-grade`, { score: 1 }, "jo")).rejects.toThrow(/submit the exam first/);
    const responses = Object.fromEntries(att.questions.map((q: any) => [q.id, q.type === "mcq" ? "Z" : q.type === "true-false" ? "maybe" : "my words"]));
    const res: any = await post(rt, `/api/exam-attempts/${att.attempt_id}/submit`, { responses }, "jo");
    expect(res.self_grade).toBe(true);
    const pend = res.items.filter((i: any) => i.status === "pending");
    expect(pend.length).toBe(open_.length);
    let last: any = null;
    for (const i of pend) last = await post(rt, `/api/answers/${i.answer_id}/self-grade`, { score: 1 }, "jo");
    const res2: any = await rt.request(`/api/exam-attempts/${att.attempt_id}/results`, {}, "jo");
    expect(res2.pending).toBe(0);
    expect(res2.score).toBe(last.attempt_score);
    expect(res2.score).toBeGreaterThan(0);
  });

  it("answers that came from the PC are graded there, not here", async () => {
    const rt = await open(new DatabaseSync(":memory:"), true);
    await rt.applyDesktop("ann-lee", "Ann Lee", G.events, { startDate: G.student.start_date, offsetMinutes: G.offset_minutes });
    const pend = G.events.find((e: StudyEvent) => e.type === "answer" && e.data.score === null)!;
    const aid = rt.state.answerIdForEvent(pend.id)!;
    const d: any = await rt.request("/api/students/ann-lee", {}, "ann-lee");
    expect(d.to_self_grade.map((x: any) => x.answer_id)).not.toContain(aid);
    await expect(post(rt, `/api/answers/${aid}/self-grade`, { score: 1 }, "ann-lee")).rejects.toThrow(/on the PC/);
    const attempt = rt.state.attempts(rt.api.engine.getStudent("ann-lee")!.id)[0];
    expect(((await rt.request(`/api/exam-attempts/${attempt.id}/results`, {}, "ann-lee")) as any).self_grade).toBe(false);
    // a self-grade made on the PC arrives as the answer's current score with grader "self"
    const later = G.events.map((e: StudyEvent) => (e.id === pend.id ? { ...e, data: { ...e.data, score: 1, feedback: "Self-graded: got it.", grader: "self" } } : e));
    await rt.applyDesktop("ann-lee", "Ann Lee", later, { offsetMinutes: G.offset_minutes });
    expect(rt.state.answer(aid)).toMatchObject({ score: 1, grader: "self", feedback_seen: 1 });
  });

  it("start screen wording: no teacher in self-teaching mode", () => {
    expect(feedbackCard(true).button).toBe("Get progress from the PC…");
    expect(feedbackCard(true).title + feedbackCard(true).text).not.toMatch(/teacher/i);
    expect(feedbackCard(false).button).toBe("Get teacher feedback…");
    expect(gradingStatus(true, { pending_grading: 2, to_self_grade: [1, 2], feedback: [1] })).toBe(" · 2 answer(s) to grade yourself");
    expect(gradingStatus(false, { pending_grading: 2, feedback: [1] })).toMatch(/waiting for your teacher.*new feedback from your teacher/);
  });
});

// ---------------------------------------------------------------- the real desktop
function python(): string | null {
  for (const exe of ["python", "python3"]) if (spawnSync(exe, ["--version"], { encoding: "utf-8" }).status === 0) return exe;
  return null;
}
const PY = python();
const PROJECT_ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const work = mkdtempSync(join(tmpdir(), "studyapp-self-"));
afterAll(() => rmSync(work, { recursive: true, force: true }));

describe.skipIf(!PY)("round trip: a phone self-grade reaches the PC as a scored answer", () => {
  it("is merged with grader 'self' and never waits for the teacher", async () => {
    const rt = await open(new DatabaseSync(":memory:"), true);
    const r = await answerUntil(rt, "ann", "L01-Q4");
    await post(rt, `/api/answers/${r.answer_id}/self-grade`, { score: 1 }, "ann");
    const rows = rt.log("ann").events.map((e) => ({ student: "ann", event: JSON.stringify(e) }));
    const z = buildProgressZip({ studentName: "Ann", studentSlug: "ann", device: DEVICE, utc: "2026-11-02T10:00:00Z", courses: [{ course: "demo", rows }] });
    const downloads = join(work, "Downloads");
    mkdirSync(downloads, { recursive: true });
    writeFileSync(join(downloads, z.name), z.bytes);
    // the teacher-side script grades every pending answer: there must be none
    const out = JSON.parse(
      execFileSync(PY!, ["apps/studyapp-android/tests/roundtrip_teacher.py", work, downloads, "0", "should not happen"], { cwd: PROJECT_ROOT, encoding: "utf-8" })
        .trim().split("\n").at(-1)!,
    );
    expect(out.graded).toEqual([]);
    const db = new DatabaseSync(join(work, "topics", "demo_collection", "suite", "study.db"));
    const ev = rt.log("ann").events.find((e) => e.type === "answer" && e.data.question_id === "L01-Q4")!;
    expect(db.prepare("SELECT score, grader FROM answers WHERE event_id = ?").get(ev.id)).toEqual({ score: 1, grader: "self" });
    db.close();
  });
});
