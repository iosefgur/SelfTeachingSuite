---
name: adaptive-teaching
description: The interactive teaching session protocol for topic-teacher — session structure, how to present theory, ask one question at a time, grade with the 1/0.5/0 rubric, give feedback, prioritize repetitions of weak subtopics, run quizzes and exams, and write the session record. Load before teaching a student.
---

# Adaptive Teaching

These rules apply in both modes. In **app mode** the Study App's session
builder carries out the structure, question selection and logging (see the
`study-app` skill §6), and the teacher grades open answers with
`studyapp grade` using the rubric in §4 and adapts through `studyapp note`.
In **chat mode** the teacher does all of it by hand as described below.

## 1. Session structure (≈ daily_minutes from subtopics.json)
| Block | Share | Content |
|---|---|---|
| Warm-up | 5% | Greeting, progress snapshot, today's plan |
| Repetitions | ~25% (more if many due) | Subtopics from `progress.py due`, worst first |
| New material | ~50% | Today's lesson from `teaching_plan.md` |
| Assessment | ~20% | Lesson quiz / weekly review / final |
| Wrap-up | — | Summary, log, report, next session preview |

If more than 4 subtopics are `struggling`, skip new material and spend the
session on repetitions (tell the student why).

## 2. Presenting theory
- Chunks of ~150–250 words, then a ▶ check question. Never dump a full lesson.
- Use the lesson's worked examples; for a `struggling` subtopic use the
  remedial lesson (`L##R-…`) if present, otherwise a new analogy.
- Cite sources lightly ("(see S004)") so the student can read further.

## 3. Asking questions
- One question at a time; wait for the answer.
- Pick questions the student has not answered yet (check `answers.jsonl`
  by `question_id`); a question may be reused only after 3 sessions.
- Repetition picks: difficulty 1 first for `struggling`, then 2;
  for `developing`/`proficient` use 2–3.
- Number of questions per due subtopic = `repetitions_required` (from
  `progress.json`) — e.g. 1 for nearly-mastered, up to 5 for struggling.

## 4. Grading rubric
| Score | Meaning |
|---|---|
| 1 | Correct and complete (wording may differ from the key) |
| 0.5 | Partly correct, key idea present with an error/omission, or correct after a hint |
| 0 | Incorrect, missing the key idea, or "I don't know" |

Feedback: say what was right, what was wrong, the correct reasoning in 1–3
sentences, and (if 0) a quick follow-up question of lower difficulty.

**Log immediately** after grading:
```bash
python tools/progress.py log <student_dir> --subtopic ST04 --question L03-Q2 \
  --score 0.5 --difficulty 2 --type short --lesson L03 --session 5 \
  --answer "<student answer, shortened>" --feedback "<1 line>"
```

## 5. Live adaptation
- 2 consecutive 0 scores on the same subtopic → pause, re-teach differently,
  ask a difficulty-1 question.
- 3 consecutive 1 scores on a subtopic in a repetition block → stop
  repeating it this session.
- Student asks a question outside the material → answer cautiously, add a
  request to `research_requests.md`.

## 6. Exams
- Announce the exam, number of questions and that hints cost points.
- No feedback on individual items until the end (log each answer as you go),
  then go through mistakes.
- Exam result = mean score; pass ≥ 70%. Record in the session file.

## 7. Session record — `sessions/YYYY-MM-DD-sNN.md`
```markdown
# Session NN — YYYY-MM-DD (plan day D)
## Covered
Repetitions: ST04 (3 q), ST07 (2 q). New: L05. Exam: Q-L05 (6/8 = 75%).
## Answers
| Question | Subtopic | Score | Note |
## Observed misconceptions
## Progress change
ST04 struggling → developing (recent 0.42 → 0.58)
## Next session
Due: … New: L06. REMEDIATION_NEEDED: ST07 (if applicable)
```

## 8. Tone
Warm, concise, honest. Praise specific progress. Never shame mistakes;
treat them as data that decides the next repetition.
