---
id: S003
title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work — Part II: A safe working method (Ch. 5–8)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, ch. 5–8, pp. 24–42 (PDF pp. 42–60); Appendix M solutions for Ch. 5, 6, 8, pp. 217–219 (PDF pp. 235–237)"
published: "Version 1.1, Nov. 2026; verified 12 November 2026 against Claude Code 2.1.322. CC BY 4.0."
accessed: 2026-12-03
reliability: B
subtopics: ["ST01 Agentic loop & tools", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST06 Sandboxing, secrets & environment", "ST07 Hooks", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST14 Agent teams", "ST16 CI/CD & GitHub Actions", "ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks", "ST20 Managed policy, data governance, cost & observability"]
---
Page numbers are the book's printed numbers (PDF = printed + 18).

## Overview
Part II is the operational core: how to brief and steer a session, how plan mode works and what
approving a plan changes, the **permission system in full** (modes, starting-mode precedence, Shift+Tab
cycle, deny→ask→allow evaluation, rule syntax subtleties, the tool-call decision flow of Figure 2),
**sandboxing settings**, **restricted mode**, **checkpoints/rewind and their gaps**, and Git/GitHub
safety including `/security-review`, `/code-review` and the managed **Code Review** service. Ch. 7 is the
densest chapter in pp. 1–119 for exam questions.

## Key concepts
### Ch. 5 — Start and steer a session (pp. 24–26)
- **Inspectable brief** headings (p. 25): Objective, Scope, Output, Boundaries, Done when. Headings make
  a missing boundary conspicuous.
- **Watch the start of unfamiliar work** (p. 25): is it reading the intended files; attempting an
  unrequested external action; same idea of "done"; did it delegate and with what brief? Unattended work
  needs *tighter* boundaries and a stronger completion test.
- **Steering** (p. 25): type and press **Enter to queue**; if tools are running, Claude receives it when
  those calls finish and can adjust within the same turn. **Ctrl+Enter** sends queued input without waiting
  (2.1.275+); where the terminal doesn't report extended keys use **Ctrl+X Ctrl+S**; in shell mode it only
  queues. Queued commands wait for the turn to end, **except** ones run at once such as `/model`,
  `/effort`, `/fast`. **Esc** stops the current response/tool call; completed work remains; queued content
  is sent; **Up** from the first input line takes queued entries back for editing.
- CAUTION (p. 25): interruption **does not undo completed file changes and cannot recall an external
  action**.
- **Side controls** (p. 26): **`/btw`** asks a side question without adding it to conversation history;
  **`/focus`** collapses view to last prompt+response (fullscreen rendering only; VS Code has a Focus view);
  **`/recap`** one-line session summary; **`/export`** writes a rendered plain-text transcript — the
  supported way to retain evidence, preferable to parsing the raw JSONL whose format is internal and changes
  between releases.
- **Voice dictation** (p. 26): read the transcription; "a dropped 'not' in a boundary statement is the most
  expensive single-word error in this book."

### Ch. 6 — Plan, comment, approve, execute (pp. 27–29)
- **When to plan**: several stages, unclear requirements, expensive external actions, broad file impact.
  Enter with **`/plan`**, the mode selector, or **`claude --permission-mode plan`** (p. 28).
- In plan mode Claude reads and explores but does not edit source; edits stay blocked until you approve —
  **except in an interactive terminal session with bypass permissions available**, where neither the
  classifier nor a prompt stands in front of a planning command. Plan mode is **not a browser sandbox**:
  documented prompts for browser calls during planning cover recording a GIF and opening a new tab, not
  clicks or typing (p. 28).
- **The minimum complete plan — 8 points** (p. 28): (1) outcome and explicit exclusions; (2) inputs and
  source-of-truth files; (3) every file or system that will change; (4) ordered steps; (5) human decisions
  outstanding; (6) tests or inspection evidence per material result; (7) external side effects; (8) a
  rollback or recovery route.
- Review it "like a contract": comment on specific weaknesses (select text and attach comments where the
  surface renders an editable plan). **Accepting a plan gives the session a generated title** based on the
  plan unless already named (p. 28).
- **Approval changes the mode** (pp. 28–29): *Yes, and use auto mode* → auto; where auto is unavailable the
  option reads *Yes, auto-accept edits* → acceptEdits; in a session started with bypass permissions enabled
  → bypassPermissions; *Yes, manually approve edits* → Manual. With **`showClearContextOnPlanAccept`** on,
  an extra first option approves and clears the planning context. **Ctrl+G** opens the plan in your editor
  before approving. Auto mode "is not a sandbox and not a guarantee".
- **Completion report** (p. 29): files changed, checks actually run with output, unresolved limitations,
  every external side effect; "Do not describe a check that did not run." Inspect yourself: **`/diff`**
  opens the interactive diff viewer for uncommitted changes; `git diff` is the archivable version.

### Ch. 7 — Permissions, sandboxing and checkpoints (pp. 30–38)
- Foundation (p. 31): instructions influence what Claude attempts; they **do not grant or revoke access**.
  "an instruction is a preference, a permission rule is a control, and a hook is executable enforcement."
- **Built-in starting mode** (p. 31): **from 2.1.283, auto mode on every plan** for an interactive terminal
  or VS Code session (before: auto only on Pro, Max, Ultra and Team). **Three cases start in Manual
  instead**: `claude -p` and Agent SDK runs (2.1.302+; a call needing approval is **denied rather than
  asked**); an org with the HIPAA configuration in an eligible session (2.1.285+); any session where a
  settings file sets **`disableAutoMode` to `"disable"`**. If auto is selected but unavailable, the session
  starts in Manual.
- **Starting-mode precedence, terminal** (p. 31): `--permission-mode` flag first, then
  `permissions.defaultMode` in a settings file, then the built-in default. **A repository cannot opt you
  into a risky mode**: `auto` written in a project's `.claude/settings.json` or `.claude/settings.local.json`
  is ignored and the **built-in default** is used (not your user `defaultMode`); `bypassPermissions`
  written there starts the session in **Manual**.
- **VS Code order** (p. 31): `claudeCode.initialPermissionMode` → the mode last picked from the indicator
  if it was Manual, Edit automatically or Auto (picking Plan or Bypass applies to that conversation only)
  → `defaultMode` from managed or user settings → built-in default. With `claudeCode.claudeProcessWrapper`
  set, the last two steps are skipped and it starts in Manual. **VS Code never reads a project's settings
  files for the starting mode.**
- **Table 5 — modes** (p. 32):

| Mode | Config value | Shift+Tab position | Behaviour | Sensible use |
|---|---|---|---|---|
| Manual | `default` (alias `manual`, 2.1.200+) | 1 | Asks before most actions that edit files, run commands or reach the network | Learning, sensitive repos, unfamiliar tasks |
| Accept Edits | `acceptEdits` | 2 | Auto-approves file edits and a fixed set of filesystem Bash commands (**mkdir, touch, rm, rmdir, mv, cp, sed**) inside the working directory | Well-bounded local editing with review |
| Plan | `plan` | 3 | Reads/explores; source edits blocked until plan approved (except interactive terminal with bypass available). Shell commands reviewed by the classifier where auto is available and **`useAutoModeDuringPlan`** is on; otherwise prompt | Analysis and design |
| Bypass Permissions | `bypassPermissions` | 4 | Skips ordinary prompts | Isolated disposable containers/VMs only |
| Auto | `auto` | 5 | A classifier model reviews actions in your place and blocks those it judges unsafe | Bounded work with sandboxing and verification |
| Don't Ask | `dontAsk` | — | **Denies anything that would prompt**; file reads inside working dirs and pre-approved tools still run; an installed mod can approve a call that nothing but the mode would deny | Locked-down repeatable workflows |

- **The Shift+Tab cycle** (p. 32): default → acceptEdits → plan and back, in every session.
  `bypassPermissions` slots in after plan only when the session was started with `--permission-mode
  bypassPermissions`, `--dangerously-skip-permissions`, `--allow-dangerously-skip-permissions` or a
  bypassPermissions default in settings; then `auto`, when available. So **3 modes by default, at most 5**.
  **`dontAsk` is never in the cycle**; set it with `claude --permission-mode dontAsk`. Numbering is cycle
  order, not a ranking.
- **Validator vocabulary** (p. 32): `claude --permission-mode` lists six values when refusing one —
  `acceptEdits, auto, bypassPermissions, dontAsk, manual, plan` — and also accepts **`default`**, which the
  list omits (`manual` is the alias). "an enumeration is evidence of what is accepted, never of what is not."
- **Mode on resume and propagation** (p. 33): a terminal resume **does not restore bypassPermissions**
  (must be re-enabled at launch); **plan is restored**; `/resume` inside a session continues in the current
  mode unless the target conversation ended in plan. **bypassPermissions propagates**: agent-team teammates
  inherit a lead running without checks; a child agent inherits its parent's mode, which its own
  `permissionMode` **cannot override when the parent is in bypassPermissions, acceptEdits or auto**.
  Workflow subagents: same subagent rules (see S001 M15). "The session's mode is therefore the first thing
  to check before any run that spawns agents."
- **Rule evaluation** (p. 33): `/permissions` inspects/edits Allow, Ask, Deny. Order **deny → ask →
  allow; the first match in that order decides; specificity does not change the order**. A broad deny
  `Bash(aws *)` blocks `aws s3 ls` even if `Bash(aws s3 ls)` is allowed. **A deny rule cannot carry
  allowlist exceptions.**
- CAUTION — mods (p. 33): a mod handling `tool.check` answers **after** PreToolUse hooks. With managed
  settings, a `managed-mcp.json`, or a Team/Enterprise login as the credential, deny still refuses, ask
  still prompts, hook blocks stand. On an individual unmanaged machine or an API-key session, **a mod can
  approve a call a deny rule refuses or a PreToolUse hook blocked**.
- **Two subtleties** (p. 33): (a) **a bare tool name in deny removes the tool from Claude's context
  entirely**; a scoped rule like `Bash(rm *)` leaves the tool available and blocks matching calls.
  (b) deny/ask rules **match past any leading environment assignment**; allow rules match past only
  known-safe assignments such as `NODE_ENV=test`. So deny `Bash(rm *)` still matches `FOO=bar rm -rf tmp/`.
- **Example settings** (pp. 33–34): `permissions.deny`: `Read(./.env)`, `Read(./.env.*)`,
  `Read(./secrets/**)`, `Read(~/.ssh/**)`, `Bash(git push *)`, `Bash(curl *)`, `Bash(wget *)`; `ask`:
  `WebFetch`, `WebSearch`; `allow`: `WebFetch(domain:code.claude.com)`. The `Bash(curl *)` deny is the
  reason to route web access through WebFetch with a domain specifier.
- **Domain wildcards** (p. 34): match only between dots unless leading: `WebFetch(domain:*.example.com)`
  matches subdomains **but not `example.com`**; `WebFetch(domain:example.*)` matches `example.org` **but not
  `example.evil.com`**.
- **Symlinks** resolved against both allow and deny: a link inside an allowed dir pointing at
  `~/.ssh/id_rsa` is blocked (p. 34).
- **Settings files** (p. 34): team rules `.claude/settings.json`; personal overrides and saved approvals
  `.claude/settings.local.json` (not committed); user-wide `~/.claude/settings.json`; **managed settings
  above all, not overridable by any level including command-line arguments**.
- **Figure 2 — how a tool call is decided** (p. 35): PreToolUse hook (exit 2 / deny → BLOCKED before rules,
  overrides allow; exit 0 → no decision, "allow" or "ask") → DENY rules (managed first; match → BLOCKED;
  a hook's "allow" does not override) → ASK rules (match → PROMPT even if a narrower allow also matches) →
  ALLOW rules (match → runs without prompt, save protected-path writes and a hook's "ask") → PERMISSION MODE
  (Manual asks · auto → classifier · acceptEdits auto-approves edits · dontAsk denies · bypassPermissions
  skips prompt) → SANDBOX (if enabled) enforces FS/network at OS level. Mod note as above.
- **Before approving** (p. 36): **Ctrl+E** on supported Bash/PowerShell prompts asks for an explanation of
  the command and its risk without executing it. Denying with a comment proposing a safer alternative is
  often fastest. Five questions: what exact files/account/host; resolved target or broad wildcard;
  reversible; can it put a credential into output; can it be done read-only first? Built-in protections:
  command-injection detection, **fail-closed matching for unmatched commands in Manual mode**,
  natural-language descriptions of complex commands, and for most fetches **a separate model call over the
  fetched page** so Claude gets that call's answer, not the raw page — the answer is still untrusted.
- **Sandboxing** (pp. 36–37): **`/sandbox`** opens the panel. OS-enforced for wrapped shell commands and
  their children. **Not wrapped** (run with your full access): command hooks, local MCP servers, helper
  commands, mods, the built-in file and web tools (follow permission rules instead), commands in
  **`excludedCommands`**, a command Claude **retries unsandboxed** (approved by your mode, or silently by a
  matching allow rule), and most commands typed at the **`!` prompt**. Runs on macOS (Seatbelt), Linux and
  WSL2; **native Windows not supported**.
  - Panel writes to **`.claude/settings.local.json`**; set **`sandbox.enabled`** in user settings to enable
    everywhere, or deploy via managed settings.
  - `sandbox.filesystem.denyWrite`, `denyRead`, `allowRead`: where read rules overlap **the more specific
    path wins and a deny holds inside a wider allow** — `allowRead: ["~/"]` + `denyRead: ["~/**/.env"]`
    blocks every `.env`.
  - `sandbox.credentials.files` and `sandbox.credentials.envVars`, entries `deny` or `mask`: denied files
    unreadable in the sandbox; denied env vars **unset** before each sandboxed command. **Mask** shows a
    placeholder and has the sandbox proxy substitute the real value on requests to allowed hosts — "a grant
    of use, not a redaction".
  - **`sandbox.autoAllowBashIfSandboxed` defaults to true** (sandboxed commands run without prompts), with
    exceptions: content-scoped ask rules like `Bash(git push *)` still prompt; a bare `Bash` ask rule in plan
    mode prompts; `rm` of a critical path, Monitor commands, and forms like `FOO=bar npm test`,
    `make CC=clang`, `eval "ls"` go through the regular flow. `false` sends every command through the
    regular flow.
  - **Deny entries from every settings scope merge; a deny only narrows**; no scope can remove another
    scope's deny.
  - For a stronger boundary use a dev container / isolation.
- **Restricted mode** (p. 37): **`claude --restricted`** (2.1.248+) for evaluation harnesses on shared
  machines. Removes built-in tools that run commands or code, and WebFetch, unless named individually in
  `--tools` (the default preset doesn't bring them back); confines file tools to working dirs; loads **only
  managed settings and `--settings`**; refuses bypassPermissions; refuses to create cloud sessions (client-
  side, before contacting the server). In auto mode the classifier cannot approve writes to protected paths;
  auto-memory and subagent-memory Markdown lose their exemption from the protected `.claude` directory.
  **`CLAUDE_CODE_RESTRICTED=1`** does the same, but is **ignored in a settings file's `env` block**;
  `claude agents --restricted` applies it to sessions dispatched from agent view. "Restricted mode is a
  launch condition, not a policy."
- **Checkpoints and `/rewind`** (pp. 37–38): a checkpoint per prompt that starts a turn, tracking file-tool
  edits; `/rewind` restores conversation, code or both. **Not a backup** — gaps: external actions; files
  changed only by Bash/external programs (but once Claude edited a file with its file tools, later shell
  changes to it are tracked); **most subagent edits**; writes through symlinks/hard links; untracked/ignored
  files; browser actions, messages, published artifacts, pushed commits.

### Ch. 8 — Git and GitHub (pp. 39–42)
- **Safe sequence** (p. 40): `git init`; create `.gitignore` **before the first commit** (`.env`, `.env.*`,
  `!.env.example`, `.claude/settings.local.json`, `CLAUDE.local.md`, `secrets/`, `*.key`, `*.pem`); then
  `git status` → `git add .` → `git status --short` → **`git diff --staged`** (the staged snapshot is what a
  commit records) → `git commit`.
- **Remote** (p. 40): `gh auth login`; `gh repo create research-brief-workspace --private --source=.
  --remote=origin`; `git remote -v`; confirm owner/name/visibility/URL; push only after a second secret and
  diff review (`git push -u origin main`). Prefer a feature branch + PR. Account creation, authentication,
  visibility and release approval "belong to you".
- **Agent-assisted Git workflow, 8 steps** (pp. 40–41): Claude summarises; you approve plan; Claude edits
  and verifies; you inspect `git status`/`git diff` and open untracked files (**bare `git diff` omits staged
  changes and never shows a new file's content**); stage deliberately and inspect `git diff --staged`; Claude
  proposes a message from that diff; you approve the commit; **push/PR is a separate human-owned step the
  agent is not authorised to perform**.
- CAUTION (p. 41): an automatic "commit and push at session end" hook can publish secrets, broken work,
  noise, or the wrong branch; if you must automate: dedicated branch, protected default branch, scoped
  credentials, pre-push checks, failure reporting.
- **Automated review** (p. 41): **`/security-review`** reviews the diff between the current branch and
  origin's default branch (**needs an `origin` remote**); **`/code-review` (alias `/review`)**, a bundled
  skill, reviews the current diff or a PR/branch/path for correctness bugs at a chosen effort level and can
  apply or post findings; **`/code-review ultra`** runs a multi-agent review in the cloud (research preview,
  needs claude.ai sign-in). The security-guidance plugin reviews Claude's own changes in-session; the Claude
  Security plugin scans a codebase and proposes patches. None replaces a human reviewer or should be a
  release gate alone.
- **Managed Code Review on PRs** (pp. 41–42): an Owner enables it for a Team/Enterprise org; reviews PRs on
  GitHub incl. GitHub Enterprise Server; posts severity-ranked inline comments, a summary, and a check run
  named **"Claude Code Review"**. Several agents in parallel; a verification step filters findings; dedupe
  and rank. Per repo: review on PR open, after every push, or on request. Automatic reviews **skip drafts
  and fork PRs**; an **`@claude review`** comment starts one only from a person with write access. Owner
  sets level **Quick, Standard or Deep**; Code Review chooses the models. Runs on Anthropic
  infrastructure, **read-only repo access, pushes no commits, does not build or run code**. Reads
  **`REVIEW.md` from the base/default branch, never from the PR** (a PR can't rewrite its own review
  instructions); honours severity-lowering/path-exclusion/nit-cap instructions only from the root file on a
  **protected** default branch; if it can't confirm protection, reads none. **Never approves or blocks a
  merge; its check run does not conclude as a failure.** Unavailable with ZDR, HIPAA config or
  customer-managed encryption keys. "a review with no findings does not mean the code is free of errors or
  secure" (p. 42).
- **Recovery is broader than the repo** (p. 42): Git doesn't cover untracked files, external DBs/services,
  secret-manager values, browser actions, published artifacts, or ignored local config.

## Definitions
| Term | Definition |
|---|---|
| Queued message | Input sent while tools run; delivered when the running calls finish, possibly within the same turn |
| Plan contract | The 8-point minimum complete plan (p. 28) |
| dontAsk | Mode that denies anything that would prompt; never reachable by Shift+Tab |
| Built-in guard | `cc-plugin-sec-default`; loaded only with managed settings, managed-mcp.json, or a Team/Enterprise login; stops mods overriding deny rules (Ch. 7/18) |
| Checkpoint | Per-prompt snapshot of file-tool edits used by `/rewind` |
| Restricted mode | `--restricted` launch condition for harnesses on shared machines |

## Worked examples (paraphrased from exercises and Appendix M)
1. **Steering without interrupting** (Ch. 5, p. 26; solution p. 217): run the Ch. 1 brief and, while it is
   running, queue a message that says "no need to restart" and *defines* the ordering criterion ("decision
   relevance" = would change what someone does next). Interrupt only on a boundary crossing (write outside
   `drafts/`, network call, filling a gap by inference) and then name what was crossed. Check: rows were
   reordered/annotated, not regenerated; count interruptions — more than zero means a loose boundary or an
   interruption for disagreement rather than violation.
2. **Plan that satisfies the contract** (Ch. 6, p. 29; solution pp. 217–218): request the plan under fixed
   headings (Outcome; Inputs and assumptions; Steps; Tools and permissions; What could go wrong + detection;
   What you will not do; Evidence; Approval gates) with requirements: query strategy, source-quality criteria
   fixed **before** searching, claim ledger, source register, contradiction pass, no publication/commit/push
   without separate approval. The two items most often failed: risks without detections ("a list of worries,
   not a control") and "what you will not do". Check: mark each of the 8 points in writing; publication must
   appear as a step **you** perform.
3. **Conservative `.gitignore`** (Ch. 8, p. 42; solution pp. 218–219): `.gitignore` must exist before the
   first commit (it does not untrack tracked files). Each comment on its own line. Negation `!.env.example`
   works, but **a negation cannot resurrect a file whose parent directory is excluded** (`secrets/` +
   `!secrets/example.json` fails). Exclude by location (`secrets/`) rather than name. Also `*.log` ("logs
   may quote transcripts, tokens or paths"). Check: `git diff --staged --stat`; negative test — create a
   dummy `.env` and confirm `git status --porcelain` doesn't list it; push stays a human step.

## Common misconceptions / pitfalls
- "A narrower allow beats a broad deny" — false; deny→ask→allow, specificity irrelevant.
- "Shift+Tab reaches every mode" — false; dontAsk never, bypass/auto only if enabled.
- "A project can set auto/bypass as my default" — false (ignored / falls to Manual).
- "Resuming restores bypassPermissions" — false.
- "A subagent's permissionMode: plan makes it read-only" — not under a parent in auto/acceptEdits/bypass.
- "The sandbox covers hooks, MCP servers and the file tools" — false.
- "Masking a credential redacts it" — false; it authorises use at allowed hosts.
- "`/rewind` is a backup" — false (see gaps).
- "Plan mode blocks all browser actions" — false.
- "Approving a plan keeps my mode" — false; approval switches mode per the option chosen.
- "Code Review blocks bad merges" — false; never approves/blocks, check never fails.
- `git diff` (unstaged) is not what will be committed.

## Notable quotes (≤ 2, attributed, with page/section)
- "an instruction is a preference, a permission rule is a control, and a hook is executable enforcement." (Soldani, p. 31)
- "Restricted mode is a launch condition, not a policy." (p. 37)

## Conflicts with other sources
- Internal nuance: p. 28 says plan mode blocks edits "except in an interactive terminal session with bypass
  permissions available"; Table 5 repeats it — consistent but surprising; verify against official docs.
- The default starting mode = **auto from 2.1.283** is a strong claim that differs from older material
  (and from the "introductory course" the book criticises). Student's 2.1.318 is after 2.1.283, so it
  applies, subject to the account meeting auto-mode requirements.
- Windows: sandbox unavailable natively (consistent with S002); the student cannot do sandbox exercises
  without WSL 2.

## Usefulness for teaching
Primary source for ST05 (modes, starting-mode precedence, rule evaluation, syntax subtleties, settings
files) and ST06 (sandbox keys, restricted mode); good for ST02 (plan mode, rewind/checkpoints) and ST16
(`/security-review`, `/code-review`, managed Code Review). Figure 2 is an ideal ordering question.
Difficulty: intermediate–advanced.
