---
id: S023
title: "githooks manual page"
authors: "Git project"
type: docs
location: "https://git-scm.com/docs/githooks"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["Hooks"]
---
## Overview
Read via WebFetch extraction (summary), wording ours. Windows-specific statements (hooks run through Git's bundled sh) are NOT on the fetched text.

## Key concepts
- Hooks are executable files in `$GIT_DIR/hooks/` (not executable = ignored); `.sample` files are examples; `core.hooksPath` redirects to another directory (relative or absolute), commonly a tracked `.githooks/` to share hooks with a team.
- **Client-side**: `pre-commit` (before message prompt), `prepare-commit-msg`, `commit-msg`, `pre-push`, `pre-rebase`, `post-checkout`, `post-merge`, `post-commit`.
- **Server-side**: `pre-receive` (once per push), `update` (per ref), `post-receive`, `post-update`.
- **Exit codes** — non-zero aborts for pre-commit, prepare-commit-msg, commit-msg, pre-push, pre-rebase, pre-receive; update rejects just that ref; post-* hooks cannot change the outcome.
- **`--no-verify`** skips pre-commit, pre-merge-commit and commit-msg (not prepare-commit-msg).
- Hooks run in the worktree root (non-bare) or `$GIT_DIR` (bare/push hooks); if a hook runs git in another repo, unset the repo env variables first.
- Hooks live outside the worktree, so they are not cloned or versioned by default.

## Definitions
| Term | Definition |
|---|---|
| hook | Script Git calls at a defined event |

## Worked examples
Probe (S029): a `.git/hooks/pre-commit` that prints `hook-ran` and exits 1 made `git commit` fail with rc=1 and print the text; `git commit -n` bypassed it (rc=0) on Git for Windows (so the `sh` shebang script ran). 
Sketch for C/C++: pre-commit running `clang-format --dry-run -Werror` on staged files; pre-push running the unit tests. (Our example.)

## Common misconceptions / pitfalls
- Hooks are not enforced server-side; clients can use `--no-verify`.
- Line endings: a CRLF hook script on Windows can break (`\r` in shebang) — pin hooks with `eol=lf` (S005). (Our inference, not from the manual.)
- Do not rely on client hooks for security (S026 recommends secret scanning plus push protection).

## Notable quotes
None used.

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 7 optional module. Easy.
