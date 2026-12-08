/**
 * The phone's course library and settings (app DB "studyapp"):
 *  - kv:      student name, device id (random UUID made on first launch), …
 *  - courses: installed packages (slug, title, version, sha256, folder, manifest)
 * Packages are written to files/courses/<slug>/<version>-<sha8>/study.db, recorded, and only
 * then the previous folder is removed — the switch is atomic for the app.
 */
import { Directory, Filesystem } from "@capacitor/filesystem";
import { utcNow } from "../core/events";
import { slugify } from "../core/py";
import type { CourseInstaller, Manifest } from "../core/sync";
import { CourseRuntime } from "../app/courseRuntime";
import type { DesktopApplyResult } from "../app/desktopEvents";
import { type ApplyResult, parseFeedbackFiles } from "../app/feedback";
import { type CoursePackage, findPackages, type PackageFile, upgradeDecision, verifyPackage } from "../app/packages";
import { buildProgressZip, type ProgressZip, unsentCount } from "../app/progressExport";
import type { PickedFile } from "./courseFiles";
import type { SqlDriver } from "../app/sqlStore";
import { closePackage, openDb, openPackage } from "./sqlite";

export interface InstalledCourse {
  slug: string;
  title: string;
  version: number;
  sha256: string;
  dir: string;
  manifest: Manifest;
  installed_at: string;
  source: string;
}

const APP_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
  `CREATE TABLE IF NOT EXISTS courses (slug TEXT PRIMARY KEY, title TEXT NOT NULL, version INTEGER NOT NULL, sha256 TEXT NOT NULL,
    dir TEXT NOT NULL, manifest TEXT NOT NULL, installed_at TEXT NOT NULL, source TEXT NOT NULL)`,
];

let appDb: Promise<SqlDriver> | null = null;
export function app(): Promise<SqlDriver> {
  appDb ??= openDb("studyapp").then(async (db) => {
    await db.execute(APP_SCHEMA.map((sql) => ({ sql })));
    return db;
  });
  return appDb;
}

// ---------------------------------------------------------------- settings

export async function getSetting(key: string): Promise<string | null> {
  const r = await (await app()).query("SELECT value FROM kv WHERE key = ?", [key]);
  return r.length ? (r[0].value as string) : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await (await app()).execute([{ sql: "INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)", values: [key, value] }]);
}

/** Self-teaching mode on this device ("I'm teaching myself", on unless switched off): open answers are graded by the student. */
export async function selfTeaching(): Promise<boolean> {
  return (await getSetting("self_teaching")) !== "0";
}

export async function setSelfTeaching(on: boolean): Promise<void> {
  await setSetting("self_teaching", on ? "1" : "0");
}

export async function deviceId(): Promise<string> {
  let id = await getSetting("device_id");
  if (!id) {
    id = globalThis.crypto.randomUUID();
    await setSetting("device_id", id);
  }
  return id;
}

export async function studentName(): Promise<string | null> {
  return getSetting("student_name");
}

export async function setStudentName(name: string): Promise<void> {
  await setSetting("student_name", name.split(/\s+/).filter(Boolean).join(" "));
}

export const studentSlug = (name: string) => slugify(name.split(/\s+/).filter(Boolean).join(" "));

// ---------------------------------------------------------------- installed courses

export async function installedCourses(): Promise<InstalledCourse[]> {
  const rows = await (await app()).query("SELECT * FROM courses ORDER BY title");
  return rows.map((r) => ({ ...r, manifest: JSON.parse(r.manifest) }) as InstalledCourse);
}

export async function installedCourse(slug: string): Promise<InstalledCourse | null> {
  return (await installedCourses()).find((c) => c.slug === slug) ?? null;
}

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/**
 * Verify, write and record one package. A newer version of an installed course replaces it
 * (the student's state DB is separate and kept); an older one is refused.
 */
export async function installPackage(p: CoursePackage, source: string): Promise<"installed" | "up-to-date" | "older"> {
  await verifyPackage(p);
  const m = p.manifest;
  const old = await installedCourse(m.slug);
  const decision = upgradeDecision(old, m);
  if (decision !== "install") return decision;
  const dir = `courses/${m.slug}/${m.version}-${m.sha256.slice(0, 8)}`;
  await Filesystem.writeFile({ path: `${dir}/study.db`, data: toBase64(p.db), directory: Directory.Data, recursive: true });
  // the package must open and look like a course before it replaces the old one
  const db = await openPackage(dir);
  const meta = await db.query("SELECT topic FROM content_meta WHERE id = 1");
  if (!meta.length) {
    await closePackage(dir);
    await Filesystem.rmdir({ path: dir, directory: Directory.Data, recursive: true }).catch(() => undefined);
    throw new Error(`${m.slug}: study.db has no course content`);
  }
  await closePackage(dir);
  await (await app()).execute([
    {
      sql: "INSERT OR REPLACE INTO courses (slug, title, version, sha256, dir, manifest, installed_at, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      values: [m.slug, m.title || (meta[0].topic as string) || m.slug, m.version, m.sha256, dir, JSON.stringify(m), utcNow(), source],
    },
  ]);
  if (old && old.dir !== dir) {
    await closePackage(old.dir).catch(() => undefined);
    await Filesystem.rmdir({ path: old.dir, directory: Directory.Data, recursive: true }).catch(() => undefined);
  }
  return "installed";
}

/** CourseInstaller for sync.updateCourse (Drive, phase C). */
export const installer: CourseInstaller = {
  async installedVersion(slug) {
    return (await installedCourse(slug))?.version ?? null;
  },
  async install(_slug, db, manifest) {
    await installPackage({ manifest, db }, "drive");
  },
};

/** Packages bundled into the APK (development builds: scripts/build-web.mjs --bundle). */
export async function installBundled(): Promise<string[]> {
  let index: { slug: string; version: number }[] = [];
  try {
    const r = await fetch("bundled/index.json");
    if (!r.ok) return [];
    index = await r.json();
  } catch {
    return [];
  }
  const done: string[] = [];
  for (const c of index) {
    const have = await installedCourse(c.slug);
    if (have && have.version >= c.version) continue;
    const manifest = (await (await fetch(`bundled/${c.slug}/manifest.json`)).json()) as Manifest;
    const db = new Uint8Array(await (await fetch(`bundled/${c.slug}/study.db`)).arrayBuffer());
    if ((await installPackage({ manifest, db }, "bundled")) === "installed") done.push(c.slug);
  }
  return done;
}

export interface ImportResult {
  installed: string[];
  updated: string[];
  unchanged: string[];
  older: string[];
  problems: string[];
}

/** "Add a course": picked files (<course>.study.zip, manifest.json + study.db, or a .zip of course folders). */
export async function importFiles(picked: PackageFile[], source = "import"): Promise<ImportResult> {
  const { packages, problems } = findPackages(picked);
  const r: ImportResult = { installed: [], updated: [], unchanged: [], older: [], problems };
  for (const p of packages) {
    const label = p.manifest.title || p.manifest.slug;
    try {
      const had = await installedCourse(p.manifest.slug);
      const st = await installPackage(p, source);
      if (st === "installed") (had ? r.updated : r.installed).push(had ? `${label} (version ${had.version} → ${p.manifest.version})` : label);
      else if (st === "older") r.older.push(`${label} (this file is version ${p.manifest.version}, the phone has ${had!.version})`);
      else r.unchanged.push(label);
    } catch (e) {
      problems.push((e as Error).message);
    }
  }
  return r;
}

const SRC_KEY = "course_src:";

/**
 * "Add a course" from the picker: install each picked file, and remember the file of every
 * course it contained when the phone keeps read access to it (for "Check for course updates").
 */
export async function addCourses(files: PickedFile[]): Promise<ImportResult & { remembered: number }> {
  const all: ImportResult & { remembered: number } = { installed: [], updated: [], unchanged: [], older: [], problems: [], remembered: 0 };
  for (const f of files) {
    const r = await importFiles([f]);
    for (const k of ["installed", "updated", "unchanged", "older", "problems"] as const) all[k].push(...r[k]);
    if (f.uri && f.persisted) {
      for (const p of findPackages([f]).packages) {
        await setSetting(SRC_KEY + p.manifest.slug, f.uri);
        all.remembered++;
      }
    }
  }
  return all;
}

/** Courses whose file the phone can re-read: slug → content uri. */
export async function courseSources(): Promise<Record<string, string>> {
  const rows = await (await app()).query("SELECT key, value FROM kv WHERE key LIKE ?", [SRC_KEY + "%"]);
  return Object.fromEntries(rows.map((r) => [String(r.key).slice(SRC_KEY.length), r.value as string]));
}

/** "Check for course updates": re-read every remembered course file; a newer version is installed. */
export async function checkCourseUpdates(read: (uri: string) => Promise<PackageFile>): Promise<ImportResult & { unreachable: string[] }> {
  const out: ImportResult & { unreachable: string[] } = { installed: [], updated: [], unchanged: [], older: [], problems: [], unreachable: [] };
  for (const [slug, uri] of Object.entries(await courseSources())) {
    let f: PackageFile;
    try {
      f = await read(uri);
    } catch {
      out.unreachable.push(slug);
      continue;
    }
    const r = await importFiles([f], "update");
    for (const k of ["installed", "updated", "unchanged", "older", "problems"] as const) out[k].push(...r[k]);
  }
  return out;
}

// ---------------------------------------------------------------- teacher feedback

export interface FeedbackImport {
  applied: { course: string; title: string; result: ApplyResult; desktop: DesktopApplyResult | null }[];
  problems: string[];
}

/**
 * "Get teacher feedback": picked *.feedback.zip files → the PC's study history of this student (if the
 * file is for this phone's student), then grades and notes, applied to the installed courses.
 */
export async function importFeedback(files: PackageFile[]): Promise<FeedbackImport> {
  const { bundles, problems } = parseFeedbackFiles(files);
  const myName = (await studentName()) ?? "";
  const me = studentSlug(myName);
  const applied: FeedbackImport["applied"] = [];
  for (const b of bundles) {
    const c = await installedCourse(b.course);
    if (!c) {
      problems.push(`${b.file}: the course “${b.course}” is not on this phone — add the course first`);
      continue;
    }
    if (b.student && me && b.student !== me) problems.push(`${b.file}: this feedback is for “${b.student}”, not for you (${me}) — only matching answers are updated`);
    const rt = await openCourse(b.course);
    let desktop: DesktopApplyResult | null = null;
    if (b.desktop.length) {
      if (!me) problems.push(`${b.file}: set your name in Settings first — the PC progress in this file is for “${b.student}”`);
      else if (b.student !== me) problems.push(`${b.file}: the PC progress in this file is for “${b.student}”, not for you (${me}) — not added`);
      else desktop = await rt.applyDesktop(me, myName, b.desktop, { startDate: b.desktopStart });
    }
    applied.push({ course: b.course, title: c.title, result: await rt.applyTeacher(b.events), desktop });
  }
  return { applied, problems };
}

// ---------------------------------------------------------------- open a course

export async function openCourse(slug: string): Promise<CourseRuntime> {
  const c = await installedCourse(slug);
  if (!c) throw new Error(`Course '${slug}' is not installed on this phone.`);
  return CourseRuntime.open({
    content: await openPackage(c.dir),
    state: await openDb(`state-${slug}`),
    slug,
    title: c.title,
    device: await deviceId(),
    selfTeaching: await selfTeaching(),
  });
}

// ---------------------------------------------------------------- send my progress

/** The whole event log of this device (every course, every student) as one progress zip. */
export async function exportProgressZip(): Promise<ProgressZip> {
  const courses = [];
  for (const c of await installedCourses()) {
    const db = await openDb(`state-${c.slug}`);
    const tables = await db.query("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'device_events'");
    if (!tables.length) continue;
    courses.push({ course: c.slug, rows: (await db.query("SELECT student, event FROM device_events ORDER BY student, seq")) as { student: string; event: string }[] });
  }
  const name = await studentName();
  return buildProgressZip({ studentName: name, studentSlug: studentSlug(name ?? ""), device: await deviceId(), utc: utcNow(), courses });
}

/** After a successful send: what was sent, for "Last sent" and the unsent reminder. */
export async function recordSent(z: ProgressZip): Promise<void> {
  await setSetting("last_sent_at", utcNow());
  await setSetting("last_sent_name", z.name);
  await setSetting("sent_counts", JSON.stringify(z.counts));
}

export async function lastSent(): Promise<{ at: string | null; name: string | null; counts: Record<string, number> }> {
  let counts: Record<string, number> = {};
  try {
    counts = JSON.parse((await getSetting("sent_counts")) ?? "{}");
  } catch {
    /* keep {} */
  }
  return { at: await getSetting("last_sent_at"), name: await getSetting("last_sent_name"), counts };
}

export { unsentCount };

export { toBase64 };
