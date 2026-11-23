import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Clock } from "../src/core/sessions";

export const goldenPath = (name: string) => fileURLToPath(new URL(`./golden/${name}`, import.meta.url));
export const golden = <T = any>(name: string): T => JSON.parse(readFileSync(goldenPath(name), "utf-8")) as T;

/** Settable clock (Python side: make_golden.Clock). */
export class TestClock implements Clock {
  constructor(public t = "2026-11-02T09:00:00") {}
  now() {
    return this.t;
  }
  today() {
    return this.t.slice(0, 10);
  }
}
