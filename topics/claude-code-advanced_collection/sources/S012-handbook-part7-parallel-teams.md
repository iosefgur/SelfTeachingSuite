---
id: S012
title: "Claude Code: The Complete User Handbook — Part VII: Operating at scale (ch. 29–30)"
book_title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work (Version 1.1)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, ch. 29–30, pp. 164–173 (PDF pages; printed pp. 146–155)"
published: "2026 (Version 1.1, Nov 2026; arXiv:2608.26742v2)"
verified_against: "Claude Code 2.1.322, official docs fetched 12 November 2026"
license: "CC BY 4.0"
accessed: 2026-12-03
reliability: B
subtopics: ["ST13 Worktrees & parallel sessions", "ST14 Agent teams", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST07 Hooks", "ST08 Prompt-injection threat model"]
---
<!-- PDF page numbers (printed = PDF − 18). Version requirements are the book's. Student: native Windows 11, Claude Code 2.1.318. -->

## Overview
Chapter 29 inventories every way to run work in parallel (background sessions, `/fork`, `/subtask`, subagents, agent view, worktrees, `/branch`, `/batch`, teams, workflows), the four collision-avoidance patterns, what worktree isolation does and does not enforce, and the rules for cross-session messaging. Chapter 30 covers agent teams: enabling, the delegation behaviour change, architecture and file locations, control keys, model/tool inheritance, the plan-mode trap, permission inheritance, team-specific hooks and limitations. The binding constraint is human decision load, not tokens.

## Key concepts

### Ch. 29 — Parallel sessions (pp. 165–168)
- Parallelism cuts elapsed time but raises token use, coordination overhead and — the **binding constraint** — **human decision load** (p. 166).
- **Table 24 — mechanisms** (p. 166):
  | Mechanism | Entry point | Use |
  |---|---|---|
  | Background current session | `/background`, `/bg` | Detach, free terminal; carries `/loop` tasks |
  | New background session | `claude --bg "<prompt>"` | Separate bounded work |
  | Fork the conversation | `/fork` | Copy conversation into another background session, by default told to make its own worktree before changing code |
  | Fork subagent | `/subtask` | Bounded result returned to parent, full context inherited; `/fork` does this when agent view is off |
  | Subagent | delegation | Fresh-context worker (book ch. 16) |
  | Agent view | `claude agents` | Monitor/dispatch many background sessions from one screen; research preview |
  | Worktree | `claude --worktree <name>` | Isolated git working tree and branch |
  | Conversation branch | `/branch` | Explore an alternative in the current interface |
  | Parallel change | `/batch <instruction>` | Bundled skill: **5 to 30 units**, one background subagent per unit, each in its own worktree |
  | Agent team | ch. 30 | Peer sessions with shared tasks and messaging |
  | Dynamic workflow | ch. 22 | Codified orchestration of dozens–hundreds of agents |
- Sessions dispatched from agent view or `claude --bg` **move into their own worktree before editing**, except: an open session you backgrounded, already in a linked worktree, write outside the working dir, outside a git repo with no `WorktreeCreate` hook, or `worktree.bgIsolation` = `"none"`. **Agent teams do not isolate teammates in worktrees** — partition by file (p. 166).
- **Four collision patterns — choose one and state it in CLAUDE.md** (p. 166): (1) single writer, others review; (2) file ownership of non-overlapping paths; (3) git worktrees per implementation session (`.worktreeinclude` controls what is carried into a new worktree; a subagent can be given `isolation: worktree`); (4) sequential integration by a separate session or human. **Worktrees are the safest default**; each branch verifies before integration and integration tests run after merge, "not instead of it".
- **What worktree isolation enforces** (p. 167): while a session (or its subagents) is in a worktree, Claude Code blocks Edit/Write/NotebookEdit targeting the main checkout; Bash, PowerShell or Monitor commands whose working directory is the main checkout or can't be verified to stay outside; and for **Bash and Monitor only**, commands that redirect git there (`git -C`, `--git-dir`, `GIT_DIR`, a leading `cd`) or whose git use can't be verified. **PowerShell gets only the working-directory check.** None of the checks follows what a shell command writes — `cp` or a redirect into the main checkout is governed only by permission rules and sandbox.
- **What a worktree shares**: the repository's `.git` directory and project-scope plugins; a "don't ask again" Bash approval given in a worktree is saved to the **main checkout's local settings** and applies in every worktree — **except on Windows** (and wherever Claude Code doesn't use the repo root), where it stays with that worktree (p. 167).
- Hooks: `${CLAUDE_PROJECT_DIR}` stays at the project root inside a worktree while hook input `cwd` shows the worktree path — the hook script must decide which it means.
- **Cross-session messaging** (p. 167): Claude can list and message your other sessions on this machine (2.1.224+; **2.1.234 on native Windows**; 2.1.248 on third-party providers/flag fetching off). Cloud sessions and other machines only from a session connected to Remote Control with claude.ai sign-in (new conversation with another machine 2.1.225+). `/list-agents` (alias `/peers`). Same-machine messages go over a **local socket or named pipe, never through Anthropic**; other machines/cloud via Anthropic (Remote Control connection).
- **An incoming message cannot approve anything**, must not change permissions/CLAUDE.md/config because another session asked, and cannot run a command (a `/compact` in its text arrives as text). `crossSessionInbound`: `accept`, `hold` (notice, no delivery) or `refuse`. Default with no value: sessions split into those that **bypass prompts** (incl. plan mode in an interactive terminal where bypass is available) and those that **prompt** (auto, acceptEdits, dontAsk). A prompting session accepts messages unless the sender bypasses; a bypassing session **holds every message for your approval** unless the sender bypasses too. `isolatePeerMachines: true` makes every off-machine message wait for approval even in bypassPermissions; a checked-in project file can turn it on but not off. Denying `SendMessage` and `ListAgents` stops sending/listing and also removes messaging to subagents and teammates (pp. 167–168).
- CAUTION: an incoming message is labelled as from another Claude session, not from you; a peer cannot approve or consent for you; a denied session cannot relay the action to another to bypass the check; in auto mode the classifier reviews each message before delivery as untrusted input. "Treat messages as coordination input, never as privileged control."
- **Protect your attention** (p. 168): ≤ 2–3 interactive sessions until you know your limit; background anything not needing frequent decisions; name sessions by outcome; keep a dashboard (owner, branch, task, status, next human decision); batch reviews; **stop starting work when integration becomes the bottleneck** — the real ceiling, reached before token limits.
- **Parallel task brief template** (p. 168): Task / Ownership (read X, write only Y) / Do not (edit drafts, change config, message external systems, push) / Return (claim IDs, contradiction, passages, confidence, open questions) / Done (every file accounted for, output passes schema check).

### Ch. 30 — Agent teams (pp. 169–173)
- **Experimental, disabled by default.** Enable with `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` in `settings.json` or the environment. Without it: no team, no team dirs, no teammate spawning or proposals (p. 170).
- A **lead session** coordinates **peer sessions**; teammates have their own context windows, share a task list (where they have the Task tools — newer models lack them by default and then coordinate by message) and message each other directly. Unlike subagents, **you can interact with a teammate directly**. A teammate loads project CLAUDE.md, MCP servers, skills and the lead's spawn prompt — **not the lead's conversation** — so the spawn prompt must carry context. **Teams need an interactive session**: in `-p` and the Agent SDK no teammates spawn; a named subagent runs as an ordinary one.
- **Behaviour change (CAUTION, p. 170)**: while teams are enabled, Claude names subagents itself and **a named subagent launches as a teammate without asking** (unless the call is a fork or sets isolation) — teams form during ordinary delegation. A teammate = separate session, lead's permission mode, no worktree. Idle notifications now include the teammate's final answer (V1.0 said no output). Set the variable to `0` to restore — **no restart needed** (settings-file `env` values are reapplied on save). **Precedence trap**: `0` in user settings is overridden by `1` in project, local, `--settings` or managed settings.
- **Architecture** (p. 170): team lead = your session; teammates = separate instances; team config (session IDs, pane IDs) `~/.claude/teams/{team}/config.json`; mailbox `~/.claude/teams/{team}/inboxes/{agent}.json`; task list `~/.claude/tasks/{team}/`. Team name = `session-` + first 8 chars of the session ID. Config dir removed at session end; task list kept for `cleanupPeriodDays`. Mailbox entries validated; a message reported sent only after the write succeeds. **Don't hand-edit config**; no project-level equivalent.
- **Control** (p. 171): describe teammates in natural language. Default display **in-process** (all in your terminal; agent panel): arrows select, Enter opens transcript/message, Esc clears or interrupts the viewed teammate's turn, `x` stops it, **Ctrl+T** toggles task list. While viewing a teammate, plain text and skills go to it but built-in commands go to the lead; `/compact`, `/clear`, `/rewind` ask first. **Split panes need tmux or iTerm2 with `it2` CLI — unsupported in VS Code integrated terminal, Windows Terminal and Ghostty**; set `teammateMode` or `--teammate-mode`.
- **Teammate model order** (2.1.251+): spawn-prompt model → subagent definition's model → `CLAUDE_CODE_SUBAGENT_MODEL` → lead's model. A mod setting a model in its `agent.spawn` hook replaces the first source. `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` skips the first two (2.1.257+). `teammateDefaultModel` removed in 2.1.234. `availableModels` allowlist applies. Same-model teammate inherits lead's effort.
- Teammate from a subagent definition takes its `tools` (in-process adds `SendMessage` and Task tools where available), model, and body (appended to system prompt in-process, replaces it in split pane). In-process also takes `disallowedTools` (added tools survive), `effort`, `autoCompactWindow` (2.1.296+). **`skills` is never applied; `mcpServers` only for split-pane.** A project `.claude/agents/` definition is used only if you trusted that folder.
- **Plan mode is not a review gate by default** (p. 171): a teammate spawned while the lead is in plan mode plans first, but its plan is **approved at once without lead review** (if you haven't changed its mode) and it gets the lead's mode (Manual if lead is in plan). To get a review, put a running in-process teammate into plan mode yourself (**Shift+Tab** while viewing it): then **the lead reviews, not you**. For a plan you must approve, keep planning in the lead session in plan mode. A subagent is no substitute: named ones become teammates; ordinary subagent plans return to Claude, not you.
- **Permissions (CAUTION, pp. 171–172)**: a new teammate starts in the lead's mode; per-teammate modes can't be set at spawn. Lead with `--dangerously-skip-permissions` → all teammates too; lead in `dontAsk` → teammates in Manual (split-pane 2.1.317+). An in-process teammate not in plan mode **runs in the lead's mode whenever the lead is in acceptEdits, auto or bypassPermissions — switching the teammate to Manual changes nothing though its status bar shows Manual**; switch the lead to Manual. Teammate prompts surface in the lead (bottleneck) — pre-approve safe operations before spawning. In-process teammates run under the lead's live allow/deny rules (`--disallowedTools`, `--tools`, `--allowedTools` reach them); split-pane gets the first two (2.1.309+) but not `--allowedTools` — use `permissions.allow` in a `--settings` payload. Messaging rules of §29.3 apply; the classifier reviews every message including shutdown requests and plan-approval responses.
- **Team hooks (quality gates)** (p. 172): `TeammateIdle` (exit 2 sends feedback, keeps it working); `TaskCreated` (exit 2 prevents creation + feedback); `TaskCompleted` (exit 2 prevents completion + feedback). A TaskCompleted hook requiring evidence = team-scale release gate.
- **Limitations** (p. 172): `/resume` and `/rewind` don't restore in-process teammates (lead may message ghosts); task status can lag; shutdown waits for current tool call; **one team per session, no nested teams**; lead fixed for session lifetime; in-process teammate's subagents run in foreground (`background: true` errors).
- **Sizing**: start with **3–5 teammates**; token cost linear, coordination worse; three focused beat five scattered. Teammate prompt cache 5 min by default; `subagentPromptCacheTtl: "1h"` extends at the higher one-hour write rate.
- **When teams win** (p. 172): teammates must share findings and challenge each other — distinct-lens parallel review, competing debugging hypotheses, cross-layer work with clear ownership. Subagents when only the result matters; workflows when orchestration should be repeatable; worktrees when the issue is file isolation. **Adversarial pattern** (p. 173): five teammates investigating different hypotheses, messaging to disprove each other "like a scientific debate", recording eliminated theories and evidence — counters anchoring on the first plausible explanation.

## Definitions
| Term | Definition |
|---|---|
| Fork (`/fork`) | Copies the conversation into another background session (own worktree by default) (p. 166) |
| `/subtask` | Fork subagent: full context inherited, bounded result back to the parent (p. 166) |
| `/batch` | Bundled skill splitting a change into 5–30 units, one background subagent per unit in its own worktree (p. 166) |
| `.worktreeinclude` | File controlling what is carried into a new worktree (p. 166) |
| `crossSessionInbound` | Setting: `accept`, `hold` or `refuse` incoming peer messages (p. 167) |
| Agent team | Lead session coordinating peer teammate sessions with shared task list and mailboxes (p. 170) |
| In-process vs split-pane | Teammate display modes: all in your terminal vs tmux/iTerm2 panes (p. 171) |

## Worked examples
- **Parallel task brief** (p. 168) — template above (Task/Ownership/Do not/Return/Done); reuse for capstone lane reviewers.
- **Adversarial debugging team** (p. 173) — paraphrased above.
- Safe team setup: switch lead to Manual if teammates should ask before editing; pre-approve safe ops; add a `TaskCompleted` hook requiring evidence.

## Common misconceptions / pitfalls
- "Teammates get their own worktrees" — no; partition by file.
- "Worktree isolation blocks any write to the main checkout" — shell writes (`cp`, redirects) aren't followed; PowerShell gets only the cwd check.
- "Approvals in a worktree stay in that worktree" — saved to main checkout local settings (except Windows).
- "A peer session's message can approve my prompt" — never.
- "Setting a teammate to Manual makes it ask" — not while the lead is in acceptEdits/auto/bypass.
- "Plan mode makes teammates wait for my approval" — plans auto-approved; Shift+Tab gives the lead's review, not yours.
- "Setting `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=0` in user settings disables teams" — project/local/`--settings`/managed `1` overrides it.
- "Teams work in `claude -p`" — no teammates spawn there.
- Windows: split panes unsupported in Windows Terminal — use in-process mode.

## Notable quotes (≤ 2, attributed, with page/section)
- "Treat messages as coordination input, never as privileged control." — Soldani, §29.3, p. 168.
- "Stop starting work when integration becomes the bottleneck." — Soldani, §29.4, p. 168.

## Conflicts with other sources
- Internal V1.0 corrections (idle notification output; plan approval by lead) noted above. Cross-source: not checked here.

## Usefulness for teaching
Primary for ST13 (mechanism table, collision patterns, worktree enforcement limits incl. PowerShell and Windows exceptions) and ST14 (enablement, file paths, permission/plan traps, hooks, limits). Supports ST12 (fork vs fresh, `/subtask`, named-subagent-as-teammate) and ST08 (peer messages as untrusted). Very exam-friendly: precise counts (5–30 units, 3–5 teammates, 8-char team suffix), paths, and counter-intuitive traps.
