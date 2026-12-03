---
id: S034
title: "Agent SDK overview; How the agent loop works (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/agent-sdk/overview ; https://code.claude.com/docs/en/agent-sdk/agent-loop"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST17 Agent SDK", "ST01 Agentic loop & tools", "ST15 Headless mode (claude -p, output formats, --json-schema, budget, tool allowlists)", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST20 Managed policy, data governance, cost & observability"]
---
## Overview
The overview places the Agent SDK among Claude's tools and lists its capabilities, plus
branding and licensing rules. The agent-loop page explains the loop as the SDK exposes it:
- turns and message types;
- tools and their permissions;
- turn, budget and effort limits;
- permission modes;
- context and compaction;
- sessions;
- result subtypes;
- hooks.
It ends with a complete Python/TypeScript example.

## Key concepts
- **Positioning**:
  - **Agent SDK** is a Python/TypeScript library running the Claude Code binary (bundled, so no
    separate install is usually needed) in a process you operate.
  - **CLI** is the terminal tool.
  - **Client SDK** gives raw API access; you write the tool loop yourself.
  - **Managed Agents** are hosted by Anthropic.
  - For other languages, run `claude -p --output-format json` as a subprocess.
- **Capabilities**: built-in tools, hooks, subagents, MCP, permissions, sessions (resume and fork),
  skills/commands/memory loaded from `.claude/` and `~/.claude/`, and plugins loaded by local path.
- **Imports**: Python `from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage`.
  TypeScript `import { query } from "@anthropic-ai/claude-agent-sdk"`. There is a migration
  guide from the older "Claude Code SDK" packages.
- **Loop**:
  1. Receive the prompt; the SDK yields `SystemMessage` subtype `init`.
  2. Claude responds with text and/or tool calls (`AssistantMessage`, one per content block).
  3. Tools execute and results return as `UserMessage`.
  4. Steps 2-3 repeat until a response has no tool calls.
  5. A final `AssistantMessage` is followed by a `ResultMessage`.
  - A **turn** is one pass. Count each tool-calling turn plus one for the final text-only reply.
- **Five core message types**: `SystemMessage` (subtypes `init`, `compact_boundary`,
  `informational`, `worker_shutting_down`), `AssistantMessage`, `UserMessage`, `StreamEvent`
  (only with `include_partial_messages` / `includePartialMessages`) and `ResultMessage`.
  - Python: check with `isinstance()`.
  - TypeScript: check `message.type`. Content is at `message.message.content`.
- **Built-in tools**: Read/Edit/Write, Glob/Grep, Bash, WebSearch/WebFetch, ToolSearch,
  Agent/Skill/AskUserQuestion/TaskCreate/TaskUpdate. Custom tools and MCP are added on top.
  - Read-only tools (and MCP tools marked read-only) can run concurrently.
  - Custom tools run sequentially unless annotated `readOnlyHint`.
- **Options** (`ClaudeAgentOptions`; Python snake_case / TS camelCase):
  - `allowed_tools`/`allowedTools` auto-approve.
  - `disallowed_tools`/`disallowedTools` block, regardless of other settings.
  - `permission_mode`/`permissionMode`.
  - `max_turns`/`maxTurns`, `max_budget_usd`/`maxBudgetUsd` (both default no limit).
  - `effort` (`low`, `medium`, `high`, `xhigh`, `max`), `model`.
  - `setting_sources`/`settingSources` (e.g. `["project"]` to load CLAUDE.md, skills and hooks).
  - `include_partial_messages`, `session_store`.
- **SDK permission modes**:
  - `default`: calls that need approval go to the `canUseTool` callback; **no callback means
    deny**.
  - `acceptEdits`: edits plus `mkdir`/`touch`/`mv`/`cp` in working dirs.
  - `plan`: file-tool edits go to `canUseTool` even if an allow rule matches.
  - `dontAsk`: never prompts.
  - `auto`: classifier.
  - `bypassPermissions`: reserved for CI/containers; a few calls still reach `canUseTool`.
- **Budget mechanics**:
  - Spend is checked after each response arrives, so the response that crosses the cap still
    completes. Leave headroom.
  - Subagent spend counts. Once the cap is reached, new subagents fail with `Budget limit
    reached`.
- **Result subtypes**: `success` (only this one has `result`), `error_max_turns`,
  `error_max_budget_usd`, `error_during_execution`, `error_max_structured_output_retries`.
  - All of them carry `total_cost_usd`, `usage`, `num_turns` and `session_id`.
  - `usage` covers only the main loop. Use `modelUsage` / `model_usage` for the whole tree.
  - `stop_reason` can be `end_turn`, `refusal` and others.
  - A single-shot `query()` **raises** after yielding an error result, so wrap it in try.
- **Context**:
  - Persistent: system prompt, CLAUDE.md (via setting sources; full content every request but
    cached), core tool definitions and skill descriptions.
  - Grows with history.
  - Auto-compaction emits a `compact_boundary` event. Steer it with CLAUDE.md guidance, a
    `PreCompact` hook (`trigger` manual/auto) or by sending `/compact` as a prompt.
- **Sessions**: get the ID from `ResultMessage.session_id` (or init in TS). Resume restores full
  context, and a session can be forked.
- **Hooks in the SDK** are callbacks in *your* process, outside the context window:
  `PreToolUse`, `PostToolUse`, `UserPromptSubmit`, `Stop`, `SubagentStart/Stop`, `PreCompact`.
  TypeScript supports more events than Python.
- **Branding**: "Claude Agent" and "X Powered by Claude" are allowed. "Claude Code" or "Claude
  Code Agent" and look-alike ASCII art are not. Use falls under the Commercial Terms.

## Definitions
| Term | Definition |
|---|---|
| Agent SDK | Library embedding Claude Code's loop in Python/TS apps |
| Turn | One model response plus execution of its tool calls |
| `ResultMessage` | Final message with subtype, result, cost, usage, session ID |
| `canUseTool` | App callback deciding tool calls that need approval |
| `settingSources` | Which settings/CLAUDE.md/skills locations the SDK loads |

## Worked examples
- The page's combined example: `query(prompt="Find and fix the bug causing test failures in the
  auth module", options=ClaudeAgentOptions(allowed_tools=["Read","Edit","Bash","Glob","Grep"],
  setting_sources=["project"], max_turns=30, effort="high"))`. It branches on
  `message.subtype` and prints `total_cost_usd`.
- A four-turn trace of "Fix the failing tests in auth.ts": Bash `npm test` → Read two files →
  Edit + rerun → final text.

## Common misconceptions / pitfalls
- Reading `result` on a non-success subtype (it isn't there).
- Setting `max_turns` equal to the expected tool turns, which forgets the final text turn and
  ends in `error_max_turns`.
- Using `default` mode with no `canUseTool` callback: everything needing approval is denied.
- Assuming `usage` includes subagents.
- Expecting `query()` to return normally on error results.
- Using "Claude Code" in a product name.

## Notable quotes (≤ 2, attributed, with page/section)
- "The `result` field holds the final text output and is only present on the `success` variant,
  so always check the subtype before reading it." (agent-loop, Handle the result)

## Conflicts with other sources
- The SDK uses the mode name `default`; the CLI help v2.1.318 and the headless page use
  `manual`/"Manual mode" (see S024, S032).
- The overview says skills, commands and memory load from `.claude/` "same as Claude Code",
  while the agent-loop example passes `setting_sources=["project"]` to load them. The default
  of `settingSources` isn't stated on these two pages, so check the claude-code-features page
  before teaching. Resolved by S038 (cookbook notebook 00): since claude-agent-sdk 0.2 the SDK loads user and project settings by default; pass `setting_sources=[]` to opt out.

## Usefulness for teaching
Primary for ST17 and a clean model of ST01's loop. Capstone (ST21) can be built in the SDK
with `max_budget_usd`, structured output and subtype handling. On Windows, Python
(`asyncio.run`) or Node both work, and the bundled binary removes the separate CLI install.
