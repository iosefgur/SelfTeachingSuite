/**
 * Course packages on the phone (android-app skill §3): `manifest.json` + `study.db`, as
 * written by `python -m apps.studyapp publish`. They reach the phone from
 *  - files the student picks ("Add a course", usually from Google Drive): the one-file
 *    package courses/<slug>.study.zip (manifest.json + study.db), manifest.json + study.db,
 *    or a .zip of a published course folder (or of the whole StudySuite/courses folder);
 *  - packages bundled into the APK for development (scripts/build-web.mjs);
 *  - later, the shared Google Drive folder (sync.updateCourse).
 * Every package is checked before it is installed: sha256 of study.db = manifest.sha256,
 * schema_version supported, a real SQLite file, a safe slug.
 */
import { unzipSync } from "fflate";
import { type Manifest, sha256Hex } from "../core/sync";
import { MAX_SCHEMA_VERSION } from "./sqlStore";

export interface PackageFile {
  /** file name, or path inside a zip ("courses/cpp/manifest.json") */
  name: string;
  bytes: Uint8Array;
}

export interface CoursePackage {
  manifest: Manifest;
  db: Uint8Array;
}

export class PackageError extends Error {}

const SQLITE_MAGIC = "SQLite format 3\0";
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;

const dirOf = (p: string) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "");
const baseOf = (p: string) => p.slice(p.lastIndexOf("/") + 1);

/** Expand zips, then pair every manifest.json with the study.db in the same folder. */
export function findPackages(files: PackageFile[]): { packages: CoursePackage[]; problems: string[] } {
  const flat: PackageFile[] = [];
  const problems: string[] = [];
  for (const f of files) {
    if (/\.zip$/i.test(f.name) || (f.bytes[0] === 0x50 && f.bytes[1] === 0x4b)) {
      try {
        const entries = unzipSync(f.bytes);
        for (const [name, bytes] of Object.entries(entries)) {
          if (!name.endsWith("/") && !name.split("/").some((s) => s === ".." || s.startsWith("__MACOSX"))) flat.push({ name: name.replace(/\\/g, "/"), bytes });
        }
      } catch {
        problems.push(`${f.name}: not a readable .zip file`);
      }
    } else flat.push({ name: f.name.replace(/\\/g, "/"), bytes: f.bytes });
  }
  const manifests = flat.filter((f) => baseOf(f.name) === "manifest.json");
  const dbs = flat.filter((f) => /\.db$/i.test(baseOf(f.name)));
  const packages: CoursePackage[] = [];
  for (const m of manifests) {
    let manifest: Manifest;
    try {
      manifest = JSON.parse(new TextDecoder().decode(m.bytes));
    } catch {
      problems.push(`${m.name}: not valid JSON`);
      continue;
    }
    // same folder first (zip of a course folder); loose picked files have no folder
    const db =
      dbs.find((d) => dirOf(d.name) === dirOf(m.name) && baseOf(d.name) === "study.db") ??
      dbs.find((d) => dirOf(d.name) === dirOf(m.name)) ??
      (manifests.length === 1 && dbs.length === 1 ? dbs[0] : undefined);
    if (!db) {
      problems.push(`${m.name}: no study.db next to it — pick manifest.json and study.db together, or a .zip of the course folder`);
      continue;
    }
    packages.push({ manifest, db: db.bytes });
  }
  if (!manifests.length) {
    const fb = files.find((f) => /\.feedback\.zip$/i.test(f.name) || /\.progress\.zip$/i.test(f.name));
    problems.push(
      fb
        ? `${fb.name} is not a course — ${/feedback/i.test(fb.name) ? "use “Get teacher feedback” for it" : "it is a progress file for your teacher"}`
        : "No course found — pick the course file your teacher shared (<course>.study.zip)",
    );
  }
  return { packages, problems };
}

/** Throws PackageError with a message for the student when the package can't be installed. */
export async function verifyPackage(p: CoursePackage, maxSchema = MAX_SCHEMA_VERSION): Promise<void> {
  const m = p.manifest;
  if (!m || typeof m !== "object") throw new PackageError("manifest.json is not an object");
  if (typeof m.slug !== "string" || !SLUG_RE.test(m.slug)) throw new PackageError(`invalid course slug ${JSON.stringify(m.slug)}`);
  if (!Number.isInteger(m.version) || m.version < 1) throw new PackageError(`${m.slug}: invalid version`);
  if (typeof m.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(m.sha256)) throw new PackageError(`${m.slug}: manifest has no sha256`);
  if ((m.schema_version ?? 0) > maxSchema)
    throw new PackageError(`${m.slug}: made for a newer Study App (schema ${m.schema_version}, this app reads up to ${maxSchema}) — update the app`);
  if (new TextDecoder("latin1").decode(p.db.subarray(0, 16)) !== SQLITE_MAGIC) throw new PackageError(`${m.slug}: study.db is not an SQLite database`);
  if ((await sha256Hex(p.db)) !== m.sha256) throw new PackageError(`${m.slug}: study.db does not match its manifest (sha256) — copy the course folder again`);
}

/**
 * What to do with a verified package for a course that may already be installed:
 * a newer version (or the same version republished with other content) replaces it, the same
 * file is "up-to-date", an older version is refused. Student state lives apart and is kept.
 */
export function upgradeDecision(installed: { version: number; sha256: string } | null, m: Manifest): "install" | "up-to-date" | "older" {
  if (!installed) return "install";
  if (installed.sha256 === m.sha256) return "up-to-date";
  if (m.version < installed.version) return "older";
  return "install";
}
