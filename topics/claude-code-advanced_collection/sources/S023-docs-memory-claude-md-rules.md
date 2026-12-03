---
id: S023
title: "How Claude remembers your project (memory: CLAUDE.md, AGENTS.md, .claude/rules, auto memory) - Claude Code docs"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/memory"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST03 CLAUDE.md hierarchy, imports & .claude/rules", "ST04 Auto memory; advisory vs deterministic control", "ST20 Managed policy, data governance, cost & observability"]
---
## Overview
The reference for persistent instructions: where CLAUDE.md files live and in what order they
load, `@` imports, `.claude/rules/` (including path-scoped rules), AGENTS.md interplay,
organisation-managed CLAUDE.md, `claudeMdExcludes`, and auto memory (types, storage, limits,
toggles). Repeatedly stresses that all of this is *context, not enforced configuration*.

## Key concepts
- **CLAUDE.md vs auto memory**: CLAUDE.md is written by you (instructions/rules; project, user
  or org scope; loaded every session). Auto memory is written by Claude (learnings; per repo,
  shared across worktrees; first **200 lines or 25KB** of `MEMORY.md` loaded).
- **Advisory, not enforced**: "Claude treats CLAUDE.md files and auto memory as context. They
  aren't enforced configuration" - use a PreToolUse hook to block an action. CLAUDE.md is
  delivered as a **user message after the system prompt**, not in the system prompt; for
  system-prompt-level text use `--append-system-prompt`.
- **Locations, in load order (broad → specific)**:
  | Scope | Location |
  |---|---|
  | Managed policy | macOS `/Library/Application Support/ClaudeCode/CLAUDE.md`; Linux/WSL `/etc/claude-code/CLAUDE.md`; **Windows `C:\Program Files\ClaudeCode\CLAUDE.md`** |
  | User | `~/.claude/CLAUDE.md` |
  | Project | `./CLAUDE.md` or `./.claude/CLAUDE.md` |
  | Local | `./CLAUDE.local.md` (personal, add to `.gitignore`) |
- **Hierarchy loading**: CLAUDE.md and CLAUDE.local.md in the cwd **and every directory above**
  load at launch; all are **concatenated, not overriding**, ordered from filesystem root down
  to cwd (closer instructions appear later). **Subdirectory** CLAUDE.md files load on demand when
  Claude reads/writes/edits a file in that subdirectory (including a Bash `cat`).
- Block-level HTML comments `<!-- ... -->` are stripped before injection (free maintainer
  notes); comments inside code blocks are kept. Files over **4 MiB** are skipped entirely.
- **Imports**: `@path/to/file` anywhere in CLAUDE.md; relative paths resolve relative to the
  *importing file*; absolute and `~` paths allowed; recursive up to **four hops**. Spaces need a
  backslash (`@Design\ Docs/api.md`); quoted paths are not imported; `@` inside backticks or
  code blocks is literal. **External imports** (resolving outside the working directory, e.g.
  `@~/.claude/my-project-instructions.md`) trigger a one-time approval dialog per project; if
  declined they stay disabled. Tip: import a home-dir file to share personal instructions
  across worktrees (a gitignored CLAUDE.local.md exists only in one worktree).
- **`--add-dir`** directories' CLAUDE.md files are NOT loaded unless
  `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1` (then CLAUDE.md, .claude/CLAUDE.md,
  CLAUDE.local.md and non-`paths` rules load).
- **`.claude/rules/`**: one topic per `.md` file, discovered recursively; rules without `paths`
  load at launch with the same priority as `.claude/CLAUDE.md`. **Path-scoped rules**:
  frontmatter `paths:` (YAML list or comma-separated string; globs like `src/**/*.{ts,tsx}`,
  `/*.md` = base dir only) load when Claude uses Read/Write/Edit (or a read-like Bash command)
  on a matching file. `paths` is the **only** field read; other fields are ignored; unparsable
  YAML → loaded as if unscoped (see `claude --debug`). Pattern base: the folder containing
  `.claude` (project) or the primary working directory (user rules). Brace expansion budget:
  1,000 patterns / 4 MiB per rule.
- **User-level rules** `~/.claude/rules/` load before project rules; neither overrides the
  other (conflicts → Claude may follow either).
- **Symlinked rules**: supported (cycles handled); a target outside the working dir counts as an
  external import (approval needed; then only non-`paths` rules load). Symlinks to network
  paths (UNC `\\server\share`, `/net`) are not followed.
- **Excluding/limiting**: `claudeMdExcludes` (glob on absolute paths; arrays merge across
  settings layers; cannot exclude managed CLAUDE.md). `--setting-sources` excluding `project`
  skips project rules.
- **Org-wide**: managed CLAUDE.md file or the `claudeMd` key inside `managed-settings.json`
  (honoured only in managed/policy settings). Guidance table: enforcement goes in managed
  settings (`permissions.deny`, `sandbox.enabled`, `env`, `forceLoginMethod`,
  `forceLoginOrgUUID`); behaviour/style/compliance reminders go in managed CLAUDE.md.
- **AGENTS.md**: read by default (v2.1.277+) only if no `CLAUDE.md`, `.claude/CLAUDE.md` or
  `CLAUDE.local.md` exists in cwd or above (user and managed CLAUDE.md and rules don't count).
  `/config` → **Project instructions**: `claude-md-or-agents-md` (default),
  `claude-md-and-agents-md`, `claude-md`, `managed-only`; settings form via `pluginConfigs`
  → `cc-plugin-agents-md@builtin` → `options.instructionFiles`. Not read: `AGENTS.local.md`,
  `AGENTS.override.md`, `.agents/`. Sharing one file: `@AGENTS.md` import in CLAUDE.md.
  **Windows**: prefer the import over `ln -s AGENTS.md CLAUDE.md` (symlinks need Admin or
  Developer Mode, and Git checks them out as text files unless `core.symlinks`).
- **`/init`** drafts CLAUDE.md (suggests improvements if one exists; reads `.cursor/rules`,
  `.cursorrules`, `.github/copilot-instructions.md`; with `CLAUDE_CODE_NEW_INIT=1` also
  AGENTS.md, `.windsurfrules`, `.clinerules` etc., and runs an interactive multi-phase flow).
  `/import` brings another agent's configuration in. `/doctor prompt-audit [path]` audits
  instruction files for stale/contradictory content.
- **Writing advice**: concrete and verifiable ("Use 2-space indentation"), **under 200 lines per
  file**, headers + bullets, no contradictions; add when Claude repeats a mistake, a review
  catches something, or you retype the same correction. Multi-step procedures → skills;
  area-specific → path rules.
- **Auto memory types** (frontmatter `type`): `user`, `feedback`, `project`, `reference`.
  Skips what is derivable from code and what CLAUDE.md already says. On by default locally;
  toggle in `/memory` (writes `autoMemoryEnabled` to `~/.claude/settings.json`), per-project
  `"autoMemoryEnabled": false`, or env `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`. Cannot be turned
  back on from a background session or a session started by another Claude session.
- **Storage**: `~/.claude/projects/<project>/memory/` with `MEMORY.md` (index, one line per
  memory) + topic files (read on demand, not at startup). `<project>` derives from the git repo,
  so all worktrees/subdirs share it; machine-local, not synced. `autoMemoryDirectory` setting
  (absolute or `~/` path) relocates it. Memory files are excluded from the `cleanupPeriodDays`
  sweep. Claude Code adds a `modified` ISO-8601 timestamp to memory frontmatter; warns Claude
  when MEMORY.md nears limits.
- **Subagents** don't get the main auto memory, except forks; subagents can have their own.
- "Saved N memories" / "Recalled N memories" UI messages show memory activity. Asking "remember
  that ..." saves to auto memory; "add this to CLAUDE.md" edits CLAUDE.md.
- **Debugging**: `/context all` → *Memory files*; `/memory`; `InstructionsLoaded` hook logs
  which instruction files load and why; check for competing built-in git instructions
  (`includeGitInstructions`).

## Definitions
| Term | Definition |
|---|---|
| CLAUDE.md | User-written Markdown instructions loaded as context each session |
| CLAUDE.local.md | Personal, gitignored project instructions |
| Import | `@path` reference that inlines another file (max 4 hops) |
| Path-scoped rule | `.claude/rules/*.md` with `paths:` globs, loaded only for matching files |
| Auto memory | Claude-written notes under `~/.claude/projects/<project>/memory/` |
| External import | Import resolving outside the working directory; needs one-time approval |

## Worked examples
- Monorepo: running in `foo/bar/` loads `foo/CLAUDE.md` then `foo/bar/CLAUDE.md`;
  `foo/bar/baz/CLAUDE.md` loads only once Claude touches a file in `baz/`.
- Exclude another team's files in `.claude/settings.local.json`:
  `{"claudeMdExcludes": ["**/monorepo/CLAUDE.md", "/home/user/monorepo/other-team/.claude/rules/**"]}`.
- Managed instructions inline: `{"claudeMd": "Always run make lint before committing."}` in
  managed-settings.json.

## Common misconceptions / pitfalls
- Thinking child CLAUDE.md files override parents; they are concatenated.
- Expecting subdirectory CLAUDE.md to appear in `/context` at launch (it's lazy).
- Writing `"@path with spaces"` in quotes (not imported).
- Adding a CLAUDE.local.md to an AGENTS.md repo silently stops AGENTS.md being read.
- Assuming auto memory syncs across machines or cloud sessions.
- Assuming `MEMORY.md`'s 200-line cap applies to CLAUDE.md (CLAUDE.md is loaded whole up to
  4 MiB).

## Notable quotes (≤ 2, attributed, with page/section)
- "Claude treats CLAUDE.md files and auto memory as context. They aren't enforced
  configuration." (CLAUDE.md vs auto memory)

## Conflicts with other sources
- None within the docs. S020 recommends "IMPORTANT/CRITICAL" headers in skills; S022 and this
  page prefer specific, concise wording and hooks for must-not-fail rules.

## Usefulness for teaching
Primary source for ST03 and the memory half of ST04. Many exam-worthy specifics (load order,
4 hops, 200 lines/25KB, `paths` only field, Windows managed path, AGENTS.md rules). Windows
note about symlinks is directly relevant to the student.
