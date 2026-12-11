---
id: S003
title: "gitignore(5) manual page"
authors: "Git project"
type: docs
location: "https://git-scm.com/docs/gitignore"
published: "current manual (Git 2.5x era)"
accessed: 2026-12-11
reliability: A
subtopics: ["Staging, partial staging, commits and messages"]
---
## Overview
Read via WebFetch extraction (summary), wording ours. Defines the pattern language and the precedence of ignore sources.

## Key concepts
- **Only untracked files are affected.** A tracked file stays tracked even if it matches a pattern; untrack with `git rm --cached <file>` and then ignore it.
- **Precedence, high to low** — command-line patterns; `.gitignore` files in the path's directory and parents (deeper wins); `$GIT_COMMON_DIR/info/exclude` (per-clone, not shared); the file named by `core.excludesFile` (default `$XDG_CONFIG_HOME/git/ignore`, i.e. `~/.config/git/ignore`). Within one level the last matching line wins.
- **Slash rules** — a slash at the start or middle anchors the pattern to the `.gitignore`'s directory; a trailing slash matches directories only; no slash matches at any depth.
- **Wildcards** — `*` and `?` never match `/`; `[a-z]` ranges; `**/foo`, `a/**/b`, `abc/**` match across directories.
- **Negation** `!pat` re-includes, but cannot re-include a file whose parent directory is excluded.
- Comments `#`, escape with `\`; trailing spaces ignored unless escaped.
- **"Ignore everything except foo/bar"** needs `/*`, `!/foo`, `/foo/*`, `!/foo/bar` — write `/foo/*`, not `/foo/`, so negation can reach inside.
- `git check-ignore -v <path>` shows which rule matches (only named in See Also on the page; behaviour confirmed in S029).

## Definitions
| Term | Definition |
|---|---|
| info/exclude | Local-only ignore file inside `.git/info/` |
| core.excludesFile | User-wide ignore file |

## Worked examples
```
*.o
build/
!keep.o
```
`git check-ignore -v build/x a.o keep.o` reports rule file, line and pattern for each (verified, S029).

## Common misconceptions / pitfalls
- Adding a pattern does not remove already-tracked files from the index.
- `!` cannot rescue a file inside an ignored directory.
- Patterns in `info/exclude` and `core.excludesFile` are anchored to the repo root.
- C/C++ repos: ignore build output directories and per-user IDE files; keep `.gitattributes` and `.gitignore` themselves tracked.

## Notable quotes
None used.

## Conflicts with other sources
None found. Pro Git (S002) shows the same syntax in friendlier form.

## Usefulness for teaching
Day 2. Easy. Pair with S028 for the "ignore secrets before first commit" habit.
