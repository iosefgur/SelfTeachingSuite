/**
 * LocalApi ↔ apps/studyapp/server.py parity: golden/api.json holds 160+ real HTTP exchanges
 * recorded with the FastAPI TestClient (tests/make_api_golden.py). LocalApi replays every
 * request at the same clock time and must answer with the same status and JSON.
 *
 * Markdown is rendered by Python-Markdown on the desktop and by `marked` on the phone, so
 * `*_html` fields are compared by their visible text and by the code-block classes
 * (`language-xxx`, which line numbers and "Try it" rely on), not byte for byte.
 */
import { describe, expect, it } from "vitest";
import { DeviceLog, engineEventSink, eventErrors } from "../src/core/events";
import { StudyEngine } from "../src/core/sessions";
import { type ContentDump, MemoryContentStore, MemoryStateStore } from "../src/core/store";
import { ApiError, LocalApi } from "../src/app/localApi";
import { mdToHtml } from "../src/app/markdown";
import { golden, TestClock } from "./helpers";

interface Step {
  now: string;
  method: string;
  path: string;
  body: unknown;
  student: string | null;
  status: number;
  response: any;
}
const G = golden<{ title: string; slug: string; start: string; steps: Step[] }>("api.json");
const content = golden<ContentDump>("content.json");

const decode = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, "&");
const textOf = (html: string) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const codeClasses = (html: string) => [...html.matchAll(/class="(language-[^"]+)"/g)].map((m) => m[1]);

/** Python response → comparable form; `ts` the same normalisation for the TypeScript side. */
let lenientLists = false; // Python-Markdown needs a blank line before a list, marked does not: bullets only differ as "- "
function norm(v: any, key = ""): any {
  if (Array.isArray(v)) return v.map((x) => norm(x));
  if (v && typeof v === "object") {
    const out: Record<string, any> = {};
    for (const [k, x] of Object.entries(v)) {
      if (k === "file") continue; // finish: path of the desktop session file (no such file on the phone)
      out[k] = norm(x, k);
    }
    return out;
  }
  if (typeof v === "string" && (key.endsWith("_html") || key === "html")) {
    const text = textOf(v);
    return { text: lenientLists ? text.replace(/(^|\s)-\s/g, "$1") : text, code: codeClasses(v) };
  }
  if (typeof v === "string" && key === "start_snapshot") return JSON.parse(v);
  return v;
}

function setup() {
  const clock = new TestClock(G.start);
  const state = new MemoryStateStore();
  const logs = new Map<string, DeviceLog>();
  let n = 0;
  const logFor = (student: string) => {
    if (!logs.has(student)) logs.set(student, new DeviceLog("dev-1", student, G.slug, () => "2026-11-02T09:00:00Z", () => `id-${++n}`));
    return logs.get(student)!;
  };
  const engine = new StudyEngine(new MemoryContentStore(content), state, clock, {
    onEvent: (e) => void engineEventSink(logFor(e.student))(e),
  });
  const api = new LocalApi(engine, { slug: G.slug, title: G.title, logFor });
  return { clock, api, logs };
}

describe("LocalApi vs server.py (golden HTTP exchanges)", () => {
  it("replays every recorded request with the same status and JSON", () => {
    const { clock, api, logs } = setup();
    expect(G.steps.length).toBeGreaterThan(150);
    for (const [i, s] of G.steps.entries()) {
      clock.t = s.now;
      let status = 200;
      let data: unknown;
      try {
        data = api.handle({ method: s.method, path: s.path, body: s.body === null ? undefined : JSON.stringify(s.body), student: s.student });
      } catch (e) {
        if (!(e instanceof ApiError)) throw e;
        status = e.status;
        data = { detail: e.detail };
      }
      const where = `step ${i}: ${s.method} ${s.path}`;
      lenientLists = /^\/api\/restudy\/lessons\/[^/]+$/.test(s.path);
      expect(status, where).toBe(s.status);
      if (s.status === 422) continue; // pydantic's detail is a list of validation errors; the phone sends a message
      expect(norm(JSON.parse(JSON.stringify(data))), where).toEqual(norm(s.response));
    }
    // every action went to the event log, and every event is valid v1
    const log = logs.get("ann-lee")!;
    const types = log.events.map((e) => e.type);
    for (const t of ["session_start", "answer", "hint", "lesson_done", "exam_submit", "session_finish"]) expect(types).toContain(t);
    const all = [...logs.values()].flatMap((l) => l.events);
    for (const e of all) expect(eventErrors(e)).toEqual([]);
    // self-teaching (Bob): each self-grade went out as a self_grade event referencing one of his answer events
    const bob = logs.get("bob")!.events;
    const selfGrades = bob.filter((e) => e.type === "self_grade");
    expect(selfGrades.length).toBe(G.steps.filter((s) => s.status === 200 && /\/self-grade$/.test(s.path)).length);
    expect(selfGrades.every((g) => bob.some((e) => e.type === "answer" && e.id === g.data.answer_event_id))).toBe(true);
    expect(all.filter((e) => e.type === "answer").length).toBe(
      G.steps.filter((s) => s.status === 200 && /\/answer$/.test(s.path)).length +
        G.steps
          .filter((s) => s.status === 200 && /\/submit$/.test(s.path))
          .reduce((n, s, i, all) => n + (all.findIndex((x) => x.path === s.path) === i ? s.response.items.length : 0), 0),
    );
  });

  it("renders code fences with language classes like Python-Markdown", () => {
    expect(mdToHtml("Look:\n\n```cpp\nint x = 1;\n```\n")).toContain('<pre><code class="language-cpp">int x = 1;');
    expect(mdToHtml("| a | b |\n|---|---|\n| 1 | 2 |")).toContain("<table>");
    expect(mdToHtml("   ")).toBe("");
    expect(mdToHtml("see https://example.com now")).not.toContain("<a ");
  });

  it("answers Run with 'unavailable' and logs a run event without code", () => {
    const { api, logs } = setup();
    api.handle({ method: "POST", path: "/api/students", body: { name: "Ann Lee" } });
    const info = api.handle({ method: "GET", path: "/api/run/info" }) as any;
    expect(info.enabled).toBe(true);
    expect(Object.keys(info.languages).sort()).toEqual(["c", "cpp", "python", "rust"]);
    const qid = content.questions[0].id;
    const r = api.handle({ method: "POST", path: "/api/run", body: { language: "c++", code: "int main(){}", stdin: "", question_id: qid }, student: "ann-lee" }) as any;
    expect(r.status).toBe("unavailable");
    expect(r.stderr).toMatch(/unavailable on the phone/);
    const ev = logs.get("ann-lee")!.events.at(-1)!;
    expect(ev.type).toBe("run");
    expect(ev.data).toEqual({ question_id: qid, status: "unavailable", matches_expected: null });
    expect(JSON.stringify(ev)).not.toContain("int main");
  });

  it("shows Rust code questions like the other languages (no Run on the phone)", () => {
    const { api } = setup();
    expect(mdToHtml('```rust\nfn main() { println!("hi"); }\n```\n')).toContain('<pre><code class="language-rust">fn main()');
    expect((api.handle({ method: "GET", path: "/api/run/info" }) as any).languages.rust).toMatch(/Rust runs in the desktop/);
    api.handle({ method: "POST", path: "/api/students", body: { name: "Ann Lee" } });
    const r = api.handle({ method: "POST", path: "/api/run", body: { language: "rs", code: "fn main() {}" }, student: "ann-lee" }) as any;
    expect(r.language).toBe("rust");
    expect(r.status).toBe("unavailable");
    expect(r.stderr).toMatch(/^Running Rust code is unavailable on the phone/);
    const starter = "fn main() {\n    // your code\n}";
    const q = { ...content.questions[0], language: "rust", starter, expected: "42", solution: 'fn main() { println!("42"); }' };
    const pub = api.publicQuestion(q);
    expect(pub.language).toBe("rust");
    expect(pub.starter).toBe(starter);
    expect(pub.has_expected).toBe(true);
    expect(JSON.stringify(pub)).not.toContain("println");
  });
});
