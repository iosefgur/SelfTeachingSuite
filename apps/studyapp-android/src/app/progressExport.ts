/**
 * "Send my progress": one zip with this device's whole event log, laid out like the shared
 * Drive folder (android-app skill §3), for the teacher's `sync-drive` to import from inbox/:
 *   manifest.json                                       {kind: "study-progress", v, student, device, created_at, courses}
 *   students/<student>/profile.json                     {name, slug, created_at}
 *   students/<student>/<course>/events-<device>.jsonl   the device's whole log (events v1)
 * File name: <student>-<device first 8>-<YYYY-MM-DD>.progress.zip. Platform-free (tested in node).
 */
import { zipSync } from "fflate";
import { ENVELOPE, layout, V } from "../core/events";

export interface DeviceEventRows {
  course: string;
  /** stored event JSON of every student on this device, in (student, seq) order */
  rows: { student: string; event: string }[];
}

export interface ProgressZip {
  name: string;
  bytes: Uint8Array;
  /** event files inside */
  files: number;
  events: number;
  /** events per "<course>/<student>" (what "sent" means for the unsent counter) */
  counts: Record<string, number>;
}

export const deviceShort = (device: string) => device.replace(/[^A-Za-z0-9]/g, "").slice(0, 8) || "device";

export function progressZipName(studentSlug: string, device: string, utc: string): string {
  return `${studentSlug || "student"}-${deviceShort(device)}-${utc.slice(0, 10)}.progress.zip`;
}

export function buildProgressZip(o: {
  studentName: string | null;
  studentSlug: string;
  device: string;
  utc: string;
  courses: DeviceEventRows[];
}): ProgressZip {
  const enc = new TextEncoder();
  const entries: Record<string, Uint8Array> = {};
  const counts: Record<string, number> = {};
  let events = 0;
  for (const c of o.courses) {
    const by = new Map<string, string[]>();
    for (const r of c.rows) {
      if (!by.has(r.student)) by.set(r.student, []);
      by.get(r.student)!.push(r.event);
    }
    for (const [student, evs] of by) {
      const lines = evs.map((e) => {
        const ev = JSON.parse(e);
        return JSON.stringify(Object.fromEntries(ENVELOPE.map((k) => [k, ev[k]]))) + "\n";
      });
      entries[layout.eventsFile(student, c.course, o.device)] = enc.encode(lines.join(""));
      counts[`${c.course}/${student}`] = lines.length;
      events += lines.length;
      const prof = layout.profile(student);
      if (!entries[prof]) {
        const display = student === o.studentSlug && o.studentName ? o.studentName : student;
        entries[prof] = enc.encode(JSON.stringify({ name: display, slug: student, created_at: o.utc }));
      }
    }
  }
  const files = Object.keys(entries).filter((p) => p.endsWith(".jsonl")).length;
  entries["manifest.json"] = enc.encode(
    JSON.stringify({ kind: "study-progress", v: V, student: o.studentSlug, device: o.device, created_at: o.utc, courses: counts }, null, 2) + "\n",
  );
  return { name: progressZipName(o.studentSlug, o.device, o.utc), bytes: zipSync(entries), files, events, counts };
}

/** Events not sent yet: what the log holds now minus what the last export carried. */
export function unsentCount(now: number, sentCounts: Record<string, number>, course: string, student: string): number {
  return Math.max(0, now - (sentCounts[`${course}/${student}`] ?? 0));
}
