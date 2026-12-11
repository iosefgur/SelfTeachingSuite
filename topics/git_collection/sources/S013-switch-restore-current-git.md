---
id: S013
title: "git-switch, git-restore, git-checkout manuals + GitHub blog 'Highlights from Git 2.23' + release-note search results (what is current)"
authors: "Git project; GitHub blog; (release notes seen only as search-result snippets)"
type: docs
location: "https://git-scm.com/docs/git-switch ; https://git-scm.com/docs/git-restore ; https://git-scm.com/docs/git-checkout ; https://blog.github.com/open-source/git/highlights-from-git-2-23/ ; web search results mentioning Git 2.53/2.54 release notes (kernel.org RelNotes 2.53.0, GitLab 'What's new in Git 2.53.0', Phoronix)"
published: "manuals current; blog 2019"
accessed: 2026-12-11
reliability: A
subtopics: ["Modern commands and current Git", "Undo and recovery", "Branches and merging"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. The release-note part rests only on search-result snippets, not on opened pages: treat as C-level hints. Local Git on the probe machine is 2.56.0.windows.4 (S029), newer than the notes seen.

## Key concepts
- **Why the split** — `checkout` mixes branch switching, branch creation and file restore; since Git 2.23 `switch` handles branches and `restore` handles files, with clearer source/target semantics. The 2.23 post called both experimental then.
- **Current manual status** — the git-switch and git-restore manual pages as fetched contain no experimental warning; the git-checkout page has no explicit recommendation to prefer the new commands, but points to them in See Also. (Extractor reports; verify wording in a lesson.)
- **switch** — `switch <branch>`; `-c`/`-C` create/force-create (transactional); `--detach`; `-` toggles to the previous branch (`@{-1}`); `--discard-changes`/`-f`; `-m` merges local changes (auto-stash); `--guess` creates a tracking branch from a unique remote branch of the same name; `--orphan`.
- **restore** — `restore <paths>` restores the worktree from the index; `--staged` restores the index from HEAD (unstage); `--source=<tree>`/`-s`; `-S`/`-W` combos; `-p`; `--ours/--theirs/--merge` for unmerged paths; no-overlay by default (tracked files absent from the source are removed). Equivalences from the manual: `restore --staged f` == `reset f`; `restore -s HEAD -S -W f` == `checkout HEAD f`.
- **checkout still works** — `-b/-B`, `--track`, `--orphan`, `--ours/--theirs` (warns they swap during rebase), `-p`, detached-HEAD guidance (`git switch -c foo` or `git branch foo` or `git tag foo` keeps work; `reflog` finds lost commits).
- **Release notes (snippets only)** — Git 2.53 was released 2026-02-02 (performance, error messages, `git maintenance is-needed`); 2.54-rc1 notes list an experimental `git history` command and `git maintenance` defaulting to the geometric strategy; Git 3.0 plans make Rust mandatory. Nothing seen on default-branch or default-hash changes.

## Definitions
| Term | Definition |
|---|---|
| detached HEAD | HEAD pointing at a commit, not a branch |
| overlay mode | restore mode that never deletes files |

## Worked examples
Verified on Git 2.56 (S029): `git restore --staged a.c` unstaged; `git restore a.c` discarded the edit; `git switch -c topic`; `git switch -` returned; `git switch nosuch` -> `fatal: invalid reference: nosuch`.

## Common misconceptions / pitfalls
- `git restore <file>` discards uncommitted edits permanently (not recoverable via reflog).
- `git switch -c` fails if the branch exists; use `-C` to reset it.
- Old tutorials: `git checkout -- file`.

## Notable quotes
None used.

## Conflicts with other sources
The 2.23 blog says "experimental"; current manual pages show no such note (per extractor). Treat as stable but verify in `git help switch` on the learner's machine.

## Usefulness for teaching
Day 6 (undo) and Day 3 (branches). Easy. Gap: official release notes not opened; a lesson should not state specifics about 2.5x features without checking.
