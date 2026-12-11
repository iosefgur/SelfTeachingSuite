---
id: S021
title: "git-cherry-pick and git-bisect manuals + Pro Git: Debugging with Git"
authors: "Git project; Scott Chacon, Ben Straub"
type: docs
location: "https://git-scm.com/docs/git-cherry-pick ; https://git-scm.com/docs/git-bisect ; https://git-scm.com/book/en/v2/Git-Tools-Debugging-with-Git"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["Cherry-pick, bisect, worktree, tags", "History inspection and revision syntax"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. The Pro Git debugging page covered blame and bisect only (not grep or log -S).

## Key concepts
- **cherry-pick** — re-applies the change of given commits as new commits on HEAD (clean tree needed). `-x` appends "(cherry picked from commit ...)" (use for public backports, skip on private branches); `-n` no commit (and author becomes you on later commit); `-e` edit; `-m <n>` required for merge commits; `--ff`; ranges `A..B`; `--allow-empty`, `--empty=drop|keep|stop`; `--continue/--skip/--abort/--quit`; conflicts leave `CHERRY_PICK_HEAD`. The new commit has a different hash, so Git will not know it is "the same change" in a later merge (use `log --cherry` to spot equivalents).
- **bisect** — binary search for the first bad commit: `bisect start [bad] [good]`, mark `good`/`bad`, finish with `bisect reset`. `old`/`new` custom terms for non-regressions. `skip` for untestable commits. `log`/`replay` to save a session. `--first-parent` blames a merge instead of commits inside it. Pathspec narrowing: `bisect start -- src/dir`.
- **`bisect run <cmd>`** — exit code 0 = good; 1-127 except 125 = bad; 125 = skip; anything else (128+, negative) aborts the bisect. Keep the test script outside the repo. Build-then-test pattern: `make || exit 125; ./check.sh`. Hot-fix variant: merge a fix temporarily and reset afterward.
- **blame** (Pro Git) — `-L`, `^` prefix marks root-commit lines, `-C` finds copied/moved code (S007).

## Definitions
| Term | Definition |
|---|---|
| backport | Applying a fix from a newer branch to an older release branch |
| first bad commit | The commit bisect reports as introducing the change |

## Worked examples
Probe (Git 2.56, S029): six commits where a `flag` file appears at step 4; `git bisect start HEAD HEAD~6; git bisect run sh ../chk.sh` (script: `[ ! -f flag ]`) converged in about three tested revisions; `git bisect reset` restored the branch. Also `git cherry-pick -x side` produced a commit whose message ends with `(cherry picked from commit <hash>)`.
C/C++ template: `git bisect run sh -c "cmake --build build || exit 125; ctest --test-dir build -R failing_test"`. (Our composition from the exit-code rules; not tested here.)

## Common misconceptions / pitfalls
- Exit 126/127 (shell errors) are treated as "bad", not abort. Probe (Git 2.56, 2026-12-11): if the very first test returns 127 and the good commit does too, bisect stops with `bogus exit code`.
- Forgetting `bisect reset` leaves a detached HEAD.
- Cherry-picking merges without `-m`.
- Heavy cherry-picking creates duplicate-yet-different commits.

## Notable quotes
None used.

## Conflicts with other sources
gitworkflows (S018) prefers merging over cherry-picking; cherry-pick manual presents it as a normal tool. Consistent with "occasional use".

## Usefulness for teaching
Day 6/7. Moderate. bisect run lab is very effective for C/C++ regressions.
