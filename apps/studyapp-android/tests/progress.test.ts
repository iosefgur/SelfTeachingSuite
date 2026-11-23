import { describe, expect, it } from "vitest";
import { compute, dueList, levelFor } from "../src/core/progress";
import { golden } from "./helpers";

const cases = golden<any[]>("progress.json");

describe("progress parity with tools/progress.py", () => {
  it("has golden cases", () => expect(cases.length).toBeGreaterThan(40));
  for (const c of cases) {
    it(c.name, () => {
      const p = compute({ subtopics: c.subtopics, answers: c.answers, lessonsCompleted: c.lessons_completed, today: c.today, updated: c.updated });
      expect(p).toEqual(c.expected);
      expect(Object.keys(p.subtopics)).toEqual(Object.keys(c.expected.subtopics));
      expect(dueList(p)).toEqual(c.due);
    });
  }
  it("levels at the thresholds", () => {
    expect(levelFor(0, 0)).toBe("not-started");
    expect(levelFor(0.4999, 3)).toBe("struggling");
    expect(levelFor(0.5, 3)).toBe("developing");
    expect(levelFor(0.7, 3)).toBe("proficient");
    expect(levelFor(0.85, 4)).toBe("proficient");
    expect(levelFor(0.85, 5)).toBe("mastered");
  });
  it("rejects pending (null) scores like Python would", () => {
    expect(() => compute({ subtopics: [], answers: [{ ts: "2026-11-01T00:00:00", subtopic: "X", score: null as any }], today: "2026-11-01" })).toThrow();
  });
});
