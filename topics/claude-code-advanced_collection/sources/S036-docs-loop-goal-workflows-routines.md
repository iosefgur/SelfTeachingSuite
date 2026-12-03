---
id: S036
title: "Run prompts on a schedule (/loop); Keep Claude working toward a goal (/goal); Dynamic workflows; Cloud scheduled tasks, formerly routines (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/scheduled-tasks ; https://code.claude.com/docs/en/goal ; https://code.claude.com/docs/en/workflows ; https://code.claude.com/docs/en/routines"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks", "ST07 Hooks", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST14 Agent teams", "ST08 Prompt-injection threat model", "ST19 Cloud sessions, remote control, teleport, channels", "ST15 Headless mode (claude -p, output formats, --json-schema, budget, tool allowlists)"]
---
## Overview
Four pages on keeping Claude working without a prompt per step:
- **`/loop`** and session-scoped cron tasks (on your machine, inside an open session).
- **`/goal`**: an evaluator-driven loop until a condition holds.
- **Dynamic workflows**: JavaScript orchestration scripts that run many subagents.
- **Cloud scheduled tasks** (formerly *routines*; `/schedule`): saved cloud sessions started by
  a schedule, an API call or GitHub events.

## Key concepts
### /loop and session-scoped scheduled tasks
- **Three scheduling options**:
  | | Cloud | Desktop | `/loop` |
  |---|---|---|---|
  | Machine on | no | yes | yes |
  | Open session | no | no | yes |
  | Local files | no (fresh clone) | yes | yes |
  | Minimum interval | 1 h | 1 min (Claude-set) / 1 h (forms) | 1 min |
  | Permission prompts | auto mode by default | per task | inherits session |
- **Forms**:
  - `/loop 5m <prompt>`: fixed cron. Units `s`/`m`/`h`/`d`; seconds round up to a minute; odd
    intervals like `7m` are rounded.
  - `/loop <prompt>`: self-paced, Claude picks 1 min-1 h each time.
  - `/loop` alone runs the built-in maintenance prompt (continue unfinished work, then tend
    the PR, then cleanup) or `loop.md`. `.claude/loop.md` beats `~/.claude/loop.md`, and edits
    apply on the next iteration.
  - `/loop 20m /review-pr 1234` re-runs a skill. Scheduled fires don't run built-ins,
    `disable-model-invocation` skills or MCP prompts.
- **Stopping**:
  - Self-paced: `Esc` on an empty prompt (or Ctrl+C when idle). Claude can end it with
    `ScheduleWakeup` `stop: true`.
  - Fixed-interval: you must ask Claude to cancel it; **Esc/Ctrl+C don't stop it**.
- **Tools**: `CronCreate` (5-field cron, prompt, recurring/once), `CronList`, `CronDelete`
  (8-character IDs). Limits: **50 tasks per session**, checked every second, fire only
  **between turns**, local timezone, no catch-up for missed fires.
- **Jitter**: recurring tasks run late by up to half the interval, at most 30 min.
  - `*/5` runs about 4 min 45 s after the previous run.
  - One-shots at `:00`/`:30` can fire up to 90 s early.
- **Expiry**: recurring tasks expire **30 days** after creation (7 days before v2.1.330).
  - Restored on `--resume`/`--continue` unless expired; background Bash and monitors are not
    restarted.
  - `CLAUDE_CODE_DISABLE_CRON=1` turns the scheduler off.
  - Cron syntax has no `L`/`W`/`?`/names; day-of-week accepts 0 or 7 for Sunday.
  - One-time reminders come from natural language ("remind me at 3pm...").

### /goal
- `/goal <condition>` (up to 4,000 chars) starts a turn right away. After each turn an
  evaluator model checks the condition against the conversation (it does **not** run commands
  or read files), and Claude keeps going until it is met or judged impossible.
- It is **a session-scoped prompt-based Stop hook**. Compare: `/loop` (time-driven), a Stop
  hook in settings (every session) and auto mode (approves within a turn but doesn't start new
  turns).
- **Commands**: `/goal` alone shows status (condition, time, turns, tokens, last reason).
  `/goal clear` (aliases stop/off/reset/none/cancel) removes it, and so does `/clear`. One goal
  per session; it survives resume with counters reset.
- **Good conditions**: one measurable end state, a stated check ("`npm test` exits 0"),
  constraints, and an optional bound ("or stop after 20 turns").
- **Permissions**: a goal doesn't change the mode. Use auto mode for unattended runs.
- **Non-interactive**: `claude -p "/goal CHANGELOG.md has an entry for every PR merged this
  week"`. Add `--output-format stream-json --verbose` to see progress.
- **Errors**:
  - Unrecoverable ones (auth, credits, context overflow, model unavailable) clear the goal.
  - Transient ones retry, up to three automatic retries.
  - Rate or usage limits pause it.
  - Several turns with no tool use stop the loop while keeping the goal.

### Dynamic workflows
- A **JavaScript script** (top-level `await`) that Claude writes and a runtime executes in the
  background. It orchestrates dozens to hundreds of subagents: `agent()`, `pipeline()` (one
  per item, keeps `null`s) and `parallel()`.
  - Intermediate results live in script variables, not the context window.
  - Runs can be resumed within the session.
  - Available on paid plans and API/Bedrock/Vertex/Foundry; on Pro it is switched on in
    `/config`.
- **Comparison table**: subagents (Claude decides turn by turn), skills, agent teams (a lead
  with peers and a shared task list) and workflows (the script decides).
- **Starting one**:
  - Run the bundled `/deep-research <question>` (fan-out search, cross-check, claim voting,
    cited report).
  - Ask "use a workflow", or write the keyword **`ultracode`** (backticks dismiss it).
  - `/effort ultracode` plans a workflow for every task.
  - The keyword works only in human-typed prompts, not in `-p`, scheduled prompts or relayed PR
    comments: injection hardening.
- **Approval**: you are asked before the run (depending on mode); `Ctrl+G` shows the script. In
  `-p`/SDK, approve it with an allow rule `Workflow` / `Workflow(<name>)`, auto mode, bypass, a
  PreToolUse hook, or the host.
- **Management**: `/workflows` is the progress view (keys `p` pause, `x` stop, `r` restart,
  `s` save). Saved workflows go in `.claude/workflows/` (project) or `~/.claude/workflows/`
  (user), run as `/<name>` and accept `args`. Symlinked save paths are refused.
- **Auto-mode safety**: prompts a script passes to `agent()` don't count as requests from you
  when the classifier reviews them.

### Cloud scheduled tasks (formerly routines)
- A saved config (prompt + repos + connectors + cloud environment + model) run as a **full
  cloud session**. It is research preview, on Pro/Max/Ultra/Team/Enterprise, and belongs to
  your individual account.
- **Triggers**: schedule (min 1 h, or one-off), **API** (POST to
  `https://api.anthropic.com/v1/claude_code/routines/<trig_id>/fire` with a bearer token and
  header `anthropic-beta: experimental-cc-routine-2026-04-01`, optional `text`), and
  **GitHub** events (e.g. `pull_request.opened`, with filters; hourly caps). Triggers can be
  combined.
- **CLI**: `/schedule daily PR review at 9am`, `/schedule tomorrow at 9am, ...`,
  `/schedule list|update|run`. Web: claude.ai/code/routines.
- **Injection design**:
  - The saved prompt counts as the assignment.
  - API `text` arrives wrapped in a `<routine-fire-payload>` block marked untrusted, so the
    prompt must explicitly opt in to acting on it.
- **Runs**:
  - They start in **auto mode** (if available) and still stop on ask rules or repeated blocks.
  - Pushes go to `claude/`-prefixed branches unless the prompt says otherwise; use branch
    protection.
  - All of your connectors are included by default, so remove the ones the task doesn't need.
  - The Default environment has Limited network access plus package managers.
  - Org owners can disable the feature at Organization settings > Capabilities.

## Definitions
| Term | Definition |
|---|---|
| `/loop` | Bundled skill re-running a prompt on a fixed or self-paced interval in-session |
| `/goal` | Session-scoped completion condition checked by an evaluator after each turn |
| Dynamic workflow | JS script orchestrating many subagents, run by a background runtime |
| Cloud scheduled task (routine) | Saved cloud Claude Code session started by schedule/API/GitHub trigger |
| Jitter | Deliberate delay on scheduled fires to spread API load |

## Worked examples
- `/loop 5m check if the deployment finished and tell me what happened`.
- `.claude/loop.md` that watches `release/next` CI and review comments.
- `/goal all tests in test/auth pass and the lint step is clean`.
- `ultracode: audit every API endpoint under src/routes/ for missing auth checks`.
- `/deep-research What changed in the Node.js permission model between v20 and v22?`.
- `curl -X POST .../routines/trig_.../fire -H "Authorization: Bearer ..." -H "anthropic-beta:
  experimental-cc-routine-2026-04-01" -d '{"text": "..."}'`.

## Common misconceptions / pitfalls
- Pressing Esc to stop a fixed `/loop 5m` (it doesn't stop it).
- Expecting `/loop` to keep running after the terminal closes.
- Expecting exact cron timing (jitter).
- Writing `/goal` conditions that need the evaluator to run tests itself.
- Treating routine fire `text` as instructions without opting in.
- Assuming cloud tasks see local files or local plugins.
- Workflows multiply token spend.

## Notable quotes (≤ 2, attributed, with page/section)
- "`/goal` is a wrapper around a session-scoped prompt-based Stop hook." (goal, How evaluation works)

## Conflicts with other sources
- The scheduled-tasks page anchors a link to "#seven-day-expiry" while the text says 30 days
  (changed in v2.1.330). Teach 30 days.
- The name changed from "routines" to "cloud scheduled tasks", but URLs and APIs still say
  `routines`.
- `claude --help` has no specific flags for these; they are slash commands. The help's
  `--effort` exists, but `ultracode` as an effort value is only documented here.

## Usefulness for teaching
Primary for ST18. Windows-friendly labs: `/loop 2m` on a log file, a `/goal` with a test suite,
`/deep-research` on a question. The routine API trigger is a good ST08 case study (an untrusted
payload envelope).
