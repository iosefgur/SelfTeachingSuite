/**
 * Restudy / lecture text parity with apps/studyapp/lectures.py (golden/restudy.json, made by
 * tests/make_golden.py from the real functions): restudy_md, spoken_text and the fallback
 * lecture (lesson_prose_parts). `html` is compared by visible text (marked vs Python-Markdown).
 */
import { describe, expect, it } from "vitest";
import { lessonProseParts, restudyHtml, restudyMd, spokenText, splitlines } from "../src/app/lectures";
import { golden } from "./helpers";

const G = golden<{
  spoken: { md: string; out: string }[];
  lessons: { md: string; restudy_md: string; restudy_html: string; parts: { heading: string; paragraphs: { html: string; text: string }[] }[] }[];
}>("restudy.json");

const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, "&");
// lists: Python-Markdown needs a blank line before a list, marked does not (only the "- " / "1." markers differ)
const vis = (html: string) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").replace(/(^|\s)(-|\d+\.)\s/g, "$1").trim();

describe("restudy text parity with lectures.py", () => {
  it("has real cases", () => {
    expect(G.spoken.length).toBeGreaterThan(10);
    expect(G.lessons.length).toBeGreaterThan(7);
  });

  G.spoken.forEach((c, i) =>
    it(`spoken_text case ${i}`, () => {
      expect(spokenText(c.md)).toBe(c.out);
    }),
  );

  G.lessons.forEach((c, i) => {
    it(`restudy_md lesson ${i}`, () => {
      expect(restudyMd(c.md)).toBe(c.restudy_md);
      if (!c.md.startsWith("```\nunterminated")) expect(vis(restudyHtml(c.md))).toBe(vis(c.restudy_html)); // renderers differ on a never-closed fence
    });
    it(`lesson_prose_parts lesson ${i}`, () => {
      const got = lessonProseParts(c.md);
      expect(got.map((p) => ({ heading: p.heading, texts: p.paragraphs.map((q) => q.text) }))).toEqual(
        c.parts.map((p) => ({ heading: p.heading, texts: p.paragraphs.map((q) => q.text) })),
      );
      expect(got.map((p) => p.paragraphs.map((q) => vis(q.html)))).toEqual(c.parts.map((p) => p.paragraphs.map((q) => vis(q.html))));
    });
  });

  it("splitlines like Python", () => {
    expect(splitlines("a\r\nb\rc d\n")).toEqual(["a", "b", "c", "d"]);
    expect(splitlines("")).toEqual([]);
    expect(splitlines("x\n\ny")).toEqual(["x", "", "y"]);
  });
});
