---
id: S005
title: "Line endings and attributes: gitattributes manual + Pro Git (Git Attributes) + GitHub Docs (Configuring Git to handle line endings)"
authors: "Git project; Scott Chacon, Ben Straub; GitHub"
type: docs
location: "https://git-scm.com/docs/gitattributes ; https://git-scm.com/book/en/v2/Customizing-Git-Git-Attributes ; https://docs.github.com/en/get-started/getting-started-with-git/configuring-git-to-handle-line-endings"
published: "current (accessed 2026-12-11)"
accessed: 2026-12-11
reliability: A
subtopics: ["Configuration and line endings", "Staging, partial staging, commits and messages", "Branches and merging", "Large repositories (LFS)"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. This is the core evidence for Windows line-ending handling and per-path behaviour (text/eol/binary, merge, diff, export, filters).

## Key concepts
- **`text` attribute** — set: always normalise to LF in the index; unset (`-text`): no conversion; `text=auto`: Git decides text vs binary and converts only text not already stored with CRLF; unspecified: `core.autocrlf` decides.
- **`eol` attribute** — `eol=crlf` checks out CRLF, `eol=lf` checks out LF; only effective with text/text=auto, and setting `eol` implies `text`. If text is set but neither `core.autocrlf` nor `core.eol` is, the default is CRLF on Windows and LF elsewhere.
- **Committed `.gitattributes` beats personal `core.autocrlf`** and applies to every contributor (GitHub Docs). Recommended skeleton: `* text=auto`, explicit `text`/`eol=` for scripts (`*.sh text eol=lf`) and Windows-only files (`*.bat`, `*.sln text eol=crlf`), `binary` for images.
- **`binary` macro** = `-diff -merge -text`.
- **Renormalise after introducing/changing rules** — `git add --renormalize .`, review `git status`, commit. `merge.renormalize` / `-X renormalize` avoids spurious merge conflicts from CRLF vs LF between branches (S009).
- **core.safecrlf** can warn/reject irreversible conversions (S004).
- **`working-tree-encoding`** — re-encode e.g. UTF-16 files to UTF-8 in the repo; only if the file cannot be UTF-8; older tools may not support it.
- **`diff=` / `textconv`** — show binary formats as text in diffs (Pro Git: .docx, exif for images).
- **`filter=` clean/smudge** — keyword expansion or tools (e.g. LFS, S025); filter drivers live in config, are not cloned, so must degrade gracefully.
- **`merge=` per file** — `binary`, `union` (take both sides; use with care), or a custom driver (`merge=ours` + `merge.ours.driver true` keeps your file).
- **`export-ignore` / `export-subst`** control `git archive`.
- **GitHub Docs advice** — Windows: `git config --global core.autocrlf true`; macOS/Linux: `input`; per-repo `.gitattributes` overrides.

## Definitions
| Term | Definition |
|---|---|
| normalisation | Converting line endings to LF when content enters the index |
| clean / smudge | Filters run on add / on checkout |

## Worked examples
1. New repo for a Windows+Linux C++ team:
```
* text=auto
*.c   text
*.h   text
*.sh  text eol=lf
*.sln text eol=crlf
*.png binary
```
Commit it first. For an existing repo: `git add --renormalize .` then inspect `git status`.
2. Check what Git thinks: `git ls-files --eol <paths>` prints `i/<index eol> w/<worktree eol> attr/<attributes>` (verified on Git 2.56, S029).

## Common misconceptions / pitfalls
- `core.autocrlf` alone does not normalise files already committed with CRLF.
- Shell scripts checked out with CRLF fail on Linux/WSL; pin them with `eol=lf`.
- Marking real binaries as text corrupts them; mark by extension.
- `merge=union` can silently produce duplicate lines.
- The gitattributes page's example line `*.bat text eol=crlf` is not in the manual; it follows the same pattern as `*.vcproj text eol=crlf` (our extrapolation, probe-verified in S029).

## Notable quotes
None used.

## Conflicts with other sources
None on semantics. Scalar (S025) turns conversion off for speed; GitHub Docs recommends `true` on Windows. Choose per team (decision for the lesson: attributes in the repo, `autocrlf` as personal default).

## Usefulness for teaching
Day 1/2 Windows module. Moderate. Includes the best C/C++ relevant guidance (scripts, solution files, binaries).
