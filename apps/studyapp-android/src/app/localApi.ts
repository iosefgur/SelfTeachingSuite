/**
 * LocalApi — the endpoints of apps/studyapp/server.py, answered in the page on the phone.
 *
 * The desktop UI (apps/studyapp/static/app.js) calls `api(path, opts)`; on Android
 * `window.STUDYAPP_TRANSPORT` routes those calls here instead of to the FastAPI server.
 * Paths, status codes and JSON shapes are the server's (tests/localApi.test.ts checks them
 * against goldens recorded with the Python TestClient). The session logic is the TypeScript
 * port in src/core (StudyEngine); this file adds what server.py and sessions.py add on top:
 * routing, 404/400 errors, markdown rendering (`*_html`), public_question / revealed, the
 * dashboard and history views, exam result rendering and /api/run (no compiler on the phone).
 *
 * Every action that has an event type is recorded in the student's DeviceLog through
 * StudyEngine.onEvent (wired by the caller with engineEventSink), plus `run` events here.
 */
import type { DeviceLog } from "../core/events";
import { cmpSqlText, strip } from "../core/py";
import { KeyError, REPETITION_MODES, repetitionSettings, StudyEngine, ValueError } from "../core/sessions";
import type { ContentStore, QuestionRow, SessionRow, StateStore, StudentRow } from "../core/store";
import { lessonProseParts, restudyHtml } from "./lectures";
import { mdToHtml } from "./markdown";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail: unknown,
  ) {
    super(typeof detail === "string" ? detail : JSON.stringify(detail));
  }
}

export interface LocalApiOptions {
  /** course slug (server: topic.slug) */
  slug: string;
  /** readable course title (server: plan_title(plan) or content_meta.topic) */
  title?: string | null;
  /** the event log of a student on this device (for `run` events) */
  logFor?: (student: string) => DeviceLog | null;
  /** message shown when Run is used on the phone */
  runUnavailable?: (language: string) => string;
  /**
   * Self-teaching mode set on this device (phone Settings). When given it overrides the student's
   * profile flag (the desktop's per-student setting) and the course page shows no toggle.
   */
  selfTeaching?: boolean;
  /** answers / attempts that came from the PC (desktop history): graded there, not here */
  foreignAnswer?: (answerId: number) => boolean;
  foreignAttempt?: (attemptId: number) => boolean;
}

/** What the phone says instead of compiling (skill §7). */
export const PHONE_RUN_LABEL: Record<string, string> = {
  cpp: "C++ runs in the desktop Study App",
  c: "C runs in the desktop Study App",
  python: "Python runs in the desktop Study App",
  rust: "Rust runs in the desktop Study App",
};

const LANG_ALIASES: Record<string, string> = { cpp: "cpp", "c++": "cpp", cxx: "cpp", cc: "cpp", c: "c", python: "python", py: "python", python3: "python", rust: "rust", rs: "rust" };
const LANG_NAME: Record<string, string> = { cpp: "C++", c: "C", python: "Python", rust: "Rust" };

export interface Request {
  method: string;
  path: string;
  body?: unknown;
  /** the student whose page made the call (the phone knows it from the URL; the server does not need it) */
  student?: string | null;
}

type Handler = (m: RegExpMatchArray, req: Request, q: URLSearchParams) => unknown;

export class LocalApi {
  private readonly routes: [string, RegExp, Handler][] = [];
  readonly content: ContentStore;
  readonly state: StateStore;

  constructor(
    readonly engine: StudyEngine,
    private readonly opts: LocalApiOptions,
  ) {
    this.content = engine.content;
    this.state = engine.state;
    const r = (method: string, pattern: string, h: Handler) =>
      this.routes.push([method, new RegExp("^" + pattern.replace(/\{\w+\}/g, "([^/]+)") + "$"), h]);

    r("GET", "/api/health", () => this.health());
    r("GET", "/api/meta", () => this.meta());
    r("GET", "/api/students", () => this.listStudents());
    r("POST", "/api/students", (_m, req) => this.createStudent(req.body));
    r("GET", "/api/students/{slug}", (m) => this.dashboard(m[1]));
    r("GET", "/api/students/{slug}/progress", (m) => this.progress(m[1]));
    r("GET", "/api/students/{slug}/history", (m) => this.history(m[1]));
    r("GET", "/api/students/{slug}/notes", (m) => this.notes(m[1]));
    r("POST", "/api/answers/{id}/feedback-seen", (m) => this.feedbackSeen(int(m[1])));
    r("PUT", "/api/students/{slug}/settings", (m, req) => this.settings(m[1], req.body));
    r("POST", "/api/students/{slug}/snooze", (m, req) => this.snooze(m[1], req.body));
    r("DELETE", "/api/students/{slug}/snooze/{sub}", (m) => this.unsnooze(m[1], m[2]));
    r("GET", "/api/restudy/lessons", (_m, _req, q) => this.restudyLessons(q.get("student")));
    r("GET", "/api/restudy/lessons/{id}", (m) => this.restudyLesson(m[1]));
    r("GET", "/api/restudy/lessons/{id}/lecture", (m) => this.restudyLecture(m[1]));
    r("POST", "/api/answers/{id}/self-grade", (m, req) => this.selfGrade(int(m[1]), req.body));
    r("GET", "/api/answers/{id}", (m) => this.answerStatus(int(m[1])));
    r("POST", "/api/notes/{id}/seen", (m) => this.noteSeen(int(m[1])));
    r("POST", "/api/students/{slug}/sessions", (m, req) => this.startSession(m[1], req.body));
    r("GET", "/api/sessions/{id}/next", (m) => this.nextItem(int(m[1])));
    r("POST", "/api/sessions/{id}/items/{item}/done", (m) => this.itemDone(int(m[1]), int(m[2])));
    r("POST", "/api/questions/{qid}/answer", (m, req) => this.answer(m[1], req.body));
    r("GET", "/api/questions/{qid}/hint", (m, _req, q) => this.hint(m[1], optInt(q.get("session_id")), optInt(q.get("attempt_id"))));
    r("POST", "/api/sessions/{id}/finish", (m) => this.finish(int(m[1])));
    r("POST", "/api/exams/{eid}/attempts", (m, req) => this.startExam(m[1], req.body));
    r("PUT", "/api/exam-attempts/{id}/answers/{qid}", (m, req) => this.saveExamAnswer(int(m[1]), m[2], req.body));
    r("POST", "/api/exam-attempts/{id}/submit", (m, req) => this.submitExam(int(m[1]), req.body));
    r("GET", "/api/exam-attempts/{id}/results", (m) => this.examResults(int(m[1])));
    r("GET", "/api/run/info", () => this.runInfo());
    r("POST", "/api/run", (_m, req) => this.run(req.body, req.student ?? null));
  }

  /** Handle one request: the JSON the server would send, or throws ApiError(status, detail). */
  handle(req: Request): unknown {
    const [rawPath, query = ""] = req.path.split("?", 2);
    const q = new URLSearchParams(query);
    let methodMismatch = false;
    for (const [method, re, h] of this.routes) {
      const m = rawPath.match(re);
      if (!m) continue;
      if (method !== req.method.toUpperCase()) {
        methodMismatch = true;
        continue;
      }
      const decoded = m.map((x, i) => (i === 0 ? x : decodeURIComponent(x))) as RegExpMatchArray;
      try {
        return h(decoded, req, q);
      } catch (e) {
        if (e instanceof ApiError) throw e;
        if (e instanceof KeyError) throw new ApiError(404, e.message || "not found");
        if (e instanceof ValueError) throw new ApiError(400, e.message);
        throw e;
      }
    }
    throw methodMismatch ? new ApiError(405, "Method Not Allowed") : new ApiError(404, "Not Found");
  }

  // ---------------------------------------------------------------- helpers

  private studentOr404(slug: string): StudentRow {
    const s = this.engine.getStudent(slug);
    if (!s) throw new ApiError(404, `student '${slug}' not found`);
    return s;
  }

  private sessionOr404(id: number): SessionRow {
    const s = this.state.session(id);
    if (!s) throw new ApiError(404, "session not found");
    return s;
  }

  private studentById(id: number): StudentRow {
    return this.state.students().find((s) => s.id === id)!;
  }

  /** sessions.public_question: everything the page may see BEFORE answering. */
  publicQuestion(q: QuestionRow) {
    const sub = this.content.subtopic(q.subtopic_id);
    return {
      id: q.id,
      type: q.type,
      difficulty: q.difficulty,
      prompt_html: mdToHtml(q.prompt_md),
      options: (JSON.parse(q.options) as { key: string; text: string }[]).map((o) => ({ key: o.key, html: mdToHtml(o.text) })),
      subtopic_id: q.subtopic_id,
      subtopic_title: sub ? sub.title : q.subtopic_id,
      has_hint: Boolean(q.hint),
      language: q.language || null,
      starter: q.starter,
      has_expected: Boolean(q.expected),
    };
  }

  /** sessions.revealed: shown only AFTER the answer (or the whole exam) is submitted. */
  revealed(q: QuestionRow) {
    let key = q.answer_key;
    if (q.type === "mcq") {
      const letter = strip(key).slice(0, 1).toUpperCase();
      const opt = (JSON.parse(q.options) as { key: string; text: string }[]).find((o) => o.key === letter)?.text ?? "";
      if (opt && !key.includes(opt)) key = `${key} — ${opt}`;
    }
    return {
      answer_html: mdToHtml(key),
      explanation_html: mdToHtml(q.grading_notes),
      expected_output: q.expected || null,
      solution_code: q.solution || null,
    };
  }

  // ---------------------------------------------------------------- meta

  health() {
    const m = this.content.meta();
    return { ok: true, topic: this.opts.slug, imported_at: m ? m.imported_at : null, plan_hash: m ? m.plan_hash : null, plan_changed: false };
  }

  meta() {
    const m = this.content.meta();
    if (!m) throw new ApiError(500, "course package has no content_meta");
    const subs = [...this.content.subtopics()]
      .filter((s) => !s.retired)
      .sort((a, b) => a.ord - b.ord)
      .map((s) => ({ id: s.id, title: s.title, weight: s.weight }));
    const days = this.content.planDays().map((d) => ({ day: d.day, type: d.type, lessons: JSON.parse(d.lessons), exam_id: d.exam_id }));
    const lessons: Record<string, string> = {};
    for (const l of this.content.lessons()) if (!l.retired) lessons[l.id] = l.title;
    return {
      topic: this.opts.title || m.topic,
      slug: this.opts.slug,
      period_days: m.period_days,
      daily_minutes: m.daily_minutes,
      level: m.level,
      subtopics: subs,
      plan_days: days,
      lessons,
    };
  }

  // ---------------------------------------------------------------- students

  listStudents() {
    return [...this.state.students()]
      .sort((a, b) => cmpSqlText(a.name, b.name))
      .map((s) => {
        let last: string | null = null;
        for (const x of this.state.sessions(s.id)) {
          const v = x.ended_at ?? x.started_at;
          if (last === null || cmpSqlText(v, last) > 0) last = v;
        }
        return { name: s.name, slug: s.slug, start_date: s.start_date, last_activity: last };
      });
  }

  createStudent(body: unknown) {
    const b = obj(body);
    if (typeof b.name !== "string") throw new ApiError(422, "name is required");
    const profile = { goals: b.goals ?? null, level: b.level ?? null, minutes_per_day: b.minutes_per_day ?? null };
    const [row, created] = this.engine.ensureStudent(b.name, profile);
    return { slug: row.slug, name: row.name, created };
  }

  dashboard(slug: string) {
    const s = this.studentOr404(slug);
    const prog = this.engine.progress(slug);
    const m = this.content.meta()!;
    const day = this.engine.planDayFor(s);
    const today = this.content.planDays().find((d) => d.day === day) ?? null;
    const active = this.engine.activeSession(s.id);
    const answers = this.state.answers(s.id);
    const pending = answers.filter((a) => a.score === null).length;
    const notes = this.state.notes(s.id).filter((n) => n.seen_at === null).length;
    const totalLessons = this.content.lessons().filter((l) => l.retired === 0 && l.is_remedial === 0).length;
    const completed = new Set(prog.lessons_completed ?? []);
    const hasNew =
      this.engine.nextLesson(day, completed, false) !== null ||
      this.engine.dueExam(day, completed, this.engine.submittedExams(s.id), false) !== null;
    const hasAhead = this.engine.nextLesson(10_000, completed, true) !== null;
    const due = this.engine.effectiveDue(s, prog);
    return {
      student: { name: s.name, slug: s.slug, start_date: s.start_date },
      plan_day: day,
      period_days: m.period_days,
      today: today ? { type: today.type, lessons: JSON.parse(today.lessons), exam_id: today.exam_id } : null,
      progress: prog,
      due: due.map(([k, v]) => ({ id: k, ...v })),
      repetition: { ...repetitionSettings(s), snoozed: this.engine.snoozeList(s.id) },
      active_session: active ? { ...active, event_id: null } : null,
      pending_grading: pending,
      unseen_notes: notes,
      lessons_total: totalLessons,
      work_today: hasNew || due.length > 0,
      can_go_ahead: hasAhead,
      feedback: this.unseenFeedback(s.id),
      self_teaching: this.isSelf(s),
      to_self_grade: this.isSelf(s) ? this.toSelfGrade(s.id) : [],
      ...(this.opts.selfTeaching === undefined ? {} : { self_teaching_editable: false }),
    };
  }

  // ---------------------------------------------------------------- self-teaching mode

  /** progress_bridge.is_self_teaching (or this device's setting) */
  isSelf(s: StudentRow): boolean {
    if (this.opts.selfTeaching !== undefined) return this.opts.selfTeaching;
    try {
      return JSON.parse(s.profile || "{}").self_teaching !== false; // on by default
    } catch {
      return false;
    }
  }

  private toSelfGrade(studentId: number) {
    return this.state
      .answers(studentId)
      .filter((a) => {
        if (a.score !== null || this.content.question(a.question_id) === null || this.opts.foreignAnswer?.(a.id)) return false;
        return a.exam_attempt_id === null || Boolean(this.state.attempt(a.exam_attempt_id)?.submitted_at);
      })
      .sort((x, y) => cmpSqlText(x.answered_at, y.answered_at) || x.id - y.id)
      .map((a) => {
        const q = this.content.question(a.question_id)!;
        return {
          answer_id: a.id,
          question_id: a.question_id,
          subtopic_id: a.subtopic_id,
          prompt_html: mdToHtml(q.prompt_md),
          response: a.response,
          exam: a.exam_attempt_id !== null,
          ...this.revealed(q),
        };
      });
  }

  settings(slug: string, body: unknown) {
    let s = this.studentOr404(slug);
    const b = obj(body);
    const optType = (k: string, ok: (v: unknown) => boolean, what: string) => {
      if (b[k] !== undefined && b[k] !== null && !ok(b[k])) throw new ApiError(422, `${k} must be ${what}`);
    };
    optType("self_teaching", (v) => typeof v === "boolean", "true or false");
    optType("repetition_mode", (v) => typeof v === "string", "a string");
    optType("session_repetition_cap", (v) => Number.isInteger(v), "a whole number");
    optType("block_new_when_struggling", (v) => typeof v === "boolean", "true or false");
    const patchProfile = (changes: Record<string, unknown>) => {
      let prof: Record<string, unknown> = {};
      try {
        const p = JSON.parse(s.profile || "{}");
        if (p && typeof p === "object" && !Array.isArray(p)) prof = p;
      } catch {
        /* replaced */
      }
      this.state.updateStudent?.(s.id, { profile: JSON.stringify({ ...prof, ...changes }) });
      s = this.studentOr404(slug);
    };
    if (b.self_teaching !== undefined && b.self_teaching !== null) {
      if (this.opts.selfTeaching !== undefined) throw new ApiError(400, "Change self-teaching in the app's Settings.");
      patchProfile({ self_teaching: b.self_teaching }); // stored either way: a missing key means on
    }
    const changes: Record<string, unknown> = {};
    if (b.repetition_mode !== undefined && b.repetition_mode !== null) {
      if (!(REPETITION_MODES as readonly unknown[]).includes(b.repetition_mode)) {
        throw new ValueError(`repetition_mode must be one of ${REPETITION_MODES.join(", ")}`);
      }
      changes.repetition_mode = b.repetition_mode;
    }
    if (b.session_repetition_cap !== undefined && b.session_repetition_cap !== null) {
      const cap = b.session_repetition_cap as number;
      if (!(cap >= 0 && cap <= 100)) throw new ValueError("session_repetition_cap must be 0 (no cap) to 100");
      changes.session_repetition_cap = cap;
    }
    if (b.block_new_when_struggling !== undefined && b.block_new_when_struggling !== null) changes.block_new_when_struggling = b.block_new_when_struggling;
    if (Object.keys(changes).length) patchProfile(changes);
    return { self_teaching: this.isSelf(s), ...repetitionSettings(s) };
  }

  // ---------------------------------------------------------------- snooze (repetition control)

  snooze(slug: string, body: unknown) {
    const s = this.studentOr404(slug);
    const b = obj(body);
    if (typeof b.subtopic_id !== "string") throw new ApiError(422, "subtopic_id is required");
    if (b.days !== undefined && !Number.isInteger(b.days)) throw new ApiError(422, "days must be a whole number");
    return this.engine.snoozeSubtopic(s, b.subtopic_id, (b.days as number | undefined) ?? 1);
  }

  unsnooze(slug: string, subtopicId: string) {
    this.engine.unsnoozeSubtopic(this.studentOr404(slug), subtopicId);
    return { ok: true };
  }

  // ---------------------------------------------------------------- restudy + lectures (read-only)

  restudyLessons(student: string | null) {
    let done = new Set<string>();
    if (student) {
      this.studentOr404(student);
      done = new Set(this.engine.progress(student).lessons_completed ?? []);
    }
    const lec = new Map(this.content.lectures().filter((l) => !l.retired).map((l) => [l.lesson_id, l.minutes]));
    const order = new Map<string, number>();
    for (const d of this.content.planDays()) for (const lid of JSON.parse(d.lessons) as string[]) if (!order.has(lid)) order.set(lid, d.day);
    const rows = this.content
      .lessons()
      .filter((l) => !l.retired)
      .map((l) => ({
        id: l.id,
        title: l.title,
        minutes: l.minutes ?? null,
        done: done.has(l.id),
        has_lecture: lec.has(l.id),
        lecture_minutes: lec.has(l.id) ? lec.get(l.id)! : null,
        remedial: Boolean(l.is_remedial),
        day: order.has(l.id) ? order.get(l.id)! : null,
      }));
    return rows.sort(
      (a, b) => Number(a.remedial) - Number(b.remedial) || (a.day ?? 10_000) - (b.day ?? 10_000) || cmpSqlText(a.id, b.id),
    );
  }

  private activeLesson(lessonId: string) {
    const l = this.content.lesson(lessonId);
    if (!l || l.retired) throw new KeyError(`lesson '${lessonId}' not found`);
    return l;
  }

  restudyLesson(lessonId: string) {
    const l = this.activeLesson(lessonId);
    const lec = this.content.lectures().find((x) => x.lesson_id === lessonId && !x.retired);
    return {
      id: l.id,
      title: l.title,
      minutes: l.minutes ?? null,
      remedial: Boolean(l.is_remedial),
      html: restudyHtml(l.body_md),
      has_lecture: lec !== undefined,
      lecture_minutes: lec ? lec.minutes : null,
    };
  }

  /** The lesson's lecture script, or (no script) the lesson theory as continuous prose with `fallback: true`. */
  restudyLecture(lessonId: string) {
    const l = this.activeLesson(lessonId);
    const lec = this.content.lectures().find((x) => x.lesson_id === lessonId && !x.retired);
    if (lec) {
      return { lesson_id: lessonId, title: lec.title, minutes: lec.minutes, sources: JSON.parse(lec.sources), fallback: false, parts: JSON.parse(lec.parts) };
    }
    return {
      lesson_id: lessonId,
      title: l.title,
      minutes: l.minutes ?? null,
      sources: [],
      fallback: true,
      note: "No lecture script for this lesson yet \u2014 reading the lesson text instead (code is skipped).",
      parts: lessonProseParts(l.body_md),
    };
  }

  selfGrade(answerId: number, body: unknown) {
    const a = this.state.answer(answerId);
    if (!a) throw new ApiError(404, `answer ${answerId} not found`);
    const s = this.studentById(a.student_id);
    if (!this.isSelf(s)) throw new ApiError(400, "self-grading is only for students in self-teaching mode");
    if (this.opts.foreignAnswer?.(answerId)) throw new ApiError(400, "this answer was given on the PC: grade it there");
    const b = obj(body);
    if (typeof b.score !== "number") throw new ApiError(422, "score is required");
    const r = this.engine.selfGrade(answerId, b.score);
    const att = r.exam_attempt_id !== null ? this.state.attempt(r.exam_attempt_id) : null;
    return { answer_id: r.id, status: "graded", score: r.score, feedback: r.feedback, grader: r.grader, attempt_score: att ? att.score : null };
  }

  private unseenFeedback(studentId: number) {
    return this.state
      .answers(studentId)
      .filter((a) => a.grader === "teacher" && a.feedback_seen === 0 && this.content.question(a.question_id) !== null)
      .sort((a, b) => cmpSqlText(a.graded_at ?? "", b.graded_at ?? ""))
      .map((a) => ({
        answer_id: a.id,
        question_id: a.question_id,
        subtopic_id: a.subtopic_id,
        prompt_html: mdToHtml(this.content.question(a.question_id)!.prompt_md),
        response: a.response,
        score: a.score,
        feedback: a.feedback,
        graded_at: a.graded_at,
      }));
  }

  progress(slug: string) {
    this.studentOr404(slug);
    return this.engine.progress(slug);
  }

  history(slug: string) {
    const s = this.studentOr404(slug);
    const answers = this.state.answers(s.id);
    const sessions = [...this.state.sessions(s.id)]
      .sort((a, b) => b.number - a.number)
      .map((r) => ({
        id: r.id,
        number: r.number,
        plan_day: r.plan_day,
        started_at: r.started_at,
        ended_at: r.ended_at,
        status: r.status,
        answers: answers.filter((a) => a.session_id === r.id).length,
      }));
    const exams = [...this.state.attempts(s.id)]
      .filter((a) => this.content.exam(a.exam_id) !== null)
      .sort((a, b) => b.id - a.id)
      .map((a) => {
        const e = this.content.exam(a.exam_id)!;
        return { id: a.id, exam_id: a.exam_id, title: e.title, kind: e.kind, started_at: a.started_at, submitted_at: a.submitted_at, score: a.score };
      });
    const scored = [...answers]
      .filter((a) => a.score !== null)
      .sort((a, b) => cmpSqlText(a.answered_at, b.answered_at) || a.id - b.id);
    const bySub = new Map<string, number[]>();
    for (const a of scored) {
      if (!bySub.has(a.subtopic_id)) bySub.set(a.subtopic_id, []);
      bySub.get(a.subtopic_id)!.push(a.score as number);
    }
    const perSub: Record<string, number[]> = {};
    for (const k of [...bySub.keys()].sort(cmpSqlText)) perSub[k] = bySub.get(k)!;
    return { sessions, exams, scores_by_subtopic: perSub, notes: this.notes(slug) };
  }

  notes(slug: string) {
    const s = this.studentOr404(slug);
    return [...this.state.notes(s.id)]
      .sort((a, b) => b.id - a.id)
      .map((n) => ({ id: n.id, subtopic_id: n.subtopic_id, html: mdToHtml(n.body_md), created_at: n.created_at, seen_at: n.seen_at }));
  }

  feedbackSeen(answerId: number) {
    if (this.state.answer(answerId)) this.state.updateAnswer(answerId, { feedback_seen: 1 });
    return { ok: true };
  }

  answerStatus(answerId: number) {
    const a = this.state.answer(answerId);
    if (!a) throw new ApiError(404, "answer not found");
    const q = this.content.question(a.question_id)!;
    return {
      answer_id: a.id,
      status: a.score !== null ? "graded" : "pending",
      score: a.score,
      feedback: a.feedback,
      grader: a.grader,
      run_result: a.run_result ? JSON.parse(a.run_result) : null,
      ...this.revealed(q),
    };
  }

  noteSeen(noteId: number) {
    for (const s of this.state.students()) {
      const n = this.state.notes(s.id).find((x) => x.id === noteId);
      if (n && n.seen_at === null) this.state.updateNote(noteId, { seen_at: this.engine.clock.now() });
    }
    return { ok: true };
  }

  // ---------------------------------------------------------------- sessions

  startSession(slug: string, body: unknown) {
    const s = this.studentOr404(slug);
    const ahead = body !== null && body !== undefined && Boolean(obj(body).ahead);
    const { session, resumed } = this.engine.startOrResume(s, ahead);
    return { session_id: session.id, number: session.number, plan_day: session.plan_day, resumed };
  }

  nextItem(sessionId: number) {
    const session = this.sessionOr404(sessionId);
    const item = this.engine.nextItem(sessionId);
    const progress = this.engine.sessionProgress(sessionId);
    if (!item) return { kind: "done", progress, session_status: session.status };
    const base = { item_id: item.id, kind: item.kind, origin: item.origin, progress };
    const ref = item.ref_id;
    switch (item.kind) {
      case "tutor_note": {
        const n = this.state.notes(session.student_id).find((x) => x.id === Number(ref))!;
        return { ...base, html: mdToHtml(n.body_md), subtopic_id: n.subtopic_id, created_at: n.created_at };
      }
      case "repetition_intro": {
        const sub = this.content.subtopic(ref)!;
        const st = this.engine.progress(this.studentById(session.student_id).slug);
        const v = st.subtopics[ref];
        const struggling = v?.level === "struggling";
        const lesson =
          [...this.content.lessons()]
            .filter((l) => l.retired === 0 && (JSON.parse(l.subtopics) as unknown[]).includes(ref))
            .sort((a, b) => (struggling ? b.is_remedial - a.is_remedial : a.is_remedial - b.is_remedial) || cmpSqlText(a.id, b.id))[0] ?? null;
        return {
          ...base,
          subtopic_id: ref,
          title: sub.title,
          level: v?.level ?? null,
          recent_accuracy: v ? v.recent_accuracy : null,
          questions: v ? v.repetitions_required : null,
          lesson_title: lesson ? lesson.title : null,
          html: lesson ? lesson.summary_html : "",
          can_snooze: item.origin === "repetition",
          snooze_days: [1, 3, 7],
        };
      }
      case "lesson_chunk": {
        const [lid, idx] = ref.split("#");
        const l = this.content.lesson(lid)!;
        const chunks = JSON.parse(l.chunks) as { title: string; html: string }[];
        const ch = chunks[Number(idx)];
        return {
          ...base,
          lesson_id: lid,
          lesson_title: l.title,
          is_remedial: Boolean(l.is_remedial),
          index: Number(idx) + 1,
          total: chunks.length,
          title: ch.title,
          html: ch.html,
        };
      }
      case "question":
        return { ...base, question: this.publicQuestion(this.content.question(ref)!) };
      case "exam": {
        const e = this.content.exam(ref)!;
        const count = this.content.questions().filter((q) => q.exam_id === ref && q.retired === 0).length;
        const att = this.state.attempts(session.student_id).find((a) => a.exam_id === ref && a.submitted_at === null);
        return { ...base, exam: { id: e.id, title: e.title, kind: e.kind, count }, attempt_id: att ? att.id : null };
      }
    }
    throw new ApiError(400, String(item.kind));
  }

  itemDone(sessionId: number, itemId: number) {
    this.sessionOr404(sessionId);
    this.engine.completeItem(sessionId, itemId);
    return { ok: true };
  }

  answer(qid: string, body: unknown) {
    const b = obj(body);
    if (!Number.isInteger(b.session_id) || typeof b.response !== "string") throw new ApiError(422, "session_id and response are required");
    const sess = this.sessionOr404(b.session_id as number);
    if (sess.status !== "active") throw new ApiError(400, "session is finished");
    let itemId = b.item_id === null || b.item_id === undefined ? null : Number(b.item_id);
    if (itemId === null) {
      const row = [...this.state.items(sess.id)]
        .filter((i) => i.kind === "question" && i.ref_id === qid && i.status === "todo")
        .sort((a, c) => a.seq - c.seq)[0];
      if (!row) throw new ApiError(400, "question is not waiting for an answer in this session");
      itemId = row.id;
    }
    const item = this.engine.getItem(sess.id, itemId);
    if (item.ref_id !== qid) throw new ApiError(400, "item does not match question");
    const r = this.engine.answerItem(sess.id, itemId, b.response as string);
    return { ...r, ...this.revealed(this.content.question(item.ref_id)!), self_grade: r.score === null && this.isSelf(this.studentById(sess.student_id)) };
  }

  hint(qid: string, sessionId: number | null, attemptId: number | null) {
    let studentId: number;
    if (attemptId !== null) {
      const att = this.engine.getAttempt(attemptId);
      if (att.submitted_at) throw new ApiError(400, "exam already submitted");
      studentId = att.student_id;
      sessionId = att.session_id;
    } else if (sessionId !== null) {
      studentId = this.sessionOr404(sessionId).student_id;
    } else {
      throw new ApiError(400, "session_id or attempt_id required");
    }
    const r = this.engine.requestHint(this.studentById(studentId), sessionId, qid);
    if (!r.available) return { hint_html: "", available: false };
    return { hint_html: mdToHtml(r.hint_md), available: true, note: r.note };
  }

  finish(sessionId: number) {
    this.sessionOr404(sessionId);
    return this.engine.finishSession(sessionId);
  }

  // ---------------------------------------------------------------- exams

  startExam(examId: string, body: unknown) {
    const b = obj(body);
    if (typeof b.student !== "string") throw new ApiError(422, "student is required");
    const s = this.studentOr404(b.student);
    const sessionId = b.session_id === null || b.session_id === undefined ? null : Number(b.session_id);
    const r = this.engine.startExam(s, sessionId, examId);
    return { ...r, questions: r.questions.map((id) => this.publicQuestion(this.content.question(id)!)) };
  }

  saveExamAnswer(attemptId: number, qid: string, body: unknown) {
    const b = obj(body);
    if (typeof b.response !== "string") throw new ApiError(422, "response is required");
    this.engine.saveExamAnswer(attemptId, qid, b.response);
    return { saved: true };
  }

  submitExam(attemptId: number, body: unknown) {
    const responses = body ? ((obj(body).responses as Record<string, string>) ?? {}) : {};
    this.engine.submitExam(attemptId, responses);
    return this.examResults(attemptId);
  }

  examResults(attemptId: number) {
    const r = this.engine.examResults(attemptId);
    const att = this.engine.getAttempt(attemptId);
    const ids = new Map(this.state.answers(att.student_id).filter((a) => a.exam_attempt_id === attemptId).map((a) => [a.question_id, a.id]));
    return {
      ...r,
      items: r.items.map((it) => {
        const q = this.content.question(it.question_id)!;
        return {
          answer_id: ids.get(it.question_id) ?? null,
          question_id: it.question_id,
          subtopic_id: it.subtopic_id,
          prompt_html: mdToHtml(q.prompt_md),
          response: it.response,
          language: q.language || null,
          score: it.score,
          status: it.status,
          feedback: it.feedback,
          run_result: it.run_result,
          ...this.revealed(q),
        };
      }),
      self_grade: this.isSelf(this.studentById(att.student_id)) && !this.opts.foreignAttempt?.(attemptId),
    };
  }

  // ---------------------------------------------------------------- run code (no compiler on the phone)

  runInfo() {
    return { enabled: true, languages: { ...PHONE_RUN_LABEL } };
  }

  run(body: unknown, student: string | null) {
    const b = obj(body);
    if (typeof b.language !== "string" || typeof b.code !== "string") throw new ApiError(422, "language and code are required");
    const lang = LANG_ALIASES[strip(b.language).toLowerCase()] ?? null;
    const msg = this.opts.runUnavailable
      ? this.opts.runUnavailable(lang ?? b.language)
      : `Running ${LANG_NAME[lang ?? ""] ?? b.language} code is unavailable on the phone — use Run in the desktop Study App.`;
    const result = {
      language: lang ?? b.language,
      compiler: null,
      status: "unavailable",
      compile_output: "",
      stdout: "",
      stderr: msg,
      exit_code: null,
      duration_ms: 0,
    };
    const qid = typeof b.question_id === "string" && b.question_id ? b.question_id : null;
    if (qid && student && this.content.question(qid)) {
      // skill §4: {question_id, status, matches_expected} — never the code or its output
      this.opts.logFor?.(student)?.append("run", { question_id: qid, status: result.status, matches_expected: null });
    }
    return result;
  }
}

function obj(body: unknown): Record<string, unknown> {
  if (typeof body === "string") {
    try {
      body = body ? JSON.parse(body) : {};
    } catch {
      throw new ApiError(422, "invalid JSON body");
    }
  }
  if (body === null || body === undefined) return {};
  if (typeof body !== "object" || Array.isArray(body)) throw new ApiError(422, "JSON object expected");
  return body as Record<string, unknown>;
}

function int(s: string): number {
  if (!/^-?\d+$/.test(s)) throw new ApiError(422, `not an integer: ${s}`);
  return Number(s);
}

function optInt(s: string | null): number | null {
  return s === null || s === "" ? null : int(s);
}
