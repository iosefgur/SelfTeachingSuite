"use strict";
/* Study App start page: who is studying, which course to continue or start.
   Talks to the hub API (/api/hub/*); each course runs at /c/<course>/. */

const $main = document.getElementById("main");
const $switch = document.getElementById("switch");

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function api(path, opts = {}) {
  const init = { headers: { "Content-Type": "application/json" }, ...opts };
  if (init.body && typeof init.body !== "string") init.body = JSON.stringify(init.body);
  const r = await fetch(path, init);
  let data = null;
  try { data = await r.json(); } catch (_) { /* empty body */ }
  if (!r.ok) throw new Error((data && data.detail) || `Request failed (${r.status})`);
  return data;
}

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 4000);
}

function render(html) {
  $main.innerHTML = html;
  $main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

/* ---------------------------------------------------------------- theme (same as the course pages) */
(function theme() {
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem("studyapp-theme"); } catch (_) { /* storage unavailable */ }
  if (saved) root.dataset.theme = saved;
  document.getElementById("theme").addEventListener("click", () => {
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("studyapp-theme", root.dataset.theme); } catch (_) { /* ignore */ }
  });
})();

/* ---------------------------------------------------------------- close the app */
document.getElementById("quit").addEventListener("click", async () => {
  if (!confirm("Close the Study App? Your progress is saved; double-click Study (study.cmd) to come back.")) return;
  try {
    await api("/api/hub/quit", { method: "POST" });
    document.getElementById("quit").hidden = true;
    $switch.hidden = true;
    render(`<div class="card empty"><h1>The Study App is closed</h1>
      <p>Your progress is saved. You can close this tab.</p></div>`);
  } catch (err) { toast(err.message); }
});

/* ---------------------------------------------------------------- router */
// #/who            choose who is studying
// #/me/<name>      that student's courses
async function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  try {
    if (parts[0] === "me" && parts[1]) return await viewCourses(decodeURIComponent(parts[1]));
    const students = await api("/api/hub/students");
    const last = students.find(s => s.last);
    if (parts[0] !== "who" && last) { location.replace(`#/me/${encodeURIComponent(last.name)}`); return; }
    return viewWho(students);
  } catch (err) {
    render(`<div class="card"><h1>Something went wrong</h1><p>${esc(err.message)}</p>
      <p><a class="btn" href="#/who">Back to start</a></p></div>`);
  }
}
window.addEventListener("hashchange", route);
route();

/* ---------------------------------------------------------------- who is studying */
function viewWho(students) {
  $switch.hidden = true;
  document.title = "Study App";
  render(`
    <h1>Who is studying?</h1>
    ${students.length ? `
      <section class="card">
        <h2 style="margin-top:0">Continue as</h2>
        <div class="students">
          ${students.map(s => `<a class="btn student-btn" href="#/me/${encodeURIComponent(s.name)}">
            <span>${esc(s.name)}</span><span class="muted small">${s.last ? "last here" : ""}</span></a>`).join("")}
        </div>
      </section>` : ""}
    <section class="card">
      <h2 style="margin-top:0">${students.length ? "New student" : "Start learning"}</h2>
      <form id="who" novalidate>
        <div class="field"><label for="name">Your name</label>
          <input id="name" name="name" type="text" autocomplete="name" required maxlength="60"></div>
        <button class="btn primary" type="submit">Show courses</button>
      </form>
    </section>`);
  const form = document.getElementById("who");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = form.name.value.trim().replace(/\s+/g, " ");
    if (!name) { toast("Please type your name."); form.name.focus(); return; }
    location.hash = `#/me/${encodeURIComponent(name)}`;
  });
  if (!students.length) form.name.focus();
}

/* ---------------------------------------------------------------- a student's courses */
function tile(k, v) {
  return `<div class="tile"><div class="k">${esc(k)}</div><div class="v">${v}</div></div>`;
}

function courseCard(c, mine) {
  const st = c.status;
  if (mine && st) {
    const lessons = st.lessons_total ? Math.round((st.lessons_done / st.lessons_total) * 100) : 0;
    return `<article class="card course">
      <h3>${esc(c.title)}</h3>
      <div class="tiles">
        ${tile("Day", `${st.day}<span class="muted small"> / ${c.period_days ?? "?"}</span>`)}
        ${tile("Lessons", `${st.lessons_done}<span class="muted small"> / ${st.lessons_total}</span>`)}
        ${tile("Mastery", `${Math.round(st.mastery_pct)}%`)}
        ${tile("Reviews", `${st.due}`)}
      </div>
      <div class="bar" role="img" aria-label="${lessons}% of lessons done"><span style="width:${lessons}%"></span></div>
      <p class="muted small">${st.last ? `Last studied ${esc(st.last)}` : "No sessions yet"}${st.active ? " · a session is in progress" : ""}${st.pending ? ` · ${st.pending} answer(s) waiting for your tutor` : ""}</p>
      <div class="row spread">
        <button class="btn primary" data-open="${esc(c.slug)}">${st.active ? "Continue session" : "Continue"}</button>
        <button class="btn small ghost" data-forget="${esc(c.slug)}" title="Take it off your list; your progress is kept">Remove from my list</button>
      </div>
    </article>`;
  }
  const note = !c.ready ? (c.has_plan ? "Prepared the first time you start it (takes a moment)." : "No lessons yet.") : "";
  return `<article class="card course">
    <h3>${esc(c.title)}</h3>
    <p class="muted">${c.period_days ? `${c.period_days}-day course` : "Course"}${mine ? " · not started yet" : ""}</p>
    ${note ? `<p class="small muted">${esc(note)}</p>` : ""}
    <div class="row"><button class="btn ${mine ? "primary" : ""}" data-open="${esc(c.slug)}" ${!c.ready && !c.has_plan ? "disabled" : ""}>Start course</button>
    ${mine ? `<button class="btn small ghost" data-forget="${esc(c.slug)}">Remove from my list</button>` : ""}</div>
  </article>`;
}

async function viewCourses(name) {
  const d = await api(`/api/hub/courses?student=${encodeURIComponent(name)}`);
  $switch.hidden = false;
  $switch.href = "#/who";
  document.title = `Study App — ${d.student.name}`;
  render(`
    <h1>Hello, ${esc(d.student.name)}!</h1>
    <p class="muted">${d.mine.length ? "Pick a course to continue, or start another one." : "Pick a course to start."}</p>
    ${d.mine.length ? `<h2>Your courses</h2><div class="courses">${d.mine.map(c => courseCard(c, true)).join("")}</div>` : ""}
    ${d.others.length ? `<h2>${d.mine.length ? "Other courses" : "Courses"}</h2><div class="courses">${d.others.map(c => courseCard(c, false)).join("")}</div>` : ""}
    ${!d.mine.length && !d.others.length ? `<div class="card empty">No courses yet. Ask topic-analyst to build one.</div>` : ""}`);

  for (const b of $main.querySelectorAll("[data-open]")) {
    b.addEventListener("click", async () => {
      const label = b.textContent;
      for (const x of $main.querySelectorAll("button")) x.disabled = true;
      b.textContent = "Opening…";
      try {
        const r = await api("/api/hub/open", { method: "POST", body: { student: d.student.name, course: b.dataset.open } });
        location.href = r.url;
      } catch (err) {
        toast(err.message);
        b.textContent = label;
        for (const x of $main.querySelectorAll("button")) x.disabled = false;
      }
    });
  }
  for (const b of $main.querySelectorAll("[data-forget]")) {
    b.addEventListener("click", async () => {
      try {
        await api("/api/hub/forget", { method: "POST", body: { student: d.student.name, course: b.dataset.forget } });
        toast("Removed from your list. Your progress in it is kept.");
        viewCourses(name);
      } catch (err) { toast(err.message); }
    });
  }
}
