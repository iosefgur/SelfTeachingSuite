/**
 * course.html?c=<course>#/s/<student> — the desktop course UI (static/app.js, unchanged)
 * with its API answered on the phone. This runs before app.js (classic script, same order),
 * so the hooks exist when app.js starts; requests wait until the course is open.
 */
import { ApiError } from "../app/localApi";
import { openCourse, studentName } from "../platform/library";
import { createTts } from "../platform/tts";

declare global {
  interface Window {
    STUDYAPP_TRANSPORT?: (path: string, init: { method?: string; body?: unknown }) => Promise<unknown>;
    STUDYAPP_TTS?: unknown;
    STUDYAPP_KEEP_AWAKE?: unknown;
    StudyKeepAwake?: { set(on: boolean): void };
  }
}

const currentStudent = (): string | null => {
  const m = /^#\/s\/([^/]+)/.exec(location.hash);
  return m ? decodeURIComponent(m[1]) : null;
};

export function startCourse(): void {
  const slug = new URLSearchParams(location.search).get("c") ?? "";
  const ready = (async () => {
    const rt = await openCourse(slug);
    const name = await studentName();
    if (name) await rt.request("/api/students", { method: "POST", body: JSON.stringify({ name }) });
    return rt;
  })();
  ready.catch(() => undefined);

  window.STUDYAPP_TRANSPORT = async (path, init) => {
    const rt = await ready;
    try {
      return await rt.request(path, init, currentStudent());
    } catch (e) {
      throw new Error(e instanceof ApiError ? String(e.detail) : (e as Error).message || String(e));
    }
  };
  window.STUDYAPP_TTS = createTts();
  // Screen stays on while a lecture plays: native FLAG_KEEP_SCREEN_ON (the WebView may lack navigator.wakeLock).
  const nativeAwake = window.StudyKeepAwake;
  if (nativeAwake) {
    window.STUDYAPP_KEEP_AWAKE = { acquire: () => nativeAwake.set(true), release: () => nativeAwake.set(false) };
    window.addEventListener("pagehide", () => nativeAwake.set(false));
  }

  // Back to the phone's start screen instead of the course's own student list.
  const brand = document.getElementById("brand") as HTMLAnchorElement | null;
  if (brand) brand.href = "index.html";
  const sw = document.querySelector<HTMLAnchorElement>('#nav [data-nav="switch"]');
  if (sw) {
    sw.href = "index.html";
    sw.textContent = "All courses";
  }
}
