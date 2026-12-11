---
id: S028
title: "Claude Code Complete User Handbook, Chapter 8: Protect work with Git and GitHub"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, pdf pages 57-60 (printed pp. 39-42), found via tools/library_index.py"
published: "unknown"
accessed: 2026-12-11
reliability: C
subtopics: ["Staging, partial staging, commits and messages", "Removing secrets and large files", "Pull requests and workflows"]
---
## Overview
Only library material on Git (the rest of library/ is C/C++, concurrency, Claude and similar). Text extracted with pypdf (the Read tool's PDF mode failed: pdftoppm missing). It is a short, safety-oriented beginner sequence written for working with an AI agent, not a Git reference.

## Key concepts
- Git = local history; GitHub = hosting plus review/access control; a commit can exist only locally.
- **Create `.gitignore` before the first commit** (examples: `.env`, `.env.*`, `!.env.example`, `*.key`, `*.pem`, `secrets/`); a pattern list is not a secret detector.
- **Inspect what is staged before committing**: `git status --short`, then `git diff --staged` (bare `git diff` omits staged changes and never shows new-file content).
- Add remotes deliberately (`gh repo create ... --private`), check owner/visibility/URL, review diff and secrets once more before the first `git push -u origin main`.
- Prefer feature branch + pull request over direct pushes to the default branch.
- An automatic "commit and push at session end" hook can publish secrets or the wrong branch.
- Git does not cover untracked files, external services, secret-manager values or ignored local configuration; plan recovery beyond the repository.

## Definitions
| Term | Definition |
|---|---|
| staged snapshot | What a commit will record |

## Worked examples
Safe beginner sequence: `git init`, write `.gitignore`, `git add .`, `git status --short`, `git diff --staged`, `git commit -m "..."`.

## Common misconceptions / pitfalls
Treating `git add .` as safe; assuming Git backs up everything.

## Notable quotes
None used.

## Conflicts with other sources
None. Complements S026 (secret removal) with the prevention habit; assumes branch name `main`.

## Usefulness for teaching
Optional reinforcement for Day 2 and Day 7. Single, non-authoritative source; corroborate with S003 and S026. Not suitable as sole support for any fact.
