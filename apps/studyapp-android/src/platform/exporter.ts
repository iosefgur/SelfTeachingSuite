/**
 * "Send my progress": the device's event log as one zip (src/app/progressExport.ts), handed to
 * the Android share sheet — the student picks "Save to Drive" (the Google Drive app) and the
 * class folder's `inbox` — or saved on the phone (Documents/StudyApp/) to send another way.
 * The teacher's `sync-drive` imports it from inbox/. No Google sign-in or API is involved.
 */
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { exportProgressZip, recordSent, toBase64 } from "./library";

const NOTHING = "Nothing to send yet — answer a few questions first.";

export async function shareProgress(): Promise<string> {
  const z = await exportProgressZip();
  if (!z.files) return NOTHING;
  const w = await Filesystem.writeFile({ path: `export/${z.name}`, data: toBase64(z.bytes), directory: Directory.Cache, recursive: true });
  await Share.share({
    title: z.name,
    text: "My study progress — save it in the class folder's inbox",
    files: [w.uri],
    dialogTitle: "Choose “Save to Drive”, then the class folder → inbox",
  });
  await recordSent(z);
  return `Sent ${z.name} (${z.events} updates). If you chose “Save to Drive”, check that it went into the class folder's inbox.`;
}

export async function saveProgressToDocuments(): Promise<string> {
  const z = await exportProgressZip();
  if (!z.files) return NOTHING;
  await Filesystem.writeFile({ path: `StudyApp/${z.name}`, data: toBase64(z.bytes), directory: Directory.Documents, recursive: true });
  await recordSent(z);
  return `Saved Documents/StudyApp/${z.name} (${z.events} updates). Upload it to the class folder's inbox, or send it to your teacher.`;
}
