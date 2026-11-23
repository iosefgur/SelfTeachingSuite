/**
 * Markdown → HTML for question prompts, options, hints, answer keys and tutor notes —
 * the phone's stand-in for apps/studyapp/render.py (Python-Markdown with the "tables",
 * "fenced_code" and "sane_lists" extensions). Lesson chunks and summaries are stored as
 * HTML in the course package already, so they need no rendering here.
 *
 * What must match the desktop for the UI to work the same: fenced code blocks become
 * <pre><code class="language-xxx"> (line numbers, "Try it" and read-aloud skipping depend
 * on it), tables, lists and inline code. Small whitespace differences do not matter.
 */
import { Marked } from "marked";

const md = new Marked({
  gfm: true, // tables + fenced code (Python-Markdown extensions "tables", "fenced_code")
  breaks: false, // like Python-Markdown: a single newline is not a <br>
  async: false,
});

// Python-Markdown does not turn bare URLs into links (GFM "autolink" extension of marked).
md.use({ tokenizer: { url: () => undefined } });

export function mdToHtml(text: string | null | undefined): string {
  if (!text || !text.trim()) return "";
  return (md.parse(text) as string).replace(/\n+$/, "");
}
