/**
 * The phone's SQLite layer on node:sqlite (same SQL the Capacitor plugin runs on the device):
 * content package loading, SqlStateStore persistence, reopening mid-session (state, progress
 * and the open session's uuid survive), and the stored event log.
 */
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { readJsonl } from "../src/core/events";
import { type ContentDump } from "../src/core/store";
import { CourseRuntime, openSessionOf } from "../src/app/courseRuntime";
import { MAX_SCHEMA_VERSION } from "../src/app/sqlStore";
import { contentDb, NodeSqlDriver } from "./sqlHelpers";
import { golden, TestClock } from "./helpers";

const content = golden<ContentDump>("content.json");

async function open(stateDb: DatabaseSync, clock: TestClock, dump: ContentDump = content) {
  let n = 0;
  return CourseRuntime.open({
    content: new NodeSqlDriver(contentDb(dump)),
    state: new NodeSqlDriver(stateDb),
    slug: "demo",
    title: "Graph basics",
    device: "dev-1",
    clock,
    utc: () => `2026-11-02T09:00:${String(n++ % 60).padStart(2, "0")}Z`,
  });
}

async function answerUntil(rt: CourseRuntime, sid: number, maxQuestions: number) {
  let answered = 0;
  for (let i = 0; i < 100 && answered < maxQuestions; i++) {
    const it: any = await rt.request(`/api/sessions/${sid}/next`);
    if (it.kind === "done") break;
    if (it.kind === "question") {
      await rt.request(`/api/questions/${it.question.id}/answer`, { method: "POST", body: JSON.stringify({ session_id: sid, item_id: it.item_id, response: "A" }) }, "ann");
      answered++;
    } else if (it.kind === "exam") break;
    else await rt.request(`/api/sessions/${sid}/items/${it.item_id}/done`, { method: "POST" });
  }
  return answered;
}

describe("SQLite state on the phone", () => {
  it("persists everything and resumes an open session after the app restarts", async () => {
    const stateDb = new DatabaseSync(":memory:");
    const clock = new TestClock("2026-11-02T09:00:00");
    const rt = await open(stateDb, clock);
    await rt.request("/api/students", { method: "POST", body: JSON.stringify({ name: "Ann" }) });
    const s: any = await rt.request("/api/students/ann/sessions", { method: "POST", body: "{}" });
    expect(await answerUntil(rt, s.session_id, 2)).toBe(2);
    await rt.request(`/api/questions/x/hint?session_id=${s.session_id}`).catch(() => undefined);
    const before: any = await rt.request("/api/students/ann");
    const nextBefore = await rt.request(`/api/sessions/${s.session_id}/next`);
    const events = rt.eventFiles()[0];
    expect(events.count).toBeGreaterThanOrEqual(3);

    // "restart": a new runtime over the same state DB
    const rt2 = await open(stateDb, clock);
    const after: any = await rt2.request("/api/students/ann");
    expect(after).toEqual(before);
    expect(await rt2.request(`/api/sessions/${s.session_id}/next`)).toEqual(nextBefore);
    const log = rt2.log("ann");
    expect(log.events.length).toBe(events.count);
    expect(log.session).toBe(openSessionOf(log.events));
    expect(log.session).not.toBeNull();

    // the next answer continues the same session uuid and seq
    await answerUntil(rt2, s.session_id, 1);
    const evs = rt2.log("ann").events;
    const last = evs[evs.length - 1];
    expect(last.session).toBe(log.session);
    expect(last.seq).toBe(events.count + 1);
    await rt2.request(`/api/sessions/${s.session_id}/finish`, { method: "POST" });
    expect(rt2.log("ann").session).toBeNull();

    // the stored JSONL is valid v1 and complete
    const rt3 = await open(stateDb, clock);
    const file = rt3.eventFiles().find((f) => f.student === "ann")!;
    const read = readJsonl(file.jsonl);
    expect(read.invalid).toEqual([]);
    expect(read.events.map((e) => e.seq)).toEqual(read.events.map((_, i) => i + 1));
    expect(read.events.at(-1)!.type).toBe("session_finish");
    expect(await rt3.request("/api/students/ann/progress")).toEqual(await rt2.request("/api/students/ann/progress"));
  });

  it("returns API errors after flushing and keeps going", async () => {
    const rt = await open(new DatabaseSync(":memory:"), new TestClock());
    await expect(rt.request("/api/students/nobody")).rejects.toMatchObject({ status: 404 });
    expect(await rt.request("/api/students")).toEqual([]);
  });

  it("reads schema 5 packages (lectures, lessons.minutes) and still loads schema 4 ones", async () => {
    expect(MAX_SCHEMA_VERSION).toBe(5);
    expect(content.lectures!.length).toBeGreaterThan(0);
    const v5 = await open(new DatabaseSync(":memory:"), new TestClock());
    const list5: any[] = (await v5.request("/api/restudy/lessons")) as any[];
    expect(list5.find((l) => l.id === "L01")).toMatchObject({ minutes: 30, has_lecture: true, lecture_minutes: 3 });
    const lec5: any = await v5.request("/api/restudy/lessons/L01/lecture");
    expect(lec5.fallback).toBe(false);
    expect(lec5.parts.at(-1).heading).toBe("Recap");

    // a v4 package: no lectures table, no lessons.minutes column
    const v4dump = { ...content, lectures: undefined, lessons: content.lessons.map(({ minutes: _m, ...l }) => l) } as unknown as ContentDump;
    const v4 = await open(new DatabaseSync(":memory:"), new TestClock(), v4dump);
    const list4: any[] = (await v4.request("/api/restudy/lessons")) as any[];
    expect(list4.length).toBe(list5.length);
    expect(list4.every((l) => l.minutes === null && l.has_lecture === false)).toBe(true);
    const lec4: any = await v4.request("/api/restudy/lessons/L01/lecture");
    expect(lec4.fallback).toBe(true);
    expect(lec4.parts.length).toBeGreaterThan(0);
    await v4.request("/api/students", { method: "POST", body: JSON.stringify({ name: "Old" }) });
    const s: any = await v4.request("/api/students/old/sessions", { method: "POST", body: "{}" });
    expect(s.session_id).toBeGreaterThan(0);
  });

  it("keeps repetition settings and snoozes on the device across restarts", async () => {
    const stateDb = new DatabaseSync(":memory:");
    const clock = new TestClock("2026-11-02T09:00:00");
    const rt = await open(stateDb, clock);
    await rt.request("/api/students", { method: "POST", body: JSON.stringify({ name: "Ann" }) });
    await rt.request("/api/students/ann/settings", { method: "PUT", body: JSON.stringify({ repetition_mode: "light", session_repetition_cap: 3 }) });
    await rt.request("/api/students/ann/snooze", { method: "POST", body: JSON.stringify({ subtopic_id: "ST01", days: 3 }) });
    await rt.request("/api/students/ann/snooze", { method: "POST", body: JSON.stringify({ subtopic_id: "ST02", days: 7 }) });
    await rt.request("/api/students/ann/snooze/ST02", { method: "DELETE" });

    const rt2 = await open(stateDb, clock);
    const d: any = await rt2.request("/api/students/ann");
    expect(d.repetition).toEqual({
      repetition_mode: "light",
      session_repetition_cap: 3,
      block_new_when_struggling: false,
      snoozed: [{ subtopic_id: "ST01", title: "Graphs: vertices and edges", until: "2026-11-05" }],
    });
    clock.t = "2026-11-05T09:00:00"; // until > today is false: back again
    expect(((await rt2.request("/api/students/ann")) as any).repetition.snoozed).toEqual([]);
    // none of this is part of the Drive event schema: the log has no event for it
    expect(rt2.eventFiles().flatMap((f) => readJsonl(f.jsonl).events).map((e) => e.type)).toEqual([]);
  });
});
