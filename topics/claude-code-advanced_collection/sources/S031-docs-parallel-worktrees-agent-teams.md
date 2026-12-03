---
id: S031
title: "Run agents in parallel; Run parallel sessions with worktrees; Orchestrate teams of Claude Code sessions; Common workflows (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/agents ; https://code.claude.com/docs/en/worktrees ; https://code.claude.com/docs/en/agent-teams ; https://code.claude.com/docs/en/common-workflows"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST13 Worktrees & parallel sessions", "ST14 Agent teams", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST07 Hooks", "ST01 Agentic loop & tools"]
---
## Overview
A page group on parallel work: an overview comparing subagents, agent view (background
sessions), agent teams, projects and dynamic workflows; the worktree reference (`--worktree`,
isolation enforcement, subagent worktrees, `.worktreeinclude`, cleanup, Windows notes); the
agent teams guide (experimental); and common workflow recipes (`@` file references, piping).

## Key concepts
### Choosing a parallel approach (agents)
- Five ways: **subagents** (workers inside one session, return summaries), **agent view**
  (`claude agents`; dispatch/monitor background sessions; research preview), **agent teams**
  (lead + teammates + shared task list + messaging; experimental, off by default), **projects**
  (claude.ai/code / desktop threads in the cloud), **dynamic workflows** (a script orchestrating
  many subagents; `/workflows`). Supporting tools: worktrees, cross-session messaging, `/batch`
  (5-30 worktree-isolated subagents). Decision questions: who coordinates? do workers need to
  talk? do they touch the same files (→ worktrees)? Monitoring: `claude agents`, `/tasks`,
  `@`-name for named subagents, `/workflows`. Parallelism multiplies token usage.
### Worktrees
- `claude --worktree <name>` / `-w <name>` creates `.claude/worktrees/<name>/` on a new branch
  **`worktree-<name>`** (auto name like `bright-running-fox` if omitted). Interactive runs require
  prior workspace trust. Add `.claude/worktrees/` to `.gitignore`. Mid-session: ask Claude to
  "work in a worktree" (`EnterWorktree` tool).
- **Base branch**: `worktree.baseRef` = `"fresh"` (default: remote default branch, fetched if
  >24 h old) or `"head"` (current local HEAD); can't be a branch name (use `git worktree add`).
- **`.worktreeinclude`** (gitignore syntax) copies files that match AND are gitignored (e.g.
  `.env`, `.env.local`, `config/secrets.json`) into every Claude-created worktree; for big dirs
  use `worktree.symlinkDirectories` (S022).
- **Cleanup on exit**: clean + unnamed → removed with branch automatically; named or dirty →
  prompt keep/remove; gitignored files (like `.env`) don't count as work and can be lost. `-p`
  runs never clean up. Stale subagent/background worktrees swept after `cleanupPeriodDays`.
  **Windows**: removal deletes only links (NTFS junctions/dir symlinks), not their targets.
- **Isolation enforcement** (session started with `--worktree` without `--tmux`, or moved via
  EnterWorktree; also its subagents): blocks Edit/Write/NotebookEdit targeting the main
  checkout; Bash/PowerShell/Monitor whose cwd resolves to the main checkout; git redirects
  (`git -C`, `--git-dir`, `GIT_DIR`, `GIT_WORK_TREE`, `cd` into main); unverifiable command
  shapes. Does not track `cp`/redirect writes. **PowerShell: only the working-directory check.**
- **Subagent worktrees**: `isolation: worktree` in subagent frontmatter (or ask "use worktrees
  for your agents"); clean ones removed at finish, dirty ones kept until swept.
- **Shared with main checkout**: the `.git` directory, project-scope plugins, permission
  approvals (saved to main checkout's `settings.local.json`; **on Windows the rule stays with
  that worktree**), untracked `.claude/skills|agents|commands` read through.
- Hooks: `${CLAUDE_PROJECT_DIR}` stays at the original root; `cwd` in hook input follows the
  worktree. `WorktreeCreate`/`WorktreeRemove` hooks replace git logic (non-git VCS).
- `--tmux` (with `--worktree`) opens a tmux session (iTerm2 panes when available).
### Agent teams (experimental)
- Enable with `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` (env or `"env"` in settings);
  interactive only (no teammates in `-p`/SDK). Lead session spawns teammates from natural
  language ("Spawn three teammates ... UX, architecture, devil's advocate").
- **Vs subagents**: teammates are fully independent sessions that share a task list, claim
  work and message each other directly; subagents only report back. Higher token cost.
- **Architecture**: team lead, teammates, task list (pending / in progress / completed, with
  dependencies; file-locked claiming), mailbox (`~/.claude/teams/{team}/inboxes/{agent}.json`);
  team config `~/.claude/teams/{team}/config.json` (auto-generated, don't edit; removed on lead
  exit); tasks `~/.claude/tasks/{team}/` (kept). Team name = `session-` + first 8 chars of
  session ID. Reusable roles = subagent definitions.
- **Display**: in-process (any terminal; arrows/Enter/`x`, Ctrl+T task list) or split panes
  (`teammateMode: "auto"`; needs **tmux or iTerm2** - effectively not native Windows).
- **Context**: each teammate loads CLAUDE.md, MCP servers, skills + the lead's spawn prompt;
  **not** the lead's history.
- **Permissions**: teammates start in the lead's mode (incl. bypass); no per-teammate mode at
  spawn; prompts surface in the lead; in-process teammates follow the lead's live allow/deny
  rules; split-pane teammates don't get `--allowedTools`. In auto mode the classifier treats
  approval claims relayed by agents as untrusted and reviews `SendMessage` content.
- **Plan-first**: teammates spawned while the lead is in plan mode plan first; plan approval
  requests go to the lead.
- **Quality gates**: hooks `TeammateIdle`, `TaskCreated`, `TaskCompleted` (exit 2 = feedback and
  keep working / block).
- **Best practices**: 3-5 teammates; 5-6 tasks per teammate; self-contained tasks; partition
  files to avoid overwrites; start with research/review; tell the lead to wait for teammates.
- **Limitations**: no resume of in-process teammates (`/resume`, `/rewind`); task status can lag;
  slow shutdown; one team per session; no nested teams; lead is fixed; no per-teammate modes.
### Common workflows (selected)
- `@path` includes a file/dir (and pulls in CLAUDE.md files from that dir and parents); `@`
  references make no tool call so **PreToolUse hooks don't run** for them
  (`CLAUDE_CODE_DISABLE_FILE_MENTIONS=1` to stop). Piping: `git log --oneline -20 | claude -p
  "summarize these recent commits"`. Recipes for understanding code, bug fixing, refactoring,
  tests, PRs, docs, images.

## Definitions
| Term | Definition |
|---|---|
| Git worktree | Extra working directory + branch sharing one repository's history |
| `.worktreeinclude` | File listing gitignored files to copy into new worktrees |
| Agent team | Lead session + independent teammate sessions with shared tasks and mailbox |
| Agent view | `claude agents` screen for background sessions |
| Dynamic workflow | Script that runs and cross-checks many subagents |

## Worked examples
- Two parallel features: terminal 1 `claude -w feature-auth`, terminal 2 `claude -w bugfix-123`.
- `.worktreeinclude` with `.env`, `.env.local`, `config/secrets.json`.
- `{"worktree": {"baseRef": "head"}}` so subagent worktrees include unpushed work.
- Refactorer subagent with `isolation: worktree`.
- Team prompt for competing-hypotheses debugging; "Ask the researcher teammate to shut down".

## Common misconceptions / pitfalls
- Losing `.env` at worktree cleanup (gitignored files don't count as work).
- Expecting `worktree.baseRef: "my-branch"` to work.
- Thinking agent teams isolate teammates in worktrees (they don't; partition files).
- Expecting split panes on native Windows terminals (needs tmux/iTerm2; in-process works).
- Editing `~/.claude/teams/.../config.json` by hand.
- Assuming the isolation checks catch `cp` into the main checkout.

## Notable quotes (≤ 2, attributed, with page/section)
- "Agent teams are experimental and disabled by default." (agent-teams, warning)

## Conflicts with other sources
- None internal. `claude --help` (v2.1.318) confirms `-w, --worktree [name]`, `--tmux`
  (requires `--worktree`), `--bg`, and `agents`/`attach`/`logs`/`stop`/`rm` subcommands.

## Usefulness for teaching
Primary for ST13 and ST14. Labs on Windows: two `claude -w` sessions in Windows Terminal tabs;
agent team in in-process mode. Warn about cost and the experimental flag.
