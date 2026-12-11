---
id: S029
title: "Probe log: original command walkthroughs run on Git 2.56.0.windows.4"
authors: "topic-researcher (own experiments in a throwaway repo under the session scratchpad)"
type: web
location: "local experiment; scripts at C:/Users/sole/AppData/Local/Temp/claude/s/327641704489/scratchpad/probe.sh, probe2.sh (temporary; not part of the project)"
published: "2026-12-11"
accessed: 2026-12-11
reliability: A
subtopics: ["Object model and the three areas", "Configuration and line endings", "Branches and merging", "Rebase and history rewriting", "Undo and recovery", "Remotes: fetch, pull, push", "Cherry-pick, bisect, worktree, tags", "Hooks", "Large repositories", "Modern commands and current Git"]
---
## Overview
Environment: `git version 2.56.0.windows.4`, Git Bash, Windows 10. All runs in throwaway repos (local bare repo as "remote") with repo-local dummy identity via env vars; `GIT_CONFIG_GLOBAL` pointed at an empty file; no commits to any project repo. System config at `C:/Program Files/Git/etc/gitconfig` (read-only to us) sets `core.autocrlf=true`, `pull.rebase=false`, `init.defaultbranch=master` on this machine; where noted we used `GIT_CONFIG_NOSYSTEM=1` or `core.autocrlf=false` via `GIT_CONFIG_COUNT`. Lessons may reuse these as exercises; outputs are version/configuration specific. Hashes/timestamps omitted.

## Key concepts (observed behaviour)
1. **Default branch** — `git init` created `refs/heads/master` both with the system config and with `GIT_CONFIG_NOSYSTEM=1` (so Git 2.56.0 still defaults to `master`; no `init.defaultBranch` -> master).
2. **Object model** — after one commit: `git cat-file -t HEAD` = `commit`; `cat-file -p HEAD` shows `tree`, `author`, `committer`, blank line, message; `git ls-tree HEAD` shows `100644 blob <sha>  a.c`; `.git/HEAD` = `ref: refs/heads/master`.
3. **CRLF warnings** — with system `core.autocrlf=true`, `git add` of an LF file prints `warning: in the working copy of 'a.c', LF will be replaced by CRLF the next time Git touches it`. A CRLF file added with `-c core.autocrlf=true` printed no warning; re-adding it with `-c core.autocrlf=false` and running `git ls-files --eol` showed `i/crlf w/crlf` (CRLF stored unchanged in the index when conversion is off). With `.gitattributes` (`* text=auto`, `*.bat text eol=crlf`, `*.sh text eol=lf`) and autocrlf=true: `t.bat` -> `i/lf w/lf attr/text eol=crlf` right after `add` (index LF; worktree conversion happens on next checkout), `t.sh` -> `attr/text eol=lf`. `git add --renormalize .` ran cleanly.
4. **Reset ladder** — two commits then: `reset --soft HEAD~1` -> `M  a.c`; `reset HEAD~1` -> ` M a.c`; `reset --hard HEAD~1` -> clean; `git reflog` lists `reset: moving to HEAD~1` and `commit: ...` entries; `reset --hard HEAD@{2}` restored the work (3 commits).
5. **restore/switch** — `restore --staged a.c` unstages; `restore a.c` discards; `switch -c topic`; `switch -` returns; `switch nosuch` -> `fatal: invalid reference: nosuch`.
6. **Conflict** — two branches editing line 2 -> `Auto-merging f.txt / CONFLICT (content) / Automatic merge failed`; `git ls-files -u` shows stages 1,2,3; merge strategy line in a clean merge reads `Merge made by the 'ort' strategy.`; `merge.conflictStyle=zdiff3` adds a `||||||| <base>` block with `two`.
7. **Pull default** — with `GIT_CONFIG_NOSYSTEM=1`, divergent `git pull` printed the "divergent branches" hint block and exited 128 (`fatal: Need to specify how to reconcile divergent branches.`); with the machine's system config (`pull.rebase=false`) it merged (`Merge made by the 'ort' strategy`). `git pull --rebase` replayed the local commit linearly.
8. **force-with-lease** — stale clone: `! [rejected] main -> main (stale info)`; after `git fetch`: `+ <old>...<new> main -> main (forced update)`.
9. **bisect run** — script `[ ! -f flag ]` marks bad when `flag` exists; bisect converged on the commit that introduced `flag` (step 4 of 6) after about 3 tests; `bisect reset` restored the branch. (The final "is the first bad commit" line was not captured in the saved output; rerun in lessons.)
10. **autosquash** — `git commit --fixup=HEAD -a` created `fixup! add z`; `GIT_SEQUENCE_EDITOR=true git rebase -i --autosquash HEAD~2` produced a single `add z`.
11. **worktree** — `worktree add -b hot ../wt-hot`; adding `main` again: `fatal: 'main' is already used by worktree at '<path>'`.
12. **stash** — `git stash` removed tracked edits (untracked file stayed `??`); `stash -u` includes untracked; `stash pop` restores. (Multiple entries accumulated in our run because of repeated test commands; not a feature.)
13. **revert/cherry-pick** — `git revert -m 1 --no-edit HEAD` on a `--no-ff` merge -> `Revert "merge side"`; `git cherry-pick -x side` appended `(cherry picked from commit <hash>)`.
14. **Ranges** — `git log --oneline main..side` listed the side-only commits; `--left-right main...side` printed `<` for main-only commits.
15. **check-ignore -v** — prints `file:line:pattern<TAB>path`; negated pattern shows with `!` prefix (e.g. `.gitignore:3:!keep.o  keep.o`).
16. **sparse-checkout** — `git sparse-checkout set src/a` left only `a` under `src/`; `disable` restored.
17. **pre-commit hook** — hook printing `hook-ran` and `exit 1` blocked `git commit` (rc 1); `git commit -n` skipped it (rc 0).
18. **filter-repo** — `git filter-repo --version` -> `git: 'filter-repo' is not a git command` (not bundled).

## Definitions
n/a

## Worked examples
Scripts used (reproducible sketch of what the learner can run in a scratch repo): see items above; each is a 3-6 command sequence. A teacher should re-run on the learner's machine because Windows system config (autocrlf, pull.rebase) changes results.

## Common misconceptions / pitfalls
- Assuming a clean machine: the Git for Windows installer's system gitconfig changes defaults.
- Items 3 and 9 are partially captured; do not state exact counts in lessons without rerunning.
- One probe line (`rev-parse` with `main@{1}`/`@{u}`) failed with "Needed a single revision" because the test branch had no such reflog/upstream; ignore.

## Notable quotes
None.

## Conflicts with other sources
Confirms the git-pull manual's ff-only-by-default behaviour only when no system config sets `pull.rebase`; supports Pro Git's pull.rebase note. Confirms `ort` naming in merge output (Pro Git examples say `recursive`).

## Usefulness for teaching
Ready-made, honest exercise material for Days 1-7. Reliability A for what was observed on this exact version/configuration only.
