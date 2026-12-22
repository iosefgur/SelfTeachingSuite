---
name: curriculum-design
description: Formats and pacing rules for turning a topic collection into a 7–30 day course — subtopics.json schema, teaching_plan.md, lesson L##-<slug>.md template, quiz/review/final exam templates with answer keys, question tagging, and remedial material. Load before writing anything in topics/<topic>_collection/plan/.
---

# Curriculum Design

## 1. `plan/subtopics.json`
```json
{
  "topic": "graph-theory",
  "period_days": 14,
  "level": "beginner",
  "daily_minutes": 45,
  "subtopics": [
    {"id": "ST01", "title": "Graphs, vertices, edges", "prerequisites": [],
     "weight": 3, "minutes": 40, "sources": ["S001", "S003"], "lessons": ["L01"]},
    {"id": "ST02", "title": "Degree and handshake lemma", "prerequisites": ["ST01"],
     "weight": 2, "minutes": 30, "sources": ["S001"], "lessons": ["L01", "L02"]}
  ]
}
```
`weight`: 3 = core, 2 = important, 1 = nice-to-have. `tools/progress.py`
reads this file, so keep it valid JSON.

## 2. Pacing by period length
| Period | New-material days | Review days | Exams |
|---|---|---|---|
| 7 days | 5 (days 1–5) | day 6 | lesson quizzes daily, final on day 7 |
| 8–14 days | ~70% | every 4th–5th day | quizzes, W1 review end of week 1, final last day |
| 15–30 days | ~65% | every 4th day + 1 buffer day/week | quizzes, weekly reviews (W1…W4), final last day |

- One lesson ≈ 1 day at `daily_minutes`; split subtopics bigger than that.
- Keep ~20% of each day for repetitions decided by the teacher at runtime.
- Respect prerequisites; front-load weight-3 subtopics.

## 3. `plan/teaching_plan.md`
```markdown
# <Topic> — <N>-day plan (<level>, <minutes>/day)
## Learning goals
## Schedule
| Day | Type (new/review/exam/buffer) | Lessons | Subtopics | Exam |
## Assessment policy
Quizzes per lesson, weekly reviews, final. Pass mark 70%. Mastery rules: see progress-tracking skill.
## Weak areas / flagged subtopics
```

## 4. Lesson template — `plan/lessons/L##-<slug>.md`
```markdown
---
id: L03
title: "<title>"
subtopics: [ST04, ST05]
minutes: 45
prerequisites: [L01, L02]
---
## Objectives
By the end you can … (3–5 measurable verbs: define, compute, compare, apply, explain)
## Theory
Short sections (≈ 5 min reading each), each ending with a ▶ Check question.
Every factual claim cites [S###].
## Worked examples
## Common misconceptions
## Summary (5 bullets)
## Check questions
### L03-Q1
- subtopic: ST04
- type: mcq | true-false | short | explain | exercise
- difficulty: 1 | 2 | 3
- question: …
- options: (mcq only) A) … B) … C) … D) …
- answer: …              # teacher-only
- accept: answer one | answer two   # short type only: exact answers the app may auto-grade
- hint: …                # optional; shown on request, caps score at 0.5
- grading: what earns 1 / 0.5 / 0
```
The Study App importer parses these `### <ID>` blocks with `- key: value`
lines, so keep exactly this shape (one key per line, mcq options on one
`options:` line as `A) … B) … C) … D) …`, `answer: B` for mcq).

### Code questions (programming topics)
Three optional fields turn a question into a code question with an editor and
a **Run** button that compiles and runs on the student's machine:
````markdown
### L05-Q3
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: cpp                 # cpp | c | python | rust
- question: Rewrite this C function so it cannot leak on the early return:
  ```c
  int load(const char *path) {
      char *buf = malloc(4096);
      if (!read_all(path, buf)) return -1;   /* leaks */
      free(buf);
      return 0;
  }
  ```
- starter:                      # optional: pre-fills the editor
  ```cpp
  #include <iostream>
  #include <memory>
  int main() {
      // your code
  }
  ```
- expected:                     # optional: stdout of a correct program (trailing spaces ignored)
  ```
  loaded
  ```
- solution:                     # reference solution: complete program; verified by validate --run-code,
  ```cpp                        # shown to the student only after answering
  #include <iostream>
  #include <memory>
  int main() {
      auto buf = std::make_unique<char[]>(4096);
      std::cout << "loaded\n";
  }
  ```
- answer: Use std::unique_ptr<char[]> (or std::vector<char>) so cleanup happens on every path …
- grading: 1 = RAII owner, no manual free, compiles; 0.5 = works but still manual cleanup; 0 = leaks or doesn't compile
````
- Code in any field goes in a fenced block (2-space indent under the list item
  is fine); indentation, blank lines and `#include` lines are preserved.
- `expected` must be **deterministic** output of a complete program
  (`main` included). Practice questions tell the student "output matches /
  differs"; exam questions never do before submission. The code is also
  compiled and run on submission and the result is shown to topic-teacher,
  who still grades with the rubric (style, idiom, correctness beyond output).
- Toolchain: C++20 / C17 (MSVC, GCC or Clang, whichever is installed),
  Python 3, Rust (edition 2024, `rustc` on one file: std only, no Cargo or
  crates — programs needing crates become Cargo labs outside the Run button;
  the program must have `fn main`). Programs must finish within 5 s (Python: 20 s, meant for a busy PC; aim for < 3 s); stdin is available but avoid
  requiring it unless the exercise is about input.
- Every code question with `expected` needs a `solution` whose output equals it.
  Before reporting done, run
  `python -m apps.studyapp validate --topic <slug> --files <your files> --run-code`
  from the project root and fix every PROBLEM (and compiler warnings in solutions).
- In lessons, write worked examples as **complete, compilable programs** in
  fenced blocks tagged `cpp`, `c`, `python` or `rust` wherever practical: the app
  adds a "Try it" button that lets the student edit and run them. Use
  fragments only when a full program would obscure the point.

**Workflow order:** lessons → exams → `validate` → lecture scripts (§8, optional,
written after the lessons they retell are final).

## 5. Exams — `plan/exams/`
- `Q-L##.md` — 5–8 questions on that lesson's subtopics.
- `W#-review.md` — 12–20 questions over everything taught so far, number of
  questions per subtopic proportional to weight.
- `final.md` — 20–40 questions, every subtopic ≥ 2 questions, mixed difficulty
  (≈ 30% d1, 50% d2, 20% d3).

Structure: `## Questions` (same per-question fields, without `answer`/`grading`)
then `## Answer Key` (ID → answer + grading notes). Question IDs: `Q-L03-1`,
`W1-Q4`, `F-Q12`, `R-ST05-3`.

## 6. Question design rules
- Mix types: ≤ 40% multiple choice; include "explain why" and applied exercises.
- Programming topics: at least one code `exercise` per lesson, and code
  exercises in every review exam and the final.
- Distractors come from real misconceptions listed in sources.
- Each subtopic needs ≥ 8 distinct questions across all files so repeated
  practice doesn't recycle the same item within 3 sessions.

## 7. Remedial material
For `struggling`/`developing` subtopics: `L##R-<slug>.md` (new analogy,
smaller steps, more worked examples, difficulty-1 checks first) plus
`exams/R-ST##.md` with ≥ 6 new questions ordered easy → hard.

## 8. Lecture scripts — `plan/lectures/L##-lecture.md`
Optional audio retelling of a lesson for re-study without questions (one file
per lesson, same ID; a lesson without one is fine). Written **after** the
lesson is final.
```markdown
---
id: L01            # the lesson ID it belongs to
title: "<lesson title>"
minutes: 25        # ~140 spoken words per minute; aim 15–30
sources: [S001, S010]
---
## <part heading>
Spoken prose paragraphs …
## Recap
3–5 spoken sentences.
```
- **Spoken prose only:** no tables, no code blocks, no bullet lists longer
  than 4 items, no "see above/below" (the listener cannot look).
- **Code in words:** say what it does and why; name at most a short
  identifier or command inline in backticks.
- **Citations** `[S###]` at sentence ends, as in lessons (shown as links on
  screen, silent when spoken). Our own words; copyright rules unchanged
  (quotes ≤ 2 sentences, never a book's problems or solutions).
- **Content:** retell the lesson for listening, with examples; may weave in
  material from the lesson's cited source summaries
  (`sources/S###-*.md`) that the lesson only links to. Never introduce
  unsourced or untested claims.
- Ends with `## Recap`. Language = the course language. `minutes` ≈ word
  count ÷ 140; `sources` lists every ID cited in the script.
