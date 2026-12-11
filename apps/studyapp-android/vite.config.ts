/**
 * Builds the phone bundle www/assets/studyapp.js (one IIFE, loaded as a classic script so it
 * runs before the desktop static/app.js on course.html). scripts/build-web.mjs then adds the
 * pages, the desktop static files and (with --bundle) course packages to www/.
 */
import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf-8"));

export default defineConfig({
  // the round-trip tests start the desktop Python app; the default 5 s is too short on a busy PC
  test: { testTimeout: 30000 },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: {
    outDir: "www",
    emptyOutDir: true,
    target: "es2022",
    sourcemap: false,
    lib: {
      entry: "src/main.ts",
      name: "StudyApp",
      formats: ["iife"],
      fileName: () => "assets/studyapp.js",
    },
  },
});
