---
id: S004
title: "git-config manual page (scopes, include/includeIf, core.* keys)"
authors: "Git project"
type: docs
location: "https://git-scm.com/docs/git-config"
published: "current manual (Git 2.5x era)"
accessed: 2026-12-11
reliability: A
subtopics: ["Configuration and line endings", "Remotes: fetch, pull, push", "Hooks"]
---
## Overview
Only characters 0-200000 of a 450956-character page were read (two WebFetch passes); the rest (including `init.*`, `pull.*`, `push.*`, `user.*` entries) was NOT read. Both passes were extractor summaries, wording ours. Pull/push defaults are taken from S017 instead.

## Key concepts
- **Scopes and files** — system, global (`~/.gitconfig` and `$XDG_CONFIG_HOME/git/config`), local (`.git/config`, the default write target), worktree (`config.worktree`, only with `extensions.worktreeConfig`), and command scope (`-c`, `GIT_CONFIG_COUNT/KEY_n/VALUE_n`). Later scopes override earlier; multi-valued keys accumulate. Env vars `GIT_CONFIG_GLOBAL`, `GIT_CONFIG_SYSTEM`, `GIT_CONFIG_NOSYSTEM` replace or skip files.
- **Protected configuration** — system, global and command scopes; some options are honoured only there for safety.
- **Conditional includes** — `[includeIf "gitdir:~/work/"] path = ...` (also `gitdir/i`, `worktree:`, `onbranch:`, `hasconfig:remote.*.url:`) lets one machine keep separate identities per directory.
- **core.autocrlf** — `true` behaves like `text=auto` on all files with `core.eol=crlf` (LF in repo, CRLF in worktree); `input` converts CRLF to LF on add but does no output conversion; `false` does nothing.
- **core.eol** — `lf`, `crlf` or `native` (default `native`); ignored if autocrlf is `true` or `input`.
- **core.safecrlf** — `true` rejects irreversible conversions, `warn` only warns.
- **core.filemode** — honour the executable bit; auto-probed at init/clone; set false where the filesystem loses it.
- **core.symlinks**, **core.ignoreCase** — probed at init/clone for filesystems without symlinks / case-sensitivity (relevant on Windows/NTFS).
- **core.excludesFile**, **core.hooksPath** (relative or absolute; `/dev/null` disables hooks), **core.fsmonitor** (built-in monitor on Windows and macOS), **core.editor**.
- `core.longpaths` is NOT in the portion read; see S027 (Git for Windows FAQ).
- Newer syntax shown in the manual: `git config set <key> <value>` and `git config get <key>` (alongside the older positional form). Not exercised here.

## Definitions
| Term | Definition |
|---|---|
| scope | Which file layer a setting lives in |
| includeIf | Conditionally include another config file |

## Worked examples
- `git config --show-origin --get core.autocrlf` tells you which file set it. On the probe machine it printed `file:C:/Program Files/Git/etc/gitconfig  true` (system scope, set by the Git for Windows installer; S029).
- Per-directory identity: put `[includeIf "gitdir:~/work/"] path = ~/.gitconfig-work` in `~/.gitconfig`.

## Common misconceptions / pitfalls
- Plain `git config key value` writes to the local repo, not global.
- A "global" setting can be silently overridden by a local or system one — always check `--show-origin`.
- `core.autocrlf` is a per-user convenience; a committed `.gitattributes` is what makes behaviour consistent for the team (S005).

## Notable quotes
None used.

## Conflicts with other sources
GitHub Docs (S005) suggests `core.autocrlf true` on Windows as a global default while Scalar docs (S025) disable conversion for performance and tell CRLF repos to commit CRLF. These are different goals, not a factual conflict.

## Usefulness for teaching
Day 1. Moderate. Gap: unread remainder of the page.
