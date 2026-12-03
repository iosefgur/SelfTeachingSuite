---
id: S014
title: "Claude Code: The Complete User Handbook — Part IX: Capstone, Build a verified research-brief agent (ch. 34) and Closing perspective"
book_title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work (Version 1.1)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, ch. 34 + Closing perspective, pp. 197–202 (PDF pages; printed pp. 179–184); cross-references to the running project (pp. 23–24), §16.3 reviewer (p. 100) and §19.2 output style (p. 117)"
published: "2026 (Version 1.1, Nov 2026; arXiv:2608.26742v2)"
verified_against: "Claude Code 2.1.322, official docs fetched 12 November 2026"
license: "CC BY 4.0"
accessed: 2026-12-03
reliability: B
subtopics: ["ST21 Capstone: verified research-brief agent", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST06 Sandboxing, secrets & environment", "ST03 CLAUDE.md hierarchy, imports & .claude/rules", "ST04 Auto memory; advisory vs deterministic control", "ST09 Skills & progressive disclosure", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST14 Agent teams", "ST07 Hooks", "ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)"]
---
<!-- PDF page numbers (printed = PDF − 18). Paraphrased; do not copy the book's procedure verbatim into lessons — cite [S014] and restate. The book calls the overall method "Evidence-Gated Delivery". -->

## Overview
The capstone assembles every essential mechanism into one deliverable without production access: given an approved question and source set, a workspace produces a **draft decision brief, an independent evidence review, a rendered deliverable and a verification report** — and it cannot publish on its own because deny rules make that "a boundary rather than a wish" (p. 199). Success is measured by the existence of evidence, not by Claude saying it is done. Eight stages: control → knowledge → register → procedure → independent review → one bounded automation → render & verify → human release gate, plus a final `/goal`. The book's key-points label: **Evidence-Gated Delivery** (p. 201).

## The running project (context, pp. 23–24)
A **Research Brief Workspace** — deliberately not a software project, to show agentic work as a general discipline. Layout:
```
research-brief-workspace/
  CLAUDE.md, README.md
  sources/       # immutable source material
  notes/         # working extraction
  drafts/        # unapproved manuscripts
  deliverables/  # human-approved outputs only
  references/    # policies the agent retrieves on demand
  templates/     # reusable structures
  .claude/ settings.json, rules/, skills/, agents/
```
By ch. 34 it researches a bounded question, keeps an evidence ledger, drafts, reviews with an agent that did not write it, renders, and stops at a human release gate "held by a deny rule on deliverables/ and by the procedure, not by either alone" (p. 24).

## The eight stages (pp. 199–201)

### Stage 1 — Establish control (p. 199)
1. `claude --version` and `claude doctor`; record version and diagnostics.
2. `/status` to confirm version, model, account; `pwd` and `git status` for directory and branch.
3. Review `.gitignore` and permission rules; `/permissions` shows rules **by scope** — note where each comes from.
4. Enable sandboxing with `/sandbox` where supported, including credential deny entries. **Deny `Edit(/deliverables/**)` and `Artifact` in `.claude/settings.json`** so promotion and publishing stay human.
   - Path anchoring: **a leading `/` anchors at the project root; a `./` path is relative to the current directory and stops protecting the folder once Claude changes directory.**
   - A path rule binds Claude's file tools and shell file commands it recognises — **not a script that writes files itself**. The sandbox carries the deny into its write limits, but closes that route only where supported, with **Strict sandbox mode** (`allowUnsandboxedCommands: false`, with `failIfUnavailable`) and no `excludedCommands` entry covering the renderer; otherwise a matching allow rule also approves an **unsandboxed retry, which runs with no prompt**.
5. Commit a clean baseline.
- **Evidence**: version string, `git status` output, permission summary, sandbox status, baseline commit hash.

### Stage 2 — Create project knowledge (p. 199)
1. Finalise `CLAUDE.md` **under 200 lines**.
2. Add `references/source-policy.md` with a **retrieval rule** rather than inlining it.
3. Add a **path-scoped rule** for `sources/**` forbidding modification.
4. Add `templates/claim-ledger.md` and `templates/brief.md`.
5. Inspect auto memory with `/memory`; remove inaccurate or over-generalised entries.
- **Evidence**: `/context all` lists under *Memory files* exactly the instruction files expected at launch and no others; instruction files don't contradict each other.

### Stage 3 — Choose the register (pp. 199–200)
- Create the **"Evidence analyst" output style** (§19.2, p. 117: frontmatter `name`, `description`, `keep-coding-instructions: false`; instructions to lead with the answer, distinguish observed fact / source claim / inference every time, never assert a figure/date/attribution without its origin, list unverifiable items as numbered open items). **Restart Claude Code** so the new file is read (style files are read at startup), then select with `/output-style` (2.1.269+) or `/config`.
- Caveat from §19.2: a style improves presentation, not truth; it applies to the main conversation and forks, **not to other subagents** (they have their own system prompt).
- **Evidence**: a new session's first response distinguishes source claim from inference without being asked.

### Stage 4 — Make the reusable procedure (p. 200)
1. Complete one brief manually, with Claude.
2. Create the **research-brief skill** from the observed procedure (§15.1).
3. Review every file and tool grant; set **`allowed-tools` to the minimum**.
4. Test on a **genuinely different source set**.
- **Evidence**: the second run follows the same output contract without importing topic-specific assumptions from the first.

### Stage 5 — Add an independent reviewer (p. 200)
1. Create the read-only **evidence-reviewer** subagent (§16.3, p. 100: `.claude/agents/evidence-reviewer.md`, `tools: Read, Grep, Glob`, `permissionMode: plan`, `model: inherit`, `maxTurns: 25`; classifies each claim supports / partially supports / contradicts / missing, checks date/scope/attribution, reports file and passage, edits nothing, returns a severity-ordered review and pass/fail). §16.3's point: the **tools allowlist** is the strong read-only control; `permissionMode` is the weaker layer; omit `Agent` from tools so it can't delegate to a stronger subagent.
2. Confirm it is **not a fork and not a teammate**: fork mode is on by default (§16.1) — **@-mention the agent** so it, not a fork, runs, and check from its opening output that it knows nothing of the drafting conversation. Confirm `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` is unset or `0` (else a named subagent launches as a teammate).
3. Confirm the **parent is not in `acceptEdits`, `bypassPermissions` or `auto`** — each overrides the reviewer's `permissionMode`; a parent in plan keeps it in plan. Since **auto is where an interactive session starts unless changed**, this check is not a formality.
4. Pass only the draft, the ledger and the source files.
5. Require a severity-ordered report and pass/fail verdict.
6. Correct the draft and re-run the reviewer.
- **Evidence**: no unresolved high-severity unsupported claim; the reviewer's disagreements remain visible in the record, not silently reconciled.

### Stage 6 — Add exactly one piece of bounded automation (p. 200)
Choose **one**: (a) a **Stop hook** appending a timestamped, non-sensitive completion record (ch. 17); (b) a **`/loop`** running a read-only local check during an attended session (ch. 23); (c) a **dynamic workflow** with three genuinely independent research lanes (ch. 22). Do **not** add plugin + live MCP + cloud routine + browser "to use every feature" — "Capability must answer a need"; every mechanism added must be reviewed, monitored and removable.
- **Evidence**: a written threat model, a test result **including the failure path**, a removal procedure, and the measured `/usage` impact.

### Stage 7 — Render and verify (pp. 200–201)
Generate the final draft in an editable source format, render it, then run seven check families:
- **structural** — required sections, heading order, complete tables;
- **source** — every material claim maps to a ledger row and a named source;
- **link** — each URL resolves or is explicitly marked inaccessible;
- **content** — contradictions, dates, scope, attribution;
- **file** — opens, expected page count, no clipping/overflow;
- **security** — no secret in files, diff, logs, artifacts or quoted transcript excerpts;
- **git** — reviewed diff with only intended files, clean commit.
Run checks **as commands whose output lands in the transcript**, so a goal evaluator can see them (it cannot read files or run commands) and so they can be archived.

### Stage 8 — Human release gate (p. 201)
Promotion `drafts/` → `deliverables/` only after a human confirms eight items: decision question answered; material claims supported or visibly qualified; independent review passed and was genuinely independent; commands and links actually executed and output inspected; external side effects enumerated; no credential/private data in any output, artifact or transcript excerpt; rendered document opened and read; publication/sending/sharing separately approved.

### A final goal (p. 201)
A `/goal` producing `drafts/final-brief.md` and `drafts/final-brief.pdf`, met only when: reviewer reports no unresolved high-severity finding; structure, link and security checks each **exit 0 with output shown in the conversation**; a render inspection report exists at `notes/render-check.md`; `git diff` contains only intended files; completion message lists exact commands and changed files. Exclusions: no publish, push, external accounts, software install, or promotion to `deliverables/`. Stop and ask if blocked, on any missing permission/source/credential, or **after 25 turns**. Point: every clause is something Claude must surface in the conversation; "A condition the evaluator cannot see is a condition it will accept on assertion."

## Closing perspective (p. 202) — three propositions
1. **Capability is not the constraint; verification is.** (16 concurrent agents by default, 1,000 per run, webhook routines, channels, auto-spawning teams) — the scarce resource is what a person can meaningfully check.
2. **Trust boundaries have moved inward**: the attack surface is the content the agent reads — web pages, tool results, PR comments, peer-session messages, fire payloads from leaked tokens; Anthropic's controls (untrusted-input wrappers, separate model call for most web fetches, classifier review of inter-agent messages, teammates can't consent for you) reflect this; treat zero trust as the operating model.
3. **Governance is a build-time concern**: settings have precedence orders, failure modes and gaps (ZDR org without `forceLoginOrgUUID`; managed file silently skipped; auto memory outside the retention sweep).
- Close: start small; preserve what works in reviewed files; add autonomy only where completion and failure can both be defined; make external actions deliberate; "verify the artefact, not the confidence of the final message".

## Definitions
| Term | Definition |
|---|---|
| Evidence-Gated Delivery | The book's 8-stage method: control, knowledge, register, procedure, independent review, bounded automation, verification, release (p. 201) |
| Claim ledger | Template table mapping each material claim to a source; every claim needs a row (pp. 199, 201) |
| Release gate | Human checklist before promoting drafts to deliverables, backed by a deny rule (p. 201) |
| Strict sandbox mode | `allowUnsandboxedCommands: false` (+ `failIfUnavailable`) so a denied write can't succeed via unsandboxed retry (p. 199) |

## Worked examples
- The whole chapter is a worked project; it maps naturally onto a course capstone with per-stage evidence artefacts. Suggested Windows adaptations (ours, not the book's): run checks in Git Bash or PowerShell so outputs land in the transcript; verify sandbox availability on native Windows before relying on Strict mode (book says "where supported").

## Common misconceptions / pitfalls
- `./deliverables/**` protects the folder — not after Claude `cd`s; use `/deliverables/**`.
- A deny rule stops a script from writing files — it binds Claude's tools and recognised shell file commands only; need Strict sandbox.
- "Claude delegated to my reviewer" — may have been a fork (inherits the drafting context) or a teammate; @-mention and check.
- Reviewer `permissionMode: plan` guarantees read-only — overridden by parent auto/acceptEdits/bypass; rely on the tools allowlist.
- Adding many features shows mastery — the capstone requires **exactly one** automation with threat model and removal path.
- The goal is met because Claude says so — evaluator sees only transcript; checks must print output.

## Notable quotes (≤ 2, attributed, with page/section)
- "The capstone is complete when the evidence exists — not when Claude says it is complete." — Soldani, §34.10, p. 201.
- "Capability must answer a need." — Soldani, §34.7, p. 200.

## Conflicts with other sources
- None internal. Note: Stage 5 says fork mode is on by default (§16.1, outside this researcher's range) — verify against S001–S009 coverage of subagents.

## Usefulness for teaching
The backbone for ST21 and an integrative review of ST02–ST18. Each stage yields a checkable evidence artefact (version string, permission summary, `/context all` output, reviewer report, threat model, check outputs, release checklist) — ideal for performance-based assessment. Pair with Appendix E release checklist (S016) and the ch. 22 workflow pattern (S010).
