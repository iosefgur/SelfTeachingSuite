/**
 * DriveStore over a plain local folder (Node only): used by tests, and on the desktop
 * the same layout is what "Google Drive for desktop" mirrors.
 * Writes go to a temp file first and are renamed into place (atomic on one volume).
 */
import { promises as fs } from "node:fs";
import * as path from "node:path";
import type { DriveStore, FileInfo } from "./store";

export class LocalFolderStore implements DriveStore {
  constructor(private readonly root: string) {}

  private abs(p: string): string {
    const rel = p.replace(/\\/g, "/").replace(/^\/+/, "");
    if (rel.split("/").includes("..")) throw new Error(`path escapes the folder: ${p}`);
    return path.join(this.root, ...rel.split("/"));
  }

  async list(prefix: string): Promise<FileInfo[]> {
    const out: FileInfo[] = [];
    const walk = async (dir: string, rel: string): Promise<void> => {
      let entries;
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const e of entries) {
        const r = rel ? `${rel}/${e.name}` : e.name;
        if (e.isDirectory()) await walk(path.join(dir, e.name), r);
        else if (e.isFile() && r.startsWith(prefix) && !e.name.endsWith(".tmp")) {
          const st = await fs.stat(path.join(dir, e.name));
          out.push({ path: r, size: st.size, modified: st.mtime.toISOString() + `#${st.size}` });
        }
      }
    };
    await walk(this.root, "");
    return out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  }

  async read(p: string): Promise<Uint8Array | null> {
    try {
      return new Uint8Array(await fs.readFile(this.abs(p)));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  }

  async write(p: string, data: Uint8Array): Promise<void> {
    const target = this.abs(p);
    await fs.mkdir(path.dirname(target), { recursive: true });
    const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, data);
    await fs.rename(tmp, target);
  }

  async stat(p: string): Promise<FileInfo | null> {
    try {
      const st = await fs.stat(this.abs(p));
      return { path: p, size: st.size, modified: st.mtime.toISOString() + `#${st.size}` };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  }
}
