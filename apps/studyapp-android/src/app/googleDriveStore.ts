/**
 * GoogleDriveStore — DriveStore over the Google Drive REST API v3 (android-app skill §3).
 *
 * NOT WIRED YET: the OAuth scope (`drive` vs `drive.file`, skill §6) and the Google Cloud
 * project are still to be decided by the user, so there is no sign-in and nothing creates
 * this class at runtime. It takes an access-token provider and the id of the shared
 * StudySuite folder; paths ("students/ann/cpp/events-<device>.jsonl") are resolved folder by
 * folder under that root. Drive allows duplicate names: the oldest match wins, consistently.
 *
 * Endpoints used: files.list (q = '<parent>' in parents and name = '…'), files.get?alt=media,
 * files.create (multipart upload) and files.update (uploadType=media). `modified` is the
 * file's `modifiedTime` + `md5Checksum`, so a re-upload of identical bytes still counts as
 * the same version for SyncCache.
 */
import type { DriveStore, FileInfo } from "../core/store";

const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";
const FOLDER = "application/vnd.google-apps.folder";
const FIELDS = "id,name,mimeType,size,modifiedTime,md5Checksum";

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  md5Checksum?: string;
}

export interface GoogleDriveOptions {
  /** OAuth access token (refreshed by the caller's sign-in layer) */
  token: () => Promise<string>;
  /** id of the teacher's shared StudySuite folder */
  rootFolderId: string;
  fetch?: typeof fetch;
}

export class DriveHttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const q = (s: string) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

export class GoogleDriveStore implements DriveStore {
  private readonly ids = new Map<string, string>(); // folder path ("" = root) → id
  private readonly f: typeof fetch;

  constructor(private readonly o: GoogleDriveOptions) {
    this.f = o.fetch ?? fetch.bind(globalThis);
    this.ids.set("", o.rootFolderId);
  }

  private async call(url: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${await this.o.token()}`);
    const r = await this.f(url, { ...init, headers });
    if (!r.ok) throw new DriveHttpError(r.status, `Google Drive ${init.method ?? "GET"} failed (${r.status})`);
    return r;
  }

  private async children(parentId: string, name?: string): Promise<DriveFile[]> {
    const out: DriveFile[] = [];
    let page: string | undefined;
    do {
      const query = `'${q(parentId)}' in parents and trashed = false` + (name !== undefined ? ` and name = '${q(name)}'` : "");
      const params = new URLSearchParams({ q: query, fields: `nextPageToken,files(${FIELDS})`, pageSize: "1000", orderBy: "createdTime", supportsAllDrives: "true", includeItemsFromAllDrives: "true" });
      if (page) params.set("pageToken", page);
      const j = (await (await this.call(`${API}/files?${params}`)).json()) as { files: DriveFile[]; nextPageToken?: string };
      out.push(...j.files);
      page = j.nextPageToken;
    } while (page);
    return out;
  }

  /** id of the folder at `dir` ("a/b"), creating missing folders when `create` */
  private async folderId(dir: string, create: boolean): Promise<string | null> {
    if (this.ids.has(dir)) return this.ids.get(dir)!;
    const parentDir = dir.includes("/") ? dir.slice(0, dir.lastIndexOf("/")) : "";
    const name = dir.slice(dir.lastIndexOf("/") + 1);
    const parent = await this.folderId(parentDir, create);
    if (!parent) return null;
    let id = (await this.children(parent, name)).find((f) => f.mimeType === FOLDER)?.id ?? null;
    if (!id && create) {
      const r = await this.call(`${API}/files?supportsAllDrives=true&fields=id`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, mimeType: FOLDER, parents: [parent] }),
      });
      id = ((await r.json()) as { id: string }).id;
    }
    if (id) this.ids.set(dir, id);
    return id;
  }

  private async file(path: string): Promise<DriveFile | null> {
    const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
    const parent = await this.folderId(dir, false);
    if (!parent) return null;
    return (await this.children(parent, path.slice(path.lastIndexOf("/") + 1))).find((f) => f.mimeType !== FOLDER) ?? null;
  }

  private info(path: string, f: DriveFile): FileInfo {
    return { path, size: Number(f.size ?? 0), modified: `${f.modifiedTime ?? ""}#${f.md5Checksum ?? ""}` };
  }

  async stat(path: string): Promise<FileInfo | null> {
    const f = await this.file(path);
    return f ? this.info(path, f) : null;
  }

  async read(path: string): Promise<Uint8Array | null> {
    const f = await this.file(path);
    if (!f) return null;
    const r = await this.call(`${API}/files/${encodeURIComponent(f.id)}?alt=media&supportsAllDrives=true`);
    return new Uint8Array(await r.arrayBuffer());
  }

  async write(path: string, data: Uint8Array): Promise<void> {
    const existing = await this.file(path);
    if (existing) {
      await this.call(`${UPLOAD}/files/${encodeURIComponent(existing.id)}?uploadType=media&supportsAllDrives=true`, {
        method: "PATCH",
        headers: { "Content-Type": "application/octet-stream" },
        body: data as unknown as BodyInit,
      });
      return;
    }
    const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
    const parent = (await this.folderId(dir, true))!;
    const boundary = "studyapp" + Math.random().toString(36).slice(2);
    const meta = JSON.stringify({ name: path.slice(path.lastIndexOf("/") + 1), parents: [parent] });
    const enc = new TextEncoder();
    const head = enc.encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n`);
    const tail = enc.encode(`\r\n--${boundary}--`);
    const body = new Uint8Array(head.length + data.length + tail.length);
    body.set(head, 0);
    body.set(data, head.length);
    body.set(tail, head.length + data.length);
    await this.call(`${UPLOAD}/files?uploadType=multipart&supportsAllDrives=true&fields=id`, {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body: body as unknown as BodyInit,
    });
  }

  async list(prefix: string): Promise<FileInfo[]> {
    // prefix is a folder path ending in "/" (layout.eventsDir) or "" for everything
    const dir = prefix.replace(/\/+$/, "");
    const id = await this.folderId(dir, false);
    if (!id) return [];
    const out: FileInfo[] = [];
    const walk = async (folder: string, fid: string) => {
      for (const f of await this.children(fid)) {
        const p = folder ? `${folder}/${f.name}` : f.name;
        if (f.mimeType === FOLDER) {
          this.ids.set(p, f.id);
          await walk(p, f.id);
        } else if (p.startsWith(prefix)) out.push(this.info(p, f));
      }
    };
    await walk(dir, id);
    return out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  }
}
