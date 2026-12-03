---
id: S022
title: "Best practices for Claude Code (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/best-practices"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST04 Auto memory; advisory vs deterministic control", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST03 CLAUDE.md hierarchy, imports & .claude/rules", "ST07 Hooks", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST13 Worktrees & parallel sessions", "ST15 Headless mode (claude -p, output formats, --json-schema, budget, tool allowlists)", "ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks", "ST01 Agentic loop & tools"]
---
## Overview
Anthropic's opinionated guide to what to configure when defaults aren't enough. Organizing idea:
most failures come from (1) missing information Claude can't see, (2) no check to run,
(3) rules that need enforcement, not prompting, (4) a default (mode, model/effort, subagents,
context) that costs too much. Also covers unattended runs and a table of outdated advice.
The best single source for the **advisory vs deterministic** distinction (ST04).

## Key concepts
- **Non-deterministic vs deterministic instructions** (#deterministic-and-non-deterministic-instructions):
  non-deterministic = text the *model* reads and decides about (prompt, CLAUDE.md, skills);
  deterministic = configuration the *harness* must execute (hooks, deny rules, managed
  settings, strict sandbox, user-only skills). Table by dimension:
  | | Claude decides | Claude Code enforces |
  |---|---|---|
  | What to do | prompt, CLAUDE.md, auto-invoked skills | hooks, skills only you can start |
  | What it can touch | auto mode classifier | deny rules, strict sandbox, managed settings |
  | When it's done | request for evidence, `/goal`, `/code-review` | tests, typecheck, `Stop` hook, CI |
  | How much it spends | effort, Claude's pace | `--max-turns`, `--max-budget-usd` (with `-p`), spend limit |
  | Last word | Claude's summary | branch protection, human merge approval |
  Default stance: let Claude decide; use deterministic controls only for "always/never" rules.
- **What belongs in CLAUDE.md** (#keep-claudemd-short): only what Claude can't work out from
  code: exact test/typecheck/lint commands (and single-test command), misleading code areas,
  decisions not in the repo, anything corrected twice. Test before writing: "Could it find this
  by reading the code? Would it actually look?" - if both yes, leave it out. Stay under ~200
  lines; `/init` drafts, `/doctor` suggests cuts, `/doctor prompt-audit` flags stale or
  contradictory instructions; `/context all` confirms it loaded. Personal prefs →
  `CLAUDE.local.md` (gitignored).
- **Path-scoped rules**: `.claude/rules/api.md` with `paths: ["src/api/**/*.ts"]` frontmatter
  loads only when working on matching files.
- **Team procedures → skills** at `.claude/skills/<name>/SKILL.md`; side-effecting workflows
  get `disable-model-invocation: true` so only `/release` typed by you starts them.
- **Give Claude a check** (#give-claude-a-check-to-run): strictness ladder = in the prompt
  ("keep going until they pass") → `/goal <condition>` (separate model checks after every turn)
  → `Stop` hook (harness re-prompts on exit code 2) → independent review (`/code-review` in a
  fresh subagent). Always ask for *evidence* (command + output).
- **Stop hook example**: `"Stop": [{"hooks":[{"type":"command","command":"pnpm tsc --noEmit
  1>&2 || exit 2"}]}]`; stderr goes back to Claude as the reason. If the hook blocks **eight
  stops in a row** with no tool call between, Claude Code overrides the next block.
- **Hook handler types**: `command`, `http` (POST), `mcp_tool`, and `prompt`/`agent` (model
  decides, therefore NOT deterministic). For enforcement use command/http/mcp_tool, plus
  `onFailure: "block"` if a crashing hook should also stop the action.
- **PostToolUse formatter example**: matcher `"Edit|Write"`, command reads
  `.tool_input.file_path` from stdin JSON with `jq` and runs prettier on it.
- **Permission rules example**: `allow: ["Bash(pnpm tsc --noEmit)"]`, `ask: ["Bash(git push
  *)"]`, `deny: ["Read(./.env)", "Read(./.env.local)", "Read(./secrets/**)"]`. **Deny rules hold
  in every mode, including auto and bypassPermissions.**
- **Edges of rules** (match tool calls, not intent): the `Read` rule also covers some Bash
  commands like `cat .env`, but not a script that opens the file; a `WebFetch` domain deny does
  nothing about `curl` unless the sandbox is on. Sandbox (`/sandbox`) confines shell commands on
  macOS, Linux and WSL2 (not native Windows) and picks up Read denies and
  `WebFetch(domain:...)` rules; strict sandbox mode removes the "retry outside sandbox" path.
- **Who a rule applies to**: `.claude/settings.local.json` and `~/.claude/settings.json` are
  personal ("Yes, and don't ask again" writes to the local file); `.claude/settings.json` is
  the repo's: its deny rules apply immediately, its `allow` rules wait until each person
  accepts the folder **trust dialog**; managed settings can't be overridden. Keep the enforced
  set small ("forty" hooks/denies = mostly preferences).
- **Defaults** (as of this access): interactive terminal/VS Code start in **auto mode**;
  default model Opus 5.5 at **medium** effort; Claude delegates to subagents itself (Explore
  for broad searches; fork mode on by default; subagents run in background by default); auto
  compaction.
- **Auto mode** blocks e.g. `curl | bash`, production deploys/migrations, force pushes over
  others' work, sending sensitive data out, actions that look driven by content Claude read.
  Blocks appear under **Recently blocked** in `/permissions`; tune with `autoMode.environment`
  and `autoMode.allow` (plain-English entries, `"$defaults"` keeps built-ins).
  `/fewer-permission-prompts` builds an allowlist from transcripts.
- **Effort**: `/effort low|medium|high|xhigh|max`; `ultrathink` in one prompt for a one-off
  deeper turn; "think hard"/"be thorough" are just ordinary text now. "be ambitious" still
  helps to signal scope.
- **Subagent cost**: same (or smaller) model, own requests, extra tokens; benefits =
  parallelism, keeping noisy output out, fresh-eyes review, fewer tools. Save with
  `model: haiku`, short summaries, `/usage`, read-only `tools: Read, Grep, Glob` reviewer.
- **Cost/context**: `/usage` breaks usage down by skill, subagent, plugin, MCP server (Pro, Max,
  Ultra, Team, Enterprise); `/clear [name]`, focused `/compact`; background work (`/loop`, goal
  checks, subagents) keeps spending. `/btw` asks a side question without adding to history.
- **Unattended-run checklist** (#let-claude-run-without-you): 1) what is done (goal, spec,
  failing test)? 2) can it self-check? 3) what may it touch (rules, `dontAsk`, sandbox,
  worktree, one branch)? 4) what stops it (`--max-turns`, `--max-budget-usd`, spend limit)?
  5) where does the result go and who signs off?
- **Scripted runs**: `--bare` skips hooks, skills, MCP servers and CLAUDE.md (needs
  `ANTHROPIC_API_KEY` or `apiKeyHelper`; hooks passed via `--settings` don't run under
  `--bare`); `--allowedTools` pre-approves; `--permission-mode dontAsk` refuses anything else;
  `--output-format json` or `stream-json` + `--verbose`. `-p` with `--permission-mode auto`:
  a classifier block denies that action and the run continues.
- **Parallel**: `claude -w feature-auth` (worktree), `.worktreeinclude` (gitignore syntax) to
  copy small gitignored files like `.env`, `worktree.symlinkDirectories` for big dirs; `/batch`
  splits a mechanical change into 5-30 units, each in its own worktree / PR.
- **Scheduling**: `/loop 15m <prompt>` inside a session (each run = another turn);
  `/schedule` creates a cloud scheduled task.
- **Outdated advice** table: ALL CAPS/IMPORTANT emphasis (now causes over-application; use a
  hook/deny if it can't bend), subagents "to protect context", "delegate for a better answer",
  "think harder", "don't be lazy / loop until done", describing architecture in CLAUDE.md.

## Definitions
| Term | Definition |
|---|---|
| Deterministic control | Configuration the harness executes regardless of the model's choice |
| Trust dialog | Per-folder prompt that must be accepted before project `allow` rules (and other project config) take effect |
| Effort level | Main control of how long Claude reasons (low → max) |
| dontAsk mode | Permission mode that denies anything not pre-approved instead of prompting |

## Worked examples
- Short CLAUDE.md with sections Commands / Conventions / Gotchas (paraphrased in the page).
- Batch migration loop: `claude --bare -p "Migrate $file ... Reply OK or FAIL." --allowedTools
  "Read,Edit,Bash(git add *),Bash(git commit *)" --permission-mode dontAsk --max-turns 20` -
  try on three files first.
- Read-only reviewer subagent `.claude/agents/reviewer.md` with `tools: Read, Grep, Glob`.
- Interview prompt: "Interview me until you could write the spec, then write it to SPEC.md",
  then build in a fresh session.

## Common misconceptions / pitfalls
- Believing a strongly-worded CLAUDE.md line is a guarantee; it is still the model's call.
- Thinking a `WebFetch` deny stops network access by other means.
- Expecting project `allow` rules to work before the trust dialog is accepted.
- Using `prompt`/`agent` hooks for hard enforcement.
- Correcting the same mistake a third time instead of `/clear` + a better prompt.

## Notable quotes (≤ 2, attributed, with page/section)
- "no matter how strongly you word it, whether Claude follows that line on a given turn is still
  Claude's call." (Deterministic and non-deterministic instructions)

## Conflicts with other sources
- Some older advice (e.g. S020's "Use ## Important or ## Critical headers", "repeat key points")
  is contradicted here: emphasis now tends to cause over-application. Teach as an evolution.

## Usefulness for teaching
Excellent for ST04 (core framing), and a cross-cutting reference for days on hooks, permissions,
headless and parallelism. Many crisp, testable facts (8-stop limit, exit code 2, deny holds in
bypass). Intermediate-advanced.
