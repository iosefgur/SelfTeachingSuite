---
id: S004
title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work — Part III: Project knowledge and context (Ch. 9–12)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, ch. 9–12, pp. 44–61 (PDF pp. 62–79); Appendix M solutions for Ch. 9 and 11, pp. 219–221 (PDF pp. 237–239)"
published: "Version 1.1, Nov. 2026; verified 12 November 2026 against Claude Code 2.1.322. CC BY 4.0."
accessed: 2026-12-03
reliability: B
subtopics: ["ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST03 CLAUDE.md hierarchy, imports & .claude/rules", "ST04 Auto memory; advisory vs deterministic control", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST07 Hooks", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST13 Worktrees & parallel sessions", "ST15 Headless mode (claude -p, output formats, --json-schema, budget, tool allowlists)", "ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks", "ST20 Managed policy, data governance, cost & observability"]
---
Page numbers are the book's printed numbers (PDF = printed + 18).

## Overview
Part III covers durable knowledge and the context window: the CLAUDE.md file hierarchy and load order,
AGENTS.md handling, imports, `.claude/rules/` with `paths`, size limits, auto memory (types, storage,
200-line/25 KB limit, disabling, retention exemption), a "where does this knowledge belong" table, context
inspection and compaction (including idle compaction), what each context operation keeps (Figure 3),
rewind/branch/fork/subtask, and session resume semantics, naming, transcript storage and retention.

## Key concepts
### Ch. 9 — CLAUDE.md (pp. 44–48)
- **Delivery** (p. 45): CLAUDE.md is loaded at the start of every session and **delivered as a user message
  after the system prompt, not as part of the system prompt**; no guarantee of compliance, especially for
  vague or conflicting instructions. Must-hold rules → permission rule or hook.
- **Table 6 — locations, load order broadest → most specific** (p. 45):
  - **Managed policy**: macOS `/Library/Application Support/ClaudeCode/CLAUDE.md`; Linux/WSL
    `/etc/claude-code/CLAUDE.md`; **Windows `C:\Program Files\ClaudeCode\CLAUDE.md`**; or the `claudeMd` key
    in managed settings. **Cannot be excluded with `claudeMdExcludes`**, but is not loaded in a session
    started with instruction loading turned off — "guidance, not enforcement".
  - **User**: `~/.claude/CLAUDE.md`.
  - **Project**: `./CLAUDE.md` or `./.claude/CLAUDE.md` (shared via VCS).
  - **Local project**: `./CLAUDE.local.md` (add to `.gitignore`).
  - **Subdirectory**: `path/to/CLAUDE.md`, **loaded on demand** when Claude reads, writes or edits a file
    there.
- **Files are concatenated, not overridden**; ordered from filesystem root down to the working directory,
  so instructions closest to the launch dir are read last; within a directory **CLAUDE.local.md is appended
  after CLAUDE.md** (p. 45).
- **AGENTS.md** (p. 45; requires 2.1.277+): read **only in the absence of** a CLAUDE.md, `.claude/CLAUDE.md`
  or CLAUDE.local.md in the working dir or above. Consequences: adding a private CLAUDE.local.md to a repo
  relying on AGENTS.md **silently stops AGENTS.md being read**; `AGENTS.local.md`, `AGENTS.override.md` and
  anything under `.agents/` are **never read**; an AGENTS.md read this way **does not fire
  `InstructionsLoaded` hooks**. `/config` → *Project instructions*: `claude-md-and-agents-md` (both),
  `claude-md` (only CLAUDE.md), `managed-only` (leaves out project, local and user instruction files at
  launch). For one source of truth put **`@AGENTS.md` on the first line of CLAUDE.md** (never loads twice);
  this import is also the fallback where direct reading is unavailable (built-in AGENTS.md plugin disabled,
  sometimes first session after upgrade, and before 2.1.281 on Bedrock or with telemetry disabled).
- **`/init`** (p. 46): generates a starter CLAUDE.md by analysing the project; if one exists, suggests
  improvements rather than overwriting; also reads Cursor and Copilot rule files.
  **`CLAUDE_CODE_NEW_INIT=1`** enables an interactive multi-phase flow (explores with a subagent, asks
  follow-ups, presents a reviewable proposal before writing). Book's reconciliation with the course's
  warning: generate, then "edit it hard" — delete generic description, changelog, transient state,
  duplicated docs; keep operational facts, non-default conventions, pitfalls, verification commands.
- **Evidence of what loaded** (p. 46): **`/context all`** → list under *Memory files* = what loaded at
  launch. **`/memory` is the editor, not the evidence** — it lists instruction-file locations, including
  ones that don't exist yet. A subdirectory file is absent from both until Claude works there, when a
  *Loaded* line names it.
- **Size** (p. 47): **target under 200 lines**; a file **over 4 MiB is skipped entirely**. `/doctor`
  proposes trims for a checked-in file (2.1.206+); **`/doctor prompt-audit`** (2.1.283+) reports
  instruction files that are outdated, reference non-existent files/commands, or contradict each other,
  proposing edits without applying them; it runs through the bundled `/claude-api` skill and is
  unavailable where that skill is off.
- **Imports** (p. 47): `@path/to/file`, **max depth four hops**; imported files load together with the
  importer and **do not reduce context occupancy** (organisation, not cost). Import parsing **skips code spans
  and fences** (backticked `@README` stays literal). An import resolving **outside the working directory** is
  external: first time, an approval dialog lists the files; **declining disables them permanently** — a
  supply-chain control against committed imports. A symlink in `.claude/rules/` targeting outside the working
  dir needs the same approval, and then **only linked rules with no `paths` field load**. A link to a network
  path (UNC share) is not followed; `\\wsl$` paths don't count as network paths.
- **Block-level HTML comments are stripped before injection** — maintainer notes cost no context (p. 47).
- **`.claude/rules/*.md`** (p. 47): discovered **recursively**. No `paths` frontmatter → loads at launch with
  the same priority as `.claude/CLAUDE.md`. With `paths` → loads only when Claude reads, writes or edits a
  matching file, **or views one with a single-file shell command such as `cat` or `head`**. Example
  frontmatter: `paths:` list of globs like `"sources/**/*.md"`, `"notes/**/*.{md,txt}"`.
  - **User rules `~/.claude/rules/` load before project rules**; neither overrides; on conflict Claude may
    follow either.
  - A rule's whole `paths` list shares a budget of **1,000 expanded patterns and 4 MiB**; a pattern that would
    exceed it is used unexpanded and **matches nothing**.
  - **`paths` is the only frontmatter field a rule has**; others ignored silently; **frontmatter that doesn't
    parse makes the rule load unconditionally**.
- **On-demand per-file limit** (p. 48; 2.1.309+): a subdirectory CLAUDE.md or path-scoped rule is capped at
  **40,000 characters in a 200K context window**; past it, Claude gets the start plus a note to read the rest.
- **Maintenance triggers** (p. 48): Claude repeatedly searches for a documented command; you correct the
  same rule twice; structure changes; two instructions conflict; `/context` shows disproportionate overhead.
  Ask for a proposed diff with a reason per change — never "optimise this".
- **Compaction and CLAUDE.md** (p. 48): **project-root CLAUDE.md survives `/compact`** (re-read from disk and
  re-injected). Nested files and path-scoped rules reload only as Claude reads matching files. An instruction
  that vanishes after compaction was given only in conversation, is in a not-yet-reloaded nested file, or is a
  path-scoped rule that hasn't matched since.

### Ch. 10 — Global instructions and auto memory (pp. 49–52)
- Three purposes, not to be conflated (p. 50): **instructions** (CLAUDE.md, rules), **reference files**
  (retrieved on demand), **auto memory** (notes Claude writes for itself).
- `~/.claude/CLAUDE.md` sparingly: working language, universal safety reminder, stable output convention,
  pointer to a user rules dir. Not project commands, one client's style, temporary priorities.
- **Auto memory** (p. 50): **on by default in local sessions**. Four note types (frontmatter `type`):
  **user** (role, expertise, preferences), **feedback** (corrections and confirmed approaches), **project**
  (ongoing work, deadlines, decisions not derivable from code/history), **reference** (where to find info
  outside the project). Skips anything derivable from the codebase or already in CLAUDE.md.
- **Storage** (p. 50): `~/.claude/projects/<project>/memory/`, `<project>` **derived from the git repository
  by default, so every worktree and subdirectory of a repo shares one memory dir**; outside a repo, the
  project root. **`MEMORY.md` is the index**; topic files hold detail, read on demand. Relocate with
  **`autoMemoryDirectory`** (absolute or `~/` path, any settings scope — but in a project's
  `.claude/settings.json`/`.local.json` honoured only under the workspace-trust rule that governs hooks).
  `CLAUDE_CODE_PROJECT_DIR_NAME` beside `CLAUDE_CONFIG_DIR` makes all projects using that config dir share one
  (2.1.234+). With `permissions.blockReadsOutsideWorkingDirectories` on, no memory is loaded from or saved to
  a directory chosen by a repo-supplied settings file. **Machine-local; not shared across machines or cloud.**
- **Loading limit** (p. 50): **first 200 lines of MEMORY.md or first 25 KB, whichever comes first**, loaded
  at the start of every conversation; rest not loaded. Near the limit Claude Code prompts Claude to shorten;
  over it, the write succeeds but an error tells Claude to rewrite the index.
- **Disabling** (p. 50): toggle in **`/memory`** (writes **`autoMemoryEnabled`** to `~/.claude/settings.json`);
  `{"autoMemoryEnabled": false}` in a project's settings for that project only; or
  `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` (fallback) — corrects M06.
- CAUTION — **retention** (p. 51): transcripts are deleted after `cleanupPeriodDays`, but **the memory
  directory is excluded from the sweep**; MEMORY.md and topic files persist until edited/deleted.
- Auto memory is "a cache the model maintains for itself" — not the authoritative record of a decision,
  deadline or policy; nothing reviews an entry before use (p. 51).
- **Table 7 — where knowledge belongs** (p. 51): "Never publish without approval" → a permission rule or hook
  **on each route that can publish** (shell, MCP, browser, deployment) + a CLAUDE.md reminder ("No single rule
  means 'publish'"); directory map → project CLAUDE.md; style guide → `references/` on demand; rules for one
  file type → `.claude/rules/*.md` with `paths`; multi-step procedure → a skill; current open tasks →
  `notes/task-state.md` or issue tracker; this-session correction → the conversation; recurring inferred
  preference → auto memory after review; full change history → Git; **something that must hold regardless of
  what Claude decides → a PreToolUse hook**.
- **Memory audit** (p. 51): monthly or after surprising behaviour; verify with `/context all` and `/memory`;
  `/doctor` or `/hooks` when configuration doesn't take effect. **`InstructionsLoaded` hook** logs which
  CLAUDE.md/rules loaded, when and why — best tool for misbehaving path rules (gap: not fired for AGENTS.md
  read in place of CLAUDE.md). Four distinct audit questions: did a file load; did it influence behaviour;
  did anything enforce it; was the outcome right. Record resolved instruction files by **commit hash**.

### Ch. 11 — Engineer context deliberately (pp. 53–56)
- Context = system prompt, tool descriptions, project instructions, attached files, tool results,
  conversation history. "A file on disk is not 'known' merely because Claude could read it" (p. 54).
- **`/context`** breaks usage down by category and names loaded instruction/memory files. The course's
  200,000–250,000-token "threshold" is practitioner experience, not a product limit. **`/autocompact`** sets
  the auto-compact window explicitly (p. 54).
- **Idle compaction** (p. 54): on by default — a conversation that reached a threshold (**200,000 tokens**
  unless changed) and is left **about an hour** is summarised while you are away. All must hold: interactive
  session, auto-compaction enabled, the one-hour prompt cache, computer awake. Marked by a line beginning
  **"Compacted while idle"**. Disable with **`idleCompaction: false`** (2.1.290+; earlier releases ignore the
  key — turn off **`autoCompactEnabled`** there).
- **Four ways to recover focus** (pp. 54): (1) persist durable state in files; (2) hand off to a clean session
  (a handoff is "a manifest for continuation", not evidence and not independence — re-check against
  artefacts); (3) **`/clear`** — fresh start retaining project instructions and memory; **also clears any
  active goal** and closes the Chrome tab group unless surviving work is running; whether it clears
  session-scoped scheduled tasks is UNVERIFIED (cancel them explicitly); previous conversation reachable via
  `/resume` or the rewind menu's previous-session entry; (4) **`/compact [instructions]`** — lossy; say what
  must survive. Partial compaction: `/rewind` → select message → **Summarize from here** / **Summarize up to
  here**.
- **Figure 3 — what each operation keeps** (p. 55):

| State | /compact | /clear | resume† | /branch | /rewind§ |
|---|---|---|---|---|---|
| Conversation history | summary | gone | reloaded | copied | cut back |
| Project CLAUDE.md | re-read | re-read | re-read | in place | in place |
| Path-scoped rules | on match | on match | on match | in place | as kept |
| Auto memory | re-read | kept | kept | kept | kept |
| Active goal | kept | gone | restored‡ | kept | kept |
| Scheduled tasks | kept | ? (UNVERIFIED) | restored* | kept | kept |
| Session permission grants | kept | kept | gone | kept** | kept |
| Files on disk | kept | kept | kept | kept | reverted |
| Git history | kept | kept | kept | kept | kept |

  \* CronCreate tasks: unexpired recurring, not-yet-due one-shots; self-paced `/loop` not restored.
  \*\* kept by `/branch`, lost by `--fork-session`. † transcript loaded in a new process. ‡ goal carries over;
  turn count, timer and token baseline reset. § conversation+code together; file restore covers files
  Claude's file tools edited, not shell-only changes. Only Git history survives everything. The book flags
  that some cells (goals/tasks/grants under /compact, /branch, /rewind; loss of grants on resume) are
  **inferences** from whether the operation stays in one process (p. 55).
- **After compaction** (p. 55): re-injected from disk: system prompt, project-root CLAUDE.md, unscoped rules,
  auto memory. **Up to five** of the files Claude had read/edited are re-read, most recently modified first;
  a file **over 5,000 tokens** comes back as a path reference only. Invoked skills return truncated. Path-scoped
  rules and nested CLAUDE.md are summarised away until a matching file is touched (so a must-persist rule
  should lose its `paths` or move to the root file). Hook-added context is summarised. Background commands and
  subagents keep running. **Cost**: `/compact` forces one summarisation request over the full history and
  invalidates the conversation layer of the prompt cache (system prompt and unchanged project context can stay
  cached).
- **Table 8 — shape-changing mechanisms** (p. 56): **`/rewind`** returns conversation, code or both to a
  checkpoint, or summarises part; **`/branch [name]`** copies the conversation and switches you into the copy,
  original untouched, same process so session grants carry over; **`--fork-session`** same copy in a new
  process, **without "allow for this session" grants**; **`/fork`** copies the conversation into a
  **background session** (with agent view off it starts a fork subagent instead); **`/subtask`** spawns a fork
  subagent inheriting the full conversation, returns a result, tool calls stay out of your context
  (unavailable with agent view off, where `/fork` does this).
- **Reduce standing overhead** (p. 56): concise CLAUDE.md, conditional rules; disable unused MCP servers,
  plugins, agents after measuring; reference precise sections; delegate bounded analysis; **enabling Chrome by
  default loads browser tools into every session**.

### Ch. 12 — Sessions: resume, name, retain (pp. 57–61)
- A session is a saved conversation tied to a project dir; CLI, Desktop, web and VS Code each keep their own
  history. **Resume is rehydration, not snapshot restoration**: conversation from the transcript; build,
  settings, managed policy, models, repo state and agent/plugin/MCP definitions from *now* (p. 58).
- **Commands** (p. 58): `claude --continue` (most recent interactive session here); `claude --resume`
  (picker); `claude --resume <name|id>` (also an absolute path to a transcript file); `claude --from-pr
  <number>` (picker filtered to sessions linked to that PR); `claude -n <name>` / `--name` (name at startup).
  In-session `/resume`, `/rename`. Picker keys: **Ctrl+R** rename, **Ctrl+A** all projects, **Ctrl+W** all
  worktrees of the repo, **Ctrl+B** current branch; pasting a PR URL finds the session that created it.
- **Restored from the transcript**: history, model, agent, permission mode, active goal, unexpired scheduled
  tasks — each conditional (p. 58). After compaction the conversation reopens at the last summary. A tool call
  running when the process ended is **not rerun**; background subagents/commands/workflows that died appear as
  "did not finish" notes.
- **Permission mode by route** (pp. 58–59): *Terminal resume* (`--continue`, or `--resume` with ID/unique
  name) restores the ended mode except: **bypassPermissions never restored**; **auto only while the account
  still meets auto-mode requirements**; Manual restored as Manual where a new session would start in auto by
  built-in default, but a settings `defaultMode` wins if one takes effect; **plan restored unless
  `--fork-session`**; here `--permission-mode` / `--dangerously-skip-permissions` override. *Picker* and
  *`claude -p --resume`*: start in the mode a new session would from that command line; *`/resume` inside a
  session*: continues the current mode. All three still honour stored **plan** on their own terms (picker:
  unless `--permission-mode`, `--dangerously-skip-permissions` or `--fork-session`; non-interactive and VS Code
  need 2.1.246+; `/resume`: even if launched with those flags, unless that conversation was already open
  earlier in the same run). **A deny rule removing `ExitPlanMode` prevents plan being restored.**
- **Agent** (p. 59): a session started with `--agent` looks for the agent in the original directory (if
  trusted), then where you resume; if missing, resumes with **default tools and a warning** — "a resumed
  session can have more tools than the one you left".
- **Model not restored** when retired, disallowed by `availableModels`, overridden by `--model` or an
  `ANTHROPIC_MODEL`-family env var, or on providers using deployment IDs (p. 59).
- **Not restored — pass again**: `--mcp-config`, `--settings`, `--plugin-dir`, `--fallback-model`,
  `--add-dir`; directories added mid-session with `/add-dir` are not restored either. Standard settings files
  are re-read at launch (p. 59).
- **Record before consequential resumed work** (p. 59): session ID; working dir, worktree, branch; version,
  model, provider; loaded instruction files and agent; permission mode and rules; sandbox on/off; connectors.
  **`/status`, `/context all`, `/permissions`, `/mcp`** answer it all.
- **Gotchas** (p. 59): sessions whose **first prompt was `/loop` don't appear in the picker and are skipped by
  `--continue`**; sessions created by `claude -p` or the Agent SDK are also left out of both — resume by ID.
  Resuming a still-running background session opens the running session (2.1.285+); with piped I/O or
  configuring/limiting flags Claude Code sends nothing and **exits with status 1**, naming the `claude attach`
  command; `--fork-session` resumes a copy.
- **Naming** (pp. 59–60): name by outcome (e.g. `client-x-brief-source-audit`). Unnamed sessions get a
  default display name like `my-app-3f` (not a resume handle) plus a generated title from the first prompt
  (which is). Two live sessions with the same name → the newer gets a two-word suffix (2.1.232+).
- **Storage** (p. 60): transcripts are JSONL at `~/.claude/projects/<project>/<session-id>.jsonl`, `<project>`
  = working-dir path with non-alphanumerics replaced by hyphens. Format internal — use `/export`, or structured
  interfaces: **`claude -p --output-format json`**, the **`transcript_path`** supplied to hooks and status
  lines, or the Agent SDK.
- **Table 9 — transcript controls** (p. 60): move storage off `~/.claude` → `CLAUDE_CONFIG_DIR` (env);
  name project dir → `CLAUDE_CODE_PROJECT_DIR_NAME` (env, with CLAUDE_CONFIG_DIR, 2.1.234+); change 30-day
  retention → **`cleanupPeriodDays`** (settings.json); age limit for Desktop/Cowork transcripts →
  **`desktopSessionCleanupPeriodDays`** (user/managed settings or `--settings`, 2.1.248+); suppress transcript
  writes in all modes → **`CLAUDE_CODE_SKIP_PROMPT_HISTORY`** (env); suppress for one non-interactive run →
  **`--no-session-persistence`** with `claude -p`.
- **Retention nuances** (p. 60): Desktop/Cowork transcripts kept at any age unless
  `desktopSessionCleanupPeriodDays` is set, then deleted only when older than **both** limits (7 beside default
  30 still keeps 30 days); managed `cleanupPeriodDays` and HIPAA config apply the ordinary limit instead. The
  sweep is **skipped in a `--bare` run** and paused where the retention period can't be safely determined
  (`/status` reports it). **`claude purge`** deletes a project's transcripts sooner; **`claude rm`** on a
  background session leaves its transcript on disk.
- CAUTION (pp. 60–61): **transcripts are plaintext on disk**; never let a secret into output assuming
  encryption.
- **When to start another session** (p. 61): objective changes; decision needs independent review; context
  dominated by discarded work; bounded subtask can run isolated; alternative path. **Don't run parallel
  sessions that edit the same files** — use worktrees or strict file ownership (Ch. 29).

## Definitions
| Term | Definition |
|---|---|
| MEMORY.md | Auto-memory index file; first 200 lines / 25 KB loaded each conversation |
| Path-scoped rule | `.claude/rules/*.md` with `paths:` frontmatter, loaded on matching file access |
| Idle compaction | Automatic summarisation of a ≥200K-token conversation idle ~1 h |
| Rehydration | Resume model: old conversation + current environment |
| `/branch` vs `--fork-session` | Same copy; same process (grants kept) vs new process (grants lost) |
| `/subtask` | Fork subagent with full conversation; returns a result |

## Worked examples (paraphrased from exercises and Appendix M)
1. **CLAUDE.md as an index** (Ch. 9 exercise p. 48; solution pp. 219–220): a short file with Layout, Rules,
   and "Where to look" pointers (schema, criteria, archive) — the pointers make it an index. Verify in a clean
   session by asking for the rules **without reading** `notes/`/`sources/`; an immediate answer citing CLAUDE.md
   shows only that it loaded — confirm with `/context all` and test a rule by asking for the forbidden thing.
   Classification: stable rules → CLAUDE.md (layout, citation format); stable but subtree-scoped → path-scoped
   rule ("never edit a PDF in place" on `sources/`, "British spelling" on `drafts/`); a repeated procedure → a
   skill. Check: line count (~200 max) and `/context` cost at turn zero.
2. **Handoff that survives a clean session** (Ch. 11 exercise p. 56; solution pp. 220–221): record `/context`
   numbers first; ask for `drafts/HANDOFF.md` with a schema: Goal; Done (with evidencing artefact); Not done
   (ordered); Open issues (options + cost); **Rejected** approaches with reasons (the most-omitted, most
   valuable item); Next check; **Boundaries restated in full**. "Write no history." In the new session ask what
   is done, what is blocking, what is the next check — before supplying anything; compare `/context`.

## Common misconceptions / pitfalls
- CLAUDE.md is part of the system prompt / is enforced — no, a user message after it; advisory.
- Local files override project files — no, concatenated; local appended later.
- Imports save context — no, they load at launch.
- AGENTS.md is always read — no, only when no CLAUDE.md exists (default setting).
- `/memory` proves what loaded — no, use `/context all`.
- Auto memory is per-worktree — no, per repository by default.
- Auto memory is swept after 30 days — no, excluded.
- Path-scoped rules survive `/compact` — no, they reload only on match.
- `/clear` keeps an active goal — no, it clears it.
- Resume restores flags like `--add-dir` or `--mcp-config` — no.
- `/fork` and `/branch` are the same — no (background session vs in-process copy).

## Notable quotes (≤ 2, attributed, with page/section)
- "A conversation is a working surface, not a database." (Soldani, p. 54)
- "/memory is the editor, not the evidence" (p. 46)

## Conflicts with other sources
- Figure 3 mixes documented cells and the author's inferences (stated on p. 55); `/clear` vs scheduled tasks
  is explicitly UNVERIFIED. Lessons should not test the inferred cells as hard facts.
- "This corrects E5" (p. 51) refers to an entry in an appendix outside pp. 1–119 (likely the evidence ledger);
  not checked here.

## Usefulness for teaching
Core source for ST02 (context ops, compaction, resume rules, Figure 3), ST03 (hierarchy, AGENTS.md, imports,
rules, limits) and ST04 (auto memory). Some facts for ST13 (worktrees share auto memory; no parallel edits) and
ST15 (`--output-format json`, `--no-session-persistence`, `-p` sessions hidden from picker). Difficulty:
intermediate–advanced.
