---
id: S038
title: "claude-cookbooks: claude_agent_sdk recipes and coding/prompting_for_frontend_aesthetics"
authors: "Anthropic (repository contributors)"
type: repo
location: "https://github.com/anthropics/claude-cookbooks/tree/main/claude_agent_sdk ; https://github.com/anthropics/claude-cookbooks/tree/main/coding"
published: "living repository (main branch as accessed)"
accessed: 2026-12-03
reliability: A
subtopics: ["ST17 Agent SDK", "ST15 Headless mode (claude -p, output formats, --json-schema, budget, tool allowlists)", "ST10 MCP servers", "ST07 Hooks", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks", "ST21 Capstone: verified research-brief agent", "ST03 CLAUDE.md hierarchy, imports & .claude/rules"]
---
## Overview
The official notebook cookbook for the Python Agent SDK, used as runnable lab material:
- A "foundations sequence" of nine notebooks (00-08), each with companion package code.
- One standalone recipe (a scheduled repository reviewer).
- The `coding/` folder holds a single notebook, a prompting guide for frontend aesthetics, that
  calls the Messages API rather than the Agent SDK.
Only the folder listings, the README, `pyproject.toml` and the notebooks 00 and coding were
read in full. Other notebooks are described from the README.

## Key concepts
- **Setup** (README):
  - Install uv. The CLI (`npm install -g @anthropic-ai/claude-code`) is optional, because the
    `claude-agent-sdk` package bundles it.
  - `git clone https://github.com/anthropics/claude-cookbooks.git`, `cd
    claude-cookbooks/claude_agent_sdk`, `uv sync`, then register an ipykernel.
  - `ANTHROPIC_API_KEY` goes in `.env`. Recipe 02 also needs a fine-grained `GITHUB_TOKEN` and
    Docker.
  - `pyproject.toml`: Python `>=3.11,<3.13`, `claude-agent-sdk>=0.2.168`, `mcp-server-git`,
    `openai-agents==0.9.3`, among others.
- **Foundations sequence** (README):
  - 00 One-liner research agent: `query()`, WebSearch, Read for images, `ClaudeSDKClient` for
    memory, system prompts.
  - 01 Chief of staff: CLAUDE.md memory, output styles, plan mode, custom slash commands, hooks
    for audit trails, subagents, Bash scripts.
  - 02 Observability: Git MCP server (13+ tools) and GitHub MCP server (100+ tools), CI
    failure analysis.
  - 03 SRE: a custom MCP tool server, Prometheus, read-write remediation guarded by
    **PreToolUse safety hooks**.
  - 04 Migrating from the OpenAI Agents SDK: tools, guardrails, sessions, OTel; client vs
    `query()`.
  - 05 Session browser: list/read/rename/tag/fork stored sessions.
  - 06 Vulnerability detection: threat model, a find loop with Read/Grep/Glob, chained `query()`
    stages emitting schema-conformant JSON.
  - 07 Hosting: Docker, Modal, Kubernetes, all with the same image and HTTP interface.
  - 08 Dynamic workflows from the SDK: the `Workflow` tool in `allowed_tools`, fan-out plus
    adversarial verification, reading `agent()` / `parallel()` / `pipeline()` scripts.
- **Standalone: scheduled repository reviewer**:
  - `tools` decides which tools *exist*; `allowed_tools` decides which run *without prompting*.
    Restricting both to Read/Glob/Grep makes the agent read-only.
  - `permission_mode="dontAsk"` plus `max_turns` and `max_budget_usd`.
  - Persist `session_id` and pass `resume` on the next run.
  - An `output_format` schema forces the follow-up to echo the previous review and finding IDs.
  - A typed `ResultError` catch exits non-zero with `REVIEW-RUN-INCOMPLETE`.
- **Notebook 00 facts**:
  - `query()` is stateless; `ClaudeSDKClient` (an async context manager) keeps conversation
    state.
  - `allowed_tools=["WebSearch"]` auto-approves the tool.
  - **`setting_sources=[]` keeps a run self-contained, because since claude-agent-sdk 0.2 the
    SDK loads the user and project Claude Code settings (CLAUDE.md, MCP servers, hooks) by
    default**, like the CLI.
  - The default `max_buffer_size` is 1 MB (1,048,576 bytes). Base64 images can exceed it
    (error: "JSON message exceeded maximum buffer size").
  - The production module offers `send_query(..., continue_conversation=True)`.
- **coding/prompting_for_frontend_aesthetics**: Claude drifts to generic "on distribution"
  designs. Three steering strategies: target specific dimensions (typography, color, motion,
  backgrounds), reference inspirations, and name the defaults to avoid. The prompt block
  (`<frontend_aesthetics>`) can be appended to a system prompt **or CLAUDE.md**. It also shows
  isolated prompts (typography only, a theme lock).

## Definitions
| Term | Definition |
|---|---|
| `query()` | Stateless one-shot agent call that yields messages |
| `ClaudeSDKClient` | Stateful client for multi-turn conversations |
| `setting_sources` | Which Claude Code settings/CLAUDE.md the SDK loads; `[]` = none |
| `tools` vs `allowed_tools` | Existence of a tool vs pre-approval to run it |
| Companion code | Package beside each notebook for reuse outside Jupyter |

## Worked examples
- Notebook 00: `async for msg in query(prompt="Research the latest trends in AI agents...",
  options=ClaudeAgentOptions(model=MODEL, allowed_tools=["WebSearch"], setting_sources=[]))`.
- Scheduled reviewer: read-only + `dontAsk` + budget + resume + schema. This is a near-template
  for the ST21 capstone.
- 03 SRE: PreToolUse hook validating write operations (pool-size ranges).

## Common misconceptions / pitfalls
- Forgetting that SDK ≥0.2 loads your CLAUDE.md, hooks and MCP servers. Tests then behave
  differently per machine; pass `setting_sources=[]` for reproducibility.
- Confusing `tools` with `allowed_tools`.
- Base64 images exceeding the 1 MB message buffer.
- Notebook prerequisites still say "Python 3.11 or higher" while `pyproject.toml` caps it at
  `<3.13`.

## Notable quotes (≤ 2, attributed, with page/section)
- "`setting_sources=[]` keeps the run self-contained" (notebook 00, "What's happening here").

## Conflicts with other sources
- Resolves the open question in S034: the SDK **does** load user and project settings by
  default since 0.2, so an empty `setting_sources` is needed to opt out.
- The notebook's model constant (`claude-opus-5-5`) and the README's older "Claude Code SDK"
  wording are snapshot-specific.

## Usefulness for teaching
Hands-on companion for ST17. On native Windows, `uv`, Python 3.11/3.12 and Jupyter work (use
PowerShell's `irm https://astral.sh/uv/install.ps1 | iex`; the README only shows the curl/sh
installer). Recipes 02/03 need Docker Desktop. The scheduled reviewer and 06's chained
schema stages are the best capstone (ST21) models.
