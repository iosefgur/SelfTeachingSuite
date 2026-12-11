---
id: S024
title: "Pro Git: Submodules + git-subtree manual"
authors: "Scott Chacon, Ben Straub; Git project (contrib/subtree)"
type: docs
location: "https://git-scm.com/book/en/v2/Git-Tools-Submodules ; https://raw.githubusercontent.com/git/git/master/contrib/subtree/git-subtree.adoc"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["Submodules vs subtrees"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. Direct comparison material for vendoring third-party C/C++ libraries.

## Key concepts
- **Submodule** — a separate repo nested in a directory; the superproject records only a commit ID (tree mode 160000, a "gitlink") plus `.gitmodules` (path to URL, versioned). Collaborators get an empty directory until `git submodule update --init --recursive` or `git clone --recurse-submodules`.
- **Pin semantics** — the superproject points to an exact submodule commit; `git submodule update --remote` moves to the tracked branch tip (branch set in `.gitmodules`).
- **Working inside a submodule** starts detached; check out a branch before committing or your work can be lost on the next update. `update --merge/--rebase` integrate.
- **Publishing order** — push the submodule first, else others cannot fetch the referenced commit: `git push --recurse-submodules=check|on-demand`.
- **Convenience config** — `submodule.recurse true`, `diff.submodule log`, `status.submodulesummary 1`, `git submodule foreach`.
- **Conflicts** — diverging pointers give `CONFLICT (submodule)`; resolve by merging inside the submodule and `git add`ing the directory.
- **Pitfalls** — switching to branches without the submodule leaves stray directories (older Git); use `checkout --recurse-submodules`; replacing a directory with a submodule requires `git rm -r` first; `pull` fetches but does not update submodule worktrees.
- **Subtree** — vendors another project's files (optionally with history) as ordinary directory content: no `.gitmodules`, nothing extra for cloners. `add/pull/merge/push/split --prefix=<dir>`; `--squash` keeps the log tidy; `split` can extract a directory's history into its own repo; keep the same `--annotate` on every split; `--rejoin` duplicates commits in `git log`.
- **Choosing** (our synthesis from the two sources): submodule = exact external pin, small parent repo, extra workflow for everyone; subtree = simple clones, larger repo, harder to push changes back.

## Definitions
| Term | Definition |
|---|---|
| gitlink | Tree entry (mode 160000) pointing to a commit of another repo |
| superproject | Repo containing submodules |

## Worked examples
`git submodule add https://example.invalid/lib extern/lib` then commit `.gitmodules` + gitlink; fresh clone: `git clone --recurse-submodules <url>`; update pin: `git -C extern/lib checkout v1.4 && git add extern/lib && git commit`. (URLs are placeholders; commands paraphrased from the book.)

## Common misconceptions / pitfalls
- Forgetting `--recursive` yields empty dirs and failing builds.
- Pushing the superproject before the submodule.
- Detached HEAD commits lost.

## Notable quotes
None used.

## Conflicts with other sources
Git for Windows/`git worktree` manual: submodules only partly supported with worktrees (S022). Scalar and treeless clones: submodule fetch can trigger many requests (S025).

## Usefulness for teaching
Day 7. Moderate. Gap: no independent third source comparing the two; the comparison is our synthesis.
