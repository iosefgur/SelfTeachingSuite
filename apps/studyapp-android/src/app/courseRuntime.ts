/**
 * One open course on the phone: content (read-only package) + the student's local state +
 * this device's event logs, wired to LocalApi. Platform-free (tests run it on node:sqlite).
 *
 *   const rt = await CourseRuntime.open({ content: pkgDriver, state: stateDriver, slug, title, device });
 *   const data = await rt.request("/api/meta", { method: "GET" }, "ann-lee");
 *
 * After every request the new events are appended to the stored log and all changes are
 * flushed in one transaction before the answer goes back to the page.
 */
import { DeviceLog, type StudyEvent, engineEventSink, utcNow } from "../core/events";
import { type Clock, StudyEngine, systemClock } from "../core/sessions";
import { MemoryContentStore } from "../core/store";
import { type ApplyResult, applyTeacherEvents, backfillAnswerEvents } from "./feedback";
import { ApiError, LocalApi } from "./localApi";
import { loadContent, type SqlDriver, SqlStateStore } from "./sqlStore";

export interface CourseRuntimeOptions {
  content: SqlDriver;
  state: SqlDriver;
  slug: string;
  title?: string | null;
  device: string;
  clock?: Clock;
  /** event timestamps (UTC) */
  utc?: () => string;
}

/** The uuid of the session still open in a log (session_start without session_finish), if any. */
export function openSessionOf(events: StudyEvent[]): string | null {
  let open: string | null = null;
  for (const e of events) {
    if (e.type === "session_start") open = e.session;
    else if (e.type === "session_finish" && e.session === open) open = null;
  }
  return open;
}

export class CourseRuntime {
  private readonly logs = new Map<string, DeviceLog>();
  private queue: Promise<unknown> = Promise.resolve();

  private constructor(
    readonly api: LocalApi,
    readonly state: SqlStateStore,
    private readonly opts: CourseRuntimeOptions,
  ) {}

  static async open(opts: CourseRuntimeOptions): Promise<CourseRuntime> {
    const content = new MemoryContentStore(await loadContent(opts.content));
    const state = await SqlStateStore.open(opts.state);
    let rt: CourseRuntime | null = null;
    const logFor = (student: string) => rt!.log(student);
    const engine = new StudyEngine(content, state, opts.clock ?? systemClock, {
      onEvent: (e) => {
        const ev = engineEventSink(logFor(e.student))(e);
        // remember which event each answer went out as: teacher grades reference it
        if (e.type === "answer" && typeof e.data.answer_id === "number") state.setAnswerEvent(e.data.answer_id, ev.id);
      },
    });
    if (backfillAnswerEvents(state)) await state.flush();
    const api = new LocalApi(engine, { slug: opts.slug, title: opts.title, logFor });
    rt = new CourseRuntime(api, state, opts);
    return rt;
  }

  get slug(): string {
    return this.opts.slug;
  }

  /** This device's log for a student, restored from the state DB (with its open session). */
  log(student: string): DeviceLog {
    let l = this.logs.get(student);
    if (!l) {
      const stored = this.state.deviceEvents(student);
      l = new DeviceLog(this.opts.device, student, this.opts.slug, this.opts.utc ?? (() => utcNow()), undefined, stored);
      const s = this.api.engine.getStudent(student);
      if (s && this.api.engine.activeSession(s.id)) l.session = openSessionOf(stored);
      this.logs.set(student, l);
    }
    return l;
  }

  /** The app.js transport: same contract as fetch + r.json() + error → Error(detail). */
  request(path: string, init: { method?: string; body?: unknown } = {}, student: string | null = null): Promise<unknown> {
    const run = async () => {
      let out: unknown;
      let err: unknown = null;
      try {
        out = this.api.handle({ method: (init.method || "GET").toUpperCase(), path, body: init.body, student });
      } catch (e) {
        err = e;
      }
      for (const [s, l] of this.logs) this.state.saveEvents(s, l.events);
      await this.state.flush();
      if (err) throw err;
      return out;
    };
    // one request at a time: the engine is synchronous, but flushes are not
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => undefined);
    return p;
  }

  /** Apply teacher grade/note events (from a feedback file) and save. Idempotent. */
  applyTeacher(events: StudyEvent[]): Promise<ApplyResult> {
    const run = async () => {
      const r = applyTeacherEvents(this.api.engine, this.state, this.opts.slug, events);
      await this.state.flush();
      return r;
    };
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => undefined);
    return p;
  }

  /** number of events of a student in this device's log (for "not sent yet") */
  eventCount(student: string): number {
    return this.logs.has(student) ? this.logs.get(student)!.events.length : this.state.deviceEvents(student).length;
  }

  /** events-<device>.jsonl text of every student on this device (for export / sync). */
  eventFiles(): { student: string; course: string; device: string; jsonl: string; count: number }[] {
    const students = new Set([...this.state.eventStudents(), ...this.logs.keys()]);
    return [...students].map((s) => {
      const l = this.log(s);
      return { student: s, course: this.opts.slug, device: this.opts.device, jsonl: l.toJsonl(), count: l.events.length };
    });
  }
}

export { ApiError };
