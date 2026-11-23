import { describe, expect, it } from "vitest";
import { autoGrade, gradeResponse, keyLetter, normalize, tfValue } from "../src/core/grading";
import { pyRound, slugify } from "../src/core/py";
import { golden } from "./helpers";

const g = golden<any>("grading.json");

describe("grading parity with apps/studyapp/grading.py", () => {
  it("auto_grade + grade_answer composition for every case", () => {
    let n = 0;
    for (const c of g.cases) {
      const label = `${c.q.id} ${JSON.stringify(c.response)} hint=${c.hint_used}`;
      expect(autoGrade(c.q, c.response), label).toEqual(c.auto_grade);
      if (c.combined.error) expect(() => gradeResponse(c.q, c.response, c.hint_used), label).toThrow();
      else expect(gradeResponse(c.q, c.response, c.hint_used), label).toEqual(c.combined);
      n++;
    }
    expect(n).toBe(g.cases.length);
    expect(n).toBeGreaterThan(1000);
  });
  it("normalize", () => g.normalize.forEach(([s, v]: [string, string]) => expect(normalize(s), JSON.stringify(s)).toBe(v)));
  it("tf_value", () => g.tf_value.forEach(([s, v]: [string, string | null]) => expect(tfValue(s), JSON.stringify(s)).toBe(v)));
  it("key_letter", () => g.key_letter.forEach(([s, v]: [string, string | null]) => expect(keyLetter(s), JSON.stringify(s)).toBe(v)));
  it("slugify", () => g.slugify.forEach(([s, v]: [string, string]) => expect(slugify(s), JSON.stringify(s)).toBe(v)));
  it("round() ties to even on the exact binary value", () =>
    g.round.forEach(([x, n, v]: [number, number, number]) => expect(pyRound(x, n), `round(${x}, ${n})`).toBe(v)));
});
