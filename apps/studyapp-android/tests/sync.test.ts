import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DeviceLog, layout, makeEvent, TEACHER_DEVICE, toJsonl } from "../src/core/events";
import { LocalFolderStore } from "../src/core/localFolderStore";
import { type DriveStore, MemoryDriveStore, readText, utf8, writeText } from "../src/core/store";
import { ensureProfile, listCourses, MemoryInstaller, MemorySyncCache, sha256Hex, syncEvents, updateCourse } from "../src/core/sync";
import { goldenPath } from "./helpers";

const C = "demo";
const S = "ann-lee";

function sharedClock() {
  let t = Date.parse("2026-11-20T08:00:00Z");
  return () => {
    t += 1000;
    return new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");
  };
}
const ans = (qid: string, score: number | null) => ({ subtopic: "ST01", question_id: qid, type: "mcq", difficulty: 1, score, answer: "A" });

function twoDeviceSuite(name: string, makeDrive: () => DriveStore) {
  describe(`sync with two simulated devices (${name})`, () => {
    it("no lost events, idempotent, teacher grades and notes arrive", async () => {
      const drive = makeDrive();
      const now = sharedClock();
      const a = new DeviceLog("phone-a", S, C, now);
      const b = new DeviceLog("tablet-b", S, C, now);
      const ca = new MemorySyncCache();
      const cb = new MemorySyncCache();
      expect(await ensureProfile(drive, S, "Ann Lee", now)).toBe(true);
      expect(await ensureProfile(drive, S, "Ann Lee", now)).toBe(false);

      // both devices study offline at the same time
      a.startSession(1, 1);
      b.startSession(1, 1);
      for (let i = 0; i < 5; i++) {
        a.append("answer", ans(`A-${i}`, i % 2));
        b.append("answer", ans(`B-${i}`, null));
      }
      // they come online in turn; a syncs before b uploaded anything
      let ra = await syncEvents(drive, a, ca);
      expect(ra.uploaded).toBe(true);
      expect(ra.log.events.length).toBe(6);
      let rb = await syncEvents(drive, b, cb);
      expect(rb.log.events.length).toBe(12);
      ra = await syncEvents(drive, a, ca);
      expect(ra.uploaded).toBe(false);                       // nothing new locally
      expect(ra.downloaded).toEqual([layout.eventsFile(S, C, "tablet-b")]);
      expect(ra.log.events.map((e) => e.id)).toEqual(rb.log.events.map((e) => e.id));

      // idempotent: syncing again changes nothing and transfers nothing
      const again = await syncEvents(drive, a, ca);
      expect(again.uploaded).toBe(false);
      expect(again.downloaded).toEqual([]);
      expect(again.log.events).toEqual(ra.log.events);

      // more answers on both devices, interleaved syncs
      a.append("answer", ans("A-5", 1));
      rb = await syncEvents(drive, b, cb);
      b.append("answer", ans("B-5", 0));
      a.append("lesson_done", { lesson: "L01" });
      await syncEvents(drive, a, ca);
      rb = await syncEvents(drive, b, cb);
      ra = await syncEvents(drive, a, ca);
      const all = new Set([...a.events, ...b.events].map((e) => e.id));
      expect(new Set(ra.log.events.map((e) => e.id))).toEqual(all);
      expect(new Set(rb.log.events.map((e) => e.id))).toEqual(all);

      // the teacher grades one pending answer of device b and writes a note
      const pending = b.events.find((e) => e.type === "answer" && e.data.score === null)!;
      const grade = makeEvent("grade", { course: C, student: S, device: TEACHER_DEVICE, seq: 1, ts: now(), session: pending.session, data: { answer_event_id: pending.id, score: 0.5, feedback: "ok" } });
      const note = makeEvent("note", { course: C, student: S, device: TEACHER_DEVICE, seq: 2, ts: now(), data: { note_id: 1, subtopic: "ST01", body_md: "Look again." } });
      await writeText(drive, layout.grades(C), toJsonl([grade]));
      await writeText(drive, layout.notes(C), toJsonl([note]));
      ra = await syncEvents(drive, a, ca);
      expect(ra.log.events.find((e) => e.id === pending.id)!.data.score).toBe(0.5);
      expect(ra.notes.map((n) => n.data.body_md)).toEqual(["Look again."]);
      // b's own local log is never modified by grades (only the merged view is)
      expect(b.events.find((e) => e.id === pending.id)!.data.score).toBeNull();

      // each device file holds exactly that device's events (one writer per file)
      const fa = await readText(drive, layout.eventsFile(S, C, "phone-a"));
      expect(fa).toBe(a.toJsonl());
      const fb = await readText(drive, layout.eventsFile(S, C, "tablet-b"));
      expect(fb).toBe(b.toJsonl());
    });
  });
}

twoDeviceSuite("MemoryDriveStore", () => new MemoryDriveStore());
twoDeviceSuite("LocalFolderStore", () => new LocalFolderStore(mkdtempSync(join(tmpdir(), "studysuite-"))));

describe("LocalFolderStore over the folder written by the Python simulator", () => {
  it("lists and reads it", async () => {
    const drive = new LocalFolderStore(goldenPath("drive_sim"));
    const files = (await drive.list("students/")).map((f) => f.path);
    expect(files).toContain("students/ann-lee/demo/events-phone-a.jsonl");
    expect(files).toContain("students/ann-lee/profile.json");
    expect(await drive.read("nope/missing.txt")).toBeNull();
    await expect(drive.read("../escape")).rejects.toThrow();
  });
});

describe("course packages", () => {
  it("installs on version change, verifies sha256, skips when up to date", async () => {
    const drive = new MemoryDriveStore();
    const inst = new MemoryInstaller();
    expect((await updateCourse(drive, C, inst)).status).toBe("missing");
    const db1 = utf8.encode("SQLite format 3\u0000 v1");
    const man = { slug: C, title: "Demo", version: 1, plan_hash: "h", published_at: "2026-11-20T08:00:00Z", sha256: await sha256Hex(db1), schema_version: 3 };
    await drive.write(layout.package(C), db1);
    await writeText(drive, layout.manifest(C), JSON.stringify(man));
    await writeText(drive, layout.index(), JSON.stringify([{ slug: C, title: "Demo", version: 1 }]));
    expect(await listCourses(drive)).toEqual([{ slug: C, title: "Demo", version: 1 }]);
    expect((await updateCourse(drive, C, inst)).status).toBe("installed");
    expect(inst.courses.get(C)!.db).toEqual(db1);
    expect((await updateCourse(drive, C, inst)).status).toBe("up-to-date");

    // v2 manifest arrives before the package finished uploading → mismatch, old package kept
    const db2 = utf8.encode("SQLite format 3\u0000 v2");
    await writeText(drive, layout.manifest(C), JSON.stringify({ ...man, version: 2, sha256: await sha256Hex(db2) }));
    expect((await updateCourse(drive, C, inst)).status).toBe("sha256-mismatch");
    expect(inst.courses.get(C)!.manifest.version).toBe(1);
    await drive.write(layout.package(C), db2);
    expect((await updateCourse(drive, C, inst, 3)).status).toBe("installed");
    expect(inst.courses.get(C)!.manifest.version).toBe(2);
    await writeText(drive, layout.manifest(C), JSON.stringify({ ...man, version: 3, schema_version: 9 }));
    expect((await updateCourse(drive, C, inst, 3)).status).toBe("unsupported-schema");
  });

  it("sha256 matches Python hashlib", async () => {
    expect(await sha256Hex(utf8.encode("abc"))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
