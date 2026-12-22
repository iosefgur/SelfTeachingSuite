"use strict";
/* Study App — single-page UI. Talks only to the local API (/api/*). Answer keys are never
   requested before an answer / exam is submitted; the server enforces this too. */

const $main = document.getElementById("main");
// Served alone at "/" (serve --topic) or by the hub at "/c/<course>/": API calls go to
// this course, and in the hub the brand / "All courses" link back to the course list.
const BASE = location.pathname.replace(/\/+$/, "");
const IN_HUB = /^\/c\/[^/]+$/.test(BASE);
const $nav = document.getElementById("nav");
const state = { meta: null, slug: null, exam: null, selfTeaching: false };
const LEVELS = {
  "not-started": "Not started", struggling: "Struggling", developing: "Developing",
  proficient: "Proficient", mastered: "Mastered",
};

/* ---------------------------------------------------------------- utilities */
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const pct = x => (x == null ? "–" : Math.round(x * 100) + "%");
const badge = lvl => `<span class="badge lvl-${esc(lvl)}">${esc(LEVELS[lvl] || lvl)}</span>`;
const dots = d => `<span class="dots" aria-label="difficulty ${d} of 3">${"●".repeat(d)}${"○".repeat(3 - d)}</span>`;

async function api(path, opts = {}) {
  const init = { headers: { "Content-Type": "application/json" }, ...opts };
  if (init.body && typeof init.body !== "string") init.body = JSON.stringify(init.body);
  // The Android app (apps/studyapp-android) answers in the page instead of a server:
  // same paths and JSON, resolves to the data or throws Error(detail).
  if (window.STUDYAPP_TRANSPORT) return window.STUDYAPP_TRANSPORT(path, init);
  const r = await fetch(BASE + path, init);
  let data = null;
  try { data = await r.json(); } catch (_) { /* empty body */ }
  if (!r.ok) throw new Error((data && data.detail) || `Request failed (${r.status})`);
  return data;
}

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 3500);
}

function render(html) {
  $main.innerHTML = html;
  $main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function showError(err) {
  render(`<div class="card"><h1>Something went wrong</h1><p>${esc(err.message || err)}</p>
          <p><a class="btn" href="${IN_HUB ? "/" : "#/"}">${IN_HUB ? "Back to my courses" : "Back to start"}</a></p></div>`);
}

function setNav(slug, current) {
  $nav.hidden = !slug;
  if (!slug) return;
  for (const a of $nav.querySelectorAll("a")) {
    const k = a.dataset.nav;
    if (k === "dash") a.href = `#/s/${slug}`;
    if (k === "progress") a.href = `#/s/${slug}/progress`;
    if (k === "restudy") a.href = `#/s/${slug}/restudy`;
    a.toggleAttribute("aria-current", k === current);
    if (k === current) a.setAttribute("aria-current", "page");
  }
}

function go(hash) {
  if (location.hash === hash) route(); else location.hash = hash;
}

/* ---------------------------------------------------------------- theme */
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

/* ---------------------------------------------------------------- code view */
// Text size of all code (lesson examples, editors, program output) and line wrap.
// Remembered per browser; the page works the same without storage.
(function codeView() {
  const root = document.documentElement;
  const STEPS = [0.7, 0.8, 0.9, 1.0, 1.1, 1.25, 1.4, 1.6, 1.8]; // rem; 0.9 = 100%
  const BASE = 0.9;
  const load = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* storage unavailable */ } };
  let i = STEPS.indexOf(Number(load("studyapp-code-size")));
  if (i < 0) i = STEPS.indexOf(BASE);
  let wrap = load("studyapp-code-wrap") !== "off"; // on by default
  const sizeLabel = document.getElementById("code-size");
  const smaller = document.getElementById("code-smaller");
  const larger = document.getElementById("code-larger");
  const wrapBtn = document.getElementById("code-wrap");
  function apply() {
    root.style.setProperty("--code-size", STEPS[i] + "rem");
    root.dataset.codewrap = wrap ? "on" : "off";
    sizeLabel.textContent = Math.round((STEPS[i] / BASE) * 100) + "%";
    smaller.disabled = i === 0;
    larger.disabled = i === STEPS.length - 1;
    wrapBtn.setAttribute("aria-pressed", String(wrap));
  }
  smaller.addEventListener("click", () => { if (i > 0) { i--; save("studyapp-code-size", STEPS[i]); apply(); } });
  larger.addEventListener("click", () => { if (i < STEPS.length - 1) { i++; save("studyapp-code-size", STEPS[i]); apply(); } });
  wrapBtn.addEventListener("click", () => { wrap = !wrap; save("studyapp-code-wrap", wrap ? "on" : "off"); apply(); });
  apply();

  // Wrapped code lines continue indented under their own line (like an editor's soft
  // wrap), not at the left edge: each line of a code block becomes a span with a
  // hanging indent of (its own indent + 4) characters. textContent is unchanged, so
  // "Try it" and copying still get the exact code.
  function hangLines(el) {
    if (el.dataset.hang) return;
    el.dataset.hang = "1";
    const lines = el.textContent.split("\n");
    if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
    const frag = document.createDocumentFragment();
    lines.forEach((line, n) => {
      const span = document.createElement("span");
      span.className = "ln";
      const indent = line.match(/^[\t ]*/)[0].replace(/\t/g, "    ").length;
      span.style.setProperty("--hang", indent + 4 + "ch");
      span.textContent = line + (n < lines.length - 1 ? "\n" : "");
      frag.appendChild(span);
    });
    el.textContent = "";
    el.appendChild(frag);
    if (isCode(el)) {
      el.classList.add("numbered");
      el.style.setProperty("--lnw", String(lines.length).length + "ch");
    }
  }
  // Line numbers go on source code (so compiler messages like "main.cpp(12)" can be
  // matched up), not on program output or plain text blocks.
  function isCode(el) {
    if (el.matches("pre.src")) return true;
    const cls = [...el.classList].find(c => c.startsWith("language-"));
    return !!cls && !/^language-(text|txt|plain|output|console|none)$/i.test(cls);
  }
  const blocks = (node) => node.querySelectorAll?.(".content pre > code, .content pre:not(:has(> code)), pre.out") || [];
  const main = document.getElementById("main");
  new MutationObserver((records) => {
    for (const r of records) for (const node of r.addedNodes) {
      if (node.nodeType !== 1) continue;
      if (node.matches(".content pre > code, .content pre:not(:has(> code)), pre.out")) hangLines(node);
      blocks(node).forEach(hangLines);
    }
  }).observe(main, { childList: true, subtree: true });
  blocks(document).forEach(hangLines);
})();

/* ---------------------------------------------------------------- right-to-left text */
// Hebrew (or Arabic) lessons: every text block takes its direction from its own first
// letter (dir="auto"), so a Hebrew paragraph reads right-to-left while English text and
// code blocks in the same page stay left-to-right. Answer boxes do the same as you type.
(function rtl() {
  const SEL = ".content :is(p, li, ul, ol, h1, h2, h3, h4, h5, h6, blockquote, td, th, dd, dt, summary, figcaption), " +
    ".content > :is(p, h1, h2, h3), main :is(h1, h2, h3, .eyebrow, .feedback .title, label), " +
    ".option .content, input[type=text], textarea:not(.code)";
  // dir="auto" on a container ignores children that have their own dir, so containers
  // (blockquote, lists) would stay LTR: set the direction explicitly from the first
  // strong letter instead. Typing boxes keep dir="auto" so they follow what is typed.
  const RTL = /[֐-ࣿיִ-﷿ﹰ-﻿]/, LTR = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿ]/;
  const strong = (text) => {
    for (const ch of text) { if (RTL.test(ch)) return "rtl"; if (LTR.test(ch)) return "ltr"; }
    return null;
  };
  const set = (el) => {
    if (el.matches("input, textarea")) { el.setAttribute("dir", "auto"); return; }
    const d = strong(el.textContent);
    if (d) el.setAttribute("dir", d);
  };
  const mark = (node) => {
    if (node.nodeType !== 1) return;
    if (node.matches(SEL)) set(node);
    node.querySelectorAll(SEL).forEach(set);
  };
  const main = document.getElementById("main");
  new MutationObserver(rs => { for (const r of rs) r.addedNodes.forEach(mark); }).observe(main, { childList: true, subtree: true });
  mark(main);
})();

/* ---------------------------------------------------------------- read aloud */
// "🔊 Listen" on every card with lesson or question text: reads the text (never code)
// paragraph by paragraph with the browser's speech voices — a Hebrew voice for Hebrew
// paragraphs, English for English — and highlights the paragraph being read.
const readAloudApi = (function readAloud() {
  // The Android app provides a native text-to-speech adapter with the same interface
  // (window.STUDYAPP_TTS: getVoices/speak/cancel/pause/resume/paused + Utterance).
  const tts = window.STUDYAPP_TTS;
  if (!tts && !("speechSynthesis" in window)) return null;
  const synth = tts || window.speechSynthesis;
  const Utterance = tts ? tts.Utterance : window.SpeechSynthesisUtterance;
  const load = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* ignore */ } };
  let voices = synth.getVoices();
  synth.addEventListener?.("voiceschanged", () => { voices = synth.getVoices(); });
  const LANGS = { he: "Hebrew", ar: "Arabic", ru: "Russian", en: "English" };
  const langOf = (t) => /[֐-׿]/.test(t) ? "he" : /[؀-ۿ]/.test(t) ? "ar"
    : /[Ѐ-ӿ]/.test(t) && !/[A-Za-z]/.test(t) ? "ru" : "en";
  const voiceFor = (lang) => {
    const ok = voices.filter(v => v.lang.toLowerCase().replace("_", "-").startsWith(lang === "he" ? "he" : lang)
      || (lang === "he" && v.lang.toLowerCase().startsWith("iw")));
    return ok.find(v => /natural|online/i.test(v.name)) || ok[0] || null;
  };
  // Readable blocks in reading order; code, editors and Run output are skipped.
  const CAND = ".content :is(p, li, h1, h2, h3, h4, h5, h6, td, th, dt, dd, figcaption), :scope > :is(h1, h2, h3), .option";
  const SKIP = "pre, code.numbered, .runbox, .editor, .tryit-box, .listen, textarea, .qnav";
  function blocks(card) {
    const all = [...card.querySelectorAll(CAND)].filter(el => !el.closest(SKIP));
    return all.filter(el => !all.some(o => o !== el && el.contains(o)));   // innermost blocks only
  }
  function textOf(el) {
    const c = el.cloneNode(true);
    c.querySelectorAll("pre, .numbered, button, input, .lnref").forEach(n => n.remove());
    return c.textContent
      .replace(/\[S\d{3}[^\]]*\]/g, "")          // source citations
      .replace(/[▶✓✗🔊•]/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  // Chrome/Edge stop long utterances: speak sentence-sized pieces.
  const pieces = (t) => (t.match(/[^.!?:;׃]+[.!?:;׃]*\s*/g) || [t]).reduce((acc, s) => {
    if (acc.length && (acc[acc.length - 1] + s).length < 220) acc[acc.length - 1] += s; else acc.push(s);
    return acc;
  }, []).map(s => s.trim()).filter(Boolean);

  let active = null;     // { card, bar, queue, i, el }
  const missingWarned = new Set();
  function stop() {
    if (!active) return;
    synth.cancel();
    active.el?.classList.remove("reading");
    setBar(active.bar, "idle");
    active = null;
  }
  function setBar(bar, st) {
    const play = bar.querySelector("[data-play]"), stopBtn = bar.querySelector("[data-stop]");
    play.textContent = st === "playing" ? "⏸ Pause" : st === "paused" ? "▶ Resume" : "🔊 Listen";
    play.setAttribute("aria-pressed", String(st === "playing"));
    stopBtn.hidden = st === "idle";
  }
  // One utterance in the right voice/speed; warns once per language when the PC has no such voice.
  function utterance(text, lang) {
    const u = new Utterance(text);
    u.lang = { he: "he-IL", ar: "ar-SA", ru: "ru-RU", en: "en-US" }[lang];
    const v = voiceFor(lang);
    if (v) u.voice = v;
    else if (!missingWarned.has(lang)) {
      missingWarned.add(lang);
      toast(tts && tts.missingVoice ? tts.missingVoice(LANGS[lang])
        : `No ${LANGS[lang]} voice on this computer — open the app in Microsoft Edge (online voices) or add one in Windows Settings › Time & language › Speech.`);
    }
    u.rate = Number(load("studyapp-tts-rate") || 1);
    return u;
  }

  // Lecture player: one continuous queue over paragraphs [{el, text, part}], continues across parts.
  // The text is cut into sentence-sized pieces ("units"); positions/seeks work on units. Times are estimated
  // from word counts (140 words/min at 1x, divided by the speed).
  // createPlayer(paras, onChange(state, paraIndex, unit), onEnd | {onEnd}) →
  //   { play, pause, stop, nextPart, prevPart, jump(paraIdx), restart, seekTo(fraction), skip(seconds),
  //     repeatPiece, repeatParagraph, setLoopPart(bool), loopPart, position(), partMarks(),
  //     onEnd, state, index, unit, destroy }
  function createPlayer(paras, onChange, opts) {
    const WPM = 140;
    let idx = 0, u = 0, st = "idle", tok = 0, lastEl = null, markedPa = -1, loop = false, t0 = 0, pausedAt = 0;
    const units = [];
    let totalWords = 0;
    paras.forEach((p, pa) => {
      for (const text of pieces(p.text)) {
        const w = Math.max(1, text.split(/\s+/).filter(Boolean).length);
        units.push({ pa, part: p.part, text, w, c: totalWords });
        totalWords += w;
      }
    });
    const rate = () => Number(load("studyapp-tts-rate") || 1) || 1;
    const secOf = (words) => words * 60 / (WPM * rate());
    const lastU = () => units.length - 1;
    const setState = (s) => { st = s; onChange(s, idx, u); };
    const unmark = () => { lastEl?.classList.remove("reading"); lastEl = null; };
    function mark() {
      unmark();
      lastEl = paras[idx]?.el || null;
      if (lastEl) { lastEl.classList.add("reading"); lastEl.scrollIntoView({ block: "center", behavior: "smooth" }); }
    }
    function finish() {                       // ran off the end: back to idle, then tell play-all
      tok++; synth.cancel(); unmark(); idx = 0; u = 0; markedPa = -1;
      setState("idle");
      if (typeof player.onEnd === "function") player.onEnd();
    }
    function step() {
      if (st !== "playing") return;
      if (u >= units.length) { finish(); return; }
      const un = units[u];
      idx = un.pa;
      if (markedPa !== un.pa) { markedPa = un.pa; mark(); }
      t0 = Date.now();
      onChange(st, idx, u);
      const my = tok, cur = u;
      const ut = utterance(un.text, langOf(un.text));
      const next = () => {
        if (my !== tok) return;
        let n = cur + 1;
        if (loop && (n >= units.length || units[n].part !== un.part)) n = units.findIndex(x => x.part === un.part);
        u = n; step();
      };
      ut.onend = next;
      ut.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled") next(); };
      synth.speak(ut);
    }
    function seekUnit(n) {
      if (!units.length) return;
      tok++; synth.cancel();
      u = Math.max(0, Math.min(n, lastU()));
      idx = units[u].pa; markedPa = idx; mark();
      if (st === "paused") { st = "playing"; synth.resume?.(); }
      onChange(st, idx, u);
      if (st === "playing") step();
    }
    const unitAt = (sec) => {                 // last unit starting at or before sec
      let n = 0;
      while (n + 1 < units.length && secOf(units[n + 1].c) <= sec) n++;
      return n;
    };
    const firstUnitOfPara = (pa) => { const n = units.findIndex(x => x.pa >= pa); return n < 0 ? lastU() : n; };
    const partStart = (part) => paras.findIndex(p => p.part === part);
    const player = {
      onEnd: typeof opts === "function" ? opts : opts && opts.onEnd,
      get state() { return st; },
      get index() { return idx; },
      get unit() { return u; },
      get loopPart() { return loop; },
      setLoopPart(b) { loop = !!b; },
      play() {
        if (st === "playing") return;
        if (st === "paused") { t0 += Date.now() - pausedAt; synth.resume(); setState("playing"); return; }
        tok++; synth.cancel(); st = "playing"; onChange(st, idx, u); step();
      },
      pause() { if (st === "playing") { pausedAt = Date.now(); synth.pause(); setState("paused"); } },
      stop() { tok++; synth.cancel(); unmark(); idx = 0; u = 0; markedPa = -1; setState("idle"); },
      jump(i) { seekUnit(firstUnitOfPara(Math.max(0, Math.min(i, paras.length - 1)))); },
      restart() { if (st === "playing") seekUnit(u); },                 // new speed: say this piece again
      seekTo(fraction) {
        if (!units.length) return;
        const f = Math.max(0, Math.min(1, Number(fraction) || 0));
        seekUnit(unitAt(f * secOf(totalWords)));
      },
      skip(seconds) {
        if (!units.length) return;
        const target = secOf(units[u].c) + seconds;
        if (seconds > 0 && (u >= lastU() || target >= secOf(totalWords))) { if (st !== "idle") finish(); return; }
        let n = unitAt(Math.max(0, target));
        if (seconds > 0 && n <= u) n = u + 1;
        if (seconds < 0 && n >= u) n = u - 1;
        seekUnit(Math.max(0, n));
      },
      repeatPiece() { if (!units.length) return; seekUnit(u); if (st === "idle") player.play(); },
      repeatParagraph() {
        if (!units.length) return;
        seekUnit(firstUnitOfPara(units[u].pa)); if (st === "idle") player.play();
      },
      nextPart() {
        const cur = paras[idx].part, n = paras.findIndex(p => p.part > cur);
        if (n < 0) player.stop(); else player.jump(n);
      },
      prevPart() {
        const cur = paras[idx].part, start = partStart(cur);
        player.jump(idx > start + 1 ? start : partStart(Math.max(0, cur - 1)));
      },
      position() {
        const totalSec = secOf(totalWords), un = units[u];
        let elapsedSec = un ? secOf(un.c) : 0;
        if (un && st !== "idle") elapsedSec += Math.max(0, Math.min(secOf(un.w), ((st === "paused" ? pausedAt : Date.now()) - t0) / 1000));
        return { elapsedSec, totalSec, fraction: totalSec ? Math.min(1, elapsedSec / totalSec) : 0,
          part: un ? un.part : 0, index: idx, unit: u };
      },
      partMarks() {                           // [{part, fraction}] start of every part on the time line
        const out = [];
        for (const x of units) if (!out.length || out[out.length - 1].part !== x.part) out.push({ part: x.part, fraction: totalWords ? x.c / totalWords : 0 });
        return out;
      },
      destroy() { tok++; synth.cancel(); unmark(); st = "idle"; },
    };
    return player;
  }
  // Say a short sentence (e.g. "Next: ...") in the right voice, then call done (also when speech fails).
  function announce(text, done) {
    let fired = false;
    const fin = () => { if (!fired) { fired = true; done && done(); } };
    try {
      const ut = utterance(text, langOf(text));
      ut.onend = fin; ut.onerror = fin;
      synth.speak(ut);
      setTimeout(fin, 8000);
    } catch (_) { fin(); }
  }

  function speakNext() {
    if (!active) return;
    const a = active;
    if (a.i >= a.queue.length) { stop(); return; }
    const { el, text, lang } = a.queue[a.i++];
    if (a.el !== el) { a.el?.classList.remove("reading"); el.classList.add("reading"); el.scrollIntoView({ block: "nearest", behavior: "smooth" }); a.el = el; }
    const u = new Utterance(text);
    u.lang = { he: "he-IL", ar: "ar-SA", ru: "ru-RU", en: "en-US" }[lang];
    const v = voiceFor(lang);
    if (v) u.voice = v;
    else if (!missingWarned.has(lang)) {
      missingWarned.add(lang);
      toast(tts && tts.missingVoice ? tts.missingVoice(LANGS[lang])
        : `No ${LANGS[lang]} voice on this computer — open the app in Microsoft Edge (online voices) or add one in Windows Settings › Time & language › Speech.`);
    }
    u.rate = Number(load("studyapp-tts-rate") || 1);
    u.onend = () => { if (active === a) speakNext(); };
    u.onerror = (e) => { if (active === a && e.error !== "interrupted" && e.error !== "canceled") speakNext(); };
    synth.speak(u);
  }
  function start(card, bar) {
    stop();
    const queue = [];
    for (const el of blocks(card)) {
      const t = textOf(el);
      if (!t) continue;
      for (const p of pieces(t)) queue.push({ el, text: p, lang: langOf(p) });
    }
    if (!queue.length) { toast("Nothing to read on this card."); return; }
    active = { card, bar, queue, i: 0, el: null };
    setBar(bar, "playing");
    speakNext();
  }
  function addBar(card) {
    if (card.querySelector(":scope > .listen") || !card.querySelector(".content")) return;
    const bar = document.createElement("div");
    bar.className = "listen";
    const rate = load("studyapp-tts-rate") || "1";
    bar.innerHTML = `<button type="button" class="btn small" data-play aria-pressed="false">🔊 Listen</button>
      <button type="button" class="btn small ghost" data-stop hidden>■ Stop</button>
      <select data-rate aria-label="Reading speed">${["0.75", "1", "1.25", "1.5"].map(r =>
        `<option value="${r}" ${r === rate ? "selected" : ""}>${r}×</option>`).join("")}</select>`;
    card.prepend(bar);
    bar.querySelector("[data-play]").addEventListener("click", () => {
      if (!active || active.card !== card) return start(card, bar);
      if (synth.paused) { synth.resume(); setBar(bar, "playing"); }
      else { synth.pause(); setBar(bar, "paused"); }
    });
    bar.querySelector("[data-stop]").addEventListener("click", stop);
    bar.querySelector("[data-rate]").addEventListener("change", e => save("studyapp-tts-rate", e.target.value));
  }
  const scan = (node) => {
    if (node.nodeType !== 1) return;
    if (node.matches("article.card")) addBar(node);
    node.querySelectorAll("article.card").forEach(addBar);
  };
  const main = document.getElementById("main");
  new MutationObserver(rs => {
    for (const r of rs) {
      r.addedNodes.forEach(scan);
      if (r.target.matches?.("article.card")) addBar(r.target);   // .content added later into a card
    }
    if (active && !document.contains(active.card)) stop();          // left the page
  }).observe(main, { childList: true, subtree: true });
  window.addEventListener("hashchange", stop);
  window.addEventListener("pagehide", () => synth.cancel());
  scan(main);
  return { createPlayer, announce };
})();

/* ---------------------------------------------------------------- hub links */
if (IN_HUB) {
  document.getElementById("brand").href = "/";
  const sw = $nav.querySelector('[data-nav="switch"]');
  if (sw) { sw.href = "/"; sw.textContent = "All courses"; }
}

/* ---------------------------------------------------------------- router */
async function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  state.player?.destroy(); state.player = null;          // leaving a lecture stops the voice
  try {
    if (!state.runP) state.runP = api("/api/run/info").catch(() => ({ enabled: false, languages: {} }));
    if (!state.meta) {
      state.meta = await api("/api/meta");
      document.title = `Study App — ${state.meta.topic}`;
      document.getElementById("brand").textContent = `Study App · ${state.meta.topic}`;
    }
    if (parts[0] !== "s" || !parts[1]) {
      if (IN_HUB) { location.href = "/"; return; } // students choose (and join) courses on the hub's start page
      state.slug = null; setNav(null); return await viewWelcome();
    }
    state.slug = decodeURIComponent(parts[1]);
    if (parts[2] === "learn" && parts[3]) { setNav(state.slug, "learn"); return await viewLearn(+parts[3]); }
    if (parts[2] === "restudy") {
      setNav(state.slug, "restudy");
      if (parts[3] && parts[4] === "lecture") return await viewLecture(decodeURIComponent(parts[3]));
      return parts[3] ? await viewRestudyLesson(decodeURIComponent(parts[3])) : await viewRestudyList();
    }
    if (parts[2] === "progress") { setNav(state.slug, "progress"); return await viewProgress(); }
    if (parts[2] === "results" && parts[3]) { setNav(state.slug, "progress"); return await viewResultsPage(+parts[3]); }
    setNav(state.slug, "dash");
    return await viewDashboard();
  } catch (err) { showError(err); }
}
window.addEventListener("hashchange", route);

/* ---------------------------------------------------------------- welcome: start / continue */
async function viewWelcome() {
  const students = await api("/api/students");
  const m = state.meta;
  render(`
    <h1>${esc(m.topic)}</h1>
    <p class="muted">${m.period_days}-day course · ${m.subtopics.length} subtopics · about ${m.daily_minutes} min a day${m.level ? " · " + esc(m.level) : ""}</p>
    ${students.length ? `
      <section class="card">
        <h2 style="margin-top:0">Continue learning</h2>
        <div class="students">
          ${students.map(s => `<a class="btn student-btn" href="#/s/${encodeURIComponent(s.slug)}">
              <span>${esc(s.name)}</span><span class="muted small">${s.last_activity ? "last active " + esc(s.last_activity.slice(0, 10)) : "started " + esc(s.start_date)}</span></a>`).join("")}
        </div>
      </section>` : ""}
    <section class="card">
      <h2 style="margin-top:0">${students.length ? "New student" : "Start learning"}</h2>
      <form id="start" novalidate>
        <div class="field"><label for="name">Your name</label>
          <input id="name" name="name" type="text" autocomplete="name" required maxlength="60"></div>
        <div class="grid2">
          <div class="field"><label for="level">Prior knowledge</label>
            <select id="level" name="level"><option value="">Choose…</option><option>none</option><option>some</option><option>good</option></select></div>
          <div class="field"><label for="minutes">Minutes per day</label>
            <input id="minutes" name="minutes" type="number" min="5" max="240" value="${m.daily_minutes}"></div>
        </div>
        <div class="field"><label for="goals">Goal (optional)</label>
          <input id="goals" name="goals" type="text" maxlength="200" placeholder="e.g. pass my exam, understand the basics"></div>
        <p id="err" class="small" style="color:var(--bad)" role="alert"></p>
        <button class="btn primary big" type="submit">Start</button>
      </form>
    </section>
    <section class="card flat"><h2 style="margin-top:0">What you'll learn</h2>
      <ul>${m.subtopics.map(s => `<li>${esc(s.title)}</li>`).join("")}</ul></section>`);
  document.getElementById("start").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    if (!name) { document.getElementById("err").textContent = "Please enter your name."; f.name.focus(); return; }
    try {
      const r = await api("/api/students", { method: "POST", body: {
        name, level: f.level.value || null, goals: f.goals.value || null, minutes_per_day: +f.minutes.value || null } });
      toast(r.created ? `Welcome, ${r.name}!` : `Welcome back, ${r.name}!`);
      go(`#/s/${encodeURIComponent(r.slug)}`);
    } catch (err) { document.getElementById("err").textContent = err.message; }
  });
}

/* ---------------------------------------------------------------- dashboard */
async function viewDashboard() {
  const d = await api(`/api/students/${encodeURIComponent(state.slug)}`);
  const p = d.progress, sm = p.summary, m = state.meta;
  const subs = Object.entries(p.subtopics);
  const today = d.today;
  const todayText = today ? describeDay(today) : "Free practice";
  const active = d.active_session;
  render(`
    <div class="row spread"><div>
      <div class="eyebrow">Day ${d.plan_day} of ${d.period_days}</div>
      <h1>Hi, ${esc(d.student.name)}</h1></div></div>
    <div class="tiles">
      <div class="tile"><div class="k">Mastery</div><div class="v">${sm.mastery_pct}%</div></div>
      <div class="tile"><div class="k">Coverage</div><div class="v">${sm.coverage_pct}%</div></div>
      <div class="tile"><div class="k">Accuracy</div><div class="v">${pct(sm.overall_accuracy)}</div></div>
      <div class="tile"><div class="k">Lessons</div><div class="v">${p.lessons_completed.length}/${d.lessons_total}</div></div>
    </div>
    ${d.to_self_grade && d.to_self_grade.length ? `<section class="card" aria-labelledby="sg"><h2 id="sg" style="margin-top:0">Grade your own answers</h2>
      <p class="small muted">Compare each answer with the model answer and the grading notes, then grade it.</p>
      ${d.to_self_grade.map(f => `<div class="feedback pending" data-sgrow="${f.answer_id}">
        <div class="title">${esc(f.question_id)}${f.exam ? " · exam" : ""}</div>
        <div class="content small">${f.prompt_html}</div>
        <p class="small"><strong>Your answer:</strong> ${esc(f.response) || "<em>(empty)</em>"}</p>
        ${f.answer_html ? `<div class="content small"><strong>Model answer:</strong> ${f.answer_html}</div>` : ""}
        ${f.explanation_html ? `<div class="content small muted">${f.explanation_html}</div>` : ""}
        ${f.solution_code ? `<details><summary class="small"><strong>Reference solution</strong></summary><pre class="out src">${esc(f.solution_code)}</pre></details>` : ""}
        ${selfGradeButtons(f.answer_id)}</div>`).join("")}</section>` : ""}
    ${d.feedback.length ? `<section class="card" aria-labelledby="fb"><h2 id="fb" style="margin-top:0">${d.self_teaching ? "New feedback" : "New feedback from your tutor"}</h2>
      ${d.feedback.map(f => `<div class="feedback ${scoreClass(f.score)}" data-fb="${f.answer_id}">
        <div class="title">${esc(f.question_id)} · ${scoreLabel(f.score)}</div>
        <div class="content small">${f.prompt_html}</div>
        <p class="small"><strong>Your answer:</strong> ${esc(f.response) || "<em>(empty)</em>"}</p>
        <p>${esc(f.feedback)}</p>
        <button class="btn small" data-seen="${f.answer_id}" type="button">Got it</button></div>`).join("")}</section>` : ""}
    <section class="card">
      <h2 style="margin-top:0">${active ? `Session ${active.number} in progress` : "Today"}</h2>
      <p>${esc(todayText)}</p>
      ${d.due.length ? `<p><strong>Due for repetition:</strong> ${d.due.map(x => `${esc(x.title)} ${badge(x.level)}`).join(", ")}</p>` : ""}
      ${d.pending_grading && !d.self_teaching ? `<p class="muted small">${d.pending_grading} answer(s) are waiting for your tutor's feedback.</p>` : ""}
      ${d.unseen_notes ? `<p class="small"><strong>${d.unseen_notes} new note(s) from your tutor</strong> will be shown first.</p>` : ""}
      <div class="row" style="margin-top:12px">
        ${active || d.work_today
          ? `<button class="btn primary big" id="go" type="button">${active ? "Resume session" : "Continue learning"}</button>`
          : `<p class="muted">You're done with today's plan. Come back tomorrow for spaced repetitions.</p>`}
        <a class="btn ghost" href="#/s/${encodeURIComponent(state.slug)}/restudy">📖 Restudy a lesson</a>
        ${!active && d.can_go_ahead ? `<button class="btn ${d.work_today ? "ghost" : ""}" id="ahead" type="button">Learn ahead of schedule</button>` : ""}
      </div>
    </section>
    <section class="card">
      <div class="row spread"><h2 style="margin:0">Subtopics</h2><a href="#/s/${encodeURIComponent(state.slug)}/progress" class="small">Details →</a></div>
      <ul class="sub-list">${subs.map(([id, v]) => `
        <li><div class="sub-head"><span>${esc(v.title)}</span>${badge(v.level)}</div>
          <div class="bar lvl-${v.level}" role="img" aria-label="recent accuracy ${pct(v.recent_accuracy)}"><span style="width:${Math.round((v.recent_accuracy || 0) * 100)}%"></span></div>
          <div class="small muted">${v.attempts} answer(s)${v.recent_accuracy != null ? ` · recent ${pct(v.recent_accuracy)}` : ""}${v.repetitions_required ? ` · ${v.repetitions_required} repetition question(s) next` : ""}</div></li>`).join("")}
      </ul>
    </section>
    ${d.repetition ? repetitionCard(d.repetition) : ""}
    ${d.self_teaching_editable === false ? "" : `<section class="card"><label class="row" style="gap:8px;align-items:center">
      <input type="checkbox" id="selfmode" ${d.self_teaching ? "checked" : ""}>
      <span>I'm teaching myself: I grade my own open answers</span></label>
      <p class="small muted" style="margin:4px 0 0">${d.self_teaching
        ? "After an open answer you see the model answer and grade it yourself (Got it / Partly / Missed); progress updates at once."
        : "Off: open answers wait for your tutor's grade."}</p></section>`}`);
  state.selfTeaching = !!d.self_teaching;
  document.getElementById("selfmode")?.addEventListener("change", async e => {
    try {
      await api(`/api/students/${encodeURIComponent(state.slug)}/settings`, { method: "PUT", body: { self_teaching: e.target.checked } });
      viewDashboard();
    } catch (err) { toast(err.message); e.target.checked = !e.target.checked; }
  });
  wireSelfGrade($main, () => viewDashboard());
  wireRepetitionCard(d);
  const start = async ahead => {
    try {
      const s = await api(`/api/students/${encodeURIComponent(state.slug)}/sessions`, { method: "POST", body: { ahead } });
      if (s.resumed && ahead) toast("Resuming your open session first.");
      go(`#/s/${encodeURIComponent(state.slug)}/learn/${s.session_id}`);
    } catch (err) { toast(err.message); }
  };
  document.getElementById("go")?.addEventListener("click", () => start(false));
  document.getElementById("ahead")?.addEventListener("click", () => start(true));
  for (const b of $main.querySelectorAll("[data-seen]")) {
    b.addEventListener("click", async () => {
      await api(`/api/answers/${b.dataset.seen}/feedback-seen`, { method: "POST" });
      b.closest("[data-fb]").remove();
    });
  }
}

/* repetition control: how much repeating the student wants (settings live in the profile, PUT …/settings) */
function repetitionCard(r) {
  const modes = { normal: "Normal", light: "Light: at most 2 questions per subtopic, reviews less often", off: "Off: no repetitions" };
  return `<section class="card" aria-labelledby="repset"><h2 id="repset" style="margin-top:0">Repetitions</h2>
    <div class="field"><label for="repmode">Repetition mode</label>
      <select id="repmode">${Object.entries(modes).map(([k, v]) => `<option value="${k}" ${k === r.repetition_mode ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></div>
    <div class="field"><label for="repcap">Most repetition questions per session (0 = no limit)</label>
      <input id="repcap" type="number" min="0" max="100" value="${r.session_repetition_cap}"></div>
    <label class="row" style="gap:8px;align-items:center"><input type="checkbox" id="repblock" ${r.block_new_when_struggling ? "checked" : ""}>
      <span>Hold back new lessons while many subtopics are struggling</span></label>
    ${r.snoozed && r.snoozed.length ? `<h3>Skipped for now</h3><ul class="small">${r.snoozed.map(z => `<li>${esc(z.title || z.subtopic_id)} until ${esc(z.until)}
      <button class="btn small ghost" type="button" data-unsnooze="${esc(z.subtopic_id)}">Bring back</button></li>`).join("")}</ul>` : ""}
    <p class="small muted" style="margin:6px 0 0">Your answers and progress are never changed by these settings.</p></section>`;
}
function wireRepetitionCard(d) {
  const put = async body => {
    try { await api(`/api/students/${encodeURIComponent(state.slug)}/settings`, { method: "PUT", body }); viewDashboard(); }
    catch (err) { toast(err.message); }
  };
  document.getElementById("repmode")?.addEventListener("change", e => put({ repetition_mode: e.target.value }));
  document.getElementById("repcap")?.addEventListener("change", e => put({ session_repetition_cap: Math.max(0, Math.min(100, +e.target.value || 0)) }));
  document.getElementById("repblock")?.addEventListener("change", e => put({ block_new_when_struggling: e.target.checked }));
  for (const b of $main.querySelectorAll("[data-unsnooze]")) {
    b.addEventListener("click", async () => {
      try { await api(`/api/students/${encodeURIComponent(state.slug)}/snooze/${encodeURIComponent(b.dataset.unsnooze)}`, { method: "DELETE" }); viewDashboard(); }
      catch (err) { toast(err.message); }
    });
  }
}

/* ---------------------------------------------------------------- restudy + lecture (no questions, no progress change) */
const lsGet = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) { /* ignore */ } };
const LEC_AUTO = "studyapp-lec-auto", LEC_NOSCRIPT = "studyapp-lec-noscript", LEC_DRIVE = "studyapp-lec-drive";
const lecPosKey = (id) => `studyapp-lec-pos:${BASE}:${state.slug}:${id}`;
const lecLastKey = () => `studyapp-lec-last:${BASE}:${state.slug}`;
const fmtTime = (s) => { s = Math.max(0, Math.round(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const readPos = (id) => { try { return JSON.parse(lsGet(lecPosKey(id)) || "null"); } catch (_) { return null; } };

async function viewRestudyList() {
  const lessons = await api(`/api/restudy/lessons?student=${encodeURIComponent(state.slug)}`);
  const base = `#/s/${encodeURIComponent(state.slug)}/restudy`;
  const last = lessons.find(l => l.id === lsGet(lecLastKey()));
  const lastPos = last && readPos(last.id);
  render(`<h1>Restudy</h1>
    <p class="muted">Read any lesson again, or listen to it as a lecture. No questions, no exams, and nothing here changes your progress. You can open lessons ahead of the plan too.</p>
    ${lastPos ? `<p><a class="btn primary" href="${base}/${encodeURIComponent(last.id)}/lecture" data-resume-last>▶ Resume ${esc(last.id)} · ${esc(last.title)} at ${fmtTime(lastPos.sec)}</a></p>` : ""}
    ${readAloudApi ? `<label class="small row" style="gap:6px;margin:6px 0"><input type="checkbox" data-noscript ${lsGet(LEC_NOSCRIPT) === "1" ? "checked" : ""}>
      Include lessons without a script when playing all (reads their text)</label>` : ""}
    <ul class="restudy-list" style="list-style:none;padding:0">${lessons.map(l => `
      <li class="card" style="margin:8px 0"><div class="row spread" style="gap:12px">
        <div><strong>${esc(l.id)} · ${esc(l.title)}</strong>
          <div class="small muted">${l.minutes ? l.minutes + " min · " : ""}${l.done ? "✓ done" : "not done yet"}${l.has_lecture ? ` · 🎧 lecture${l.lecture_minutes ? " " + l.lecture_minutes + " min" : ""}` : ""}</div></div>
        <div class="row" style="gap:8px">
          <a class="btn small" href="${base}/${encodeURIComponent(l.id)}">Read</a>
          <a class="btn small ghost" href="${base}/${encodeURIComponent(l.id)}/lecture" title="${l.has_lecture ? "Listen to the lecture" : "No lecture script: reads the lesson text"}">🎧${l.has_lecture ? " Lecture" : ""}</a>
          ${readAloudApi ? `<button class="btn small ghost" type="button" data-playall="${esc(l.id)}" title="Play this lecture, then every following lesson in order">▶ Play all from here</button>` : ""}
        </div></div></li>`).join("")}</ul>`);
  $main.querySelector("[data-noscript]")?.addEventListener("change", e => lsSet(LEC_NOSCRIPT, e.target.checked ? "1" : "0"));
  for (const b of $main.querySelectorAll("[data-playall]")) {
    b.addEventListener("click", () => {
      lsSet(LEC_AUTO, "1");
      state.autoplay = true;
      location.hash = `${base}/${encodeURIComponent(b.dataset.playall)}/lecture`;
    });
  }
  $main.querySelector("[data-resume-last]")?.addEventListener("click", () => { state.resumeSaved = true; });
}

async function viewRestudyLesson(lessonId) {
  const l = await api(`/api/restudy/lessons/${encodeURIComponent(lessonId)}`);
  const base = `#/s/${encodeURIComponent(state.slug)}/restudy`;
  render(`<article class="card"><div class="eyebrow">Restudy${l.minutes ? " · " + l.minutes + " min" : ""}</div>
    <h1>${esc(l.id)} · ${esc(l.title)}</h1>
    <div class="row" style="margin-bottom:8px"><a class="btn" href="${base}/${encodeURIComponent(l.id)}/lecture">🎧 Lecture${l.has_lecture ? "" : " (reads the lesson text)"}</a>
      <a class="btn ghost" href="${base}">← All lessons</a></div>
    <div class="content">${l.html}</div>
    <p><a class="btn ghost" href="${base}">← All lessons</a></p></article>`);
  enhanceCodeBlocks($main);
}

async function viewLecture(lessonId) {
  const lec = await api(`/api/restudy/lessons/${encodeURIComponent(lessonId)}/lecture`);
  const base = `#/s/${encodeURIComponent(state.slug)}/restudy`;
  const body = lec.parts.map((p, i) => `<section class="lecpart" data-part="${i}">
      ${p.heading ? `<h2 data-h>${esc(p.heading)}</h2>` : ""}
      ${p.paragraphs.map(q => `<div class="content lecpara" data-p>${q.html}</div>`).join("")}</section>`).join("");
  const can = !!readAloudApi;
  const autoOn = lsGet(LEC_AUTO) === "1", noScriptOn = lsGet(LEC_NOSCRIPT) === "1", driveOn = lsGet(LEC_DRIVE) === "1";
  render(`<section class="card lecture${driveOn ? " driving" : ""}"><div class="eyebrow nodrive">🎧 Lecture${lec.minutes ? " · about " + lec.minutes + " min" : ""}</div>
    <h1>${esc(lec.title)}</h1>
    ${lec.fallback ? `<p class="notice nodrive" role="note">${esc(lec.note)}</p>` : ""}
    ${can ? `<div class="lecbar" role="group" aria-label="Lecture player">
      <div class="lecinfo"><span class="small muted" data-queue></span> <strong class="lecpart-title" data-ptitle></strong></div>
      <div class="timeline"><div class="ticks" data-ticks aria-hidden="true"></div>
        <input type="range" min="0" max="1000" value="0" step="1" data-seek aria-label="Position in the lecture"></div>
      <div class="lectimes small"><span data-elapsed>0:00</span> / <span data-total>0:00</span></div>
      <div class="lecbtns row">
        <button class="btn small nodrive" type="button" data-prev aria-label="Previous part" title="Previous part (Page Up)">⏮</button>
        <button class="btn small" type="button" data-back aria-label="Back 15 seconds" title="Back 15 s (Left arrow); hold or Shift for 60 s">⏪ 15</button>
        <button class="btn small primary" type="button" data-play aria-pressed="false" title="Play / pause (Space)">▶ Play</button>
        <button class="btn small" type="button" data-fwd aria-label="Forward 15 seconds" title="Forward 15 s (Right arrow); hold or Shift for 60 s">15 ⏩</button>
        <button class="btn small" type="button" data-next aria-label="Next part" title="Next part (Page Down)">⏭</button>
        <button class="btn small" type="button" data-rep title="Repeat this sentence (R)">↺ Sentence</button>
        <button class="btn small nodrive" type="button" data-repp title="Repeat this paragraph">↺ Paragraph</button>
        <button class="btn small nodrive" type="button" data-loop aria-pressed="false" title="Repeat the current part until turned off">🔁 Loop part</button>
        <button class="btn small ghost nodrive" type="button" data-stop aria-label="Stop">■</button></div>
      <div class="lecopts row small nodrive">
        <label for="lecrate">Speed</label>
        <select id="lecrate" style="width:auto">${["0.75", "1", "1.25", "1.5", "2"].map(r => `<option value="${r}">${r}×</option>`).join("")}</select>
        <label><input type="checkbox" data-auto ${autoOn ? "checked" : ""}> Auto-continue to next lesson</label>
        <label><input type="checkbox" data-noscript ${noScriptOn ? "checked" : ""}> Include lessons without a script</label>
        <span data-resume-box></span></div>
      <div class="row"><button class="btn small ghost" type="button" data-drive aria-pressed="${driveOn}">🚗 Driving mode</button></div></div>`
      : `<p class="notice">This browser cannot speak. Open the app in Microsoft Edge or Chrome to listen; you can still read the script below.</p>`}
    <div class="lecbody nodrive">${body}</div>
    <p class="nodrive"><a class="btn ghost" href="${base}/${encodeURIComponent(lessonId)}">Read the lesson</a> <a class="btn ghost" href="${base}">← All lessons</a></p></section>`);
  if (!can) return;
  // one queue: every part's heading, then its paragraphs; the paragraph being read is highlighted
  const paras = [];
  for (const [i, sec] of [...$main.querySelectorAll(".lecpart")].entries()) {
    const part = lec.parts[i];
    const h = sec.querySelector("[data-h]");
    if (h) paras.push({ el: h, text: part.heading.replace(/\.*$/, "") + ".", part: i });
    sec.querySelectorAll("[data-p]").forEach((el, j) => paras.push({ el, text: part.paragraphs[j].text, part: i }));
  }
  if (!paras.length) return;
  const card = $main.querySelector(".lecture");
  const bar = $main.querySelector(".lecbar");
  const q = (s) => bar.querySelector(s);
  const play = q("[data-play]"), rate = q("#lecrate"), seek = q("[data-seek]");
  rate.value = lsGet("studyapp-tts-rate") || "1";
  if (!rate.value) rate.value = "1";
  let dragging = false, destroyed = false, lock = null;
  const partTitle = (p) => (lec.parts[p] && lec.parts[p].heading) || `Part ${p + 1}`;
  const savedAtStart = readPos(lessonId);

  function refresh() {
    const pos = player.position();
    if (!dragging) seek.value = String(Math.round(pos.fraction * 1000));
    q("[data-elapsed]").textContent = fmtTime(dragging ? Number(seek.value) / 1000 * pos.totalSec : pos.elapsedSec);
    q("[data-total]").textContent = fmtTime(pos.totalSec);
    q("[data-ptitle]").textContent = `${partTitle(pos.part)} (${pos.part + 1}/${lec.parts.length})`;
    seek.setAttribute("aria-valuetext", `${fmtTime(pos.elapsedSec)} of ${fmtTime(pos.totalSec)}`);
  }
  /* screen wake lock + media session */
  async function wake() {
    const ka = window.STUDYAPP_KEEP_AWAKE;   // phone: native FLAG_KEEP_SCREEN_ON bridge
    if (ka) { if (!destroyed) { try { ka.acquire(); lock = { release() { ka.release(); } }; } catch (_) { lock = null; } } return; }
    if (!navigator.wakeLock || lock || destroyed) return;
    try { lock = await navigator.wakeLock.request("screen"); lock.addEventListener?.("release", () => { lock = null; }); } catch (_) { lock = null; }
  }
  function unwake() { try { const l = lock; lock = null; l && Promise.resolve(l.release()).catch(() => {}); } catch (_) { /* ignore */ } }
  const onVis = () => { if (document.visibilityState === "visible" && player.state === "playing") wake(); };
  const ms = navigator.mediaSession;
  function setMeta() {
    if (!ms || typeof MediaMetadata === "undefined") return;
    try { ms.metadata = new MediaMetadata({ title: lec.title, artist: partTitle(player.position().part), album: "Lecture" }); } catch (_) { /* ignore */ }
  }
  const label = (st, i) => {
    play.textContent = st === "playing" ? "⏸ Pause" : st === "paused" ? "▶ Resume" : "▶ Play";
    play.setAttribute("aria-pressed", String(st === "playing"));
    refresh();
    if (st === "playing") wake(); else unwake();
    if (ms) { try { ms.playbackState = st === "playing" ? "playing" : st === "paused" ? "paused" : "none"; } catch (_) { /* ignore */ } setMeta(); }
    if (st !== "idle") {                       // remember where we are (per student, course and lesson)
      const pos = player.position();
      if (pos.elapsedSec >= 5) { lsSet(lecPosKey(lessonId), JSON.stringify({ f: pos.fraction, sec: Math.round(pos.elapsedSec) })); lsSet(lecLastKey(), lessonId); }
    }
  };

  /* play all: at the end announce the next lesson and continue without a tap */
  const lessonList = () => api(`/api/restudy/lessons?student=${encodeURIComponent(state.slug)}`);
  const eligible = (list) => list.filter(l => l.has_lecture || lsGet(LEC_NOSCRIPT) === "1" || l.id === lessonId);
  async function onEnd() {
    lsSet(lecPosKey(lessonId), null);
    if (destroyed || lsGet(LEC_AUTO) !== "1") return;
    try {
      const list = await lessonList();
      const i = list.findIndex(l => l.id === lessonId);
      const nxt = list.slice(i + 1).find(l => l.has_lecture || lsGet(LEC_NOSCRIPT) === "1");
      if (!nxt) { readAloudApi.announce("That was the last lecture.", null); return; }
      readAloudApi.announce(`Next: ${nxt.title}`, () => {
        if (destroyed) return;
        state.autoplay = true;
        location.hash = `${base}/${encodeURIComponent(nxt.id)}/lecture`;
      });
    } catch (_) { /* offline: stay on this lecture */ }
  }
  const player = readAloudApi.createPlayer(paras, label, () => { onEnd(); });
  state.player = player;
  const baseDestroy = player.destroy;
  const onKey = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const t = e.target;
    if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    const k = e.key;
    if (k === " " || k === "Spacebar") { if (t && t.tagName === "BUTTON") return; togglePlay(); }
    else if (k === "ArrowLeft") player.skip(e.shiftKey ? -60 : -15);
    else if (k === "ArrowRight") player.skip(e.shiftKey ? 60 : 15);
    else if (k === "PageUp") player.prevPart();
    else if (k === "PageDown") player.nextPart();
    else if (k === "r" || k === "R") player.repeatPiece();
    else return;
    e.preventDefault();
  };
  document.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", onVis);
  const timer = setInterval(() => { if (player.state === "playing") refresh(); }, 500);
  player.destroy = () => {
    destroyed = true; clearInterval(timer); unwake();
    document.removeEventListener("keydown", onKey); document.removeEventListener("visibilitychange", onVis);
    if (ms) for (const a of ["play", "pause", "seekbackward", "seekforward", "previoustrack", "nexttrack"]) { try { ms.setActionHandler(a, null); } catch (_) { /* ignore */ } }
    if (ms) { try { ms.playbackState = "none"; } catch (_) { /* ignore */ } }
    baseDestroy();
  };
  const togglePlay = () => (player.state === "playing" ? player.pause() : player.play());
  if (ms) {
    const acts = { play: () => player.play(), pause: () => player.pause(), seekbackward: () => player.skip(-15), seekforward: () => player.skip(15),
      previoustrack: () => player.prevPart(), nexttrack: () => player.nextPart() };
    for (const [a, f] of Object.entries(acts)) { try { ms.setActionHandler(a, f); } catch (_) { /* unsupported action */ } }
  }

  /* controls */
  play.addEventListener("click", togglePlay);
  q("[data-stop]").addEventListener("click", () => player.stop());
  q("[data-next]").addEventListener("click", () => player.nextPart());
  q("[data-prev]").addEventListener("click", () => player.prevPart());
  q("[data-rep]").addEventListener("click", () => player.repeatPiece());
  q("[data-repp]").addEventListener("click", () => player.repeatParagraph());
  const loopBtn = q("[data-loop]");
  loopBtn.addEventListener("click", () => {
    player.setLoopPart(!player.loopPart);
    loopBtn.setAttribute("aria-pressed", String(player.loopPart));
    loopBtn.classList.toggle("on", player.loopPart);
  });
  const skipBtn = (btn, sec) => {             // click: 15 s; long-press or Shift+click: 60 s
    let tm = null, long = false;
    btn.addEventListener("pointerdown", () => { long = false; tm = setTimeout(() => { long = true; player.skip(sec * 4); }, 600); });
    for (const ev of ["pointerup", "pointerleave", "pointercancel"]) btn.addEventListener(ev, () => clearTimeout(tm));
    btn.addEventListener("click", (e) => { if (long) { long = false; return; } player.skip(e.shiftKey ? sec * 4 : sec); });
  };
  skipBtn(q("[data-back]"), -15);
  skipBtn(q("[data-fwd]"), 15);
  seek.addEventListener("input", () => { dragging = true; refresh(); });
  seek.addEventListener("change", () => { dragging = false; player.seekTo(Number(seek.value) / 1000); refresh(); });
  rate.addEventListener("change", () => { lsSet("studyapp-tts-rate", rate.value); player.restart(); refresh(); });
  q("[data-auto]").addEventListener("change", e => lsSet(LEC_AUTO, e.target.checked ? "1" : "0"));
  q("[data-noscript]").addEventListener("change", e => { lsSet(LEC_NOSCRIPT, e.target.checked ? "1" : "0"); showQueue(); });
  const driveBtn = q("[data-drive]");
  driveBtn.addEventListener("click", () => {
    const on = !card.classList.contains("driving");
    card.classList.toggle("driving", on);
    lsSet(LEC_DRIVE, on ? "1" : "0");
    driveBtn.setAttribute("aria-pressed", String(on));
    driveBtn.textContent = on ? "✕ Exit driving mode" : "🚗 Driving mode";
    setBarTop();
    if (on) window.scrollTo(0, 0);
  });
  // keep the sticky player bar below the sticky app header (hidden in driving mode)
  function setBarTop() {
    const tb = document.querySelector(".topbar");
    bar.style.top = (card.classList.contains("driving") || !tb ? 0 : tb.offsetHeight) + "px";
  }
  setBarTop();
  window.addEventListener("resize", setBarTop);
  if (driveOn) driveBtn.textContent = "✕ Exit driving mode";
  paras.forEach((p, i) => p.el.addEventListener("dblclick", () => { player.jump(i); if (player.state === "idle") player.play(); }));

  /* time line ticks, queue indicator, resume */
  q("[data-ticks]").innerHTML = player.partMarks().map(m => `<span style="left:${(m.fraction * 100).toFixed(2)}%" title="${esc(partTitle(m.part))}"></span>`).join("");
  let listCache = null;
  async function showQueue() {
    try {
      listCache = listCache || await lessonList();
      if (destroyed) return;
      const el = eligible(listCache), i = el.findIndex(l => l.id === lessonId);
      q("[data-queue]").textContent = i >= 0 ? `Lesson ${i + 1} of ${el.length}` : "";
    } catch (_) { /* ignore */ }
  }
  showQueue();
  refresh(); setMeta();
  if (state.autoplay) { state.autoplay = false; state.resumeSaved = false; player.play(); }
  else if (savedAtStart && savedAtStart.sec >= 5 && savedAtStart.f < 0.98) {
    const box = q("[data-resume-box]");
    box.innerHTML = `<button class="btn small" type="button">▶ Continue from ${fmtTime(savedAtStart.sec)}</button>`;
    const go = () => { player.seekTo(savedAtStart.f); player.play(); box.innerHTML = ""; };
    box.firstChild.addEventListener("click", go);
    if (state.resumeSaved) { state.resumeSaved = false; go(); }
  }
}

function describeDay(t) {
  const lessons = t.lessons.map(l => state.meta.lessons[l] || l);
  const parts = [];
  if (t.type === "new") parts.push("New material" + (lessons.length ? ": " + lessons.join(", ") : ""));
  if (t.type === "review") parts.push("Review day");
  if (t.type === "buffer") parts.push("Practice and repetition day");
  if (t.type === "exam") parts.push("Exam day");
  if (t.exam_id) parts.push(`exam: ${t.exam_id}`);
  return parts.join(" · ");
}
const scoreClass = s => (s == null ? "pending" : s >= 1 ? "ok" : s > 0 ? "partial" : "bad");
const scoreLabel = s => (s == null ? (state.selfTeaching ? "Grade it yourself" : "Awaiting tutor") : s >= 1 ? "Correct" : s > 0 ? "Partly correct (0.5)" : "Incorrect");

/* self-teaching mode: the student grades an open answer after seeing the model answer */
function selfGradeButtons(answerId) {
  return `<div class="row selfgrade" style="margin-top:8px" role="group" aria-label="Grade your answer">
    <button class="btn" type="button" data-sg="${answerId}" data-score="1">Got it</button>
    <button class="btn" type="button" data-sg="${answerId}" data-score="0.5">Partly</button>
    <button class="btn" type="button" data-sg="${answerId}" data-score="0">Missed</button></div>`;
}
function wireSelfGrade(root, onDone) {
  for (const b of root.querySelectorAll("[data-sg]")) {
    b.addEventListener("click", async () => {
      for (const x of b.parentElement.querySelectorAll("button")) x.disabled = true;
      try {
        const r = await api(`/api/answers/${b.dataset.sg}/self-grade`, { method: "POST", body: { score: +b.dataset.score } });
        await onDone(r, b);
      } catch (err) { toast(err.message); for (const x of b.parentElement.querySelectorAll("button")) x.disabled = false; }
    });
  }
}

/* ---------------------------------------------------------------- learn session */
async function viewLearn(sessionId) {
  state.session = sessionId;
  const item = await api(`/api/sessions/${sessionId}/next`);
  const head = item.progress ? `
    <div class="progressline"><span>${item.progress.done}/${item.progress.total}</span>
      <div class="bar"><span style="width:${item.progress.total ? Math.round(item.progress.done / item.progress.total * 100) : 0}%"></span></div>
      <button class="btn ghost small" id="finish-early" type="button">Finish for today</button></div>` : "";
  const next = () => viewLearn(sessionId).catch(showError);
  const done = async () => { await api(`/api/sessions/${sessionId}/items/${item.item_id}/done`, { method: "POST" }); next(); };

  if (item.kind === "tutor_note") {
    render(`${head}<article class="card"><div class="eyebrow">Note from your tutor</div>
      <div class="content">${item.html}</div><button class="btn primary" id="cont" type="button">Continue</button></article>`);
  } else if (item.kind === "repetition_intro") {
    render(`${head}<article class="card"><div class="eyebrow">${item.origin === "remedial" ? "Let's look at this again" : "Repetition"}</div>
      <h1>${esc(item.title)}</h1>
      <p>${badge(item.level || "not-started")} ${item.recent_accuracy != null ? `<span class="muted small">recent accuracy ${pct(item.recent_accuracy)}</span>` : ""}</p>
      ${item.origin === "remedial" ? `<p>Two answers in a row missed this — here's a different explanation and an easier question.</p>`
        : `<p>You'll get ${item.questions || 1} question(s) on this. The fewer you got right before, the more practice you get.</p>`}
      ${item.html ? `<h3>Quick recap${item.lesson_title ? " — " + esc(item.lesson_title) : ""}</h3><div class="content">${item.html}</div>` : ""}
      <button class="btn primary" id="cont" type="button">Start</button>
      ${item.can_snooze ? `<div class="row snooze" role="group" aria-label="Skip these repetitions" style="margin-top:12px">
        <span class="small muted">Not now?</span>
        <button class="btn small ghost" type="button" data-snooze="1">Skip today</button>
        <button class="btn small ghost" type="button" data-snooze="3">Snooze 3 days</button>
        <button class="btn small ghost" type="button" data-snooze="7">Snooze 7 days</button></div>` : ""}</article>`);
    for (const b of $main.querySelectorAll("[data-snooze]")) {
      b.addEventListener("click", async () => {
        try {
          const r = await api(`/api/students/${encodeURIComponent(state.slug)}/snooze`, { method: "POST",
            body: { subtopic_id: item.subtopic_id, days: +b.dataset.snooze } });
          toast(`${item.title}: skipped until ${r.until}.`);
          next();
        } catch (err) { toast(err.message); }
      });
    }
  } else if (item.kind === "lesson_chunk") {
    render(`${head}<article class="card"><div class="eyebrow">${item.is_remedial ? "Extra explanation · " : ""}${esc(item.lesson_title)} · part ${item.index} of ${item.total}</div>
      <h1>${esc(item.title)}</h1><div class="content">${item.html}</div>
      <button class="btn primary" id="cont" type="button">${item.index < item.total ? "Next" : "Done reading"}</button></article>`);
    enhanceCodeBlocks($main);
  } else if (item.kind === "question") {
    renderQuestion(head, item, sessionId, next);
  } else if (item.kind === "exam") {
    renderExamIntro(head, item, sessionId, next);
  } else if (item.kind === "done") {
    render(`<article class="card"><h1>Session complete 🎉</h1>
      <p>Everything planned for this session is done. Finish to save your progress.</p>
      <button class="btn primary big" id="fin" type="button">Finish session</button></article>`);
    document.getElementById("fin").addEventListener("click", () => finishSession(sessionId));
    return;
  }
  document.getElementById("cont")?.addEventListener("click", () => done().catch(showError));
  document.getElementById("finish-early")?.addEventListener("click", () => {
    if (confirm("Finish this session now? Unfinished items will be planned again next time.")) finishSession(sessionId);
  });
}

async function finishSession(sessionId) {
  try {
    const r = await api(`/api/sessions/${sessionId}/finish`, { method: "POST" });
    const s = r.summary || {};
    render(`<article class="card"><h1>Saved — see you next time</h1>
      ${r.lessons_completed && r.lessons_completed.length ? `<p>Lessons completed: ${r.lessons_completed.map(l => esc(state.meta.lessons[l] || l)).join(", ")}</p>` : ""}
      ${s.mastery_pct != null ? `<p>Mastery ${s.mastery_pct}% · coverage ${s.coverage_pct}% · accuracy ${pct(s.overall_accuracy)}</p>` : ""}
      <a class="btn primary" href="#/s/${encodeURIComponent(state.slug)}">Back to dashboard</a></article>`);
  } catch (err) { showError(err); }
}

/* ---------------------------------------------------------------- code editor + Run */
const LANG_OF_CLASS = { cpp: "cpp", "c++": "cpp", cxx: "cpp", cc: "cpp", c: "c", python: "python", py: "python", rust: "rust", rs: "rust" };
const LANG_LABEL = { cpp: "C++", c: "C", python: "Python", rust: "Rust" };

function codeArea(id, value, label = "Your code") {
  return `<div class="field"><label for="${id}">${esc(label)}</label>
    <div class="editor"><div class="gutter" aria-hidden="true"></div>
      <textarea id="${id}" class="code" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(value)}</textarea></div>
    <p class="small muted edhint"><span>Tab indents · Esc then Tab leaves the editor · Ctrl+Enter runs</span>
      <span data-pos>Ln 1, Col 1</span></p></div>`;
}

function wireEditor(ta, onRun) {
  lineGutter(ta);
  ta.addEventListener("keydown", e => {
    if (e.key === "Escape") { ta.dataset.tabOut = "1"; return; }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun && onRun(); return; }
    if (e.key === "Tab" && !e.shiftKey && !ta.dataset.tabOut) {
      e.preventDefault();
      const s = ta.selectionStart, end = ta.selectionEnd;
      ta.value = ta.value.slice(0, s) + "    " + ta.value.slice(end);
      ta.selectionStart = ta.selectionEnd = s + 4;
      ta.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    if (e.key !== "Tab") delete ta.dataset.tabOut;
  });
}

/* Line numbers beside the editor. Each gutter row gets the height its line really takes,
   so numbers stay aligned when long lines wrap (top-bar "Wrap") or the code size changes. */
function lineGutter(ta) {
  const ed = ta.closest(".editor");
  const g = ed && ed.querySelector(".gutter");
  if (!g || ta.dataset.gutter) return;
  ta.dataset.gutter = "1";
  const mirror = document.createElement("div");
  mirror.className = "code-mirror";
  mirror.setAttribute("aria-hidden", "true");
  ed.appendChild(mirror);
  const pos = ta.closest(".field")?.querySelector("[data-pos]");
  const wrapOn = () => document.documentElement.dataset.codewrap === "on";
  let raf = 0, count = 0, cur = 0;
  function update() {
    raf = 0;
    const lines = ta.value.split("\n");
    const cs = getComputedStyle(ta);
    let heights = null;
    if (wrapOn()) {
      mirror.style.width = ta.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + "px";
      for (const k of ["fontFamily", "fontSize", "lineHeight", "letterSpacing", "tabSize"]) mirror.style[k] = cs[k];
      mirror.replaceChildren(...lines.map(l => { const d = document.createElement("div"); d.textContent = l || " "; return d; }));
      heights = [...mirror.children].map(d => d.getBoundingClientRect().height);
      mirror.replaceChildren();
    }
    g.style.paddingTop = cs.paddingTop;
    g.style.setProperty("--lnw", String(lines.length).length + "ch");
    g.replaceChildren(...lines.map((_, n) => {
      const d = document.createElement("div");
      d.textContent = n + 1;
      if (heights) d.style.height = heights[n] + "px";
      return d;
    }));
    count = lines.length; cur = 0;
    caret();
    g.scrollTop = ta.scrollTop;
  }
  function caret() {
    const i = ta.selectionStart;
    const ln = ta.value.slice(0, i).split("\n").length;
    const col = i - ta.value.lastIndexOf("\n", i - 1);
    if (pos) pos.textContent = `Ln ${ln}, Col ${col}`;
    if (cur !== ln) { g.children[cur - 1]?.classList.remove("cur"); g.children[ln - 1]?.classList.add("cur"); cur = ln; }
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  ta.addEventListener("input", () => {
    if (wrapOn() || ta.value.split("\n").length !== count) schedule(); else caret();
  });
  ta.addEventListener("scroll", () => { g.scrollTop = ta.scrollTop; });
  for (const ev of ["keyup", "click", "select", "focus"]) ta.addEventListener(ev, caret);
  new ResizeObserver(schedule).observe(ta);
  new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ["style", "data-codewrap"] });
  ta.jumpTo = n => {
    const lines = ta.value.split("\n");
    n = Math.max(1, Math.min(n, lines.length));
    const start = lines.slice(0, n - 1).reduce((a, l) => a + l.length + 1, 0);
    const row = g.children[n - 1];
    if (row) {
      ta.scrollTop = Math.max(0, row.offsetTop - parseFloat(g.style.paddingTop || 0) - ta.clientHeight / 3);
      g.scrollTop = ta.scrollTop;
      const r = row.getBoundingClientRect();     // bring that line to the middle of the window
      window.scrollBy({ top: r.top - window.innerHeight / 2, behavior: "smooth" });
    }
    if (!ta.disabled) { ta.focus({ preventScroll: true }); ta.setSelectionRange(start, start + lines[n - 1].length); caret(); }
    flash(row);
  };
  update();
}

function flash(el) {
  if (!el) return;
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
}

/* "main.cpp(12,5)" (MSVC), "main.cpp:12:5" (GCC/Clang), "--> main.rs:12:5" (rustc, also panics)
   and Python's 'File "main.py", line 12'
   become links that jump to that line in the editor (or in the code shown above). */
function linkDiagnostics(text) {
  const re = /main\.(?:cpp|c)\((\d+)(?:,\d+)?\)|main\.(?:cpp|c|py|rs):(\d+)(?::\d+)?|File "(?:[^"]*[\\/])?main\.py", line (\d+)/g;
  let html = "", last = 0;
  for (const m of text.matchAll(re)) {
    const line = m[1] || m[2] || m[3];
    html += esc(text.slice(last, m.index)) + `<a href="#" class="lnref" data-line="${line}" title="Go to line ${line}">${esc(m[0])}</a>`;
    last = m.index + m[0].length;
  }
  return html + esc(text.slice(last));
}

document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("a.lnref");
  if (!a) return;
  e.preventDefault();
  const n = Number(a.dataset.line);
  const scope = a.closest(".tryit-box") || a.closest("section, article, .card") || document;
  const ta = scope.querySelector(".editor textarea.code");
  if (ta && ta.jumpTo) { ta.jumpTo(n); return; }
  const code = scope.querySelector(".numbered");
  const row = code && code.querySelectorAll(":scope > .ln")[n - 1];
  if (row) { row.closest("details")?.setAttribute("open", ""); row.scrollIntoView({ block: "center", behavior: "smooth" }); flash(row); }
});

// Links in lessons and questions never leave the page (a lesson or exam must not be interrupted):
//  [S021]               → a.cite: a panel explaining the source; its "read it" links open in a new tab
//  ▶ Check: see L01-Q2  → a.checklink: a panel with that check question (it is asked after this part)
//  any other web/PDF link in lesson or question text opens in a new tab
// The cite/check markup is made at import (apps/studyapp/citations.py).
(function lessonLinks() {
  const onPhone = !!window.STUDYAPP_TRANSPORT;      // library PDFs live on the PC only
  let pop = null, opener = null;
  const close = () => {
    if (!pop) return;
    pop.remove(); pop = null;
    opener?.focus({ preventScroll: true }); opener = null;
  };

  function sourceHtml(a) {
    let links = [];
    try { links = JSON.parse(a.dataset.links || "[]"); } catch { /* keep none */ }
    // href → opens in a new tab; no href (an e-book the browser can't show) → name + where it is
    const items = links.map(l => !l.href
      ? `<li>${esc(l.label)}${l.note ? `<br><span class="small muted">${esc(l.note)}</span>` : ""}</li>`
      : l.library && onPhone
        ? `<li>${esc(l.label)}<br><span class="small muted">in the library folder on the PC</span></li>`
        : `<li><a href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`).join("");
    const opens = links.some(l => l.href && !(l.library && onPhone));
    return `<div class="eyebrow">Source ${esc(a.dataset.src)}</div>
      <p><strong>${esc(a.dataset.title || "")}</strong></p>
      ${a.dataset.about ? `<p>${esc(a.dataset.about)}</p>` : ""}
      ${items ? `<p class="small muted">${opens ? "Read it (links open in a new tab):" : "Where to read it:"}</p><ul>${items}</ul>`
        : `<p class="small muted">No location recorded.</p>`}
      ${a.dataset.accessed ? `<p class="small muted">Checked ${esc(a.dataset.accessed)}</p>` : ""}`;
  }

  function checkHtml(a) {
    const prompt = a.dataset.prompt || "";
    return `<div class="eyebrow">Check question ${esc(a.dataset.q)}</div>
      ${prompt ? `<div class="checkprompt">${esc(prompt)}</div>` : ""}
      <p class="small muted">You will answer it right after this part — press <strong>Next</strong> when you have read it.</p>`;
  }

  function show(a, body) {
    close();
    opener = a;
    pop = document.createElement("div");
    pop.className = "srcpop";
    pop.setAttribute("role", "dialog");
    pop.innerHTML = `<button type="button" class="btn ghost small srcclose" data-close aria-label="Close">✕</button>${body}`;
    document.body.appendChild(pop);
    const r = a.getBoundingClientRect();
    const top = r.bottom + 6 + pop.offsetHeight > innerHeight ? Math.max(8, r.top - 6 - pop.offsetHeight) : r.bottom + 6;
    pop.style.top = `${top}px`;
    pop.style.left = `${Math.max(8, Math.min(r.left, innerWidth - pop.offsetWidth - 8))}px`;
    pop.querySelector("[data-close]").addEventListener("click", close);
    pop.querySelector("[data-close]").focus({ preventScroll: true });
  }

  function activate(el, e) {
    const chk = el.closest("a.checklink");
    const cite = !chk && el.closest("a.cite");
    if (!chk && !cite) return false;
    e.preventDefault();
    e.stopPropagation();        // e.g. a citation inside an answer option must not select it
    if (pop && opener === (chk || cite)) { close(); return true; }
    show(chk || cite, chk ? checkHtml(chk) : sourceHtml(cite));
    return true;
  }

  document.addEventListener("click", e => {
    const t = e.target.closest ? e.target : e.target.parentElement;
    if (!t) return;
    if (activate(t, e)) return;
    const a = t.closest("a[href]");
    if (a && a.closest(".content, .srcpop") && !a.getAttribute("href").startsWith("#") && !a.classList.contains("lnref")) {
      a.target = "_blank"; a.rel = "noopener";       // web pages and PDFs: a new tab, never this one
    }
    if (pop && !t.closest(".srcpop")) close();
  }, true);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { close(); return; }
    if ((e.key === "Enter" || e.key === " ") && e.target.closest) activate(e.target, e);
  });
  window.addEventListener("hashchange", close);
  window.addEventListener("resize", close);
})();

function runResultHtml(r, title = "") {
  const status = {
    ok: ["ok", "Ran successfully"], compile_error: ["bad", "Compile error"],
    runtime_error: ["partial", `Program exited with code ${r.exit_code}`], timeout: ["bad", "Timed out"],
    unavailable: ["pending", "Can't run"], rejected: ["bad", "Rejected"],
  }[r.status] || ["pending", r.status];
  const block = (label, text) => (text && text.trim() ? `<div class="small"><strong>${label}</strong></div><pre class="out">${esc(text)}</pre>` : "");
  // compiler messages / tracebacks keep their clickable line links (data-hang: not re-split into line spans)
  const diag = (label, text) => (text && text.trim() ? `<div class="small"><strong>${label}</strong></div><pre class="out" data-hang="1">${linkDiagnostics(text)}</pre>` : "");
  const match = r.matches_expected === true ? `<p class="small"><strong>✓ Output matches the expected output.</strong></p>`
    : r.matches_expected === false ? `<p class="small"><strong>✗ Output differs from the expected output.</strong></p>` : "";
  return `<div class="feedback ${status[0]} runres">
    <div class="title">${title ? esc(title) + " — " : ""}${esc(status[1])}</div>
    <div class="small muted">${esc(r.compiler || "")}${r.duration_ms ? ` · ${r.duration_ms} ms` : ""}</div>
    ${match}${diag(r.status === "compile_error" ? "Compiler" : "Compiler warnings", r.compile_output)}
    ${block("Output", r.stdout)}${diag("Errors", r.stderr)}
    ${r.status === "ok" && !(r.stdout || "").trim() ? `<p class="small muted">(no output)</p>` : ""}</div>`;
}

async function setupRun(box, getCode, lang, questionId) {
  if (!box) return;
  const info = await state.runP;
  const name = info.enabled && info.languages[lang];
  if (!name) {
    box.innerHTML = `<p class="small muted">Run is unavailable: ${info.enabled ? `no ${esc(LANG_LABEL[lang] || lang)} compiler found on this computer` : "disabled on this server"}.</p>`;
    return;
  }
  box.innerHTML = `<div class="row"><button class="btn" type="button" data-run>▶ Run</button>
      <span class="small muted">${esc(name)}</span></div>
    <details class="stdin"><summary class="small">Program input (stdin)</summary>
      <textarea class="code short" data-stdin spellcheck="false" aria-label="Program input"></textarea></details>
    <div data-out aria-live="polite"></div>`;
  const btn = box.querySelector("[data-run]"), out = box.querySelector("[data-out]");
  box.run = async () => {
    if (btn.disabled) return;
    btn.disabled = true;
    out.innerHTML = `<p class="small muted">Compiling and running…</p>`;
    try {
      const r = await api("/api/run", { method: "POST", body: {
        language: lang, code: getCode(), stdin: box.querySelector("[data-stdin]").value, question_id: questionId || null } });
      out.innerHTML = runResultHtml(r);
    } catch (err) { out.innerHTML = `<p class="small" style="color:var(--bad)">${esc(err.message)}</p>`; }
    finally { btn.disabled = false; }
  };
  btn.addEventListener("click", box.run);
}

async function enhanceCodeBlocks(root) {
  const info = await state.runP;
  if (!info.enabled) return;
  root.querySelectorAll("pre > code[class*='language-']").forEach((code, i) => {
    const cls = [...code.classList].find(c => c.startsWith("language-"));
    const lang = LANG_OF_CLASS[cls.slice(9).toLowerCase()];
    if (!lang || !info.languages[lang]) return;
    const pre = code.parentElement;
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "btn small tryit"; btn.textContent = `▶ Try it (${LANG_LABEL[lang]})`;
    pre.after(btn);
    btn.addEventListener("click", () => {
      const wrap = document.createElement("div");
      wrap.className = "tryit-box";
      wrap.innerHTML = codeArea(`try${i}`, code.textContent.replace(/\n$/, ""), `Edit and run (${LANG_LABEL[lang]})`) + `<div class="runbox"></div>`;
      pre.replaceWith(wrap); btn.remove();
      const ta = wrap.querySelector("textarea"), box = wrap.querySelector(".runbox");
      setupRun(box, () => ta.value, lang, null).then(() => { wireEditor(ta, () => box.run && box.run()); });
      ta.focus();
    });
  });
}

function answerInput(q, value = "") {
  if (q.language) {
    return codeArea("ans", value || q.starter || "") + `<div class="runbox" id="runbox"></div>`;
  }
  if (q.type === "mcq" || q.type === "true-false") {
    return `<fieldset class="options" style="border:0;padding:0"><legend class="sr-only" style="position:absolute;left:-999px">Choose one answer</legend>
      ${q.options.map(o => `<label class="option"><input type="radio" name="ans" value="${esc(o.key)}" ${value === o.key ? "checked" : ""}>
        ${q.type === "mcq" ? `<span class="key">${esc(o.key)})</span>` : ""}<span class="content">${o.html}</span></label>`).join("")}</fieldset>`;
  }
  if (q.type === "short") return `<div class="field"><label for="ans">Your answer</label><input id="ans" name="ans" type="text" autocomplete="off" value="${esc(value)}"></div>`;
  return `<div class="field"><label for="ans">Your answer</label><textarea id="ans" name="ans">${esc(value)}</textarea></div>`;
}

function readInput(form) {
  const r = form.querySelector("input[name=ans]:checked");
  if (r) return r.value;
  const t = form.querySelector("#ans");
  return t ? t.value : "";
}

function questionCard(q, extra = "") {
  return `<div class="row spread small muted"><span>${esc(q.subtopic_title)}</span><span>${esc(q.type)} · ${dots(q.difficulty)}</span></div>
    <div class="content" style="font-size:1.08rem">${q.prompt_html}</div>${extra}`;
}

function renderQuestion(head, item, sessionId, next) {
  const q = item.question;
  render(`${head}<article class="card"><div class="eyebrow">${item.origin === "plan" ? "Check question" : item.origin === "remedial" ? "Easier question" : "Repetition question"}</div>
    <form id="qf">${questionCard(q, answerInput(q))}
      <div id="hint"></div>
      <div class="row" style="margin-top:8px">
        <button class="btn primary" type="submit">Submit</button>
        ${q.has_hint ? `<button class="btn" type="button" id="hintbtn">Hint</button>` : ""}
        <button class="btn ghost" type="button" id="idk">I don't know</button>
      </div></form><div id="result"></div></article>`);
  const form = document.getElementById("qf");
  const submit = async response => {
    for (const b of form.querySelectorAll("button, input, textarea")) b.disabled = true;
    try {
      const r = await api(`/api/questions/${encodeURIComponent(q.id)}/answer`, { method: "POST", body: { session_id: sessionId, item_id: item.item_id, response } });
      showResult(r, next);
    } catch (err) { toast(err.message); for (const b of form.querySelectorAll("button, input, textarea")) b.disabled = false; }
  };
  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = readInput(form).trim();
    if (!v) { toast("Type or choose an answer — or press “I don't know”."); return; }
    submit(v);
  });
  document.getElementById("idk").addEventListener("click", () => submit(""));
  document.getElementById("hintbtn")?.addEventListener("click", async e => {
    if (!confirm("Using a hint caps this answer at half a point. Show the hint?")) return;
    const h = await api(`/api/questions/${encodeURIComponent(q.id)}/hint?session_id=${sessionId}`);
    document.getElementById("hint").innerHTML = `<div class="hintbox content"><strong>Hint:</strong> ${h.hint_html}</div>`;
    e.target.remove();
  });
  attachCodeRunner(q);
  form.querySelector("input, textarea")?.focus();
}

function attachCodeRunner(q) {
  if (!q.language) return;
  const ta = document.getElementById("ans"), box = document.getElementById("runbox");
  wireEditor(ta, () => box.run && box.run());
  setupRun(box, () => ta.value, q.language, q.id);
  if (q.has_expected) box.insertAdjacentHTML("beforebegin", `<p class="small muted">Run checks whether your output matches the expected output.</p>`);
}

function showResult(r, next) {
  const box = document.getElementById("result");
  const self = r.status === "pending" && r.self_grade;
  box.innerHTML = `<div class="feedback ${scoreClass(r.score)}" tabindex="-1" id="fbk">
      <div class="title">${self ? "Check your answer" : r.status === "pending" ? "Sent to your tutor for grading" : scoreLabel(r.score)}</div>
      ${r.feedback ? `<p>${esc(r.feedback)}</p>` : ""}
      ${self ? `<p class="small">Compare it with the model answer and the grading notes, then grade it yourself${r.hint_used ? " (a hint was used: max 0.5)" : ""}:</p>`
        : r.status === "pending" ? `<p class="small">Your tutor will review this answer; feedback appears on your dashboard. Compare with the model answer meanwhile:</p>` : ""}
      ${r.answer_html ? `<div class="content"><strong>${r.status === "pending" ? "Model answer" : "Answer"}:</strong> ${r.answer_html}</div>` : ""}
      ${r.explanation_html ? `<div class="content small muted">${r.explanation_html}</div>` : ""}
      ${r.expected_output ? `<div class="small"><strong>Expected output</strong></div><pre class="out">${esc(r.expected_output)}</pre>` : ""}
      ${r.solution_code ? `<details><summary class="small"><strong>Reference solution</strong></summary><pre class="out src">${esc(r.solution_code)}</pre></details>` : ""}
    </div>
    ${r.run_result ? runResultHtml(r.run_result, "Your submitted code") : ""}
    ${self ? `<div id="sgbox">${selfGradeButtons(r.answer_id)}</div>` : ""}
    ${r.reteach ? `<div class="notice">Let's look at this from another angle — extra explanation was added next.</div>` : ""}
    <div class="row" style="margin-top:12px"><button class="btn primary" id="nextq" type="button">Continue</button></div>`;
  document.getElementById("nextq").addEventListener("click", next);
  if (self) {
    wireSelfGrade(box, g => {
      const fb = document.getElementById("fbk");
      fb.className = `feedback ${scoreClass(g.score)}`;
      fb.querySelector(".title").textContent = scoreLabel(g.score);
      document.getElementById("sgbox").innerHTML = `<p class="small">${esc(g.feedback)} Progress updated.</p>`;
      document.getElementById("nextq").focus();
    });
    box.querySelector("[data-sg]").focus();
  } else document.getElementById("nextq").focus();
}

/* ---------------------------------------------------------------- exams */
function renderExamIntro(head, item, sessionId, next) {
  const e = item.exam;
  const kind = { quiz: "Lesson quiz", review: "Review exam", final: "Final exam", remedial: "Practice set" }[e.kind] || "Exam";
  render(`${head}<article class="card"><div class="eyebrow">${kind}</div><h1>${esc(e.title)}</h1>
    <p>${e.count} question(s). You'll see your results after submitting the whole ${kind.toLowerCase()} — no feedback in between.
       Answers are saved as you go. Hints are allowed but cap that answer at half a point. Pass mark: 70%.</p>
    <button class="btn primary big" id="startx" type="button">${item.attempt_id ? "Resume" : "Start"}</button></article>`);
  document.getElementById("startx").addEventListener("click", async () => {
    try {
      const a = await api(`/api/exams/${encodeURIComponent(e.id)}/attempts`, { method: "POST", body: { session_id: sessionId, student: state.slug } });
      state.exam = { ...a, idx: 0, kind, next, timers: {} };
      renderExamQuestion();
    } catch (err) { showError(err); }
  });
}

function saveExamAnswer(qid, value, immediate = false) {
  const ex = state.exam;
  ex.saved[qid] = value;
  clearTimeout(ex.timers[qid]);
  const put = () => api(`/api/exam-attempts/${ex.attempt_id}/answers/${encodeURIComponent(qid)}`, { method: "PUT", body: { response: value } })
    .catch(err => toast("Could not save: " + err.message));
  if (immediate) return put();
  ex.timers[qid] = setTimeout(put, 600);
}

function renderExamQuestion() {
  const ex = state.exam, q = ex.questions[ex.idx], n = ex.questions.length;
  const answered = ex.questions.filter(x => (ex.saved[x.id] || "").trim()).length;
  render(`<div class="progressline"><span>${answered}/${n} answered</span><div class="bar"><span style="width:${Math.round(answered / n * 100)}%"></span></div></div>
    <article class="card"><div class="eyebrow">${esc(ex.kind)} · ${esc(ex.exam.title)} · question ${ex.idx + 1} of ${n}</div>
    <nav class="qnav" aria-label="Exam questions">${ex.questions.map((x, i) =>
      `<button type="button" data-i="${i}" class="${(ex.saved[x.id] || "").trim() ? "answered" : ""}" aria-current="${i === ex.idx}" aria-label="Question ${i + 1}">${i + 1}</button>`).join("")}</nav>
    <form id="xf">${questionCard(q, answerInput(q, ex.saved[q.id] || ""))}<div id="hint"></div></form>
    <div class="row spread" style="margin-top:12px">
      <div class="row"><button class="btn" id="prev" type="button" ${ex.idx === 0 ? "disabled" : ""}>Previous</button>
        <button class="btn" id="nxt" type="button" ${ex.idx === n - 1 ? "disabled" : ""}>Next</button>
        ${q.has_hint ? `<button class="btn ghost" id="hintbtn" type="button">Hint</button>` : ""}</div>
      <button class="btn primary" id="submitx" type="button">Submit exam</button></div></article>`);
  const form = document.getElementById("xf");
  attachCodeRunner(q);
  form.addEventListener("input", () => saveExamAnswer(q.id, readInput(form)));
  form.addEventListener("change", () => saveExamAnswer(q.id, readInput(form)));
  form.addEventListener("submit", e => e.preventDefault());
  const move = async i => { await saveExamAnswer(q.id, readInput(form), true); ex.idx = i; renderExamQuestion(); };
  document.getElementById("prev").addEventListener("click", () => move(ex.idx - 1));
  document.getElementById("nxt").addEventListener("click", () => move(ex.idx + 1));
  for (const b of $main.querySelectorAll(".qnav button")) b.addEventListener("click", () => move(+b.dataset.i));
  document.getElementById("hintbtn")?.addEventListener("click", async e => {
    if (!confirm("Using a hint caps this answer at half a point. Show the hint?")) return;
    const h = await api(`/api/questions/${encodeURIComponent(q.id)}/hint?attempt_id=${ex.attempt_id}`);
    document.getElementById("hint").innerHTML = `<div class="hintbox content"><strong>Hint:</strong> ${h.hint_html}</div>`;
    e.target.remove();
  });
  document.getElementById("submitx").addEventListener("click", async () => {
    ex.saved[q.id] = readInput(form);
    const missing = ex.questions.filter(x => !(ex.saved[x.id] || "").trim()).length;
    if (!confirm(missing ? `${missing} question(s) are unanswered and will score 0. Submit anyway?` : "Submit the exam? You can't change answers afterwards.")) return;
    try {
      Object.values(ex.timers).forEach(clearTimeout);
      const res = await api(`/api/exam-attempts/${ex.attempt_id}/submit`, { method: "POST", body: { responses: ex.saved } });
      renderResults(res, ex.next);
    } catch (err) { showError(err); }
  });
}

function renderResults(res, onContinue) {
  const subs = Object.fromEntries(state.meta.subtopics.map(s => [s.id, s.title]));
  render(`<article class="card"><div class="eyebrow">Results</div><h1>${esc(res.exam.title)}</h1>
    <p style="font-size:1.4rem;font-weight:700">${res.score == null ? (res.self_grade ? "Grade your open answers" : "Waiting for tutor grading") : pct(res.score)}
      ${res.passed == null ? "" : res.passed ? `<span class="badge lvl-mastered">Passed</span>` : `<span class="badge lvl-struggling">Below 70%</span>`}</p>
    ${res.pending ? `<p class="muted small">${res.self_grade
      ? `${res.pending} open answer(s): compare each with the model answer below and grade it yourself; the score updates as you go.`
      : `${res.pending} open answer(s) will be graded by your tutor; the score updates then.`}</p>` : ""}
    <div class="table-scroll"><table class="data"><thead><tr><th>Subtopic</th><th class="num">Points</th><th class="num">Questions</th></tr></thead><tbody>
      ${Object.entries(res.by_subtopic).map(([id, v]) => `<tr><td>${esc(subs[id] || id)}</td><td class="num">${v.points}${v.pending ? ` (+${v.pending} pending)` : ""}</td><td class="num">${v.questions}</td></tr>`).join("")}
    </tbody></table></div>
    ${onContinue ? `<div class="row" style="margin-top:16px"><button class="btn primary" id="cont2" type="button">Continue</button></div>` : ""}
    </article>
    ${res.items.map((it, i) => `<section class="card"><div class="eyebrow">Question ${i + 1}</div>
      <div class="content">${it.prompt_html}</div>
      ${it.language ? `<div class="small"><strong>Your code:</strong></div><pre class="out${it.response ? " src" : ""}">${esc(it.response) || "(no answer)"}</pre>`
        : `<p class="small"><strong>Your answer:</strong> ${esc(it.response) || "<em>(no answer)</em>"}</p>`}
      ${it.run_result ? runResultHtml(it.run_result, "Your code") : ""}
      <div class="feedback ${scoreClass(it.score)}"><div class="title">${scoreLabel(it.score)}</div>
        ${it.feedback ? `<p>${esc(it.feedback)}</p>` : ""}
        <div class="content"><strong>Answer:</strong> ${it.answer_html}</div>
        ${it.explanation_html ? `<div class="content small muted">${it.explanation_html}</div>` : ""}
        ${it.expected_output ? `<div class="small"><strong>Expected output</strong></div><pre class="out">${esc(it.expected_output)}</pre>` : ""}
        ${it.solution_code ? `<details><summary class="small"><strong>Reference solution</strong></summary><pre class="out src">${esc(it.solution_code)}</pre></details>` : ""}
        ${res.self_grade && it.status === "pending" ? selfGradeButtons(it.answer_id) : ""}</div></section>`).join("")}`);
  document.getElementById("cont2")?.addEventListener("click", onContinue);
  if (res.self_grade) {
    state.selfTeaching = true;
    wireSelfGrade($main, async () => {
      const y = window.scrollY;
      renderResults(await api(`/api/exam-attempts/${res.attempt_id}/results`), onContinue);
      window.scrollTo(0, y);
    });
  }
}

async function viewResultsPage(attemptId) {
  const res = await api(`/api/exam-attempts/${attemptId}/results`);
  renderResults(res, null);
  $main.insertAdjacentHTML("beforeend", `<p><a class="btn" href="#/s/${encodeURIComponent(state.slug)}/progress">← Back to progress</a></p>`);
}

/* ---------------------------------------------------------------- progress page */
async function viewProgress() {
  const slug = encodeURIComponent(state.slug);
  const [p, h] = await Promise.all([api(`/api/students/${slug}/progress`), api(`/api/students/${slug}/history`)]);
  const sq = s => `<i class="${s >= 1 ? "s1" : s > 0 ? "s05" : "s0"}" title="${s}"></i>`;
  render(`<h1>Progress</h1>
    <p class="muted">Updated ${esc(p.updated.replace("T", " "))} · ${p.summary.answers} graded answers · lessons done: ${p.lessons_completed.map(esc).join(", ") || "none"}</p>
    <section class="card"><h2 style="margin-top:0">By subtopic</h2>
      <div class="table-scroll"><table class="data"><thead><tr><th>Subtopic</th><th>Level</th><th class="num">Answers</th><th class="num">Overall</th><th class="num">Recent</th><th class="num">Reps</th><th>Next review</th></tr></thead>
      <tbody>${Object.entries(p.subtopics).map(([id, v]) => `<tr>
        <td>${esc(v.title)}<div class="squares" aria-label="answer history">${(h.scores_by_subtopic[id] || []).slice(-20).map(sq).join("")}</div></td>
        <td>${badge(v.level)}</td><td class="num">${v.attempts}</td><td class="num">${pct(v.overall_accuracy)}</td>
        <td class="num">${pct(v.recent_accuracy)}</td><td class="num">${v.repetitions_required ?? "–"}</td><td>${esc(v.next_review || "–")}</td></tr>`).join("")}
      </tbody></table></div>
      <p class="small muted">Squares: last answers (green correct, amber half, red wrong). Reps = questions you'll get next time — fewer correct answers means more repetitions.</p>
    </section>
    <section class="card"><h2 style="margin-top:0">Exams</h2>
      ${h.exams.length ? `<div class="table-scroll"><table class="data"><thead><tr><th>Exam</th><th>Date</th><th class="num">Score</th><th></th></tr></thead><tbody>
        ${h.exams.map(e => `<tr><td>${esc(e.title)}</td><td>${esc((e.submitted_at || e.started_at).slice(0, 10))}</td>
          <td class="num">${e.submitted_at ? pct(e.score) : "in progress"}</td>
          <td>${e.submitted_at ? `<a href="#/s/${slug}/results/${e.id}">View</a>` : ""}</td></tr>`).join("")}</tbody></table></div>`
        : `<p class="muted">No exams yet.</p>`}
    </section>
    <section class="card"><h2 style="margin-top:0">Sessions</h2>
      ${h.sessions.length ? `<ul class="sub-list">${h.sessions.map(s => `<li><strong>Session ${s.number}</strong> · plan day ${s.plan_day} ·
        ${esc(s.started_at.slice(0, 16).replace("T", " "))} · ${s.answers} answer(s) · ${s.status}</li>`).join("")}</ul>` : `<p class="muted">No sessions yet.</p>`}
    </section>
    ${h.notes.length ? `<section class="card"><h2 style="margin-top:0">Notes from your tutor</h2>
      ${h.notes.map(n => `<div class="content" style="border-bottom:1px solid var(--border);padding:8px 0">
        <div class="small muted">${esc(n.created_at.slice(0, 16).replace("T", " "))}${n.subtopic_id ? " · " + esc(n.subtopic_id) : ""}</div>${n.html}</div>`).join("")}</section>` : ""}`);
}

route();
