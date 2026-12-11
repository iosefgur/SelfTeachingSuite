---
id: S010
title: "Pro Git: Rebasing; Rewriting History"
authors: "Scott Chacon, Ben Straub"
type: book
location: "https://git-scm.com/book/en/v2/Git-Branching-Rebasing ; https://git-scm.com/book/en/v2/Git-Tools-Rewriting-History"
published: "Pro Git 2nd ed. online"
accessed: 2026-12-11
reliability: A
subtopics: ["Rebase and history rewriting", "Remotes: fetch, pull, push", "Removing secrets and large files"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours.

## Key concepts
- **Rebase** replays each commit's patch onto a new base and moves the branch; the final snapshot equals a merge's, but history is linear and the commits are new objects with new hashes.
- **Typical use** — rebase a topic onto updated `main` then fast-forward `main`; rebase local work before publishing.
- **`--onto newbase upstream branch`** transplants a sub-range (e.g. client branch built on server branch, replayed onto main).
- **Golden rule** — do not rebase commits that exist outside your repository and that others may have based work on; otherwise collaborators get duplicate commits when they pull your force-pushed rewrite. Git can sometimes de-duplicate by patch-id (`git rebase <new-upstream>` / `git pull --rebase`).
- **Merge vs rebase** — "history as a record" vs "history as a story"; recommended compromise: rebase local changes before pushing, never rebase what you have pushed.
- **Rewriting tools** — `commit --amend`; `rebase -i HEAD~N` (todo list oldest first): pick, reword, edit, squash, fixup, drop, exec, break, label/reset/merge; reorder lines; deleting a line drops the commit; deleting all lines aborts. Split a commit: mark `edit`, `git reset HEAD^`, commit pieces, `--continue`.
- **Rewrites change hashes of the edited commit and all later ones.**
- **Escape hatches** — `git rebase --abort`; afterwards `git reflog` (S014, S015).
- **filter-branch** is documented as the nuclear option but flagged as no longer recommended; use git-filter-repo (S026).

## Definitions
| Term | Definition |
|---|---|
| patch-id | Checksum of a commit's diff used to recognise equal changes |
| todo list | The editable command list of an interactive rebase |

## Worked examples
1. Squash three WIP commits: `git rebase -i HEAD~3`, change the 2nd and 3rd `pick` to `squash`/`fixup`, edit message.
2. Test every commit builds during a rewrite: `git rebase -i --exec "make test"` (from S011).
3. Move `topicB` off `topicA`: `git rebase --onto main topicA topicB`.

## Common misconceptions / pitfalls
- "Rebase is dangerous" — it is safe on private commits; the danger is publishing the rewrite.
- `HEAD~3` in `rebase -i HEAD~3` selects the base: the rewritten range is `HEAD~3..HEAD`.
- Dropping a line silently loses work (recoverable via reflog).

## Notable quotes
"Rebase local changes before pushing to clean up your work, but never rebase anything that you've pushed somewhere." (Pro Git, Rebasing; the extractor presented this as a bolded paraphrase, check wording before quoting.)

## Conflicts with other sources
GitHub's "Rebase and merge" (S019) rewrites commits even for a clean linear case, unlike local `git rebase` onto an ancestor. Not a contradiction but a trap.

## Usefulness for teaching
Day 5. Moderate-advanced. Best conceptual source for the golden rule.
