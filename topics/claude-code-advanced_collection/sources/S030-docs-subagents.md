---
id: S030
title: "Create custom subagents (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/sub-agents"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST09 Skills & progressive disclosure", "ST13 Worktrees & parallel sessions"]
---
## Overview
Complete reference for subagents: built-in agents, scopes and priority, the frontmatter
schema, model selection order, tool filtering, permission-mode inheritance, preloaded skills,
persistent memory, hooks, explicit invocation (`@agent-...`, `--agent`), foreground vs
background, nesting limits, concurrency, what loads at startup, resuming, and **forks** (the
conversation-inheriting kind).

## Key concepts
- **Purpose**: do side work in a separate context window and return only a summary; also
  enforce constraints (tools), reuse configs, specialize prompts, control cost (e.g. Haiku).
  Subagents use their own requests (same usage pool). Combined custom descriptions > **15,000
  tokens** triggers a startup warning.
- **Built-ins**: **Explore** (search/analysis; excludes Edit/Write/NotebookEdit; thoroughness
  quick / medium / very thorough), **Plan** (research during plan mode; read-only tools),
  **general-purpose** (all subagent tools), plus `claude`, `statusline-setup` (Sonnet),
  `claude-code-guide` (Haiku), `web-fetch` (Haiku). Built-ins inherit the parent's permission
  rules. **Explore and Plan start without CLAUDE.md and git status.** A user/project agent named
  `Explore` overrides the built-in. Disable: deny `Agent(Explore)`, deny `Agent` entirely,
  `CLAUDE_CODE_DISABLE_EXPLORE_PLAN_AGENTS=1`, or (headless/SDK)
  `CLAUDE_AGENT_SDK_DISABLE_BUILTIN_AGENTS=1`. The Task tool was renamed **Agent** in v2.1.63
  (`Task(...)` still works as alias).
- **Scopes & priority** (same name → higher wins): 1) managed settings, 2) `--agents` JSON flag
  (session), 3) `.claude/agents/` (project; walked up to repo root, closest wins), 4)
  `~/.claude/agents/` (user), 5) plugin `agents/`. Directories scanned recursively; identity =
  `name` field, not filename.
- **File format**: Markdown with YAML frontmatter; body = system prompt. **Required: `name`,
  `description`.** Field names are camelCase. Optional: `tools` (comma list or YAML list;
  omitted = inherit all), `disallowedTools` (a specifier like `Bash(git push *)` removes the
  whole tool), `model` (`sonnet`/`opus`/`haiku`/`fable`/full ID/`inherit`), `permissionMode`,
  `maxTurns`, `autoCompactWindow`, `skills` (preload full content, up to 32), `mcpServers`
  (names or inline configs), `hooks`, `memory` (`user`/`project`/`local`), `background`,
  `omitClaudeMd`, `effort`, `isolation: worktree`, `color`, `initialPrompt`,
  `experimental.cacheTtl`. Unknown fields ignored silently (`claude --debug` → "does not
  recognize or apply").
- **Model order**: 1) per-invocation `model` parameter (alias only), 2) definition `model`, 3)
  `CLAUDE_CODE_SUBAGENT_MODEL`, 4) parent's model.
- **Tools filtering**: subagents inherit built-in + MCP tools minus a fixed list (`Agent` at
  depth limit, `AskUserQuestion`, `EndConversation`, `EnterPlanMode`, `ExitPlanMode` unless
  plan mode, `ScheduleWakeup`, `Workflow`...). **Background** subagents get a narrower
  built-in set (keep MCP tools). `tools: Agent(worker, researcher), Read, Bash` restricts which
  subagent types an `--agent` main thread can spawn.
- **Permission inheritance**: unset `permissionMode` → inherit the main conversation's mode.
  If the main conversation is in `bypassPermissions`, `acceptEdits` or `auto`, the subagent
  runs in that mode and **ignores its own `permissionMode`** (auto: classifier uses parent's
  rules and reviews the subagent's final report). Main in `plan` → subagent stays in plan.
  Main in `default`/`dontAsk` → subagent's `permissionMode` applies, except it can't escalate
  to `bypassPermissions`. Permission rules always inherited. `permissionMode` and `hooks` are
  ignored for plugin subagents.
- **Invocation**: automatic (by description; "use proactively" encourages it); natural language
  ("Use the test-runner subagent..."); @-mention `@"code-reviewer (agent)"` or
  `@agent-<name>`; whole session `claude --agent code-reviewer` or `"agent": "code-reviewer"` in
  settings (agent's prompt **replaces** the default system prompt).
- **Foreground vs background**: by default subagents Claude spawns from the main conversation
  start **in the background**; permission prompts surface in the main session naming the
  subagent; results arrive as a completion notification later. To let Claude wait: turn fork
  mode off (`"env": {"CLAUDE_CODE_FORK_SUBAGENT": "0"}`) or
  `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1`; **Ctrl+B** backgrounds a waiting one. `/tasks`
  shows subagents.
- **Nesting**: up to **three layers** below main by default
  (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`, `1` = no nesting). **Concurrency**: at least **20**
  at once (`CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`).
- **What loads at startup (non-fork)**: own system prompt + env details (not Claude Code's
  system prompt), Claude's delegation message, all CLAUDE.md levels (unless `omitClaudeMd`, or
  Explore/Plan), git status snapshot, preloaded skills, sibling roster. **Not**: conversation
  history, invoked skills, files already read, output style, main auto memory. Context window
  sized by the subagent's own model. Restate critical rules in the delegation prompt.
- **Forks**: a subagent that inherits the **entire conversation**, same system prompt, tools and
  model; shares the parent's prompt cache (cheaper); its tool calls stay out of the parent; only
  the final result returns; can't spawn forks. Claude starts forks itself while fork mode is on
  (default); you start one with **`/subtask <task>`**. Panel keys: arrows, Enter (open/follow
  up), `x` (stop/dismiss), Esc. Stop forks: deny `Agent(fork)` or `CLAUDE_CODE_FORK_SUBAGENT=0`.
  Distinguish from a skill's `context: fork` (fresh subagent, no history) and `/branch` or
  `--fork-session` (new session).
- **Checkpoints**: subagent edits are generally not restored by `/rewind` (S021).

## Definitions
| Term | Definition |
|---|---|
| Subagent | Specialized assistant with its own context window, prompt, tools and mode |
| Fork | Subagent that inherits the full parent conversation and prompt cache |
| Delegation message | Task prompt Claude writes when handing work to a subagent |
| Background subagent | Runs concurrently; reports via completion notification |
| `--agent` | Runs the whole main session as a given subagent |

## Worked examples
- Read-only reviewer: `name: reviewer`, `tools: Read, Grep, Glob`, body describes review
  criteria (also in S022).
- Coordinator limiting spawnable types: `tools: Agent(worker, researcher), Read, Bash`.
- Skill-preloaded implementer: `skills: [api-conventions, error-handling-patterns]`.
- Fork to draft tests while you keep coding: `/subtask draft unit tests for the parser changes
  so far`.
- Project default agent: `.claude/settings.json` → `{"agent": "code-reviewer"}`.

## Common misconceptions / pitfalls
- Assuming subagents see the conversation (only forks do).
- Expecting a subagent's `permissionMode: plan` to restrict it while the parent is in bypass.
- Listing a tool with a specifier in `disallowedTools` and expecting partial removal.
- Using snake_case/kebab-case fields (`max_turns`) - silently ignored; subagents use camelCase,
  skills use kebab-case.
- Expecting Explore/Plan to follow CLAUDE.md rules (they don't load it).
- Background subagents lack many built-in tools.

## Notable quotes (≤ 2, attributed, with page/section)
- "Each subagent starts with a fresh, isolated context window." (Manage subagent context)

## Conflicts with other sources
- The draft subtopic says "fork vs fresh context": this page uses *fork* for the
  conversation-inheriting subagent, while S027's skill `context: fork` actually starts a
  **fresh** subagent. Flag this naming trap explicitly in lessons.
- `claude --help` describes `--agents` as "JSON object defining custom agents, or with --print
  the path to a file"; consistent.

## Usefulness for teaching
Primary for ST12 (and parallelism background for ST13/ST14). Exam-ready: scope priority, model
order, mode inheritance rules, depth 3 / 20 concurrent, fork vs non-fork table.
