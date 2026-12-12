#!/usr/bin/env node
/**
 * Assemble www/ after `vite build` (which wrote www/assets/studyapp.js):
 *   www/index.html          the phone's start screen (src/ui/index.html)
 *   www/course.html         the desktop apps/studyapp/static/index.html + the phone bundle
 *                           loaded before app.js (no fork: generated at every build)
 *   www/static/app.js|css   copied from apps/studyapp/static (the desktop UI)
 *   www/static/phone.css    phone-only CSS additions
 *   www/bundled/            with --bundle: course packages published by the desktop app
 *
 * Bundling (development builds):  node scripts/build-web.mjs --bundle
 *   default courses: claude-code-advanced, cpp-for-c-programmers, cpp-concurrency, advanced-cpp,
 *                    rust-for-cpp, coding-interview, leetcode-algorithm, plus
 *                    local-only courses (bava-kamma) when their folder exists on this machine
 *   or choose:       STUDYAPP_BUNDLE=cpp-for-c-programmers,coding-interview node scripts/build-web.mjs --bundle
 * Each course is published with `python -m apps.studyapp publish --topic <slug> --drive build/drive`
 * (a local folder; the real Drive folder is not touched) and copied into the APK.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = resolve(HERE, "../..");
const DESKTOP = join(ROOT, "apps/studyapp/static");
const WWW = join(HERE, "www");
const DEFAULT_BUNDLE = ["claude-code-advanced", "cpp-for-c-programmers", "cpp-concurrency", "advanced-cpp", "rust-for-cpp", "coding-interview", "leetcode-algorithm", "git", "cmake", "bava-kamma"];
const hasCourse = (slug) => existsSync(join(ROOT, "topics", `${slug}_collection`, "plan"));

const bundle = process.argv.includes("--bundle") || !!process.env.STUDYAPP_BUNDLE;
// a chosen list must exist; the default skips courses this checkout doesn't have (not every course is in git)
const courses = process.env.STUDYAPP_BUNDLE ? process.env.STUDYAPP_BUNDLE.split(",").map((s) => s.trim()).filter(Boolean) : DEFAULT_BUNDLE.filter(hasCourse);

if (!existsSync(join(WWW, "assets/studyapp.js"))) throw new Error("www/assets/studyapp.js missing — run `vite build` first");
mkdirSync(join(WWW, "static"), { recursive: true });
for (const f of ["app.js", "app.css"]) copyFileSync(join(DESKTOP, f), join(WWW, "static", f));
copyFileSync(join(HERE, "src/ui/phone.css"), join(WWW, "static/phone.css"));
copyFileSync(join(HERE, "src/ui/index.html"), join(WWW, "index.html"));

// course.html = desktop index.html + the phone hooks (must run before app.js)
let html = readFileSync(join(DESKTOP, "index.html"), "utf-8");
const edits = [
  [/<body>/, '<body data-page="course">'],
  [/(<link rel="stylesheet" href="static\/app\.css">)/, '$1\n  <link rel="stylesheet" href="static/phone.css">'],
  [/(\s*)(<script src="static\/app\.js"><\/script>)/, '$1<script src="assets/studyapp.js"></script>$1$2'],
  [/<meta name="viewport" content="width=device-width, initial-scale=1">/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'],
];
for (const [re, to] of edits) {
  if (!re.test(html)) throw new Error(`apps/studyapp/static/index.html changed: ${re} not found — update scripts/build-web.mjs`);
  html = html.replace(re, to);
}
writeFileSync(join(WWW, "course.html"), html);

// course packages for development builds
rmSync(join(WWW, "bundled"), { recursive: true, force: true });
if (bundle) {
  const drive = join(HERE, "build/drive");
  const index = [];
  for (const slug of courses) {
    execFileSync("python", ["-m", "apps.studyapp", "publish", "--topic", slug, "--drive", drive, "--allow-local-only"], { cwd: ROOT, stdio: "inherit" });
    const src = join(drive, "courses", slug);
    const dst = join(WWW, "bundled", slug);
    mkdirSync(dst, { recursive: true });
    for (const f of ["manifest.json", "study.db"]) copyFileSync(join(src, f), join(dst, f));
    const m = JSON.parse(readFileSync(join(src, "manifest.json"), "utf-8"));
    index.push({ slug: m.slug, title: m.title, version: m.version });
    console.log(`bundled ${slug} v${m.version} (${(statSync(join(dst, "study.db")).size / 1024).toFixed(0)} KB)`);
  }
  writeFileSync(join(WWW, "bundled/index.json"), JSON.stringify(index, null, 2) + "\n");
}
console.log(`www/ ready${bundle ? ` with ${courses.length} bundled course(s)` : " (no bundled courses; use --bundle for a development build)"}`);
