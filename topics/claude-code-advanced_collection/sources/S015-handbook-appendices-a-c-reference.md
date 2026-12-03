---
id: S015
title: "Claude Code: The Complete User Handbook — Appendices A–C: In-session commands, shell commands and flags, files/directories/scope and settings precedence"
book_title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work (Version 1.1)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, app. A–C, pp. 203–209 (PDF pages; printed pp. 185–191)"
published: "2026 (Version 1.1, Nov 2026; arXiv:2608.26742v2)"
verified_against: "Claude Code 2.1.322, official docs fetched 12 November 2026"
license: "CC BY 4.0"
accessed: 2026-12-03
reliability: B
subtopics: ["ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST03 CLAUDE.md hierarchy, imports & .claude/rules", "ST04 Auto memory; advisory vs deterministic control", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST06 Sandboxing, secrets & environment", "ST09 Skills & progressive disclosure", "ST10 MCP servers", "ST11 Plugins & marketplaces", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST13 Worktrees & parallel sessions", "ST15 Headless mode (claude -p, output formats, --json-schema, budget, tool allowlists)", "ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks", "ST19 Cloud sessions, remote control, teleport, channels"]
---
<!-- PDF page numbers (printed = PDF − 18). These appendices are reference tables; lists below are complete transcriptions of the entries (commands/flags/paths are facts, notes paraphrased). [S] = bundled skill, not built-in command. -->

## Overview
Three reference appendices. **A** (pp. 203–205): a working selection of in-session slash commands with purpose and caveats, verified 12 Nov 2026 — not the full list (type `/` to see yours; some like `/heapdump` are hidden until typed in full). **B** (pp. 206–207): a practitioner's selection of `claude` shell commands and flags, plus which flags are not restored on `--resume`. **C** (pp. 208–209): every file/directory Claude Code uses, its scope and whether to commit it, plus the settings precedence stack.

## Appendix A — In-session command reference (pp. 203–205)
Commands are recognised **at the start of a message**. A scheduled task can only fire a skill Claude may invoke on its own.

| Command | Purpose | Note (book) |
|---|---|---|
| `/help` | Help and available commands | First stop when the UI differs from the book |
| `/status` | Session, account, setting-source status | Shows which managed source was selected |
| `/doctor` [S] | Setup checkup; diagnose and fix | Alias `/checkup`. `claude doctor` is the **read-only** terminal counterpart: lists fixes, applies none, runs no CLAUDE.md checkup |
| `/config` | Settings UI or set a key | Alias `/settings`; home of output style, workflows, ultracode keyword |
| `/output-style` | List or switch output styles | Applies from the next message; saved as `outputStyle` |
| `/login` · `/logout` | Authenticate / switch / sign out | Several features need a claude.ai login, not an API key |
| `/privacy-settings` | Privacy settings | Pro, Max, Ultra only |
| `/model` | Switch model, save default | Availability changes |
| `/effort` | low, medium, high, xhigh, max, auto | Differs by surface; `/effort ultracode` / `off` toggle orchestration (a setting, not a level) |
| `/fast` | Toggle fast mode | Model-dependent |
| `/advisor` | Second model Claude consults | Experimental; Anthropic API or Claude Platform on AWS only |
| `/usage` | Cost, limits, activity | `/cost` and `/stats` are aliases; `/stats` opens on Stats tab |
| `/insights` | HTML report on recent sessions | Not in cloud sessions |
| `/context` | Context composition | Diagnose; don't chase a threshold |
| `/autocompact` | Set the auto-compact window | |
| `/compact [instructions]` | Summarise conversation | Lossy; say what must survive |
| `/clear` | Empty context, new conversation | Aliases `/reset`, `/new`. Removes an active goal; whether it clears session-scoped tasks is UNVERIFIED |
| `/rewind` | Roll code + conversation to a checkpoint, or summarise from a message | Aliases `/checkpoint`, `/undo`. **Cannot undo external side effects** |
| `/plan` | Enter plan mode | Optional task description |
| `/permissions` | Manage allow/ask/deny rules | Alias `/allowed-tools`. **Deny → ask → allow** |
| `/sandbox` | Toggle sandbox mode | **Not on native Windows; use WSL2** |
| `/hooks` | View configured hooks | Read-only; shows source file |
| `/init` | Draft a starter CLAUDE.md | Review and shorten |
| `/memory` | Edit instruction files; toggle auto memory | Writes `autoMemoryEnabled` |
| `/add-dir` | Add a working directory | Confirm target first |
| `/cd` | Move session to a new directory | Relocates session storage |
| `/diff` | Interactive diff viewer | Review before commit |
| `/export` | Export conversation as plain text | "The supported audit artefact" |
| `/recap` | One-line session summary | |
| `/btw` | Side question, not added to history | |
| `/focus` | Show only last prompt and response | Fullscreen rendering only; VS Code has its own Focus view |
| `/resume` · `/rename` · `/branch` | Session control | See book ch. 12 |
| `/fork` · `/subtask` | Copy to a background session; fork a subagent | Forks inherit the conversation. **With agent view off, `/subtask` is unavailable and `/fork` spawns the forked subagent** |
| `/background` | Detach the session | Alias `/bg`; carries `/loop` tasks |
| `/tasks` | Background work, finished subagents, watched artifacts | Alias `/bashes` |
| `/list-agents` | Subagents, teammates, other sessions | Alias `/peers`; only where cross-session messaging is on |
| `/stop` | Stop the attached background session | Transcript and worktree kept |
| `/agents` | Prints a reminder to ask Claude or edit agent files | **The interactive editor ended at 2.1.197** |
| `/mcp` | Inspect and authenticate MCP servers | Review tools and scopes |
| `/plugin` · `/reload-plugins` | Plugin management | Review arbitrary-code risk first |
| `/import` | Bring in Codex, Gemini CLI or Cursor config | 2.1.213+ (Cursor 2.1.265+); not on cloud providers, via apps gateway, or with flag fetching off |
| `/chrome` | Browser connection | Shares authenticated browser state |
| `/artifacts` | List/attach/open/copy link/delete | `d` deletes one you own, outside cloud sessions |
| `/goal` · `/goal clear` | Persistent completion condition | Implemented as a prompt Stop hook |
| `/loop [interval] [prompt]` [S] | Session-scoped recurring prompt | Alias `/proactive`; bare `/loop` runs a maintenance prompt |
| `/schedule` | Cloud scheduled tasks (formerly routines) | Alias `/routines`; research preview |
| `/remote-control` | Attach remote access | Alias `/rc` |
| `/desktop` | Continue in Desktop | Alias `/app`; macOS or **x64 Windows**, with a Claude subscription |
| `/teleport` | Pull a cloud session into the terminal | Alias `/tp`; needs claude.ai subscription |
| `/mobile` | QR code for mobile app | Aliases `/ios`, `/android` |
| `/workflows` | Workflow progress view | `s` saves a run as a command |
| `/deep-research <question>` | Bundled research workflow | Requires WebSearch |
| `/batch` [S] | Large-scale parallel changes | |
| `/code-review` [S] | Review a diff or PR | Alias `/review`; `ultra` for the cloud pass |
| `/security-review` | Security pass over branch diff vs origin's default branch | Built-in Claude can also invoke as a skill; needs an origin remote; not a substitute for specialist review |
| `/verify` [S] | Run and observe verification | `disable-model-invocation: true` |
| `/fewer-permission-prompts` [S] | Propose an allowlist from transcripts | Review before applying |
| `/update-config` [S] | Describe a settings change; Claude edits settings | Review the diff: writes permission rules and hooks |
| `/skills` · `/reload-skills` | List skills, set visibility; rescan disk | Plugin skills, `disable-model-invocation` skills and managed overrides cannot be cycled |
| `/auto-mode-setup` | Draft `autoMode.environment` entries | |
| `/debug` [S] · `/heapdump` | Diagnostics | |
| `/voice` | Voice dictation | Proofread negations and numbers |
| `/keybindings` · `/color` · `/theme` | Interface config | |
| `/feedback` · `/bug` · `/share` | Send feedback/transcript | Consent screen; on third-party provider writes local archive |
| `/install-github-app` · `/install-slack-app` | Integration installers | GitHub app only for github.com repos |
| `/autofix-pr` | Watch a PR and push fixes | Can trigger comment-driven automation |
| `/powerup` | Interactive feature lessons | |
| `/restart` | Restart and resume, applying an update | Alias `/update`; 2.1.288+; Pro/Max/Ultra; native install on macOS or Linux, **not WSL** |
| `/exit` | Exit | Alias `/quit` |

## Appendix B — Shell commands and flags (pp. 206–207)
- Run `claude --help` and `claude mcp --help` before scripting; interactive commands and shell flags are different interfaces; some preview flags are deliberately absent from `--help`.
- **Counts**: on 2.1.322, `claude --help` reports **67 long options** and **18 subcommands** (vs 62 and 13 on 2.1.246). Three more flags — `--allowed-tools`, `--background`, `--disallowed-tools` — appear only inside other flags' descriptions and are not counted. `--effort` accepts more values than `--help` lists.

| Command | Meaning |
|---|---|
| `claude` | Start interactive |
| `claude --version` | Version |
| `claude doctor` | Diagnostics |
| `claude -p "<prompt>"` | Non-interactive (alias `--print`) |
| `claude -p --output-format json` | Structured result: JSON or `stream-json` |
| `claude --continue` | Resume most recent here (alias `-c`) |
| `claude --resume [name\|id]` | Picker, or resume directly (alias `-r`) |
| `claude --from-pr <number>` | Picker filtered to a PR |
| `claude -n <name>` | Name the session (alias `--name`) |
| `claude --resume <id> --fork-session` | Resume a copy: new ID, new process |
| `claude -p --no-session-persistence` | Print mode only: no transcript saved |
| `claude --model <model>` | Model for this session |
| `claude --effort ultracode` | Ultracode on + effort xhigh where available (2.1.203+) |
| `claude --permission-mode plan` | Start in a given permission mode |
| `claude --dangerously-skip-permissions` | Isolated environments only |
| `claude --add-dir <path>` | Additional working directory |
| `claude --settings <file>` | Explicit settings payload |
| `claude --setting-sources <list>` | Restrict which settings sources load |
| `claude --append-system-prompt "<text>"` | One-invocation system-prompt addition |
| `claude --agent <name>` | Run the session as a subagent definition |
| `claude --agents '<json>'` | Define session-scoped subagents |
| `claude --bg "<prompt>"` | Background session (alias `--background`) |
| `claude agents` | Agent view |
| `claude --worktree <name>` | Isolated git worktree and branch |
| `claude --teammate-mode auto` | Agent-team display mode (experimental) |
| `claude --chrome` / `--no-chrome` | Browser integration for this session |
| `claude --remote-control [name]` | Expose this local session (alias `--rc`) |
| `claude remote-control` | Server mode |
| `claude --cloud "<task>"` | Create a cloud session |
| `claude -p "<msg>" --cloud <session-id>` | Queue a message into a cloud session |
| `claude --teleport [session-id]` | Pull a cloud session into the terminal |
| `claude --channels plugin:<name>@<mkt>` | Enable channel servers for this session |
| `claude --plugin-dir <path\|zip>` | Load a local plugin |
| `claude --plugin-url <url>` | Load a plugin archive for this session |
| `claude --mcp-config <file>` | Session MCP configuration |
| `claude mcp add --transport http <n> <u>` | Add an MCP server |
| `claude mcp list \| get \| remove \| login \| logout` | MCP management |
| `claude plugin init \| validate \| details <name>` | Plugin tooling |
| `claude plugin marketplace add <owner/repo>` | Add a marketplace |
| `claude auth login` | Account authentication |
| `claude setup-token` | Long-lived token (**blocks Chrome, artifacts**) |

- `claude --effort auto` is **refused**: warns and runs at default effort. `--permission-mode` values are listed in the book's Table 5 (ch. 7, outside this range).
- **Flags NOT restored on `--resume`**: `--mcp-config`, `--settings`, `--plugin-dir`, `--fallback-model`, `--add-dir` (p. 207).
- Note: `--json-schema`, `--max-budget-usd`/budget flags, `--allowedTools`/`--disallowedTools` usage details for headless are **not** in this selection (only `--allowed-tools`/`--disallowed-tools` mentioned as uncounted). ST15 needs other sources for those.

## Appendix C — Files, directories and scope (pp. 208–209)
`~` = current user's home; **Windows paths resolve under the user profile** (check live docs for exact expansion).

| Path | Scope and purpose | Commit? |
|---|---|---|
| `CLAUDE.md` | Project instructions | Yes, after review |
| `.claude/CLAUDE.md` | Alternative project instruction location | Yes, after review |
| `CLAUDE.local.md` | Private project instructions | No; keep ignored |
| `~/.claude/CLAUDE.md` | User-wide instructions | No |
| `/Library/Application Support/ClaudeCode/CLAUDE.md` (macOS) · `/etc/claude-code/CLAUDE.md` (Linux, WSL) · `C:\Program Files\ClaudeCode\CLAUDE.md` (Windows) | Managed policy instructions; **cannot be excluded** | Deployed by MDM |
| `.claude/rules/*.md` | Modular project rules, optionally path-scoped | Usually yes |
| `~/.claude/rules/*.md` | User rules; **load before project rules** | No |
| `.claude/settings.json` | Shared project settings | Yes, if secret-free |
| `.claude/settings.local.json` | Personal project settings and saved approvals | No |
| `~/.claude/settings.json` | User settings | No |
| `managed-settings.json`, `managed-settings.d/*.json` (system dir) | Organisation policy | Deployed, not committed |
| `managed-mcp.json` | Managed MCP configuration | Deployed |
| `.mcp.json` | Shared project MCP configuration | Only if secret-free and reviewed |
| `~/.claude.json` | User state; local and user MCP configuration | No |
| `.claude/skills/<name>/SKILL.md` | Project skill | Yes, after security review |
| `~/.claude/skills/<name>/SKILL.md` | User skill | No |
| `.claude/commands/<name>.md` | Project command — older single-file form of a skill | Yes, after the same review |
| `.claude/agents/<name>.md` | Project subagent | Yes, after tool review |
| `~/.claude/agents/<name>.md` | User subagent | No |
| `.claude/workflows/*.js` · `~/.claude/workflows/*.js` | Saved dynamic workflows | Project ones, after review |
| `.claude/output-styles/` · `~/.claude/output-styles/` | Output styles | Project ones, yes |
| `.claude/loop.md` · `~/.claude/loop.md` | Default prompt for bare `/loop` | Project one, after review |
| `.claude/hooks/` | Hook scripts | Yes, after review |
| `~/.claude/projects/<project>/<session-id>.jsonl` | Session transcripts, **plaintext JSONL** | No |
| `~/.claude/projects/<project>/memory/` | Auto memory; **excluded from the retention sweep** | No |
| `~/.claude/agent-memory/<name>/` · `.claude/agent-memory[-local]/<name>/` | Subagent persistent memory | Project one, deliberately |
| `~/.claude/teams/<team>/` · `~/.claude/tasks/<team>/` | Agent-team config, mailboxes, task list | No |
| `~/.claude/channels/<name>/.env` | Channel plugin credentials | **Never** |
| `~/.claude/feedback-bundles/` | Feedback archives (third-party providers / no Anthropic creds) | No |
| `.env` | Local environment values | **Never** |
| `.env.example` | Variable names only | Yes |
| `.gitignore` · `.worktreeinclude` | Exclusion and worktree rules | Yes |

### Settings precedence (p. 209), highest → lowest
1. **Managed** (`managed-settings.json`, MDM, or claude.ai console)
2. **Command line** (`claude --settings`)
3. **Project local** (`.claude/settings.local.json`)
4. **Shared project** (`.claude/settings.json`)
5. **User** (`~/.claude/settings.json`)
- **Environment variables are not a level** in this stack: where a behaviour has both a variable and a key, which wins is documented per pair.
- Cautions: **no level, including command-line arguments, overrides a managed permission rule**; and **permission-rule evaluation has its own precedence — deny, then ask, then allow** — independent of settings precedence: a narrower allow does not defeat a broader deny.

## Definitions
| Term | Definition |
|---|---|
| Bundled skill [S] | A command shipped as a skill (e.g. `/loop`, `/doctor`, `/batch`, `/verify`), subject to skill invocation rules |
| `claude doctor` vs `/doctor` | Read-only terminal diagnostics vs in-session skill that can apply fixes |
| `--fork-session` | With `--resume <id>`, resumes a copy under a new session ID |
| `--no-session-persistence` | Print-mode flag: no transcript saved |

## Worked examples
- Inspecting why a setting isn't applied: `/status` (setting sources), `/permissions` (rules by scope), `/hooks` (source file of each hook), `claude doctor`.
- Resuming safely: remember `--mcp-config`, `--settings`, `--plugin-dir`, `--fallback-model`, `--add-dir` must be passed again on `--resume`.

## Common misconceptions / pitfalls
- "`/sandbox` works on native Windows" — the book says **not on native Windows; use WSL2** (p. 204). Important for this Windows student.
- "`/agents` opens an editor" — editor removed at 2.1.197.
- "`claude doctor` fixes problems" — read-only.
- "`/rewind` undoes everything" — not external side effects.
- "`--effort auto` works on the CLI" — refused.
- "A narrower allow beats a broader deny" — deny → ask → allow regardless of specificity or settings level.
- "Env vars sit at a fixed precedence level" — per-pair documented.
- Committing `.claude/settings.local.json`, `CLAUDE.local.md`, `.env`, channel `.env` — never.

## Notable quotes (≤ 2, attributed, with page/section)
- "do not assume a narrower allow defeats a broader deny" — Soldani, App. C, p. 209.

## Conflicts with other sources
- `/sandbox` "Not on native Windows; use WSL2" (p. 204) — verify against current official docs/other sources (S001–S009/S020+), since the student is on native Windows 2.1.318; if others show native Windows sandbox support, flag the conflict. Not checked by this researcher.
- `/restart` restricted to native installs on macOS/Linux (not WSL) — implies not available on native Windows per this table.

## Usefulness for teaching
Lookup source for nearly every subtopic; ideal for "which command/flag/path" and "commit or not" MCQs and for a settings-precedence lesson (ST05). Gaps: headless-specific flags (`--json-schema`, budget/turn caps, `--allowedTools` syntax) not covered — ST15 needs S001–S009/S020+.
