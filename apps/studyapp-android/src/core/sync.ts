/**
 * Offline-first sync over a DriveStore (android-app skill §5).
 *
 *  1. upload: overwrite this device's own events-<device>.jsonl with the whole local log
 *     (idempotent; nobody else writes that file);
 *  2. download the student's other device files and the teacher's grades/notes
 *     (only files whose stat changed since the last sync);
 *  3. merge: dedupe by id, order by (ts, device, seq), apply the latest grade per answer.
 *
 * Course packages: download study.db when manifest.version differs from the installed one,
 * verify sha256, then hand the bytes to the installer (which swaps the file atomically).
 */
import {
  type DeviceLog,
  type ReadResult,
  type StudentLog,
  type StudyEvent,
  isEventsFile,
  layout,
  readJsonl,
  readStudent,
  readTeacher,
  utcNow,
} from "./events";
import { type DriveStore, type FileInfo, readText, utf8, writeText } from "./store";

/** Local cache of downloaded Drive files (persisted by the app; in memory for tests). */
export interface SyncCache {
  get(path: string): { modified: string; content: string } | undefined;
  set(path: string, entry: { modified: string; content: string }): void;
  /** paths cached under a prefix */
  paths(prefix: string): string[];
}

export class MemorySyncCache implements SyncCache {
  private m = new Map<string, { modified: string; content: string }>();
  get(path: string) {
    return this.m.get(path);
  }
  set(path: string, entry: { modified: string; content: string }) {
    this.m.set(path, entry);
  }
  paths(prefix: string) {
    return [...this.m.keys()].filter((p) => p.startsWith(prefix));
  }
}

export interface SyncResult {
  uploaded: boolean;
  /** files actually downloaded this time */
  downloaded: string[];
  /** merged student log (all devices, grades applied) */
  log: StudentLog;
  /** teacher grades + notes */
  teacher: ReadResult;
  /** teacher notes for this student */
  notes: StudyEvent[];
}

const basename = (p: string) => p.slice(p.lastIndexOf("/") + 1);

async function fetchIfChanged(drive: DriveStore, cache: SyncCache, info: FileInfo, downloaded: string[]): Promise<string> {
  const c = cache.get(info.path);
  if (c && c.modified === info.modified) return c.content;
  const text = (await readText(drive, info.path)) ?? "";
  cache.set(info.path, { modified: info.modified, content: text });
  downloaded.push(info.path);
  return text;
}

export async function syncEvents(drive: DriveStore, log: DeviceLog, cache: SyncCache): Promise<SyncResult> {
  const { student, course, device } = log;
  const own = layout.eventsFile(student, course, device);

  // 1. upload own log (skip only when the remote copy is byte-identical to what we last wrote)
  const text = log.toJsonl();
  const last = cache.get(own);
  const remote = await drive.stat(own);
  let uploaded = false;
  if (!(last && remote && last.content === text && last.modified === remote.modified)) {
    await writeText(drive, own, text);
    const st = await drive.stat(own);
    cache.set(own, { modified: st?.modified ?? "", content: text });
    uploaded = true;
  }

  // 2. other devices of this student + teacher files
  const downloaded: string[] = [];
  const files: { name: string; content: string }[] = [{ name: basename(own), content: text }];
  for (const info of await drive.list(layout.eventsDir(student, course))) {
    if (info.path === own || !isEventsFile(info.path)) continue;
    if (info.path.slice(layout.eventsDir(student, course).length).includes("/")) continue;   // not a sub-folder
    files.push({ name: basename(info.path), content: await fetchIfChanged(drive, cache, info, downloaded) });
  }
  // files that disappeared from Drive keep their cached copy (append-only protocol: never lose events)
  for (const p of cache.paths(layout.eventsDir(student, course))) {
    if (p !== own && !files.some((f) => f.name === basename(p))) files.push({ name: basename(p), content: cache.get(p)!.content });
  }
  const teacherFiles: { name: string; content: string }[] = [];
  for (const p of [layout.grades(course), layout.notes(course)]) {
    const info = await drive.stat(p);
    if (info) teacherFiles.push({ name: basename(p), content: await fetchIfChanged(drive, cache, info, downloaded) });
    else if (cache.get(p)) teacherFiles.push({ name: basename(p), content: cache.get(p)!.content });
  }

  // 3. merge
  const teacher = readTeacher(teacherFiles);
  const mine = teacher.events.filter((e) => e.course === course && e.student === student);
  const merged = readStudent(student, course, files, mine);
  return { uploaded, downloaded, log: merged, teacher, notes: mine.filter((e) => e.type === "note") };
}

/** students/<slug>/profile.json — written once by the student's first device. */
export async function ensureProfile(drive: DriveStore, student: string, name: string, now: () => string = () => utcNow()): Promise<boolean> {
  const p = layout.profile(student);
  if (await drive.stat(p)) return false;
  await writeText(drive, p, JSON.stringify({ name, slug: student, created_at: now() }));
  return true;
}

// ---------------------------------------------------------------- course packages

export interface Manifest {
  slug: string;
  title: string;
  version: number;
  plan_hash: string;
  published_at: string;
  sha256: string;
  schema_version: number;
}

export interface CourseInstaller {
  /** installed manifest version, or null when the course is not on the device */
  installedVersion(slug: string): Promise<number | null>;
  /** write the package next to the old one and swap atomically; only called with verified bytes */
  install(slug: string, db: Uint8Array, manifest: Manifest): Promise<void>;
}

export async function sha256Hex(data: Uint8Array): Promise<string> {
  const buf = await globalThis.crypto.subtle.digest("SHA-256", data as unknown as ArrayBuffer);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function listCourses(drive: DriveStore): Promise<{ slug: string; title: string; version: number }[]> {
  const t = await readText(drive, layout.index());
  if (!t) return [];
  try {
    const v = JSON.parse(t);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export type CourseUpdateStatus = "up-to-date" | "installed" | "missing" | "sha256-mismatch" | "unsupported-schema";

/**
 * @param maxSchemaVersion newest content DB schema (migrations) this app understands
 */
export async function updateCourse(
  drive: DriveStore,
  slug: string,
  installer: CourseInstaller,
  maxSchemaVersion = Number.POSITIVE_INFINITY,
): Promise<{ status: CourseUpdateStatus; manifest: Manifest | null }> {
  const mt = await readText(drive, layout.manifest(slug));
  if (!mt) return { status: "missing", manifest: null };
  const manifest = JSON.parse(mt) as Manifest;
  if ((await installer.installedVersion(slug)) === manifest.version) return { status: "up-to-date", manifest };
  if ((manifest.schema_version ?? 0) > maxSchemaVersion) return { status: "unsupported-schema", manifest };
  const db = await drive.read(layout.package(slug));
  if (!db) return { status: "missing", manifest };
  if ((await sha256Hex(db)) !== manifest.sha256) return { status: "sha256-mismatch", manifest };   // mid-upload: retry later
  await installer.install(slug, db, manifest);
  return { status: "installed", manifest };
}

/** In-memory installer for tests. */
export class MemoryInstaller implements CourseInstaller {
  readonly courses = new Map<string, { db: Uint8Array; manifest: Manifest }>();
  async installedVersion(slug: string) {
    return this.courses.get(slug)?.manifest.version ?? null;
  }
  async install(slug: string, db: Uint8Array, manifest: Manifest) {
    this.courses.set(slug, { db, manifest });
  }
}

export { utf8, readJsonl };
