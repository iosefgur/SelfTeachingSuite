---
id: S021
title: "How Claude Code works; Explore the context window; Checkpointing; Manage sessions (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/how-claude-code-works ; https://code.claude.com/docs/en/context-window ; https://code.claude.com/docs/en/checkpointing ; https://code.claude.com/docs/en/sessions"
published: "living docs (fetched as Markdown via the .md suffix)"
accessed: 2026-12-03
reliability: A
subtopics: ["ST01 Agentic loop & tools", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST04 Auto memory; advisory vs deterministic control"]
---
## Overview
Four official pages that explain the core architecture: the agentic loop (gather context →
act → verify), tool categories, what Claude can access, execution environments, how the
context window fills and what survives compaction, file checkpoints and `/rewind`, and how
sessions are stored, resumed, forked and named. Foundation for days 1-2.

## Key concepts
- **Agentic loop** (how-claude-code-works#the-agentic-loop): three blending phases, *gather
  context, take action, verify results*, repeated until done; the user can interrupt any time.
  Two components: **models** reason, **tools** act. "Claude Code is the layer around the model
  that provides the tools and manages the context" = the **agentic harness**.
- **Five built-in tool categories**: file operations, search, execution (shell, git, tests),
  web (search/fetch), code intelligence (type errors, go-to-definition; requires code
  intelligence plugins). Plus orchestration tools (spawn subagents, ask questions). Each tool
  result feeds the next decision. Full list: tools-reference.
- **What Claude can access** when you run `claude` in a folder: the project (subdirs; other
  files with permission), your terminal (any command you could run), git state, CLAUDE.md
  (or AGENTS.md in its place), **auto memory** (first **200 lines or 25KB of MEMORY.md**,
  whichever first, loaded at session start), configured extensions (MCP, skills, subagents,
  Claude in Chrome).
- **Execution environments**: Local (default), Cloud (Anthropic-managed VMs or self-hosted
  environments), Remote Control (your machine, driven from a browser). The loop is identical in
  every interface (terminal, desktop, IDE, claude.ai/code, CI/CD).
- **Sessions**: each message/tool use/result is written to plaintext JSONL at
  `~/.claude/projects/<project>/<session-id>.jsonl` (`<project>` = cwd path with
  non-alphanumerics replaced by `-`). Sessions are independent: a new session starts with a
  fresh context window (only CLAUDE.md and auto memory carry over).
- **Resume vs fork**: `claude --continue` (most recent session in this directory) and
  `claude --resume [name|id|transcript-path]` reopen the *same* session ID and append;
  `--fork-session` or `/branch [name]` copies history into a *new* session ID, original
  unchanged. `claude --from-pr <number>` opens the picker filtered to sessions linked to a PR.
  `/resume` switches sessions from inside one. `/rename <name>` names a session.
- **Flags not restored on resume** (pass again): `--mcp-config`, `--plugin-dir`, `--add-dir`,
  `--settings`, `--fallback-model`, `--tools`, `--allowedTools`, `--disallowedTools`.
  Permission mode IS restored from the terminal (`--continue`/`--resume <id>` without `-p`),
  with exceptions (e.g. `bypassPermissions` is not restored; plan mode generally is).
- **Two terminals on one session** write to one transcript and messages can go missing; add
  `--fork-session` to each command to keep both.
- `claude -p` and Agent SDK sessions are left out of the picker and `--continue`, but can be
  resumed by ID (`claude -p --resume <id> --output-format json "..."`).
- **Context window contents**: conversation, file contents, command output, CLAUDE.md, auto
  memory, skill descriptions/bodies, system instructions, and system reminders Claude Code adds
  (CLAUDE.md, output style, "file changed on disk" notes, commit/PR attribution lines; change
  with `attribution` / `includeGitInstructions: false` settings).
- **What loads before you type**: system prompt, auto memory, environment info, MCP tool
  *names* (definitions deferred via tool search), skill *descriptions*, `~/.claude/CLAUDE.md`,
  project CLAUDE.md (and output style / `--append-system-prompt` text). As Claude works:
  file reads, path-scoped rules (loaded with matching files), hook output.
- **What survives compaction** (context-window table): system prompt & output style still
  apply; project-root CLAUDE.md, unscoped rules and auto memory are **re-injected from disk**;
  skill descriptions rebuilt (v2.1.304+); plan-mode plan re-injected; path-scoped rules and
  nested CLAUDE.md reload only on demand (when the trigger file is touched again); up to **5**
  most recently modified read/edited files re-read (a file > 5,000 tokens returns only as a
  `Referenced file`); invoked skill bodies re-injected capped at **5,000 tokens per skill and
  25,000 total**, oldest dropped, truncation keeps the start; hook-added context is summarized;
  `SessionStart` hooks with matcher `compact` run again.
- **Context controls**: `/context` (live breakdown by category, which CLAUDE.md/memory files
  loaded), `/compact [focus]`, a "Compact Instructions" section in CLAUDE.md, `/rewind` →
  *Summarize from here / up to here*, `/autocompact <tokens>` (e.g. `/autocompact 500k`),
  `/clear` between unrelated tasks (previous session stays resumable), delegate big reads to
  subagents, 1M-context models via `[1m]` variants. Auto-compaction stops after a few attempts
  with a "thrashing" error if one huge output refills context.
- **Checkpoints**: every prompt that starts a turn creates one; snapshots kept for the **100
  most recent** checkpoints; saved with the conversation (survive resume); deleted by the
  retention sweep about **30 days** after last save. Open with `/rewind` (alias `/undo`) or
  **Esc Esc** on an empty prompt. Actions: Restore code and conversation / Restore
  conversation / Restore code / Summarize from here / Summarize up to here / Never mind.
- **Checkpoint limits**: files changed *only* by Bash are not tracked; subagent edits generally
  not restored (exception: a foreground `context: fork` skill); restoring can discard external
  edits to tracked files; symlinks/hard links skipped (`Restored the code, but skipped N
  files`); remote side effects (DBs, deploys) can never be undone. Not a replacement for git.
- **Permission modes** (overview): Auto (classifier; built-in starting mode for interactive
  terminal/VS Code from v2.1.283), Manual (asks before edits and shell commands), Accept edits,
  Plan (explore and propose without editing source). Cycle with **Shift+Tab**. See S023.
- **Steering**: Esc stops immediately (cancels running tool call); typing a message while
  Claude works queues it and Claude reads it after the current tool calls, within the same turn.

## Definitions
| Term | Definition |
|---|---|
| Agentic harness | The layer around the model that supplies tools and manages context (= Claude Code) |
| Session | A saved conversation tied to a project directory, stored as JSONL |
| Fork / branch | Copy of a session's history into a new session ID |
| Compaction | Replacing conversation history with a structured summary when context fills |
| Checkpoint | Restore point for files Claude's edit tools changed, one per prompt |
| System reminder | Context Claude Code itself injects alongside your messages |

## Worked examples
- "Fix the failing tests" loop: run suite → read errors → search source → read files → edit →
  rerun tests (how-claude-code-works#tools).
- Illustrative token budget (context-window): ~22k tokens in use before `/compact`, ~17k after;
  a subagent used ~9.9k tokens in its own window while returning a ~420-token summary.
- Scripted follow-up: `claude -p --resume <session-id> --output-format json "summarize what we
  changed" | jq -r '.result'` (sessions#access-conversations-from-scripts).

## Common misconceptions / pitfalls
- "Compaction keeps everything" - early detailed instructions can be lost; persistent rules
  belong in CLAUDE.md (which is re-injected).
- Path-scoped rules disappear after compaction until their file is touched again; drop
  `paths:` or move the rule to root CLAUDE.md if it must persist.
- `/rewind` doesn't undo `rm`/`mv`/scripts run via Bash on untouched files, nor subagent edits.
- Resuming does not restore `--allowedTools`, `--mcp-config` etc.
- Switching git branches changes the files Claude sees but not the conversation.

## Notable quotes (≤ 2, attributed, with page/section)
- "Claude Code is the layer around the model that provides the tools and manages the context
  the model sees." (how-claude-code-works, The agentic loop)

## Conflicts with other sources
- None found within the docs. The guide's "Manual" mode is the docs' name for what CLI flags
  call `default` (see S023/S032 for `--permission-mode` values).

## Usefulness for teaching
Core for ST01/ST02; strong exam material (numbers: 200 lines/25KB, 100 checkpoints, 5 files,
5k/25k skill caps; resume vs fork; what survives compaction). Intermediate level.
