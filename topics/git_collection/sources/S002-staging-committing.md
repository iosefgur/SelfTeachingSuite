---
id: S002
title: "Staging and committing: Pro Git (Recording Changes, Interactive Staging) + git-commit manual"
authors: "Scott Chacon, Ben Straub; Git project"
type: docs
location: "https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository ; https://git-scm.com/book/en/v2/Git-Tools-Interactive-Staging ; https://git-scm.com/docs/git-commit"
published: "Pro Git 2nd ed. online; manual current for Git 2.5x"
accessed: 2026-12-11
reliability: A
subtopics: ["Staging, partial staging, commits and messages", "Undo and recovery", "History inspection"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. Covers file states, `status -s`, what `add` really does, `diff` vs `diff --staged`, `commit -a`, `rm`/`mv`, patch-mode staging, and the git-commit options (amend, fixup, partial commits, message conventions).

## Key concepts
- **File states** — untracked, or tracked and unmodified/modified/staged. `git status -s` uses two columns: left = index vs HEAD, right = worktree vs index (`MM` = staged then modified again; `??` untracked). (Recording Changes)
- **`git add` means "put exactly this content in the next commit"** — it stages the file as of that moment; later edits need another `add`. It also starts tracking files and marks conflicts resolved.
- **diff pairs** — `git diff` = worktree vs index; `git diff --staged/--cached` = index vs HEAD; `git diff HEAD` = worktree vs HEAD.
- **A commit records the index, not the working tree**; unstaged edits stay on disk.
- **`commit -a`** stages modified/deleted tracked files only, never new files, and can sweep in unwanted edits.
- **`rm`/`mv`** — `git rm` stages a deletion; `git rm --cached` untracks but keeps the file; `git mv` is just rename + `rm` + `add`; Git detects renames afterward.
- **Patch mode** — `git add -p` (also `reset -p`, `restore -p`, `checkout -p`, `stash -p`, `commit -p`) walks hunks: y n a d s(plit) e(dit) j k g / ?. Lets one file feed several focused commits. (Interactive Staging; the book page uses the older `stash save --patch`, today `stash push -p`.)
- **Partial commit by path** — `git commit <paths>` commits only those paths' current worktree content and leaves other staged changes staged (`--only` is the default with paths; `--include` also stages them). (git-commit)
- **Amend** — `git commit --amend [--no-edit]` replaces the tip commit (new hash, same parents); the manual describes it as roughly `reset --soft HEAD^` + `commit -c ORIG_HEAD`. Do not amend what others have pulled.
- **fixup commits** — `git commit --fixup=<commit>` (also `amend:`/`reword:` forms) and `--squash=<commit>` create commits that `rebase -i --autosquash` folds in (S010, S011).
- **Empty commits** need `--allow-empty`; `--no-verify` skips pre-commit and commit-msg hooks (S023); `-v` shows the staged diff in the editor.
- **Message convention** — short summary (about 50 chars), blank line, body wrapped around 72 explaining why, imperative mood; the first paragraph is the "title" used by log, rebase and format-patch. (git-commit DISCUSSION; also S018)
- **`git diff --check`** finds whitespace errors and leftover conflict markers before committing (S007, S018).

## Definitions
| Term | Definition |
|---|---|
| staged | Content added to the index for the next commit |
| tracked | Present in the last commit or the index |
| hunk | A contiguous block of changes shown by diff |

## Worked examples
1. Split one edit into two commits: `git add -p file.c` (answer y/n/s per hunk) -> `git diff --staged` -> `git commit -m "..."`; repeat for the remainder.
2. Fix a typo in the last commit: edit, `git add -u`, `git commit --amend --no-edit`.
3. Untrack a build artifact: `git rm --cached build/out.o`, add the pattern to `.gitignore` (S003), commit.

## Common misconceptions / pitfalls
- `git diff` showing nothing after `git add .` is not data loss; use `--staged`.
- `git commit -a` does not add new files.
- Plain `rm file` leaves the deletion unstaged; use `git rm`.
- `git add .` can stage secrets; inspect `git diff --staged` first (S028).
- Glob in `git rm \*.log` must be escaped/quoted so Git, not the shell, expands it.
- Older material uses `master`; newer hosts `main`.

## Notable quotes
None used.

## Conflicts with other sources
Pro Git's interactive-staging page lists `git stash save --patch`; the git-stash manual (S014) marks `save` deprecated in favour of `push`. Prefer `push`. The extractor said the Pro Git hunk prompt does not list `q`; real Git does offer `q` in patch mode (verify in the lesson).

## Usefulness for teaching
Day 2. Basic-to-intermediate. Strong for the "index is the next commit" model.
