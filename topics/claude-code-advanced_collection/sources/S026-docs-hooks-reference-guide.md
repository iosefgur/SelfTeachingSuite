---
id: S026
title: "Hooks reference; Automate actions with hooks (guide) - Claude Code docs"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/hooks ; https://code.claude.com/docs/en/hooks-guide"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST07 Hooks", "ST04 Auto memory; advisory vs deterministic control", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST08 Prompt-injection threat model", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)"]
---
## Overview
The hooks reference (~300 KB) documents every lifecycle event, the configuration nesting
(event → matcher group → handlers), five handler types, input JSON, exit-code semantics, JSON
output, decision control per event, async hooks, security and Windows/PowerShell specifics. The
guide gives recipes (notifications, auto-format, protected files, re-inject context after
compaction, config auditing, auto-approval) and troubleshooting. Hooks are the main
**deterministic** control (ST04).

## Key concepts
- **Configuration shape**: `{"hooks": {"<Event>": [{"matcher": "...", "hooks": [{"type":
  "command", "command": "..."}]}]}}`. Terms: *hook event*, *matcher group*, *hook handler*.
- **Locations**: `~/.claude/settings.json` (all projects), `.claude/settings.json` (shareable),
  `.claude/settings.local.json`, managed policy, plugin `hooks/hooks.json`, skill frontmatter
  (active once the skill is invoked; removed on `/clear`/`/resume`; `once: true` honoured only
  here), subagent frontmatter (only while it runs; its `Stop` becomes `SubagentStop`). Hook
  entries **merge** across levels. `allowManagedHooksOnly` (managed) blocks user/project/local/
  plugin hooks. `disableAllHooks: true` disables non-managed hooks (precedence applies: a
  project `false` overrides a user `true`). `/hooks` = read-only browser showing each hook's
  source. Settings-file edits are picked up by a file watcher.
- **Events** (cadence: per session, per turn, per tool call): `SessionStart`, `Setup`,
  `UserPromptSubmit`, `UserPromptExpansion`, `PreSkillShellCommand`, `PreToolUse`,
  `PermissionRequest`, `PermissionDenied`, `PostToolUse`, `PostToolUseFailure`, `PostToolBatch`,
  `Notification`, `MessageDisplay`, `SubagentStart`, `SubagentStop`, `TaskCreated`,
  `TaskCompleted`, `Stop`, `StopFailure`, `TeammateIdle`, `InstructionsLoaded`, `ConfigChange`,
  `CwdChanged`, `DirectoryAdded`, `FileChanged`, `WorktreeCreate`, `WorktreeRemove`,
  `PreCompact`, `PostCompact`, `PreModelSwitch`, `PostModelSwitch`, `Elicitation`,
  `ElicitationResult`, `SessionEnd`.
- **Matchers**: `"*"`, `""` or omitted = all; only letters/digits/`_`/`-`/space/`,`/`|` = exact
  name(s) (`Edit|Write` or `Edit, Write`); anything else = **unanchored JavaScript regex**
  (`Edit.*` also matches `NotebookEdit`; use `^Edit$`). Case-sensitive. What is matched varies:
  tool name for tool events (MCP: `mcp__memory__.*`); `SessionStart`: `startup|resume|clear|
  compact|fork`; `SessionEnd`: `clear|resume|logout|prompt_input_exit|other`; `PreCompact`:
  `manual|auto`; `SubagentStart/Stop`: agent type; `ConfigChange`: `user_settings`,
  `project_settings`, `local_settings`, `policy_settings`, `skills`; `InstructionsLoaded`:
  `session_start|nested_traversal|path_glob_match|include|compact`; `FileChanged`: filenames.
  No matcher support: `UserPromptSubmit`, `Stop`, `PostToolBatch`, `TeammateIdle`, `Task*`,
  `Worktree*`, `CwdChanged`, `MessageDisplay`.
- **Handler types**: `command` (stdin JSON → exit code/stdout), `http` (POST body; JSON response),
  `mcp_tool`, `prompt` (single-turn LLM returns `{"ok": bool, "reason": ...}`; `$ARGUMENTS`
  placeholder for input JSON), `agent` (experimental subagent with Read/Grep/Glob). Matching
  hooks run **in parallel**; identical handlers across settings files run once.
- **Common handler fields**: `type`, `if` (one permission-rule pattern, e.g. `"Bash(git *)"`,
  best-effort filter - not for enforcement), `timeout` (seconds; defaults 600 for
  command/http/mcp_tool, 30 prompt, 60 agent; 30 on UserPromptSubmit/model-switch;
  `SessionEnd` shares a 1.5 s budget), `statusMessage`, `once`. Command-only: `command`, `args`
  (exec form, no shell), `async`, `asyncRewake` (wakes Claude on exit 2), `shell`
  (`"bash"`|`"powershell"`), `onFailure` (`"continue"`|`"block"`, v2.1.295+).
- **Path placeholders**: `${CLAUDE_PROJECT_DIR}` (project root where the session started; stays
  put in worktrees - read `cwd` from input instead), `${CLAUDE_PLUGIN_ROOT}`,
  `${CLAUDE_PLUGIN_DATA}`. Prefer exec form with `args`; in shell form double-quote them.
- **Common input fields** (stdin JSON): `session_id`, `prompt_id`, `transcript_path`, `cwd`,
  `scratchpad_dir`, `permission_mode` (`"default"` even when UI says Manual), `effort.level`,
  `hook_event_name`, plus `agent_id`/`agent_type` inside subagents; tool events add
  `tool_name`, `tool_input`, `tool_use_id`. Stop adds `stop_hook_active`,
  `last_assistant_message`, `background_tasks`, `session_crons`.
- **Exit codes**: **0** = success (stdout parsed as JSON if it is one JSON object; plain stdout
  becomes Claude-visible context only for `UserPromptSubmit`, `UserPromptExpansion`,
  `SessionStart`, `PostModelSwitch`; `PreCompact` stdout becomes compaction instructions).
  **2** = blocking error on events that can block; **stderr** is the reason fed to Claude.
  **Any other code** = non-blocking error (action proceeds) unless `onFailure: "block"`.
  Claude never sees stderr from an exit-0 hook.
- **Exit 2 per event (selected)**: PreToolUse blocks the call; UserPromptSubmit rejects the
  prompt; Stop/SubagentStop/TeammateIdle keep working; TaskCreated rolls back; TaskCompleted
  prevents completion; ConfigChange blocks (except `policy_settings`); PreCompact blocks
  compaction; PostToolBatch stops the loop; PostToolUse/PostToolUseFailure just show stderr to
  Claude (tool already ran); PermissionRequest *not* read as a decision; SessionStart/
  SessionEnd/Notification can't block; WorktreeCreate fails on any non-zero.
- **JSON output** (exit 0): universal `continue` (false = stop processing entirely; doesn't
  block PreToolUse by itself), `stopReason`, `systemMessage` (shown to user),
  `terminalSequence` (OSC notifications/bell), `suppressOutput` (no effect); top-level
  `decision`/`reason` (e.g. Stop: `{"decision": "block", "reason": "..."}`);
  `hookSpecificOutput` with `hookEventName` (e.g. `additionalContext`, injected as a system
  reminder). Strings capped at **10,000 chars** (overflow saved to a file + 2,000-char preview).
- **PreToolUse decision control**: `hookSpecificOutput.permissionDecision` = `allow` | `deny` |
  `ask` | `defer`, `permissionDecisionReason`, `updatedInput` (replaces whole input). Multiple
  hooks: **deny > defer > ask > allow**. `defer` only in `-p` with a single tool call (lets an
  SDK host pause). Old top-level `decision: approve|block` is deprecated.
- **Hooks vs permissions**: hook `allow` never bypasses deny/ask rules; hook `deny` (or exit 2)
  holds in every mode including `bypassPermissions`/`--dangerously-skip-permissions`; PreToolUse
  fires before the mode check. In plan mode a hook `allow` has no effect on edits.
- **Stop loop guard**: after **8** consecutive stop-hook continuations without a tool call Claude
  Code ends the turn; check `stop_hook_active` and exit 0; cap via
  `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`. `/goal` = built-in session-scoped prompt-based Stop hook.
- **Security**: command hooks run with your full user permissions, outside the sandbox.
  Interactive sessions hold back all settings-file hooks until workspace trust is accepted;
  **`-p`/SDK treat the folder as trusted**, so a repo's committed hooks run - use `--bare` or
  `--settings '{"disableAllHooks": true}'`. Best practices: validate input, quote `"$VAR"`,
  block `..` traversal, absolute paths, skip sensitive files.
- **Windows**: shell form runs via **Git Bash** on Windows, or PowerShell if Git Bash isn't
  installed; `"shell": "powershell"` forces PowerShell (auto-detects `pwsh.exe`, falls back to
  `powershell.exe` 5.1). In PowerShell write `${CLAUDE_PROJECT_DIR}` or
  `$env:CLAUDE_PROJECT_DIR`, never bare `$CLAUDE_PROJECT_DIR` (becomes `$null`). Example:
  `"command": "& \"$env:CLAUDE_PROJECT_DIR\\.claude\\hooks\\check.ps1\""`. A guard hook that
  must block on failure should set `"onFailure": "block"` (behaviour otherwise changes when Git
  Bash appears). `CLAUDE_CODE_GIT_BASH_PATH` points to Git Bash. Windows has no `/dev/tty`; the
  protect-files recipe normalizes backslashes (`${FILE_PATH//\\//}`). Windows notification
  recipe uses `powershell.exe` + `System.Windows.Forms.MessageBox` (opens a dialog).
- **Debugging**: `claude --debug` → `~/.claude/debug/<session-id>.txt` (not printed to terminal)
  or `--debug-file <path>`; `CLAUDE_CODE_DEBUG_LOG_LEVEL=verbose`; test a script by piping JSON:
  `echo '{"tool_name":"Bash","tool_input":{"command":"ls"}}' | ./my-hook.sh; echo $?`.

## Definitions
| Term | Definition |
|---|---|
| Hook | User-defined handler the harness runs at a lifecycle event |
| Matcher group | Filter object selecting which occurrences of an event trigger handlers |
| Blocking error | Exit code 2: stops the action on blockable events; stderr goes to Claude |
| additionalContext | Hook output string injected into Claude's context as a system reminder |
| Exec form | Command hook with `args`: executable spawned directly without a shell |

## Worked examples
- **Auto-format**: PostToolUse, matcher `Edit|Write`, command
  `f=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown "$f"`.
- **Protect files**: PreToolUse `Edit|Write` → `.claude/hooks/protect-files.sh` reads
  `.tool_input.file_path`, exits 2 with "Blocked: ..." on stderr for `.env`,
  `package-lock.json`, `.git/`. Note Claude could still use Bash, so add `Edit(/.env)` deny rules
  and/or the sandbox.
- **Re-inject after compaction**: SessionStart matcher `compact`, command `echo 'Reminder: use
  Bun, not npm...'` (stdout becomes context).
- **Block rm**: script exits 2 when `tool_input.command` starts with `rm`; Claude sees
  `PreToolUse:Bash hook error: [...]: Blocked: rm commands are not allowed`.
- **Two hooks on Bash**: a logger (exit 0) and a guard (exit 2) both run; deny wins.

## Common misconceptions / pitfalls
- Using exit 1 to block (it is non-blocking).
- Printing JSON *and* exiting 2 expecting `allow` to work.
- Regex surprises: `Edit.*` matches `NotebookEdit`.
- Expecting PostToolUse to undo an action.
- Infinite Stop loops (ignore `stop_hook_active`).
- Relying on the `if` field or on prompt/agent hooks for hard enforcement.
- Hooks are not sandboxed and run under `-p` in untrusted repos.
- On Windows, a Bash-written hook silently running in PowerShell when Git Bash is missing.

## Notable quotes (≤ 2, attributed, with page/section)
- "Command hooks execute shell commands with your full user permissions." (hooks, Security
  considerations)

## Conflicts with other sources
- None substantive. S022 shows a Stop hook using `... 1>&2 || exit 2` (consistent with stderr
  as the reason). The reference says the default `timeout` is 600 s; the guide says "10 minutes"
  (same).

## Usefulness for teaching
Primary for ST07; rich in exam material (exit codes table, decision precedence, matcher rules,
event list, 8-stop cap, trust under `-p`). Windows/PowerShell section is directly relevant.
Hands-on labs: protect-files hook in PowerShell, Stop-hook test gate, SessionStart compact.
