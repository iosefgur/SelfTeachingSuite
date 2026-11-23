/**
 * SyncDriver — one "sync now" over any DriveStore (android-app skill §5): course package
 * updates for every course in courses/index.json, then, for every (student, course) log on
 * this device, students/<slug>/profile.json + the device's events file up, other devices'
 * files and teacher grades/notes down.
 *
 * Runs against MemoryDriveStore / LocalFolderStore in tests and GoogleDriveStore later. Not
 * started by the app yet: Google sign-in waits for the scope decision (skill §6). Until then
 * students use "Export my progress" and the teacher drops the files into the Drive folder.
 *
 * Applying the downloaded teacher grades and notes to the local state DB is phase C (the
 * phone must remember which local answer each answer event came from first); `onMerged`
 * receives the merged result for that.
 */
import type { DeviceLog } from "../core/events";
import type { DriveStore } from "../core/store";
import { type CourseInstaller, type CourseUpdateStatus, ensureProfile, listCourses, type SyncCache, type SyncResult, syncEvents, updateCourse } from "../core/sync";

export interface SyncTarget {
  course: string;
  student: string;
  /** the student's display name (profile.json) */
  name: string;
  log: DeviceLog;
}

export interface SyncReport {
  courses: { slug: string; status: CourseUpdateStatus | "error"; version: number | null }[];
  logs: { course: string; student: string; uploaded: boolean; downloaded: number; events: number }[];
  errors: string[];
}

export interface SyncDriverOptions {
  drive: DriveStore;
  cache: SyncCache;
  installer: CourseInstaller;
  targets: () => Promise<SyncTarget[]>;
  maxSchemaVersion?: number;
  onMerged?: (t: SyncTarget, r: SyncResult) => Promise<void>;
}

export class SyncDriver {
  private running: Promise<SyncReport> | null = null;

  constructor(private readonly o: SyncDriverOptions) {}

  /** One sync; concurrent calls share the run in progress. */
  syncNow(): Promise<SyncReport> {
    if (!this.running) this.running = this.run().finally(() => (this.running = null));
    return this.running;
  }

  private async run(): Promise<SyncReport> {
    const rep: SyncReport = { courses: [], logs: [], errors: [] };
    const { drive } = this.o;
    try {
      for (const c of await listCourses(drive)) {
        try {
          const r = await updateCourse(drive, c.slug, this.o.installer, this.o.maxSchemaVersion);
          rep.courses.push({ slug: c.slug, status: r.status, version: r.manifest?.version ?? null });
        } catch (e) {
          rep.courses.push({ slug: c.slug, status: "error", version: null });
          rep.errors.push(`course ${c.slug}: ${(e as Error).message}`);
        }
      }
    } catch (e) {
      rep.errors.push(`courses/index.json: ${(e as Error).message}`);
    }
    const profiles = new Set<string>();
    for (const t of await this.o.targets()) {
      try {
        if (!profiles.has(t.student)) {
          await ensureProfile(drive, t.student, t.name);
          profiles.add(t.student);
        }
        const r = await syncEvents(drive, t.log, this.o.cache);
        rep.logs.push({ course: t.course, student: t.student, uploaded: r.uploaded, downloaded: r.downloaded.length, events: r.log.events.length });
        await this.o.onMerged?.(t, r);
      } catch (e) {
        rep.errors.push(`${t.student}/${t.course}: ${(e as Error).message}`);
      }
    }
    return rep;
  }
}
