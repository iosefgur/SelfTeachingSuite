/**
 * Phone app layer without the device: course package import/verification, the SyncDriver
 * over MemoryDriveStore, and GoogleDriveStore's REST calls against a fake fetch.
 */
import { zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { DeviceLog, layout, readJsonl } from "../src/core/events";
import { MemoryDriveStore, utf8 } from "../src/core/store";
import { type Manifest, MemoryInstaller, MemorySyncCache, sha256Hex } from "../src/core/sync";
import { GoogleDriveStore } from "../src/app/googleDriveStore";
import { findPackages, PackageError, verifyPackage } from "../src/app/packages";
import { SyncDriver } from "../src/app/syncDriver";

const fakeDb = (extra = "") => utf8.encode("SQLite format 3\0" + "x".repeat(100) + extra);

async function pkg(slug = "cpp", version = 1, db = fakeDb()) {
  const manifest: Manifest = { slug, title: slug.toUpperCase(), version, plan_hash: "h", published_at: "2026-11-23T10:00:00Z", sha256: await sha256Hex(db), schema_version: 4 };
  return { manifest, db };
}

describe("course packages", () => {
  it("pairs loose manifest.json + study.db", async () => {
    const p = await pkg();
    const r = findPackages([
      { name: "manifest.json", bytes: utf8.encode(JSON.stringify(p.manifest)) },
      { name: "study.db", bytes: p.db },
    ]);
    expect(r.problems).toEqual([]);
    expect(r.packages).toHaveLength(1);
    await verifyPackage(r.packages[0]);
  });

  it("reads a zip of a course folder and of a whole courses/ folder", async () => {
    const a = await pkg("cpp");
    const b = await pkg("bava-kamma", 3, fakeDb("b"));
    const zip = zipSync({
      "courses/index.json": utf8.encode("[]"),
      "courses/cpp/manifest.json": utf8.encode(JSON.stringify(a.manifest)),
      "courses/cpp/study.db": a.db,
      "courses/bava-kamma/manifest.json": utf8.encode(JSON.stringify(b.manifest)),
      "courses/bava-kamma/study.db": b.db,
    });
    const r = findPackages([{ name: "StudySuite.zip", bytes: zip }]);
    expect(r.problems).toEqual([]);
    expect(r.packages.map((p) => p.manifest.slug).sort()).toEqual(["bava-kamma", "cpp"]);
    for (const p of r.packages) await verifyPackage(p);
  });

  it("refuses a package whose db does not match, is too new or is not SQLite", async () => {
    const p = await pkg();
    await expect(verifyPackage({ ...p, db: fakeDb("tampered") })).rejects.toThrow(/sha256/);
    await expect(verifyPackage({ ...p, manifest: { ...p.manifest, schema_version: 99 } })).rejects.toThrow(/newer Study App/);
    const notDb = utf8.encode("hello");
    await expect(verifyPackage({ manifest: { ...p.manifest, sha256: await sha256Hex(notDb) }, db: notDb })).rejects.toThrow(PackageError);
    await expect(verifyPackage({ ...p, manifest: { ...p.manifest, slug: "../x" } })).rejects.toThrow(/slug/);
    expect(findPackages([{ name: "study.db", bytes: p.db }]).problems[0]).toMatch(/No course found/);
  });
});

describe("SyncDriver", () => {
  it("installs new course versions and syncs every student log on the device", async () => {
    const drive = new MemoryDriveStore();
    const p = await pkg("cpp", 2);
    await drive.write(layout.index(), utf8.encode(JSON.stringify([{ slug: "cpp", title: "C++", version: 2 }])));
    await drive.write(layout.manifest("cpp"), utf8.encode(JSON.stringify(p.manifest)));
    await drive.write(layout.package("cpp"), p.db);
    const installer = new MemoryInstaller();
    const log = new DeviceLog("dev-1", "ann", "cpp");
    log.startSession(1, 1);
    log.append("hint", { question_id: "Q1" });
    const driver = new SyncDriver({
      drive,
      cache: new MemorySyncCache(),
      installer,
      targets: async () => [{ course: "cpp", student: "ann", name: "Ann", log }],
    });
    const rep = await driver.syncNow();
    expect(rep.errors).toEqual([]);
    expect(rep.courses).toEqual([{ slug: "cpp", status: "installed", version: 2 }]);
    expect(rep.logs[0]).toMatchObject({ uploaded: true, events: 2 });
    expect(JSON.parse(utf8.decode((await drive.read(layout.profile("ann")))!))).toMatchObject({ name: "Ann", slug: "ann" });
    expect(readJsonl((await drive.read(layout.eventsFile("ann", "cpp", "dev-1")))!).events).toHaveLength(2);
    const again = await driver.syncNow();
    expect(again.courses[0].status).toBe("up-to-date");
    expect(again.logs[0].uploaded).toBe(false);
  });
});

describe("GoogleDriveStore (not wired to sign-in yet)", () => {
  it("resolves paths folder by folder and uploads new files with multipart", async () => {
    const calls: { url: string; method: string }[] = [];
    const folders: Record<string, { id: string; name: string; mimeType: string }[]> = {
      root: [{ id: "f-students", name: "students", mimeType: "application/vnd.google-apps.folder" }],
      "f-students": [],
    };
    let created = 0;
    const fakeFetch = (async (url: string, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      calls.push({ url, method });
      expect(new Headers(init.headers).get("Authorization")).toBe("Bearer tok");
      const u = new URL(url);
      if (method === "GET" && u.pathname === "/drive/v3/files") {
        const q = u.searchParams.get("q")!;
        const parent = /'([^']+)' in parents/.exec(q)![1];
        const name = /name = '([^']+)'/.exec(q)?.[1];
        const files = (folders[parent] ?? []).filter((f) => name === undefined || f.name === name);
        return new Response(JSON.stringify({ files }), { status: 200 });
      }
      if (method === "POST" && u.pathname === "/drive/v3/files") {
        const body = JSON.parse(init.body as string);
        const id = `f-${body.name}-${++created}`;
        (folders[body.parents[0]] ??= []).push({ id, name: body.name, mimeType: body.mimeType });
        folders[id] = [];
        return new Response(JSON.stringify({ id }), { status: 200 });
      }
      if (method === "POST" && u.pathname === "/upload/drive/v3/files") return new Response(JSON.stringify({ id: "file-1" }), { status: 200 });
      return new Response("{}", { status: 404 });
    }) as typeof fetch;
    const store = new GoogleDriveStore({ token: async () => "tok", rootFolderId: "root", fetch: fakeFetch });
    expect(await store.stat("students/ann/cpp/events-d.jsonl")).toBeNull();
    await store.write("students/ann/cpp/events-d.jsonl", utf8.encode("{}\n"));
    // two folders created (ann, cpp), then one multipart upload
    expect(calls.filter((c) => c.method === "POST").map((c) => new URL(c.url).pathname)).toEqual([
      "/drive/v3/files",
      "/drive/v3/files",
      "/upload/drive/v3/files",
    ]);
  });
});
