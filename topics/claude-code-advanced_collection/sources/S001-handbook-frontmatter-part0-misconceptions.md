---
id: S001
title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work — Front matter and Part 0 (Superseded guidance and common misconceptions)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, front matter + Part 0, printed pp. i–xviii and 1–6 (PDF pp. 1–24)"
published: "Version 1.1, Nov. 2026 (Sydney, Australia; arXiv:2608.26742v2, 15 Nov 2026). Verified 12 November 2026 against Claude Code 2.1.322. Licence CC BY 4.0."
accessed: 2026-12-03
reliability: B
subtopics: ["ST01 Agentic loop & tools", "ST04 Auto memory; advisory vs deterministic control", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST06 Sandboxing, secrets & environment", "ST08 Prompt-injection threat model", "ST09 Skills & progressive disclosure", "ST10 MCP servers", "ST11 Plugins & marketplaces", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks", "ST19 Cloud sessions, remote control, teleport, channels", "ST20 Managed policy, data governance, cost & observability", "ST21 Capstone: verified research-brief agent"]
---
**Page convention for all S001–S006 files:** "p. N" is the page number printed in the book;
PDF page = printed page + 18 for the main text (e.g. printed p. 2 = PDF p. 20). Front matter uses
roman numerals (PDF p. 8 = p. viii). The book itself is not affiliated with Anthropic; every product
claim in it is cited to Anthropic documentation fetched on 12 Nov 2026.

## Overview
The front matter sets out what the book is (a "verified practitioner's reference", 34 chapters,
14 appendices), its verification method, its limitations, and its four core propositions. Part 0
(pp. 1–4) is a register of **21 widely repeated claims about Claude Code (M01–M21)** that are wrong,
incomplete or inverted at the verification date, each with the verified position and the chapter
that treats it. This file is the richest single input for true/false and "spot the outdated advice"
questions. Audience: experienced engineers who are accountable for outcomes.

## Key concepts
- **Verification baseline** (p. viii, xv): Claude Code **2.1.322, 12 November 2026**. Version 1.0 was
  verified against 2.1.241 on 23 Aug 2026 (ten pages re-checked against 2.1.246 on 26 Aug 2026).
  Anthropic's documentation index was enumerated at 203 pages (41 added, 29 removed since v1.0); 92 of
  them are cited. 233 automated build checks gate the release. Re-verify quarterly or before a
  consequential decision (Appendix K). Interfaces, limits and plan entitlements change "on a weekly
  cadence" (p. viii); 63 release-specific notes across ~160 releases appear in the cited pages (p. xii).
- **Four propositions** (pp. viii–ix): (1) capability without a defined, observable completion condition
  is not productivity; (2) instruction, permission enforcement, sandboxing and OS isolation are **four
  distinct layers**, the first advisory and the other three enforced, and conflating them is the most
  common cause of loss of control; (3) third-party skills, plugins, marketplaces, channels and MCP servers
  are **software supply-chain dependencies**; (4) the correct unit of trust is **observed evidence, not
  an agent's closing statement**.
- **Contributions** (p. ix–x): the four-element brief (Outcome, Context, Boundaries, Evidence); the agentic
  control stack (Figure 1); **Evidence-Gated Delivery** (Chapter 34, eight stages with named gates); a
  verification methodology (raw-source adjudication, machine-checked citations, explicit UNVERIFIED class,
  re-verification procedure); a threat model mapped to OWASP LLM Top 10 and MITRE ATLAS (App. F); a
  crosswalk to 17 frameworks (NIST AI RMF, SP 800-207/218, CSF 2.0, ISO/IEC 42001/27001/23894/25010,
  IEEE 1012-2024 and 7000-2021, EU AI Act, ASD Essential Eight; App. H); a five-level adoption maturity
  model (App. L); and the Part 0 corrections.
- **Executive summary — where risk concentrates** (p. x): not in model competence but in four structural
  places: **delegation** (a casually created subagent inherits the conversation it was meant to audit),
  **untrusted input** (web page, tool result, PR comment, peer message = indirect prompt injection),
  **autonomy** (a scheduled routine runs with every connected credential and, where auto mode is
  available, a classifier rather than a person approves actions), and **supply chain** (a plugin may put
  executables on the shell PATH, start background processes and replace the main session's system prompt
  on enable). Claude Code can delegate "to as many as a thousand copies of itself in a single run" (p. x).
- **Enforced vs requested** (p. x): an instruction in a project file is a preference; a permission rule is
  a control; a sandbox is an OS boundary; **managed policy is the only one a user cannot unset**.
  "Organisations that write their standards into CLAUDE.md have documented an intention. Organisations
  that write them into managed settings have deployed a control" (p. x).
- **What can be evidenced** (p. x): permission decisions, mode changes, connector connections, plugin
  loads, auth events and model refusals are exportable via **OpenTelemetry**; every event raised while
  processing a prompt carries its identifier, which reconstructs one instruction's full activity (Ch. 33).
- **Six adoption decisions, in order** (p. x): default permission mode per cohort and who may change it;
  whether sandboxing is enforced or optional; which connectors/plugins/marketplaces are permitted;
  whether autonomous execution (routines, goals, unattended loops) is allowed at all and under whose
  approval; what leaves the boundary and under which retention terms; who is accountable when an agent
  acts. One-line version: "Adopt the capability at the pace at which you can evidence its output, and not
  faster" (p. x).
- **Scope** (p. xi): CLI, VS Code and JetBrains extensions, desktop, web and mobile, Remote Control;
  extension mechanisms (MCP, skills, subagents, hooks, plugins, output styles); autonomy (goals, workflows,
  three schedulers, agent teams); governance (managed policy, retention, telemetry, accessibility).
  **Not covered:** the Agent SDK as a development platform (only where it changes an interactive session's
  behaviour) and cloud-provider deployment topologies.
- **Method lessons usable in teaching** (pp. xi–xiii): every claim was adjudicated against the raw doc
  page, never a summary — an automated summariser reported three real capabilities as non-existent
  (false negatives). Help/usage strings are treated as evidence of what *is* supported, never of what is
  refused. Claims checkable only on a running install are labelled UNVERIFIED (six remain open at v1.1,
  three of them about what `/effort` offers on some surface/plan).
- **Evidence labels** (p. xiv): VERIFIED (confirmed in official docs as of 12 Nov 2026), PRACTITIONER NOTE
  (author/community technique, not a product guarantee), UNVERIFIED, CAUTION (material security, privacy,
  financial, regulatory or data-loss consequence), CHECKPOINT (evidence the reader should observe).
  A leading `/` marks an in-session command; a leading `claude` marks a shell invocation (indexed
  separately in Appendices A and B). Release stamps appear inline as "(requires 2.1.219 or later)".
- **Six errors of Version 1.0 corrected in v1.1** (pp. xv–xvi) — good "find the bug" material:
  1. A `.gitignore` with comments on the same line as patterns ignored nothing: Git treats `#` as a
     comment **only at the start of a line**, so `.env  # secrets` is one pattern matching no file. Check
     with `git check-ignore -v .env` (no output = not ignored); check history with `git log --all -- .env`;
     if it was committed, treat it as exposed — rewriting history does not recall a pushed copy.
  2. The Git sequence ran `git diff --staged` *before* `git add .`, so the inspection showed an empty diff.
     Stage first, then inspect.
  3. The example enterprise policy set `"strictKnownMarketplaces": true` (not a value the key accepts)
     and `allowManagedMcpServersOnly` with no `allowedMcpServers` beside it.
  4. The control stack disagreed with itself (two vs three enforced layers). Correct: **layer 1 advisory,
     layers 2–4 enforced**.
  5. v1.0 attributed CLAUDE.md trims to `claude doctor`; in fact `claude doctor` prints read-only
     diagnostics and applies nothing; trims come from the in-session `/doctor`.
  6. IEEE Std 1012-2016 was cited although 1012-2024 superseded it.
- **Reading paths** (p. 5): essential path Ch. 1–12 (complete before adding autonomous or third-party
  components — "Nothing in Chapters 13 onward is safe without it"); extension path Ch. 13–19 (each also a
  supply-chain chapter with a threat model); autonomy path Ch. 20–30 (organising question: "how will I
  know what it did"); governance path Ch. 31–33 + App. D, F, K; Ch. 34 capstone + App. E release
  checklist. Use a disposable practice folder; never learn permissions, hooks, browser actions or
  scheduling in a production repo; never open a home directory as a project.
- **Running project: Research Brief Workspace** (pp. 5–6), deliberately non-software: `CLAUDE.md`,
  `README.md`, `sources/` (immutable source material), `notes/` (working extraction), `drafts/`
  (unapproved manuscripts), `deliverables/` (human-approved outputs only), `references/` (policies
  retrieved on demand), `templates/`, `.claude/{settings.json, rules/, skills/, agents/}`. By Ch. 34 it
  researches a bounded question, keeps an evidence ledger, drafts, reviews with an agent that did not
  write the draft, renders, and stops at a **human release gate held by a deny rule on `deliverables/`
  and by the procedure, not by either alone** (p. 6).
- **Non-negotiable human gates** (CAUTION, p. 4): explicit human confirmation before publication,
  payment, credential or account change, production deployment, destructive deletion, merge, or direct
  push to a protected branch. "An agent reporting 'done' is a claim, not evidence."

## Part 0 register — the 21 misconceptions (pp. 2–4)
Bold in the book = the four with operational (not cosmetic) consequences; the extracted text does not
preserve the bold, so which four are bold is not recorded here.

| ID | Claim as commonly made (FALSE / incomplete) | Verified position at 12 Nov 2026 | Ch. |
|---|---|---|---|
| M01 | Run `/loop` with no arguments to see scheduled tasks | A bare `/loop` runs the default loop prompt (autonomous maintenance unless replaced). To list tasks, ask Claude in natural language or use **CronList** | 23 |
| M02 | Closing the session stops a loop | **Exiting** stops tasks firing; **backgrounding does not** (tasks move into a background session with no terminal). Resuming restores unexpired recurring tasks and not-yet-due one-shots, **not a self-paced loop**. Whether a fresh conversation clears them is UNVERIFIED | 23 |
| M03 | A subagent gives an independent second opinion | Only if you make it one. **Fork mode is on by default** and a fork inherits the entire parent conversation; a parent in `acceptEdits`, `bypassPermissions` or `auto` also overrides the subagent's own mode | 16 |
| M04 | `.env` keeps credentials out of Claude's reach | False as a guarantee. Controls that hold: permission deny rules, sandbox credential controls, network restriction, output discipline, least-privilege credentials | 14 |
| M05 | Scheduling jitter is unpredictable | Specified: a recurring task runs late by **up to half its interval, at most 30 minutes**, the same amount each time when evenly spaced. A 5-minute task (`/loop 5m`) is not delayed; only a one-shot avoids its shift, by being scheduled off `:00` and `:30` | 23 |
| M06 | `CLAUDE_CODE_DISABLE_AUTO_MEMORY` is how you turn auto memory off | The **`autoMemoryEnabled` setting is the primary control**, settable per project; the env var is the fallback | 10 |
| M07 | The 30-day cleanup governs all local state | Transcripts are swept, but **auto-memory files are excluded** and persist until edited/deleted | 10 |
| M08 | Session history is capped at one month | 30 days is a configurable default (`cleanupPeriodDays`); Claude Desktop and Cowork transcripts are kept at any age unless an age limit is set or, among other cases, managed `cleanupPeriodDays` or the HIPAA configuration applies | 12 |
| M09 | `bypassPermissions` is a reasonable productivity setting | Isolated containers/VMs only. It **propagates to workflow agents and agent-team teammates, who cannot decline it** | 7 |
| M10 | Every MCP tool definition always consumes context | **Tool Search defers** many definitions until needed. Measure with `/context` | 13 |
| M11 | Copying `.mcp.json` transfers an authenticated server | Shared project config must be credential-free. Interactively a project-scoped server needs per-user approval and workspace trust; **`claude -p`, the Agent SDK and cloud sessions outside a project's threads load it without asking**, as does a session started in `bypassPermissions` with `skipDangerousModePermissionPrompt` in user or managed settings | 13 |
| M12 | A popular third-party skill is effectively safe | Skills execute inline shell, grant tools for the invoking turn and can register hooks that persist for the session. Stars are not a security review | 15 |
| M13 | `/agents` opens an agent editor | Changed at **2.1.198**: it now directs you to ask Claude to manage agents, or to edit the agent files directly | 16 |
| M14 | Workflows are beta and cannot be monitored in an IDE | Dynamic workflows run in CLI, desktop app, IDE extensions, `claude -p` and the Agent SDK; **`/workflows`** is the progress view | 22 |
| M15 | Workflow agents inherit the session's permission mode | They use your permission rules and take their mode **by the rules for any subagent**: under `bypassPermissions`/`acceptEdits`/`auto` they run in that mode; under `plan` they stay in plan (a `dontAsk` agent there is denied what plan would ask); under Manual or `dontAsk` the agent type's own `permissionMode` applies, unless it asks for `bypassPermissions` (or `auto` where unavailable); unset → inherits. (v1.0 wrongly said always `acceptEdits`) | 22 |
| M16 | Claude in Chrome is a beta feature | **Generally available.** Unavailable under **WSL** and to sessions authenticated with an **API key or long-lived token**; its access to authenticated browser state raises the stakes | 20 |
| M17 | `/loop` is equivalent to OS cron | Session-scoped, idle-dependent, jittered, **capped at 50 tasks per session, expiring after seven days, no catch-up for missed fires** | 23 |
| M18 | Plugins are convenient feature packages | A plugin may ship executables on the Bash tool's PATH, background monitors, hooks, MCP and LSP servers, code that runs inside Claude Code (mods), and a settings key that makes one of its agents the main thread | 18 |
| M19 | Routines are simply sessions on a schedule | Now called **cloud scheduled tasks**; a research preview that also triggers on **API calls and GitHub events**, **includes all connected connectors by default**, acts under your identity, and in a new cloud session starts in **auto mode** where available (a classifier approves actions) | 24 |
| M20 | A green status on a routine run means success | "Succeeded" means the session ended without Claude Code reporting a failure. Blocked requests, missing connector tools and task failures appear **only in the transcript** | 24 |
| M21 | Remote Control keeps everything local | Execution is local, but while connected **the transcript is stored on Anthropic servers** to sync across devices — hence unavailable under Zero Data Retention or HIPAA configuration | 25 |

Several of these trace to "a widely viewed introductory video course published on 10 July 2026" [44],
recorded against an earlier release (p. 4).

## Definitions
| Term | Definition |
|---|---|
| Agentic control stack | Four layers: 1 Instruction (advisory), 2 Permission, 3 Sandbox, 4 Isolation (enforced); managed policy drawn above (pp. ix, 9–10) |
| Evidence-Gated Delivery | The book's eight-stage method for releasing agentic deliverables on evidence, with named gates (Ch. 34) |
| UNVERIFIED | Book label for a plausible claim not confirmable from primary documentation at the verification date (p. xiv) |
| Four-element brief | Outcome, Context, Boundaries, Evidence (Ch. 1) |
| Verification baseline | The single release (2.1.322) and date (12 Nov 2026) the book's claims were checked against |

## Worked examples
- Spotting a broken `.gitignore`: comment on same line as pattern → pattern never matches; verify with
  `git check-ignore -v .env` (p. xv).
- Spotting an inspection-order bug: `git diff --staged` before `git add` shows nothing (p. xv).

## Common misconceptions / pitfalls
All of M01–M21 above, plus: "CLAUDE.md constrains the agent" (it only shapes intent; p. ix);
"an agent's 'done' is evidence" (p. 4); "the free claude.ai plan includes Claude Code" (no — see S002).

## Notable quotes (≤ 2, attributed, with page/section)
- "Adopt the capability at the pace at which you can evidence its output, and not faster." (Soldani, p. x)
- "An agent reporting 'done' is a claim, not evidence." (Soldani, p. 4)

## Conflicts with other sources
- The book's baseline is **2.1.322**; the student runs **2.1.318**, i.e. slightly *older* than the
  baseline. Behaviour stamped "requires 2.1.3xx" with xx ≤ 318 applies; anything that changed between
  2.1.319 and 2.1.322 may not. Lessons should say "as of the book's baseline".
- The orchestrator's brief placed Part 0 at "p. 17"; in the PDF, p. 17 (= printed xvii) is the list of
  figures and tables; Part 0 is PDF pp. 19–22 (printed pp. 1–4).
- Web sources (official docs, S010+) may have moved on since 12 Nov 2026; Part 0 itself warns that
  guidance "three months old" can be inverted.

## Usefulness for teaching
Excellent for a Day-1 orientation lesson (control stack, propositions, reading path) and for a large bank
of true/false items (M01–M21 each map to one false claim + its correction). Also a good meta-lesson on
verifying fast-decaying technical claims. Difficulty: intermediate. Details of Ch. 20–34 topics named here
(loops, routines, Remote Control, workflows) are developed in Parts V–IX, outside this researcher's share.
