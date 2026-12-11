# Git — Source Index
Updated: 2026-12-11
Audience: experienced C/C++ programmer on Windows (Git for Windows, Git Bash/PowerShell); 7-day course, ~75 min/day.
Probe environment: git version 2.56.0.windows.4 (see S029). Web pages were read through WebFetch extraction (a small model's summary), not verbatim; each source says so.

## Draft subtopics
T01 Object model and the three areas; T02 Configuration and line endings (Windows); T03 Staging, partial staging, commits and messages, .gitignore; T04 History inspection and revision syntax; T05 Branches and merging (ff, 3-way, conflicts, ort); T06 Rebase and history rewriting; T07 Undo and recovery; T08 Remotes: fetch, pull, push; T09 Pull requests and workflows; T10 Cherry-pick, bisect, worktree, tags; T11 Hooks; T12 Submodules vs subtrees; T13 Large repositories, LFS, sparse checkout; T14 Removing secrets and large files; T15 SSH and credentials; T16 Modern commands (switch/restore) and current Git.

## Sources
| ID | Title | Type | Reliability | Subtopics |
|---|---|---|---|---|
| S001 | Concepts and internals: Pro Git (What is Git, Objects, References, Tagging) + gitglossary + gittutorial | docs | A | T01, T10, T05, T16 |
| S002 | Staging and committing: Pro Git (Recording Changes, Interactive Staging) + git-commit | docs | A | T03, T07, T04 |
| S003 | gitignore manual | docs | A | T03 |
| S004 | git-config manual (first 200k of 451k chars read) | docs | A | T02, T08, T11 |
| S005 | Line endings: gitattributes + Pro Git Attributes + GitHub Docs line endings | docs | A | T02, T03, T05, T13 |
| S006 | Revision syntax: Pro Git Revision Selection + gitrevisions | docs | A | T04, T05, T07 |
| S007 | git-log, git-diff, git-blame manuals | docs | A | T04, T03, T05 |
| S008 | Pro Git: Basic Branching and Merging; Branching Workflows | book | A | T05, T09, T01 |
| S009 | git-merge manual | docs | A | T05, T02, T07 |
| S010 | Pro Git: Rebasing; Rewriting History | book | A | T06, T08, T14 |
| S011 | git-rebase manual | docs | A | T06, T07, T05 |
| S012 | Pro Git: Reset Demystified | book | A | T07, T01, T06 |
| S013 | switch/restore/checkout manuals + 2.23 blog + release-note snippets | docs | A (release notes: snippets only) | T16, T07, T05 |
| S014 | git-revert, git-reflog, git-stash manuals | docs | A | T07, T05, T06 |
| S015 | Pro Git: Maintenance and Data Recovery | book | A | T07, T14, T13 |
| S016 | Pro Git: Working with Remotes; Remote Branches | book | A | T08, T01, T09 |
| S017 | git-push, git-pull manuals | docs | A | T08, T06, T10 |
| S018 | gitworkflows + Pro Git: Contributing to a Project | docs | A | T09, T03, T06, T10 |
| S019 | GitHub Docs: GitHub flow; PR merge methods | docs | A | T09, T06, T05 |
| S020 | Trunk Based Development site | web | B | T09 |
| S021 | git-cherry-pick, git-bisect manuals + Pro Git Debugging | docs | A | T10, T04 |
| S022 | git-worktree manual | docs | A | T10, T13, T01 |
| S023 | githooks manual | docs | A | T11 |
| S024 | Pro Git Submodules + git-subtree manual | docs | A | T12 |
| S025 | git-sparse-checkout, scalar, git-maintenance, GitHub blog partial clone, Git LFS (site+spec) | docs | A (blog: B) | T13, T14, T02 |
| S026 | git-filter-repo README + GitHub Docs: removing sensitive data | docs | A | T14, T06 |
| S027 | GitHub SSH docs, GCM README, Pro Git credential storage, Git for Windows FAQ | docs | A | T15, T02, T11 |
| S028 | Claude Code Complete User Handbook ch. 8 (library/) | book | C | T03, T14, T09 |
| S029 | Probe log: command walkthroughs on Git 2.56.0.windows.4 | experiment | A (version/config specific) | T01, T02, T05-T08, T10, T11, T13, T16 |

Library check: `tools/library_index.py find` returned only the Claude Code handbook ch. 8 (and a slide titled "Github Repository" in a C multithreading deck that was not a Git source); everything else is web.

## Coverage matrix
A-rated count in brackets. Examples? = has worked commands/walkthroughs.
| Subtopic | Sources | Examples? | Status |
|---|---|---|---|
| T01 Object model, refs, HEAD, index, three areas | S001, S012, S016, S022, S029 | yes (plumbing, probe) | ok (SHA-256 only mentioned) |
| T02 Config, autocrlf, .gitattributes | S004, S005, S009, S025, S027, S029 | yes | ok; core.longpaths only from FAQ summary; rest of git-config unread |
| T03 Staging, partial staging, commits, messages, .gitignore | S002, S003, S007, S018, S028, S029 | yes | ok |
| T04 log/diff/show/blame, revision syntax | S006, S007, S021, S002, S029 | yes | ok; log diff-format section unread; `git show` has no dedicated source |
| T05 Branches, ff/3-way, conflicts, ort | S008, S009, S011, S006, S029 | yes | ok |
| T06 Rebase, interactive, autosquash, golden rule | S010, S011, S012, S019, S029 | yes | ok |
| T07 Undo: restore, reset, revert, reflog, stash, amend | S012, S013, S014, S015, S002, S029 | yes | ok |
| T08 Remotes, tracking, force-with-lease, pull --rebase | S016, S017, S010, S029 | yes | ok; conflict on pull default (config-dependent, explained) |
| T09 PRs, trunk-based, GitHub flow | S019, S018, S008, S020 (B), S016 | partial | ok; trunk-based single B source; no GitLab/other host |
| T10 Cherry-pick, bisect (+run), worktree, tags | S021, S022, S001, S017, S018, S029 | yes | ok; signed tags (GPG/SSH signing) thin |
| T11 Hooks | S023, S004, S002, S029 | yes | thin: only 1 dedicated source; Windows `sh` execution not confirmed in text (probe shows it works) |
| T12 Submodules vs subtrees | S024, S001 | partial | thin: comparison is our synthesis; no independent comparison source |
| T13 LFS, sparse checkout, partial clone, large C++ repos | S025, S022, S015, S005 | partial | thin for C++-specific advice and benchmarks; LFS quotas/pricing; sparse-checkout page is "experimental" |
| T14 Removing secrets, filter-repo | S026, S015, S010, S028 | plan only | thin: filter-repo flags not in fetched README; tool not installed to run |
| T15 SSH, credential manager | S027 | partial | thin: one grouped source; symlink/filemode FAQ absent; ed25519 vs ECDSA conflict |
| T16 switch/restore vs checkout; what is current | S013, S002, S012, S029 | yes | ok; release notes seen only as search snippets |

## Conflicts recorded
1. SSH key type: GitHub Docs page (fetched twice) says ECDSA P-384, other GitHub Docs variants/guides say Ed25519 (S027). Resolve in the lesson by pointing to the live page.
2. Pull default on divergence: Pro Git (S016: warn, set pull.rebase) vs git-pull manual (S017: ff-only default) vs probe (S029: refused with hint when no system config; merges under Git for Windows system config pull.rebase=false). Explained, config-dependent.
3. Merge strategy name: Pro Git examples show "recursive"; manual and Git 2.56 output say ort (S008, S009, S029).
4. Default branch: Pro Git uses master; hosts use main; Git 2.56.0 itself still defaults to master (S029).
5. Force-push advice: Pro Git uses `push -f`; manual recommends `--force-with-lease` (S017, S018).
6. Line endings: GitHub Docs recommend `core.autocrlf true` on Windows; Scalar disables conversion for speed (S005, S025).
7. switch/restore status: 2.23 blog says experimental; current manuals (per extractor) show no such note (S013).
8. Pro Git still demonstrates `filter-branch` while recommending filter-repo (S010, S015, S026).

## Gaps
- Not opened as full pages: git-config beyond 200k chars (pull.*, push.*, init.* keys), git-log diff-format section, official Git release notes (2.5x/3.0), Git for Windows release notes.
- No dedicated source for: `git show`, `git clean`, `git fetch` manual, `git tag` signing (GPG/SSH), `git rerere`, `git range-diff`, `git notes`, `.mailmap`, `git gc` manual; maybe not needed.
- Git for Windows: symlinks, filemode/executable bit on NTFS, path mangling in Git Bash, PowerShell quoting beyond S006, performance (fscache) were not in fetched pages.
- C/C++-specific repository advice (ignore lists for build output, large binaries, CMake build dirs, vendoring) has no authoritative source; only our composition.
- filter-repo syntax (`--replace-text`, `--strip-blobs-bigger-than`) and installation on Windows unverified.
- Hooks on Windows (sh execution) only probe-verified.
- Submodule vs subtree comparison has no independent secondary source.
- Verified command output is from one machine/version (S029); bisect "first bad commit" line not captured.
- PR docs only for GitHub; GitLab/Azure DevOps equivalents not researched.
