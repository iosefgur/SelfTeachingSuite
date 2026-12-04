/**
 * index.html — the phone's start screen: who is studying (name kept on this phone), installed
 * courses with progress (like the desktop hub) and the three sharing actions, which work through
 * ordinary files in the class folder on Google Drive (no Google sign-in):
 *   Add a course          pick <course>.study.zip (from Drive, Downloads, …)
 *   Send my progress      share sheet → "Save to Drive" → the class folder's inbox
 *   Get teacher feedback  pick <course>.feedback.zip from the class folder's feedback/<you> (grades, notes and
 *                         the progress made on the PC); in self-teaching mode: "Get progress from the PC"
 * Settings: student, self-teaching mode, device id, how sharing works, about.
 */
import { V as EVENTS_VERSION } from "../core/events";
import { MAX_SCHEMA_VERSION } from "../app/sqlStore";
import { feedbackCard, gradingStatus } from "./labels";
import { hasNativePicker, pickFiles, readPicked } from "../platform/courseFiles";
import { saveProgressToDocuments, shareProgress } from "../platform/exporter";
import {
  addCourses,
  checkCourseUpdates,
  courseSources,
  deviceId,
  importFeedback,
  type ImportResult,
  installBundled,
  installedCourses,
  type InstalledCourse,
  lastSent,
  openCourse,
  selfTeaching,
  setSelfTeaching,
  setStudentName,
  studentName,
  studentSlug,
  unsentCount,
} from "../platform/library";

declare const __APP_VERSION__: string;

const $main = document.getElementById("main")!;

function esc(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function toast(msg: string): void {
  const t = document.getElementById("toast")!;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout((toast as any)._t);
  (toast as any)._t = setTimeout(() => (t.hidden = true), 5000);
}

function render(html: string): void {
  $main.innerHTML = html;
  window.scrollTo(0, 0);
}

function setNav(current: string): void {
  for (const a of document.querySelectorAll<HTMLAnchorElement>("#nav a")) {
    if (a.dataset.nav === current) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

function theme(): void {
  const root = document.documentElement;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem("studyapp-theme");
  } catch {
    /* storage unavailable */
  }
  if (saved) root.dataset.theme = saved;
  document.getElementById("theme")!.addEventListener("click", () => {
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try {
      localStorage.setItem("studyapp-theme", root.dataset.theme);
    } catch {
      /* ignore */
    }
  });
}

// ---------------------------------------------------------------- router

let bundledDone: Promise<unknown> | null = null;

async function route(force = false): Promise<void> {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  try {
    bundledDone ??= installBundled().catch((e) => toast("Could not install the built-in courses: " + (e as Error).message));
    if (parts[0] === "settings") {
      setNav("settings");
      return await viewSettings();
    }
    if (!force && ["add", "send", "feedback"].includes(parts[0] ?? "")) {
      // in-page links to the sharing cards
      document.getElementById(parts[0])?.scrollIntoView({ behavior: "smooth" });
      if (document.getElementById(parts[0])) return;
    }
    setNav("courses");
    const name = await studentName();
    if (!name || parts[0] === "name") return viewName(name);
    await viewCourses(name);
    if (["add", "send", "feedback"].includes(parts[0] ?? "")) document.getElementById(parts[0])?.scrollIntoView();
  } catch (err) {
    render(`<div class="card"><h1>Something went wrong</h1><p>${esc((err as Error).message || err)}</p>
      <p><a class="btn" href="#/">Back to start</a></p></div>`);
  }
}

// ---------------------------------------------------------------- name

function viewName(current: string | null): void {
  render(`
    <h1>${current ? "Change name" : "Welcome to Study"}</h1>
    <section class="card">
      <form id="who" novalidate>
        <div class="field"><label for="name">Your name</label>
          <input id="name" name="name" type="text" autocomplete="name" required maxlength="60" value="${esc(current ?? "")}"></div>
        <p class="small muted">Kept on this phone. Your teacher sees it with your progress when you send it.</p>
        <button class="btn primary" type="submit">${current ? "Save" : "Show my courses"}</button>
      </form>
    </section>`);
  const form = document.getElementById("who") as HTMLFormElement;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = (form.elements.namedItem("name") as HTMLInputElement).value.trim().replace(/\s+/g, " ");
    if (!name || !studentSlug(name)) {
      toast("Please type your name.");
      return;
    }
    await setStudentName(name);
    location.hash = "#/";
  });
  (form.elements.namedItem("name") as HTMLInputElement).focus();
}

// ---------------------------------------------------------------- courses

function tile(k: string, v: string): string {
  return `<div class="tile"><div class="k">${esc(k)}</div><div class="v">${v}</div></div>`;
}

function when(utc: string | null): string {
  if (!utc) return "";
  const d = new Date(utc);
  return isNaN(d.getTime()) ? utc : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

async function courseCard(c: InstalledCourse, slug: string, sent: Record<string, number>, everSent: boolean, self: boolean): Promise<string> {
  let body = "";
  let started = false;
  let active = false;
  try {
    const rt = await openCourse(c.slug);
    const st = rt.api.engine.getStudent(slug);
    const meta = rt.api.meta();
    if (st) {
      started = true;
      const d = rt.api.dashboard(slug);
      const sessions = rt.api.history(slug).sessions;
      const last = sessions.length ? (sessions[0].ended_at ?? sessions[0].started_at) : null;
      active = !!d.active_session;
      const pct = d.lessons_total ? Math.round((d.progress.lessons_completed.length / d.lessons_total) * 100) : 0;
      const unsent = unsentCount(rt.eventCount(slug), sent, c.slug, slug);
      body = `<div class="tiles">
          ${tile("Day", `${d.plan_day}<span class="muted small"> / ${d.period_days}</span>`)}
          ${tile("Lessons", `${d.progress.lessons_completed.length}<span class="muted small"> / ${d.lessons_total}</span>`)}
          ${tile("Mastery", `${Math.round(d.progress.summary.mastery_pct)}%`)}
          ${tile("Reviews", `${d.due.length}`)}
        </div>
        <div class="bar" role="img" aria-label="${pct}% of lessons done"><span style="width:${pct}%"></span></div>
        <p class="muted small">${last ? `Last studied ${esc(last.slice(0, 10))}` : "No sessions yet"}${active ? " · a session is in progress" : ""}${gradingStatus(self, d)}</p>
        ${unsent ? `<p class="small unsent" data-unsent="${unsent}">${unsent} new ${unsent === 1 ? "update" : "updates"} ${self ? "not sent to your PC" : "your teacher hasn't received"} yet${everSent ? " since you last sent" : ""}. <a href="#/send">Send my progress</a></p>` : ""}`;
    } else {
      body = `<p class="muted">${meta.period_days}-day course · ${meta.subtopics.length} subtopics · about ${meta.daily_minutes} min a day</p>`;
    }
  } catch (e) {
    body = `<p class="small result-bad">Can't open this course: ${esc((e as Error).message)}</p>`;
  }
  return `<article class="card course">
      <h3>${esc(c.title)}</h3>${body}
      <div class="row spread"><button class="btn ${started ? "primary" : ""}" data-open="${esc(c.slug)}">${active ? "Continue session" : started ? "Continue" : "Start course"}</button>
      <span class="small muted">version ${c.version}</span></div>
    </article>`;
}

function importSummary(r: ImportResult & { unreachable?: string[] }): string {
  const lines: [string, boolean][] = [];
  if (r.installed.length) lines.push([`Added: ${r.installed.join(", ")}.`, true]);
  if (r.updated.length) lines.push([`Updated: ${r.updated.join(", ")}. Your answers and progress are kept.`, true]);
  if (r.unchanged.length) lines.push([`Already up to date: ${r.unchanged.join(", ")}.`, true]);
  if (r.older.length) lines.push([`Not installed, older than what you have: ${r.older.join(", ")}.`, false]);
  if (r.unreachable?.length) lines.push([`Can't open the saved file of: ${r.unreachable.join(", ")} — add it again from Drive.`, false]);
  for (const p of r.problems) lines.push([p, false]);
  return lines.map(([t, ok]) => `<p class="small ${ok ? "result-ok" : "result-bad"}">${esc(t)}</p>`).join("");
}

function busy(b: HTMLButtonElement, on: boolean, label = "Working…"): void {
  b.disabled = on;
  if (on) {
    b.dataset.label = b.textContent ?? "";
    b.textContent = label;
  } else if (b.dataset.label) b.textContent = b.dataset.label;
}

async function viewCourses(name: string): Promise<void> {
  render(`<h1>Hello, ${esc(name)}!</h1><p class="muted">Getting your courses ready…</p>`);
  await bundledDone;
  const slug = studentSlug(name);
  const [courses, sent, sources, self] = await Promise.all([installedCourses(), lastSent(), courseSources(), selfTeaching()]);
  const cards: string[] = [];
  for (const c of courses) cards.push(await courseCard(c, slug, sent.counts, !!sent.at, self));
  const fb = feedbackCard(self);
  render(`
    <h1>Hello, ${esc(name)}!</h1>
    <p class="muted">${courses.length ? "Pick a course to continue, or start another one." : "No courses on this phone yet — add the one your teacher shared."}</p>
    <div class="courses">${cards.join("")}</div>
    <section class="card" id="add">
      <h2 style="margin-top:0">Add a course</h2>
      <p class="small">Your teacher shares each course as one file, <strong>&lt;course&gt;.study.zip</strong>, in the class folder on Google Drive.
        Tap <strong>Add a course</strong> and pick it from Google Drive (in the picker: ☰ → Drive → the class folder → <em>courses</em>).
        A newer file of a course you already have updates it and keeps your progress.</p>
      <div class="row"><button class="btn" id="add-course" type="button">Add a course…</button>
        ${Object.keys(sources).length ? `<button class="btn" id="check-updates" type="button">Check for course updates</button>` : ""}</div>
      <div id="add-out" aria-live="polite"></div>
    </section>
    <section class="card" id="send">
      <h2 style="margin-top:0">Send my progress</h2>
      <p class="small muted" id="last-sent">${sent.at ? `Last sent: ${esc(when(sent.at))}` : "Not sent yet."}</p>
      <ol class="small share-steps">
        <li>Tap <strong>Send my progress</strong>.</li>
        <li>In the list that opens, choose <strong>Save to Drive</strong>.</li>
        <li>Under <em>Folder</em>, pick the class folder → <strong>inbox</strong>, then tap <strong>Save</strong>.</li>
      </ol>
      <div class="row"><button class="btn primary" id="share" type="button">Send my progress…</button>
        <button class="btn" id="save" type="button">Save a copy on this phone</button></div>
      <p class="small" id="send-out" aria-live="polite"></p>
    </section>
    <section class="card" id="feedback">
      <h2 style="margin-top:0">${fb.title}</h2>
      <p class="small">${fb.text}</p>
      <button class="btn" id="get-feedback" type="button">${esc(fb.button)}</button>
      <div id="feedback-out" aria-live="polite"></div>
    </section>`);
  for (const b of $main.querySelectorAll<HTMLButtonElement>("[data-open]")) {
    b.addEventListener("click", () => {
      b.disabled = true;
      b.textContent = "Opening…";
      location.href = `course.html?c=${encodeURIComponent(b.dataset.open!)}#/s/${encodeURIComponent(slug)}`;
    });
  }

  const addOut = document.getElementById("add-out")!;
  document.getElementById("add-course")!.addEventListener("click", async (e) => {
    const b = e.currentTarget as HTMLButtonElement;
    try {
      const files = await pickFiles(true);
      if (!files.length) return;
      busy(b, true, "Checking…");
      addOut.innerHTML = `<p class="small muted">Checking ${files.length} file(s)…</p>`;
      const r = await addCourses(files);
      addOut.innerHTML = importSummary(r);
      if (r.installed.length || r.updated.length) setTimeout(() => void route(true), 2500);
    } catch (err) {
      addOut.innerHTML = `<p class="small result-bad">${esc((err as Error).message)}</p>`;
    } finally {
      busy(b, false);
    }
  });
  document.getElementById("check-updates")?.addEventListener("click", async (e) => {
    const b = e.currentTarget as HTMLButtonElement;
    busy(b, true, "Checking…");
    try {
      const r = await checkCourseUpdates(readPicked);
      addOut.innerHTML = importSummary(r) || `<p class="small">Nothing to check.</p>`;
      if (r.updated.length) setTimeout(() => void route(true), 2500);
    } catch (err) {
      addOut.innerHTML = `<p class="small result-bad">${esc((err as Error).message)}</p>`;
    } finally {
      busy(b, false);
    }
  });

  const sendOut = document.getElementById("send-out")!;
  const send = (fn: () => Promise<string>) => async (e: Event) => {
    const b = e.currentTarget as HTMLButtonElement;
    busy(b, true);
    try {
      sendOut.textContent = await fn();
      const s = await lastSent();
      document.getElementById("last-sent")!.textContent = s.at ? `Last sent: ${when(s.at)}` : "Not sent yet.";
      if (s.at) for (const el of $main.querySelectorAll(".unsent")) el.remove();
    } catch (err) {
      const m = (err as Error).message || String(err);
      sendOut.textContent = /cancel/i.test(m) ? "Not sent." : "Could not send: " + m;
    } finally {
      busy(b, false);
    }
  };
  document.getElementById("share")!.addEventListener("click", send(shareProgress));
  document.getElementById("save")!.addEventListener("click", send(saveProgressToDocuments));

  const fbOut = document.getElementById("feedback-out")!;
  document.getElementById("get-feedback")!.addEventListener("click", async (e) => {
    const b = e.currentTarget as HTMLButtonElement;
    try {
      const files = await pickFiles(false);
      if (!files.length) return;
      busy(b, true, "Reading…");
      const r = await importFeedback(files);
      const lines = r.applied.map(({ title, result: x, desktop: dk }) => {
        const parts = [x.grades ? `${x.grades} grade(s)` : "", x.notes ? `${x.notes} note(s)` : ""].filter(Boolean);
        const pc = dk && (dk.answers || dk.updated || dk.sessions || dk.lessons || dk.exams)
          ? `progress from the PC added (${[dk.answers ? `${dk.answers} answer(s)` : "", dk.updated ? `${dk.updated} graded` : "", dk.lessons ? `${dk.lessons} lesson(s)` : "", dk.exams ? `${dk.exams} exam(s)` : "", dk.sessions ? `${dk.sessions} session(s)` : ""].filter(Boolean).join(", ")})`
          : "";
        const msg = parts.length || pc
          ? `${title}: ${[pc, parts.length ? `${parts.join(" and ")} from your teacher added` : ""].filter(Boolean).join("; ")}.`
          : x.already || dk?.already
            ? `${title}: you already have this.`
            : `${title}: nothing new for this phone.`;
        return `<p class="small result-ok">${esc(msg)}</p>`;
      });
      fbOut.innerHTML = lines.join("") + r.problems.map((p) => `<p class="small result-bad">${esc(p)}</p>`).join("");
      if (r.applied.some((a) => a.result.grades || a.result.notes || (a.desktop && (a.desktop.answers || a.desktop.updated || a.desktop.sessions || a.desktop.lessons)))) setTimeout(() => void route(true), 3000);
    } catch (err) {
      fbOut.innerHTML = `<p class="small result-bad">${esc((err as Error).message)}</p>`;
    } finally {
      busy(b, false);
    }
  });
}

// ---------------------------------------------------------------- settings

async function viewSettings(): Promise<void> {
  const [name, device, courses, sent, self] = await Promise.all([studentName(), deviceId(), installedCourses(), lastSent(), selfTeaching()]);
  render(`
    <h1>Settings</h1>
    <section class="card">
      <h2 style="margin-top:0">Student</h2>
      <p>${name ? esc(name) : "<em>not set</em>"} <a class="small" href="#/name">Change</a></p>
      <label class="row" style="gap:8px;align-items:center"><input type="checkbox" id="self-teaching" ${self ? "checked" : ""}>
        <span>I'm teaching myself: I grade my own open answers</span></label>
      <p class="small muted">${self
        ? "On: after an open answer you see the model answer and grade it yourself (Got it / Partly / Missed); progress updates at once."
        : "Off: open answers wait for your teacher's grade."}</p>
      <p class="small muted">This phone's device id: <code>${esc(device)}</code></p>
      <p class="small muted">${sent.at ? `Progress last sent ${esc(when(sent.at))} (${esc(sent.name ?? "")})` : "Progress not sent yet."}</p>
    </section>
    <section class="card" id="how">
      <h2 style="margin-top:0">How sharing works</h2>
      <p class="small">Your teacher shares a class folder on Google Drive with you. Courses arrive as files in its
        <em>courses</em> folder: add them with <strong>Add a course</strong>. Everything you do is kept on this phone and works offline.
        <strong>Send my progress</strong> puts one file with your answers into the folder's <em>inbox</em> (choose “Save to Drive”).
        Your teacher's grades and notes come back as a file in <em>feedback</em> → your name: open it with
        <strong>Get teacher feedback</strong>. There is no Google sign-in in this app — the Google Drive app does the uploading.</p>
      <p class="small"><a href="#/send">Go to the sharing buttons</a></p>
    </section>
    <section class="card">
      <h2 style="margin-top:0">About</h2>
      <ul class="small">
        <li>Study for Android ${esc(__APP_VERSION__)} · events v${EVENTS_VERSION} · course packages up to schema ${MAX_SCHEMA_VERSION}</li>
        <li>Run code: not on the phone — C, C++ and Python run in the desktop Study App.</li>
        <li>Courses: ${courses.length ? courses.map((c) => `${esc(c.title)} (v${c.version}, ${esc(c.source)})`).join(", ") : "none"}</li>
        <li>File picker: ${hasNativePicker() ? "system documents (Google Drive, Downloads, …)" : "browser"}.</li>
        <li>Nothing leaves this phone unless you send it.</li>
      </ul>
    </section>`);
  document.getElementById("self-teaching")!.addEventListener("change", async (e) => {
    await setSelfTeaching((e.target as HTMLInputElement).checked);
    void route(true);
  });
}

export function startHub(): void {
  theme();
  window.addEventListener("hashchange", () => void route());
  void route();
}
