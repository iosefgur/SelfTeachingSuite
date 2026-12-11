---
id: S017
title: "git-push and git-pull manual pages"
authors: "Git project"
type: docs
location: "https://git-scm.com/docs/git-push ; https://git-scm.com/docs/git-pull"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["Remotes: fetch, pull, push", "Rebase and history rewriting", "Tags"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. Includes my own probe checks of pull defaults (S029).

## Key concepts
- **Refspecs** `[+]src:dst`; `git push origin HEAD`, `main:other`, `:branch` deletes, `tag v1.0`; leading `+` forces that one ref.
- **`--force` vs `--force-with-lease`** — plain force overwrites regardless; the lease form refuses if the remote ref is not what you last saw (`! [rejected] ... (stale info)`). Forms: bare (all refs vs your remote-tracking refs), `=<ref>`, `=<ref>:<expect>` (explicit; manual calls it experimental). **A background `git fetch` (or an IDE) updates your remote-tracking ref and defeats the lease**; mitigations: `--force-if-includes` (`push.useForceIfIncludes`), explicit expected value, or a separate push remote.
- **`-u/--set-upstream`**, `push.autoSetupRemote=true` to do it automatically on first push.
- **`push.default`** — `simple` is the default since Git 2.0 (same-name branch, refuses on name mismatch); `current`, `upstream`, `nothing`, `matching` (old default).
- **Tags** — `--tags`, `--follow-tags` (annotated tags reachable from pushed commits; `push.followTags`), delete with `--delete`.
- **pull = fetch + integrate** (merge, rebase, or ff-only). Manual says `--ff-only` is the default when no method is given and branches diverge; options `--rebase[=merges|interactive]`, `--no-rebase`, `--squash`; config `pull.rebase`, `pull.ff`, `branch.<n>.rebase`.
- Upstream stored in `[branch "main"] remote=origin merge=refs/heads/main`.
- Server-side denials (`receive.denyNonFastForwards`) cannot be forced past.

## Definitions
| Term | Definition |
|---|---|
| lease | Expected remote value that must still hold for a forced push |

## Worked examples
Probe (Git 2.56, S029): after another clone force-updated `main`, `git push --force-with-lease` from a stale clone printed `! [rejected] main -> main (stale info)`; after `git fetch` the same command succeeded with `(forced update)`. A divergent `git pull` with `GIT_CONFIG_NOSYSTEM=1` and no pull config printed the hint block "You have divergent branches and need to specify how to reconcile them" (options: `pull.rebase false|true`, `pull.ff only`) and exited 128 with `fatal: Need to specify how to reconcile divergent branches.` (no merge performed).

## Common misconceptions / pitfalls
- "Lease makes force safe": only if nothing fetched meanwhile.
- `push --force` applies to all refs pushed in that command.
- A Git for Windows install may carry `pull.rebase=false` in its SYSTEM config (observed on the probe machine: `C:/Program Files/Git/etc/gitconfig`), so divergent pulls silently merge there.

## Notable quotes
None used.

## Conflicts with other sources
**Conflict:** Pro Git (S016) says Git 2.27+ warns until `pull.rebase` is set; git-pull manual (as extracted) says `--ff-only` is the default for divergent branches. Probe (S029): with no system config the pull is refused with a hint (consistent with the manual); with the Git for Windows system config `pull.rebase=false` it merges (consistent with Pro Git's "merge" setting). Not a true conflict; configuration dependent. The extractor also stated the manual gives no verbatim divergence warning text.

## Usefulness for teaching
Day 6/7. Moderate. High value: lease and pull behaviour.
