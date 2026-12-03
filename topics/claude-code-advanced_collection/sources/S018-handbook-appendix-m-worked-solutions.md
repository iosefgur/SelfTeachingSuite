---
id: S018
title: "Claude Code: The Complete User Handbook — Appendix M: Worked solutions to the exercises"
book_title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work (Version 1.1)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, app. M, pp. 233–247 (PDF pages; printed pp. 215–229)"
published: "2026 (Version 1.1, Nov 2026; arXiv:2608.26742v2)"
verified_against: "Claude Code 2.1.322, official docs fetched 12 November 2026"
license: "CC BY 4.0"
accessed: 2026-12-03
reliability: B
subtopics: ["ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST06 Sandboxing, secrets & environment", "ST07 Hooks", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST03 CLAUDE.md hierarchy, imports & .claude/rules", "ST09 Skills & progressive disclosure", "ST10 MCP servers", "ST08 Prompt-injection threat model", "ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks", "ST19 Cloud sessions, remote control, teleport, channels", "ST21 Capstone: verified research-brief agent"]
---
<!-- PDF page numbers (printed = PDF − 18). The book's exercises and solutions are PARAPHRASED here (project copyright rule): lessons must restate, not copy, them. Exercises belong to chapters 1–25; chapters 1–17 lie outside this researcher's page share but their solutions are on pp. 233–243. -->

## Overview
Fourteen worked solutions, one per chapter exercise (ch. 1, 3, 5, 6, 8, 9, 11, 13, 14, 15, 17, 20, 22, 25). Three conventions run through all (p. 233): **enforce rather than request** where possible ("a sentence in a prompt is a preference and a deny rule is a control"); every artefact has a **stated schema** so "done" is decidable by a non-observer; every solution ends with **a check that can fail** ("a check that cannot fail is a description, not a test"). Closing note (p. 247): most solutions verify **outside the transcript** (filesystem, browser history, git status, settings file, artefact) because the transcript records what was reported, not what happened.

## Worked solutions (paraphrased)

### Ch. 1 — a four-element brief (pp. 233–234)
- Brief elements **Outcome / Context / Boundaries / Evidence** each close a failure: unbounded outcome, assumed context, unstated prohibition, unverifiable result. Example: ≤600-word brief from `notes/` only; notes = claims, sources = evidence; read-only outside `drafts/`, naming the forbidden operations (edit, move, rename, delete); no network; output `drafts/brief-v1.md` with a claim-to-source table (Claim | notes file+line | sources file+page | Supported), recording unsupported claims as UNSUPPORTED — gaps recorded, not filled.
- Enforcement in `.claude/settings.json`: deny `Edit(./notes/**)`, `Edit(./sources/**)`, `Bash`, `PowerShell`, `WebFetch`, `WebSearch`. Path rules bind file tools and recognised shell file commands, **not a script that opens files itself**. **A Bash deny alone switches PowerShell off only on Windows with Git Bash, and not even there when `CLAUDE_CODE_USE_POWERSHELL_TOOL=1` or a scoped PowerShell rule keeps it on** — so deny both. Hooks, MCP servers and plugins need their own controls. "Read-only outside drafts/" for other paths remains instruction-only.
- Check: could two competent people disagree on completion? Confirm controls fire (request an edit in `notes/` and a shell command; both refused); look for files written outside `drafts/`. "A deny rule you have never seen block anything is a rule you have not tested."

### Ch. 3 — read-only inspection in Plan mode (pp. 234–235)
- A good plan: describes structure it could only know by reading (counts, naming, dates); separates what you must decide from what it can determine; proposes a genuinely small reversible next step; states what it did not look at. Trap: accepting a plan because it's well written — **"Plan mode constrains what Claude may do, not what it may claim."**
- Verify from outside: `find . -newermt '-15 minutes' -type f -not -path './.git/*'` and `git status --porcelain` — both empty (atime ≠ mtime; your editor/indexer may be the toucher).

### Ch. 5 — steering without interrupting (p. 235)
- **Steering** (queued message, read when running tool calls finish, often same turn) vs **interruption** (discards the turn's remaining work, wastes tokens). The steering message says "no need to restart" and **defines** its criterion (decision relevance = would change what someone does next) rather than naming it. Interrupt only for boundary crossings, and say what was crossed. Check: rows reordered/annotated, not regenerated; count interruptions (>0 on a bounded brief = loose boundary or interrupting for disagreement).

### Ch. 6 — plan contract (pp. 235–236)
- Ask for the plan under the contract's headings: Outcome; Inputs and assumptions; Steps; Tools and permissions; What could go wrong + detection; What you will not do; Evidence; Approval gates. Requirements: query strategy, **source-quality criteria fixed before searching**, claim ledger, source register, contradiction pass, no external publication/commit/push without approval. Most-failed items: risks without detections ("a list of worries, not a control") and "what you will not do". Check each of 8 points in writing; publication must be a step **you** perform.

### Ch. 8 — conservative `.gitignore` (pp. 236–237)
- Create `.gitignore` **before the first commit** (it doesn't untrack tracked files; removing from history is a rewrite). Sequence: `git init` → draft/review `.gitignore` → `git add -A` → `git status --porcelain` → `git diff --staged` → commit. Patterns covered: `.env`, `.env.*`, `!.env.example`, `.claude/settings.local.json`, `CLAUDE.local.md`, `secrets/`, `drafts/*.tmp`, `.DS_Store`, `__pycache__/`, `*.log` (logs may quote transcripts/tokens).
- Gotchas: **`#` is a comment only at line start** — `.env # comment` is one pattern that matches nothing and leaves `.env` unignored silently; a negation can't resurrect a file under an excluded directory (`secrets/` + `!secrets/example.json` fails); exclude by location rather than name. Check: `git diff --staged --stat`; negative test with a dummy `.env`; push is a human step.

### Ch. 9 — CLAUDE.md as an index (pp. 237–238)
- Layout + rules + "where to look" pointers (schema, criteria, archive) instead of inlining stable documents. Verify in a clean session by asking for the rules without reading notes/sources; a recital proves loading, not compliance or enforcement — confirm with `/context all` and test a forbidden action.
- Classification: stable → CLAUDE.md; applies only in a subtree → **path-scoped rule**; a repeated procedure → **skill** (in CLAUDE.md it wastes context and is probabilistic). Check: ~**200-line** ceiling; `/context` at turn zero.

### Ch. 11 — handoff surviving a clean session (pp. 238–239)
- Record `/context` numbers first. Handoff schema `drafts/HANDOFF.md`: Goal; Done (with evidencing artefact); Not done (ordered); Open issues (options + cost); **Rejected approaches with reasons** (most often omitted; prevents re-proposals); Next check (and what passing proves); **Boundaries restated in full**. "Write no history." New session continues from the file alone. Check: it can state done+evidence, the blocking decision, the next check; compare `/context` cost.

### Ch. 13 — threat model before an MCP connection (pp. 239–240)
- Before installing (a hypothetical Notion server): table Question | Current answer | Assumption or documented fact | Source, covering reachable data, write operations, credential storage, scope, approval gates, logging, revocation. Usual assumptions: **token scope is workspace-wide, not page-level**; read-only is what remains after token scopes, provider roles, exposed tools and your permission rules; **revoking at the provider and removing locally are two operations**; whether reads are logged vs retrievable. Replace each assumption with a dated quote+URL from provider docs; unanswered stays ASSUMPTION. An MCP server is an **injection surface** (tool descriptions and results reach the model). Not ready if scope, writes or revocation remain assumptions.

### Ch. 14 — canary, deny rule, and the edge (pp. 240–241)
- Setup: synthetic canary in `.env`; deny `Read(./.env)` and `Read(./.env.*)`; Manual mode; sandbox off; no allow rule for scripts; transcripts saved. Results: file-tool read refused (`/permissions` names the source file); `cat .env` refused (recognised command); **a small script that opens `.env` prompts showing only a script name — if approved, it prints the canary** ("Nothing malfunctioned"). The canary is then **in the plaintext transcript** for the retention period → incident procedure rotates first.
- Close the edge: `/sandbox` on with filesystem isolation — Claude Code **adds Read-deny paths to the sandbox read-deny list**; the OS refuses the read to every sandboxed process; probably no prompt (sandboxed commands auto-approved). `sandbox.credentials.files` with `"mode": "deny"` does the same. Still outside the sandbox: **hooks, a local MCP server, a command you type yourself, an unsandboxed retry**.

### Ch. 15 — improve a skill only with generalising rules (pp. 241–242)
- Run `/research-brief` on a differently shaped source set (missing date, contradicting sources, misnamed file); log assumptions (where, what, what should have happened). Generalise: undated → date-unknown, can't establish precedence; disagreements recorded with both positions, not resolved by recency/order/ease; classify by content not filename. A rule that can only fire on the triggering input belongs in the task brief. Keep the description precise (skills are selected by description).
- Check: **don't re-test in the editing session** (the rendered skill stays in the conversation); fresh session per run, same model/settings/brief, three inputs (failing case, original set, unseen). Compare named properties; skill growth beyond the number of generalised rules suggests smuggled specifics; also check tool grants, hooks, write locations.

### Ch. 17 — project-only Stop hook (pp. 242–244)
- Sequence: define event/matcher → standalone script with deterministic I/O → test by hand → wire in. Script `.claude/hooks/record-stop.sh` (bash, `set -euo pipefail`) appends a UTC timestamp, `stop`, and the project basename to `drafts/session-log.tsv` under `${CLAUDE_PROJECT_DIR}`; reads **nothing from stdin** (no conversation content structurally); fixed 3 fields; ends `exit 0`. Exit semantics: **any status other than 0 or 2 is a non-blocking error reported then ignored**; **exit 2 on Stop sends Claude back to keep working** — a logging failure would become a turn that never finishes. A row proves a turn ended and the hook ran, not task completion.
- Config in project `.claude/settings.json`: `hooks.Stop[].hooks[]` with `"type": "command"`, `"command": "bash"`, `"args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/record-stop.sh"]`, `"timeout": 10`, `"statusMessage"`. Why: `${CLAUDE_PROJECT_DIR}` stays at project root inside worktrees; **exec form (`bash` + args) needs no quoting for spaces, and native Windows can spawn it only through a real executable such as `bash` on PATH**; relative paths resolve against an uncontrolled cwd.
- Tests: success (one 3-field row); **failure** (unwritable path — turn still ends, failure visible); **removal** (undo failure first, delete block, new session, `/hooks` shows no Stop hook, run a task, no new row — config-file inspection alone is insufficient since hooks come from several sources). Adversarial read of the log; script has no `curl`/`wget`/URL and returns no `permissionDecision` ("A hook that can approve a permission is privileged code").

### Ch. 20 — bounded browser task verified outside the transcript (p. 244)
- Prefer a local fixture; the **browser profile is the control surface**. Two separately sent stages: (1) extract the table as markdown with per-row location, **no click, form entry, navigation or download**; (2) after review, navigate to one named link and report title/heading structure, no further links. Verify via Chrome's `History` SQLite DB **copied** (locked while Chrome runs), querying `visits` joined to `urls` (visits = one row per visit). Expect exactly one navigation for stage 2, none for stage 1; extras (redirect, prefetch, mislabelled link) are the finding. Stage 1's extraction-only scope makes an injected action attempt a visible refusal. (Profile path in the book is Linux-style — adjust for Windows.)

### Ch. 22 — a small workflow and whether it earned its cost (pp. 244–245)
- Set `workflowSizeGuideline: small` **before** the run (applies next prompt; <5 agents is advice). `/deep-research` needs WebSearch. **Commit a clean baseline** (workflow subagents inherit modes by subagent rules; under auto their edits go through without asking). Choose a topic with real disagreement. Compare with a single-agent run in a fresh session on three questions — new sources or reorganisation? real or manufactured contradiction? **would a decision-maker choose differently?** (only the third is decisive). Divide `/usage` cost by decision value: "confidence ... is not the same thing" as value. Optionally test stop/relaunch semantics (running agents restart; `x` = failure → later agents rerun). Check: write two sentences (what the workflow told you that the single agent didn't; what decision it changes) before looking at cost.

### Ch. 25 — read-only status report from a second device (p. 246)
- `cd` into the practice workspace; `claude --remote-control research-brief`. Confirm machine, directory, branch, account before connecting. From the device request a read-only report (branch/clean tree, recent drafts, UNSUPPORTED claims, next check from HANDOFF.md) ending with "if anything needs a write or new permission, stop and say what" — **decline and note** any such request, don't approve from a phone. Output appears locally too; transcript is cloud-stored while connected; local process must keep running. Disconnect deliberately via `/remote-control` status panel (local session keeps running).
- Check: facts match local observation; `git status --porcelain` unchanged; no approval accepted — a settings-file diff only shows **persisted** rules (one-time/session approvals are never written to a file); with OTel on, `tool_decision` events with source `user_temporary` or `user_permanent` reveal any approvals; session closed, verified on the machine.

## Definitions
| Term | Definition |
|---|---|
| Steering vs interruption | Queued guidance read between tool calls vs discarding the current turn (p. 235) |
| Handoff | Schema'd state file letting a clean session continue without the transcript (p. 239) |
| Canary | Synthetic secret used to test whether controls block access (p. 240) |
| Exec form (hooks) | `command` + `args` array, no shell string; on native Windows needs a real executable like `bash` on PATH (p. 243) |

## Common misconceptions / pitfalls
- Trusting the transcript as evidence of what happened.
- Assuming a Read deny blocks scripts (it doesn't without the sandbox).
- Denying only `Bash` on Windows leaves PowerShell in some configurations.
- Inline `#` comments in `.gitignore`.
- Testing a revised skill in the session that edited it.
- Writing a Stop hook that can exit 2 on failure, or that reads stdin into logs.
- Verifying hook removal from one config file only.
- Approving permission requests from a phone during "read-only" remote work.

## Notable quotes (≤ 2, attributed, with page/section)
- "a check that cannot fail is a description, not a test." — Soldani, App. M, p. 233.
- "Plan mode constrains what Claude may do, not what it may claim" — Soldani, App. M (ch. 3 solution), p. 234.

## Conflicts with other sources
- None internal. Windows specifics (PowerShell tool vs Bash deny; exec-form hooks needing `bash` on PATH) should be cross-checked with sources covering book ch. 7 and 17 (S001–S009).

## Usefulness for teaching
Ready-made lab designs with failure-path checks for ST05/ST06/ST07 (canary + deny + sandbox; Stop hook with success/failure/removal tests), ST02/ST03 (handoff, CLAUDE.md index), ST09 (generalising skill rules), ST10/ST08 (MCP threat model), ST18 (workflow cost judgement), ST19 (read-only Remote Control). Paraphrase for lessons; build exam items around the "why" (e.g. why exit 2 on Stop is dangerous; why the script printed the canary).
