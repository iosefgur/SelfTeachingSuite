---
id: S032
title: "Run Claude Code programmatically (headless); CLI reference (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/headless ; https://code.claude.com/docs/en/cli-reference"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST15 Headless mode (claude -p, output formats, --json-schema, budget, tool allowlists)", "ST16 CI/CD & GitHub Actions", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST08 Prompt-injection threat model", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)"]
---
## Overview
The headless page covers non-interactive (`-p` / print) runs: exit codes, bare mode, background
work at exit, SIGTERM, output formats, structured output, streaming events, tool
pre-approval, unattended permission handling, slash commands in `-p`, system-prompt flags and
continuing conversations. The CLI reference is the flag table. The two were checked against
`claude --help` from v2.1.318.

## Key concepts
- **Exit status**: 0 on success and non-zero on failure. An invalid flag is reported on stderr
  before the run starts. SIGTERM gives **exit 143**: the in-progress turn stays unfinished, no
  result is recorded, Bash process trees are killed and `SessionEnd` hooks still run. Send
  SIGINT to end the turn instead. `CLAUDE_CODE_RESUME_INTERRUPTED_TURN=1` makes a resume continue
  the interrupted turn. `-p` rejects `--bg`.
- **`--bare`** skips auto-discovery of hooks, skills, custom commands, subagents, MCP servers,
  auto memory and CLAUDE.md, and sets `CLAUDE_CODE_SIMPLE=1`. Rules that still hold in bare mode:
  - Settings files and their permission rules are still read.
  - Auth comes only from `ANTHROPIC_API_KEY` or an `apiKeyHelper` in `--settings`. No OAuth and
    no keychain.
  - Tools available: Bash, file read and file edit.
  - Load extras explicitly: `--append-system-prompt[-file]`, `--settings`, `--mcp-config`,
    `--agents`, `--plugin-dir`/`--plugin-url`.
  - **Hooks never run in bare mode**, even when passed via `--settings` or a plugin.
  - Also: no system reminders and no background tasks.
  - Since v2.1.286 these limits are complete.
  - It is the recommended mode for scripts and will become the default for `-p` in a future
    release.
- **Without `--bare`**, `-p` runs the project's `.claude/settings.json` hooks and connects
  `.mcp.json` servers **even in a never-trusted folder**: there is no trust dialog and no
  per-server approval. This is a key ST08 fact for CI on untrusted PRs.
- **Background work at exit**: the run waits for background commands, subagents/workflows,
  Monitor watches and `/loop` wakeups.
  - Cap: 10 min of idle waiting (`CLAUDE_CODE_PRINT_BG_WAIT_CEILING_M...`, a variable truncated
    in the extract; see the env-vars page).
  - Reaching `--max-budget-usd` stops background work.
  - A command moved to the background at timeout can let `-p` exit 0 before it finishes. Raise
    `BASH_DEFAULT_TIMEOUT_MS`.
  - MCP background work is not awaited.
- **Stdin**: piped input is capped at **10 MB**; over the cap the run exits non-zero.
- **Output formats** (`--output-format`): `text` (default), `json` and `stream-json`.
  - `json` contains `result`, `session_id`, usage, `total_cost_usd` and a per-model cost
    breakdown.
  - `stream-json` is NDJSON. Add `--verbose`, plus `--include-partial-messages` for token
    deltas (`stream_event` / `text_delta`).
  - Find `result` messages by `type`, because a task notification can start another turn after
    a result.
  - `--input-format stream-json` sends input as a stream.
- **Structured output**: `--output-format json --json-schema '<schema>'`. The answer lands in
  **`structured_output`**.
  - An invalid schema gives `Error: --json-schema is not a valid JSON Schema`.
  - The `format` keyword is treated as an annotation only.
  - If Claude declines, the field is absent, so check that it exists.
  - Print mode only.
- **Stream events**:
  - `system/init` (model, tools, MCP servers, plugins, `capabilities[]`) lets you fail CI on
    `plugin_errors` or `mcp_server_errors`. Invalid `--mcp-config` entries are skipped silently
    when stderr is captured.
  - `system/api_retry` carries `attempt`, `max_retries`, `retry_delay_ms`, `error_status` and an
    `error` category such as `rate_limit`, `overloaded`, `billing_error`.
  - `system/plugin_install` events appear with `CLAUDE_CODE_SYNC_PLUGIN_INSTALL`.
  - Subagent messages carry `parent_tool_use_id`. A forked skill started from the prompt shows
    the prefix `forked-command-`. Add `--forward-subagent-text` to include their text and
    thinking.
- **Tool approval**: `--allowedTools "Bash,Read,Edit"` pre-approves tools and uses permission-rule
  syntax.
  - `Bash(git diff *)`: the space before `*` matters.
  - Unlisted tools still run if they need no approval.
  - In Manual mode `-p`, a call that needs approval is denied unless a `PermissionRequest` hook
    or another mechanism approves it.
  - `--tools` restricts the built-in set: `""` = none, `"default"`, or a list. It does not touch
    MCP tools; use `--disallowedTools "mcp__*"` for those.
  - On macOS/Linux/WSL the default set leaves out Glob/Grep. **Native Windows keeps them.**
- **Baseline modes** for `-p`:
  - `auto`: classifier.
  - `dontAsk`: deny anything that would prompt. Good for locked-down CI; reads in working dirs
    and read-only commands still run.
  - `acceptEdits`: edits plus `mkdir`/`touch`/`mv`/`cp`.
- **`--permission-prompts none`** (v2.1.259+): one run only.
  - Prompts are denied (unless a `PermissionRequest` hook allows them) and Claude is told not to
    retry.
  - AskUserQuestion is removed.
  - Denials show as `permission_denied` events and in `permission_denials`.
  - The persistent equivalent is `permissions.denyInsteadOfPrompting: true`.
- **Budget and turns**: `--max-budget-usd 5.00`.
  - Print mode only and based on a client-side estimate. Subagent spend counts, and spend can
    pass the cap, so leave headroom.
  - At the cap, new subagents fail with `Budget limit reached` (v2.1.217+).
  - `--max-turns 3` (print mode only, no default limit) is in the docs table but **not in
    `--help`**.
- **Other CLI-reference flags worth knowing**:
  - `--restricted` (v2.1.248+): for eval harnesses. Removes WebFetch and the command/code tools,
    loads only managed + `--settings`, and refuses bypassPermissions.
  - `--safe-mode`: customizations off, but auth/tools/permissions are normal.
  - `--fallback-model a,b`: a comma-separated chain.
  - `--no-session-persistence`: print only.
  - `--system-prompt` replaces the prompt; it also drops the git status snapshot.
  - `--append-system-prompt` adds to it.
- **Slash commands in `-p`**:
  - User skills and commands work as `/name` in the prompt. MCP skills do not.
  - `/model sonnet`, `/effort`, `/config key=value` and `/output-style` take arguments.
  - Terminal-only commands (e.g. `/login`) are unavailable.
- **Continuing**: `--continue` (most recent) and `--resume <session_id | path-to-.jsonl>`. The
  session is found by ID across projects. Capture it with `jq -r '.session_id'`.

## Definitions
| Term | Definition |
|---|---|
| Print / headless mode | `claude -p`: one non-interactive run that prints a result and exits |
| Bare mode | `--bare`: no auto-discovered customizations; API key auth only |
| `structured_output` | JSON-result field holding schema-validated output |
| `stream-json` | Newline-delimited JSON event stream |
| `permission_denials` | Result field listing calls denied during the run |

## Worked examples
- `claude --bare -p "Summarize README.md" --allowedTools "Read"` (needs `ANTHROPIC_API_KEY`).
- `cat build-error.txt | claude -p 'concisely explain the root cause of this build error' > output.txt`.
- `claude -p "Extract the main function names from auth.py" --output-format json --json-schema
  '{"type":"object","properties":{"functions":{"type":"array","items":{"type":"string"}}},"required":["functions"]}' | jq '.structured_output'`.
- `claude -p "Update the dependency pins and run the tests" --permission-mode auto --permission-prompts none`.
- Commit bot: `--allowedTools "Bash(git diff *),Bash(git log *),Bash(git status *),Bash(git commit *)"`.
- `package.json` script `git diff main | claude -p \"you are a typo linter...\"` (escaped double
  quotes for Windows portability).
- Session chaining: `session_id=$(claude -p "Start a review" --output-format json | jq -r '.session_id')`.

## Common misconceptions / pitfalls
- Assuming `-p` asks before running a repo's hooks or `.mcp.json` servers. It doesn't.
- Expecting `--bare` to use the Pro/Max subscription login.
- Expecting `--bare` to run hooks passed by `--settings`.
- Reading `structured_output` without checking that it exists.
- Writing `Bash(git diff*)` without the space, which also matches `git diff-index`.
- Treating `--max-budget-usd` as a hard billing cap.
- Using `--tools` to block MCP tools.
- PowerShell quoting of `--json-schema` JSON differs from bash. Prefer a schema in a variable or
  in Git Bash.

## Notable quotes (≤ 2, attributed, with page/section)
- "`--bare` is the recommended mode for scripted and SDK calls that don't need hooks, and will
  become the default for `-p` in a future release." (headless, Start faster with bare mode)

## Conflicts with other sources
- `--max-turns` appears in the docs (CLI reference, and S022's example) but **not** in
  `claude --help` v2.1.318. Test it before teaching.
- Docs say "Manual mode" while the help's mode list has `manual`. Older pages and S024 use
  `default`.
- The help's `--bare` text matches the docs.

## Usefulness for teaching
Primary for ST15 and the basis for ST16 and the ST21 capstone (schema-validated research
brief: `--json-schema`, `--max-budget-usd`, `--permission-prompts none`, `--bare`). Labs:
pipe a diff and parse JSON with `jq` in Git Bash; failing CI on `mcp_server_errors`.
