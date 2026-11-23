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
import { contentDb, NodeSqlDriver } from "./sqlHelpers";
import { golden, TestClock } from "./helpers";

const content = golden<ContentDump>("content.json");

async function open(stateDb: DatabaseSync, clock: TestClock) {
  let n = 0;
  return CourseRuntime.open({
    content: new NodeSqlDriver(contentDb(content)),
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
});
