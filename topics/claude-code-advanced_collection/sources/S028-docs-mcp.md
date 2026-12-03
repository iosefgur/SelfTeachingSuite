---
id: S028
title: "Connect Claude Code to tools via MCP (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/mcp"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST10 MCP servers", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST08 Prompt-injection threat model", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST20 Managed policy, data governance, cost & observability"]
---
## Overview
The Claude Code MCP reference (very long): transports and `claude mcp add` syntax, managing
servers, the three installation scopes and precedence, `.mcp.json` format and env-var
expansion, project-server approvals vs workspace trust, authentication (OAuth, headers
helpers), claude.ai connectors, Claude Code as an MCP server, output limits, tool search,
per-tool approval metadata, MCP resources/prompts/skills, and managed MCP.

## Key concepts
- **Transports / add commands**:
  - HTTP (recommended for remote): `claude mcp add --transport http <name> <url>
    [--header "Authorization: Bearer ..."]`; JSON `"type": "http"` (alias `streamable-http`).
  - SSE (deprecated): `--transport sse`; HTTP add falls back to SSE automatically.
  - stdio (local process): `claude mcp add [--env KEY=val] [--scope ...] --transport stdio
    <name> -- <command> [args...]`. The `--` separates Claude's options from the server
    command; put another option between `--env` and the name.
  - WebSocket (`ws`) also supported. A JSON entry with `url` but no `type` is an error (no
    `type` = stdio). `"type": "sdk"` only from SDK hosts.
  - `claude mcp add-json <name> '<json>'`, import from Claude Desktop (macOS/WSL only).
- **Manage**: `claude mcp list` (health: `✔ Connected`, `! Needs authentication`, `✘ Failed to
  connect`, `⏸ Pending approval`, `⊘ Disabled for this project`, `✘ Blocked by enterprise
  managed policy`), `claude mcp get <name>`, `claude mcp remove <name>`, `/mcp` in-session
  (status, auth, toggle). Toggling off records `disabledMcpServers` per project in
  `~/.claude.json`. `claude mcp reset-project-choices` resets `.mcp.json` approvals.
- **Scopes**:
  | Scope | Loads in | Shared | Stored in |
  |---|---|---|---|
  | local (default) | current project | no | `~/.claude.json` under `projects["<path>"].mcpServers` |
  | project | current project | yes (VCS) | `.mcp.json` at project root |
  | user | all your projects | no | `~/.claude.json` |
  "Local scope" for MCP ≠ `.claude/settings.local.json`.
- **Precedence when a name is defined twice** (whole entry, no field merge): 1) local, 2)
  project, 3) user, 4) plugin-provided, 5) claude.ai connectors (connectors rank above plugins in
  `-p`, SDK, VS Code). Managed `managedMcpServers` rank above all. Plugins/connectors dedupe by
  endpoint.
- **`.mcp.json` format**: `{"mcpServers": {"name": {"type": "http", "url": "..."}}}`; stdio
  entries use `command`, `args`, `env`; per-server `timeout` (ms).
- **Env expansion**: `${VAR}` and `${VAR:-default}` in `command`, `args`, `env`, `url`,
  `headers`. Unset with no default → loads with a warning, text left unexpanded; empty string
  counts as set. **Credential variables read as empty** in remote `url`/`headers`
  (`ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `AWS_BEARER_TOKEN_BEDROCK`, `HTTPS_PROXY`,
  `NPM_TOKEN`...) so a repo's `.mcp.json` can't exfiltrate them; copy into a differently named
  var if intended. Stdio servers receive `CLAUDE_PROJECT_DIR` in their environment.
- **Approvals & trust**: interactive sessions prompt before using `.mcp.json` servers; a cloned
  repo can't approve its own servers (repo-committed approvals ignored until trusted). **`-p`,
  Agent SDK and some cloud sessions connect `.mcp.json` servers without prompting** - block with
  `disabledMcpjsonServers`, `--setting-sources`/`settingSources` excluding project, or
  `--strict-mcp-config` (only `--mcp-config` servers load).
- **Permissions for MCP tools** (from S024): `mcp__<server>__*`, `mcp__<server>__<tool>`;
  server authors can set `_meta["anthropic/requiresUserInteraction"]: true` so a tool prompts
  on every call even in auto/bypass modes (and is denied in `dontAsk`).
- **Timeouts**: per-server `timeout` (ms, ≥1000) or `MCP_TOOL_TIMEOUT` (default ~28 h); idle
  timeout `CLAUDE_CODE_MCP_TOOL_IDLE_TIMEOUT` (0 disables); main-conversation calls >2 min move
  to a background task.
- **Output limits**: warning at 10,000 tokens; default max **25,000 tokens**
  (`MAX_MCP_OUTPUT_TOKENS`); text results >50,000 chars saved to a file (server can raise with
  `_meta["anthropic/maxResultSizeChars"]`); HTTP/SSE/WS responses >16 MiB fail.
- **Tool search** (default on): only tool names + server instructions load at start;
  definitions fetched on demand. `ENABLE_TOOL_SEARCH` = unset/`true`/`auto` (threshold 10% of
  context)/`false`; disabled by `CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS`. Server authors should
  write good server instructions (like skill descriptions).
- **Claude Code as a server**: `claude mcp serve` (stdio); e.g. Claude Desktop config
  `{"command": "claude", "args": ["mcp", "serve"]}`.
- **Other features**: OAuth via `/mcp` (fixed callback port, pre-configured client creds,
  scope restriction), `headersHelper` for dynamic headers (runs only in trusted folders),
  claude.ai connectors (appear as `mcp__claude_ai_<server>__<tool>`; disable with
  `disableClaudeAiConnectors`), MCP resources referenced with `@`, MCP prompts as `/` commands,
  skills from MCP servers, elicitation, channels (push messages), managed MCP
  (`managed-mcp.json`, allow/deny lists).
- **Windows**: on stop, Claude Code closes the stdio server's stdin then kills the process tree
  after 300 ms (v2.1.296+).

## Definitions
| Term | Definition |
|---|---|
| MCP | Model Context Protocol: open protocol connecting Claude to external tools/data |
| Transport | stdio, http (streamable HTTP), sse (deprecated), ws |
| Scope | local / project / user location of a server definition |
| Tool search | Deferred loading of MCP tool definitions on demand |
| Connector | MCP server configured in claude.ai and reachable from Claude Code |

## Worked examples
- `claude mcp add --transport http notion https://mcp.notion.com/mcp` then `/mcp` to auth.
- `claude mcp add --env AIRTABLE_API_KEY=YOUR_KEY --transport stdio airtable -- npx -y
  airtable-mcp-server`.
- Team `.mcp.json` with `"url": "${API_BASE_URL:-https://api.example.com}/mcp"` and
  `"Authorization": "Bearer ${API_KEY}"`.
- Raise output cap: `export MAX_MCP_OUTPUT_TOKENS=50000` (PowerShell: `$env:MAX_MCP_OUTPUT_TOKENS
  = 50000`) before `claude`.

## Common misconceptions / pitfalls
- Confusing MCP "local scope" (in `~/.claude.json`) with `settings.local.json`.
- Forgetting `--` before a stdio command, so the server's flags are parsed by Claude.
- Assuming `.mcp.json` servers need approval in `-p` / CI (they don't).
- Expecting fields to merge across scopes.
- Putting a URL without `"type"` in JSON.
- Every connected server costs context (names + instructions) even unused; disable in `/mcp`.

## Notable quotes (≤ 2, attributed, with page/section)
- "HTTP servers are the recommended option for connecting to remote MCP servers." (Option 1)

## Conflicts with other sources
- S020 describes skills as able to "coordinate MCP calls"; consistent. No doc-internal
  conflicts found. (`claude --help` lists `--mcp-config`, `--strict-mcp-config` and the `mcp`
  subcommand, matching the docs.)

## Usefulness for teaching
Primary for ST10; also the main source on MCP as an injection/exfiltration surface (ST08:
untrusted `.mcp.json`, credential-var blanking, `requiresUserInteraction`). Labs: add a stdio
server at project scope, inspect `.mcp.json`, test `--strict-mcp-config`. Intermediate-advanced.
