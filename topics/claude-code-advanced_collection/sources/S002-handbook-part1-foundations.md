---
id: S002
title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work — Part I: Foundations (Ch. 1–4)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, ch. 1–4, pp. 8–22 (PDF pp. 26–40); Appendix M solutions for Ch. 1 and 3, pp. 215–217 (PDF pp. 233–235)"
published: "Version 1.1, Nov. 2026; verified 12 November 2026 against Claude Code 2.1.322. CC BY 4.0."
accessed: 2026-12-03
reliability: B
subtopics: ["ST01 Agentic loop & tools", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST03 CLAUDE.md hierarchy, imports & .claude/rules", "ST04 Auto memory; advisory vs deterministic control", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST06 Sandboxing, secrets & environment", "ST20 Managed policy, data governance, cost & observability"]
---
Page numbers are the book's printed numbers (PDF = printed + 18).

## Overview
Part I defines what Claude Code is (an agentic work environment, not a chat assistant), introduces the
**four-element brief** and the **four-layer control stack**, lists the surfaces, covers install/verify/
auth including **native Windows vs WSL 2**, the working-folder boundary, and the first controls:
permission-mode cycling, model, effort levels by surface, fast mode, advisor, interrupt keys, and the
difference between `/usage` and `/context`.

## Key concepts
### Ch. 1 — What Claude Code is (pp. 8–11)
- **Mental model** (p. 9): "a fast operator with variable judgement, broad tool access, no inherent
  knowledge of your unstated intent, and a strong disposition to report success." The agent's own account
  of what it did is "the least reliable artefact it produces."
- **What it does beyond chat** (p. 9): inspects a working directory, edits files, executes tools,
  requests permissions, reaches configured services, publishes pages, schedules its own future turns,
  delegates to other instances of itself.
- **Four things that must be explicit** (p. 9): **Outcome** (finished state someone else could check),
  **Context** (files, constraints, prior decisions, out-of-scope), **Boundaries** (what may change without
  asking vs needs approval), **Evidence** (how both parties will know it is correct). Omitting Evidence
  "is what turns capability into rework" (p. 11).
- **The control stack, Figure 1** (p. 10):
  1. **INSTRUCTION** — CLAUDE.md, rules, skills, the prompt. *Advisory*: shapes intent; read as context and
     generally followed, no guarantee, especially where two instructions conflict.
  2. **PERMISSION** — deny → ask → allow, permission modes. *Enforced by the product*; a deny outranks
     every ask and allow.
  3. **SANDBOX** — filesystem and network per command. *OS-enforced*: Seatbelt on macOS; bubblewrap on
     Linux and WSL2; **not available on native Windows**.
  4. **ISOLATION** — container, VM, dev container. "The only layer that contains a failure of layers 2 or 3."
  - **Managed policy** sits above all four: "the only tier a user cannot unset".
  - **Hooks** cut across layers 1 and 2: a PreToolUse hook exiting 2 blocks a call *before* permission
    rules are evaluated, and no hook decision can bypass a matching deny rule. A **mod** is the exception
    where the built-in guard is not loaded (Ch. 18).
  - Rule: an instruction that **must** hold belongs at layer 2 or below; one that merely **should** hold
    belongs at layer 1 "where it costs context and buys a tendency" (p. 9). Caption: "Only layers 2 to 4
    constrain what can happen."
- **Surfaces, Table 2** (p. 10): Terminal CLI (earliest feature access, scripting, remote hosts, full
  command surface); VS Code extension (inline diffs, @-mentions, plan review; some controls terminal-only);
  JetBrains plugin (needs the CLI installed separately); Desktop app (parallel sessions with git isolation,
  visual diff review, scheduled local tasks, computer use); Web claude.ai/code (cloud sandboxes, repos not
  local, long tasks; runs off your machine, counts toward plan usage); Mobile (start/monitor/steer; poor for
  diffs); Remote Control (supervise a session executing on your own machine; transcript relayed and stored
  server-side while connected). CLAUDE.md, settings and MCP servers apply across most surfaces; **exception:
  a cloud project's threads load each repo's CLAUDE.md but not its skills, `.mcp.json` servers or
  `.claude/settings.json`** (p. 10).
- **Appropriate first tasks** (p. 11): reversible and cheap to inspect (organise copies, outline from
  notes, diff two files, bounded research with a source ledger, explain a repo without changing it).
  "Capability should expand only after verification habits do."

### Ch. 2 — Install, verify, authenticate (pp. 12–15)
- **Requirements** (p. 13): macOS 13+, Windows 10 1809+ or Windows Server 2019+, Ubuntu 20.04+,
  Debian 10+, Alpine 3.19+; x64 or ARM64; ≥ 4 GB RAM; network from a supported country; Bash, Zsh,
  PowerShell or CMD. Account: Pro, Max, Ultra, Team, Enterprise or Console — **the free claude.ai plan does
  not include Claude Code** — or a configured cloud provider.
- **Feature exceptions to the platform matrix** (p. 13): sandboxing not on native Windows; Chrome
  integration not under WSL; artifacts, cloud sessions, routines and channels unavailable on third-party
  model providers.
- **Install** (p. 13): native installer is the official default and **auto-updates in the background**.
  macOS/Linux/WSL `curl -fsSL https://claude.ai/install.sh | bash`; **Windows PowerShell
  `irm https://claude.ai/install.ps1 | iex`**; Windows CMD
  `curl -fsSL https://claude.ai/install.cmd -o install.cmd && install.cmd && del install.cmd`. Alpine/musl
  needs `apk add bash curl libgcc libstdc++ ripgrep` and `USE_BUILTIN_RIPGREP=0`.
- **Package managers do not auto-update by default** (p. 13): `brew install --cask claude-code` (stable;
  `claude-code@latest` tracks latest), `winget install Anthropic.ClaudeCode` (upgrade with
  `winget upgrade Anthropic.ClaudeCode`); signed apt/dnf/apk repos have a stable channel ~a week behind and
  a latest channel. Homebrew and WinGet can opt in to auto-update with
  `CLAUDE_CODE_PACKAGE_MANAGER_AUTO_UPDATE=1` (p. 15).
- CAUTION (p. 13): a shell installer runs code with your privileges; never use a command copied from a
  video description, ad, forum or unverified repo; verify the domain character by character.
- **Verify before login** (p. 13–14): `claude --version`; `claude doctor` = **read-only** installation and
  settings diagnostics without starting a session. In-session **`/doctor`** also proposes fixes and asks
  before applying them; from **2.1.206** that includes trims for a checked-in CLAUDE.md; **`/doctor
  prompt-audit` (2.1.283+)** checks instruction files for outdated or conflicting content.
- **Auth** (p. 14): `/login` reauthenticates or switches account, `/logout` signs out. Credentials: macOS
  Keychain where available; **file permissions on Windows and Linux**.
- CAUTION (p. 14): features requiring a **claude.ai subscription login** are hidden or refused when
  `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN` or an `apiKeyHelper` takes precedence — **Chrome integration,
  artifacts, routines, cloud sessions and teleport** among them. On a cloud provider `/schedule` answers
  "Unknown command"; with a Console API key and feature-flag fetching on, it says it needs a claude.ai
  subscription. "If a documented command appears to be missing, check the authentication path before you
  check the version."
- **Windows: native or WSL 2** (p. 14) — directly relevant to the student:
  - Native Windows suits Windows-native projects; **sandboxing unavailable**. **Git for Windows is
    optional**: it provides the Git Bash that the **Bash and Monitor tools need**; **without it Claude Code
    runs shell commands through PowerShell**.
  - **WSL 2** suits Linux toolchains and is **required for the sandboxed Bash tool**; **WSL 1 does not
    support sandboxing**; Chrome integration not supported under WSL.
  - CAUTION — **Windows WebDAV**: Anthropic recommends against enabling WebDAV or allowing access to paths
    such as `\\*` that may contain WebDAV subdirectories — it can let Claude Code trigger network requests
    to remote hosts **outside the permission system**.
- Checkpoint (p. 14): version prints; doctor shows no unresolved critical issue; correct account; you know
  whether your install auto-updates and whether you are on a subscription login or an API key.

### Ch. 3 — Surfaces, projects and boundaries (pp. 16–18)
- **VS Code** (p. 17): confirm publisher is Anthropic. Command Palette: *Claude Code: Open in New Tab*,
  *Open in Terminal*. Chrome in VS Code needs the browser extension but no flag: connects when you type
  `@browser`, or at start once *Enabled by default* is on in `/chrome` (2.1.287+; setting shared with CLI).
- **The opened folder is the default working boundary — a permission prompt, not a wall** (p. 17):
  - In **Manual** mode the file tools ask before reading or writing outside the folder; **an approved Bash
    command can still write anywhere your account can**.
  - In **auto** mode, file reads outside the working directories run without a prompt, except reads from
    network paths. Interactively, the first such read by a file tool asks for consent and your answer
    decides whether it asks again; **`-p` runs and background sessions never ask**.
  - Answering that reads should be blocked sets **`permissions.blockReadsOutsideWorkingDirectories`**
    (file tools refuse those reads in every mode). Its write counterpart refuses Write, Edit and
    NotebookEdit outside the working dirs but **does not limit shell commands, MCP tools or hooks**.
  - The sandbox limits sandboxed shell commands; **hooks and local MCP servers run outside it**; only
    isolation around the Claude Code process itself contains them.
  - v1.0 wrongly said Manual mode could write only inside the folder.
  - Extend the boundary deliberately with **`--add-dir`** or **`/add-dir`**.
- CAUTION (p. 17): **do not open your home directory as a project** — trust acceptance there is held for
  the session only and **never written to disk** (the prompt reappears every launch), and the blast radius
  is your whole personal filesystem.
- **Monorepos** (p. 17): nested CLAUDE.md files from other teams are picked up from every ancestor
  directory; use **`claudeMdExcludes`** to skip them, path-scoped rules, and per-package skills. "Use
  claudeMdExcludes and path-scoped rules before you use a bigger context window" (p. 18).

### Ch. 4 — Modes, models, effort and usage (pp. 19–22)
- **Permission mode** (p. 20): Shift+Tab in the CLI, mode indicator in VS Code, selector in Desktop. Cycle:
  **default → acceptEdits → plan** in every session; two further modes slot in after plan when enabled
  (bypassPermissions, then auto); **`dontAsk` never appears in the cycle** (see S003).
- **Model**: `/model` or picker; "do not memorise a model name from a recording" (p. 20).
- **Effort** (p. 20, Table 3 p. 20): `/effort` levels **low, medium, high, xhigh, max** on every surface,
  plus **`auto`, which the command accepts and the launch flag refuses**. Observed: `/effort` (CLI,
  2.1.322) accepts all six; `/effort` (VS Code, 2.1.246) all six; `claude --effort` (2.1.322) refuses
  `auto`. In an interactive terminal a bare `/effort` shows the level and a selector; in `claude -p` and
  VS Code it needs an explicit value (bare call → usage string). **`/effort status`** prints the level
  without changing it (p. 21).
  - `claude --effort auto` is refused: it warns and the session **runs at the default effort** — a script
    that sets it "neither gets what it asked for nor fails" (p. 21).
  - **`ultracode` is not an effort level** but a setting (from **2.1.284**) the same command switches on;
    switching it via `/effort` or the setting leaves the level unchanged, while **`claude --effort
    ultracode` also sets xhigh**. It is accepted by the flag although `claude --help` does not list it —
    hence "a help string is evidence of what is supported and never of what is refused" (p. 21).
- **Fast mode** `/fast`: up to **2.5× faster output** from a supported model at a higher cost per token;
  same model (p. 20).
- **Advisor** `/advisor`: pairs the working model with a typically stronger model consulted at key moments;
  experimental; needs the Anthropic API or Claude Platform on AWS (p. 20).
- **Interrupt** (p. 20): **Esc** stops the current response or tool call and keeps work done so far;
  **Ctrl+C** also interrupts, and with nothing running clears the input, then exits on a second press.
- `/config` opens settings or sets an individual key, including keys with no dedicated command; type `/`
  at the start of a message for the command menu (p. 20).
- **Table 4, practitioner guidance** (p. 21): locate/reformat → lower-cost model, normal effort; summarise
  → normal; design/genuine ambiguity → stronger model, high effort; execute an approved plan → normal to
  high, verify completeness; multi-source research/architecture trade-off → xhigh or a dynamic workflow.
  "Effort changes how much the model deliberates; it changes nothing about what it is permitted to do."
- **Usage vs context** (p. 21): **`/usage`** = session cost, plan limits, activity; breaks down by skill,
  subagent, plugin and MCP server; **`/cost` and `/stats` are aliases** (`/stats` opens on the Stats tab).
  **`/context`** = what currently occupies the window. "Allocation and occupancy ... are not the same
  quantity."
- **Why bills surprise** (p. 21): every request in a long session carries the whole conversation
  (re-read at the cached rate), so a late one-line question still draws usage for everything before it.
  **A model switch forces a fully uncached request**; `/compact` rebuilds the conversation layer while the
  system prompt can stay cached; **an edit to an already-loaded project-root or user CLAUDE.md does not
  apply until the next `/clear`, `/compact` or restart**.
- **What to optimise first** (p. 22): stop passing irrelevant material; persist durable outputs to files;
  delegate only bounded independent work; remove unused plugins/connectors/agents *after measuring*; start
  a clean session when the task changes. Do not optimise by skipping verification.
- Key point (p. 22): permission mode, model, effort and output style are **four separate controls**, with
  documented couplings: **`opusplan` ties the model to plan mode**, and a model change can change the
  effort levels on offer.

## Definitions
| Term | Definition |
|---|---|
| Agentic work environment | A model in a loop with filesystem, shell, browser, scheduling, MCP and multi-agent capabilities (p. viii, 9) |
| Working boundary | The opened folder; file tools prompt outside it, but it is not a sandbox (p. 17) |
| `claude doctor` vs `/doctor` | Shell command: read-only diagnostics, applies nothing. In-session: proposes fixes and asks before applying (p. 13) |
| Effort | How much the model deliberates; levels low/medium/high/xhigh/max (+auto via `/effort` only) |
| ultracode | A setting (since 2.1.284), not an effort level; `--effort ultracode` also sets xhigh |
| Fast mode | Same model, up to 2.5× faster output, higher per-token cost |

## Worked examples (paraphrased from the chapter exercises and Appendix M)
1. **Four-line brief** (Ch. 1 exercise p. 11; solution pp. 215–216). Write Outcome/Context/Boundaries/
   Evidence for a one-page brief from `notes/` (local files only, no network, don't touch `notes/` or
   `sources/`, save to `drafts/` with a claim-to-source table). The solution's lessons: give the outcome a
   length bound and a question so completion is decidable; prohibit writes **by naming operations**
   (edit, move, rename, delete) rather than "don't change anything"; fix the evidence artefact and its
   schema; ask the agent to *record* gaps (e.g. mark UNSUPPORTED) rather than close them. Then **enforce
   what settings can**: a project `.claude/settings.json` with `permissions.deny` containing
   `Edit(./notes/**)`, `Edit(./sources/**)`, `Bash`, `PowerShell`, `WebFetch`, `WebSearch`. Notes from the
   solution: path deny rules cover file tools and recognised shell file commands but **not a script that
   opens files itself**; **a `Bash` deny alone switches PowerShell off only on Windows with Git Bash, and
   not even there when `CLAUDE_CODE_USE_POWERSHELL_TOOL=1` or a scoped PowerShell rule keeps it on** — so
   deny both; hooks, MCP servers and plugins need their own controls; "read-only outside drafts/" remains
   held only by instruction. Check: could two competent people disagree on whether it was done? Then test
   that each deny actually fires — "A deny rule you have never seen block anything is a rule you have not
   tested."
2. **Read-only inspection in Plan mode** (Ch. 3 exercise p. 17; solution pp. 216–217). A good plan cites
   structure it could only learn by reading, separates your decisions from what it can determine, proposes
   a genuinely small reversible next step, and states what it did *not* look at. "Plan mode constrains
   what Claude may do, not what it may claim." Verify from outside the transcript:
   `find . -newermt '-15 minutes' -type f -not -path './.git/*'` and `git status --porcelain` should both
   be empty (atime ≠ mtime; a hit is more often your own editor/indexer).

## Common misconceptions / pitfalls
- Treating CLAUDE.md (layer 1) as a control.
- Believing the opened folder is a sandbox, or that Manual mode can only write inside it.
- Opening the home directory as a project.
- Assuming package-manager installs auto-update.
- Using `claude --effort auto` in scripts (silently runs at default effort).
- Reading `--help` output as proof a value is unsupported.
- Thinking a missing command means an old version — check the auth path (API key hides features).
- Expecting a mid-session edit to CLAUDE.md to apply immediately.
- Confusing `/usage` (allocation) with `/context` (occupancy).

## Notable quotes (≤ 2, attributed, with page/section)
- "An instruction is a preference; a permission rule is a control." (Soldani, Key points p. 11)
- "If a documented command appears to be missing, check the authentication path before you check the version." (p. 14)

## Conflicts with other sources
- Figure 1 (p. 10) names bubblewrap for "Linux, WSL2"; Ch. 7 (p. 36) lists "macOS (via Seatbelt), Linux and
  WSL2" — consistent, just worded differently.
- Effort table is an observation stamped to releases (2.1.322 CLI; 2.1.246 VS Code), explicitly "not a
  product guarantee" (p. 20); official docs (S010+) should be compared.
- Model names mentioned elsewhere in the book (e.g. `fable` as a subagent model alias, Ch. 16) reflect
  the book's date; do not hard-code in lessons.

## Usefulness for teaching
Best for ST01 (what an agent loop does, the brief), the control-stack framing for ST04/ST05/ST06, and
Windows-specific install facts for this student (native Windows, Git Bash vs PowerShell, no sandbox,
WebDAV caution). Effort/fast/advisor/usage facts feed ST20 cost questions. Difficulty: intro–intermediate.
