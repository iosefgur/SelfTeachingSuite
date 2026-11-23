/**
 * File picking on the phone. On the device: the native CourseFiles plugin
 * (android/…/CourseFilesPlugin.java, ACTION_OPEN_DOCUMENT) — the Google Drive app, Downloads
 * and other document providers appear in it, and for course files the app asks for lasting
 * read access (takePersistableUriPermission) so "Check for course updates" can re-read them.
 * Elsewhere (browser, tests): a plain <input type="file">.
 */
import { Capacitor, registerPlugin } from "@capacitor/core";
import type { PackageFile } from "../app/packages";

export interface PickedFile extends PackageFile {
  /** content:// uri (native picker only) */
  uri?: string;
  /** the app may read `uri` again later */
  persisted?: boolean;
}

interface NativeFile {
  uri: string;
  name: string;
  data: string;
  persisted?: boolean;
}

interface CourseFilesPlugin {
  pick(o: { multiple?: boolean; persist?: boolean }): Promise<{ files: NativeFile[] }>;
  read(o: { uri: string }): Promise<NativeFile>;
}

const CourseFiles = registerPlugin<CourseFilesPlugin>("CourseFiles");

export const hasNativePicker = (): boolean => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("CourseFiles");

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const toPicked = (f: NativeFile): PickedFile => ({ name: f.name, bytes: fromBase64(f.data), uri: f.uri, persisted: !!f.persisted });

function inputPick(): Promise<PickedFile[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.addEventListener("change", async () => {
      const out: PickedFile[] = [];
      for (const f of [...(input.files ?? [])]) out.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
      resolve(out);
    });
    input.addEventListener("cancel", () => resolve([]));
    input.click();
  });
}

/** Let the student pick files (Google Drive, Downloads, …). [] when cancelled. */
export async function pickFiles(persist: boolean): Promise<PickedFile[]> {
  if (!hasNativePicker()) return inputPick();
  return (await CourseFiles.pick({ multiple: true, persist })).files.map(toPicked);
}

/** Re-read a file picked earlier with lasting access. */
export async function readPicked(uri: string): Promise<PickedFile> {
  return toPicked(await CourseFiles.read({ uri }));
}
