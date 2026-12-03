---
id: S017
title: "Claude Code: The Complete User Handbook — Appendices G, I–L (and H, N in brief): Troubleshooting, glossary, verification ledger, version decay, adoption maturity model"
book_title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work (Version 1.1)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, app. G–L and N, pp. 214–232 and 248–249 (PDF pages; printed pp. 196–214, 230–231)"
published: "2026 (Version 1.1, Nov 2026; arXiv:2608.26742v2)"
verified_against: "Claude Code 2.1.322, official docs fetched 12 November 2026"
license: "CC BY 4.0"
accessed: 2026-12-03
reliability: B
subtopics: ["ST20 Managed policy, data governance, cost & observability", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST07 Hooks", "ST10 MCP servers", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST14 Agent teams", "ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks", "ST03 CLAUDE.md hierarchy, imports & .claude/rules", "ST04 Auto memory; advisory vs deterministic control", "ST06 Sandboxing, secrets & environment", "ST09 Skills & progressive disclosure", "ST11 Plugins & marketplaces", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)"]
---
<!-- PDF page numbers (printed = PDF − 18). Appendix H (regulatory crosswalk, pp. 216–218) is mentioned only in one line per the brief. -->

## Overview
**G** (pp. 214–215): symptom → likely cause → safe next check table. **H** (pp. 216–218): maps book controls to 17 external frameworks (NIST AI RMF, ISO/IEC 42001, ISO/IEC 27001:2022 Annex A — whose identifiers are marked UNVERIFIED — EU AI Act Art. 14, SSDF, OWASP LLM01, MITRE ATLAS, etc.); not summarised further. **I** (pp. 219–220): glossary. **J** (pp. 221–228): verification baseline, method, the **misconception ledger M01–M21** with verdicts, correction tables R1–R7 (26 Aug 2026) and N1–N14 (12 Nov 2026), items closed by observation, the "help string is not an enumeration" rule, and open UNVERIFIED items with local checks. **K** (pp. 229–230): re-verification procedure and a local evidence script. **L** (pp. 231–232): five-level adoption maturity model. **N** (pp. 248–249): chapter dependency matrix and index.

## Appendix G — Troubleshooting (pp. 214–215)
| Symptom | Likely cause | Safe next check |
|---|---|---|
| `claude: command not found` | Installer path not on PATH | Restart terminal; `claude doctor` |
| Login repeats / wrong account | Stored credentials, or an **API key taking precedence over a claude.ai login** | `/status`, then `/login`; check `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `apiKeyHelper` |
| Documented command missing | Auth path, provider, plan or org policy | `/status`; does the feature need a claude.ai login? |
| Claude cannot find files | Wrong project folder / cwd | `pwd`; `/add-dir` only after confirming target |
| Repeated permission prompts | Rule too narrow, not persistent, or saved in another scope | `/permissions`; inspect source settings file |
| CLAUDE.md edit had no effect | **Instructions read at session start and cached** | Start a new session |
| Instruction disappeared after `/compact` | Given only in conversation, or in a nested file / path-scoped rule not yet reloaded | Put it in CLAUDE.md — **project-root files survive compaction**; others reload when Claude works with a matching file |
| A rule is not loading | Path-scoped rule hasn't matched a file yet | `/context`; add an **`InstructionsLoaded` hook** |
| Managed policy not applying | Higher-priority managed source selected, or file invalid | `/status` Setting sources line; `claude doctor` |
| MCP server disconnected | Session not reloaded, OAuth expired, transport changed | New session; `/mcp`; `claude mcp get <name>` |
| Project MCP server never connects | Awaiting approval, or workspace untrusted | `claude mcp list` shows Pending approval; run `claude` interactively |
| MCP tool absent | **Tool Search deferred it**, or scope differs | Ask for it explicitly; inspect `/mcp` |
| `/agents` doesn't open an editor | Behaviour changed in 2.1.198 | Edit `.claude/agents/` directly |
| A "reviewer" already knows the argument | **It was a fork** | Check `CLAUDE_CODE_FORK_SUBAGENT`; use an explicit agent definition |
| Subagent ignores its `permissionMode` | Parent in acceptEdits, bypassPermissions or auto | Change the parent's mode |
| Claude spawned teammates unasked | Agent teams enabled; named subagent → teammate | `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=0`; check settings precedence |
| Workflow looks expensive | Too many lanes / duplicated work | `/workflows`, `/usage`; pause; set `workflowSizeGuideline` |
| Loop didn't run on time | Session busy/closed, jitter, expiry, missed interval | Recurring tasks run late by design; only one-shots helped by avoiding :00/:30; use a durable scheduler if timing matters |
| Loop running something unasked | Bare `/loop` started the maintenance prompt | Esc while waiting; check for `loop.md` |
| Session vanished from picker | Its first prompt was `/loop` | `claude --resume <id>`; widening with Ctrl+A doesn't show it |
| Routine "succeeded" but did nothing | Succeeded = no infrastructure error | Open the run, read the transcript |
| Routine stuck, nobody told | Ask rule or auto-mode repeated-block threshold left a prompt waiting | Open the run from its detail page and answer |
| Routine can't reach local software | Runs on Anthropic cloud | Self-hosted env, Desktop scheduled task, or secured local scheduler |
| Chrome won't connect | Extension, native messaging host, or API-key / setup-token session | `/chrome` → Reconnect; restart Chrome; confirm `/login` |
| Artifact created a second page | Session had no URL for the original | Attach with `/artifacts` or pass the URL |
| A secret was printed | A tool read it or a command echoed it | **Stop, rotate, preserve evidence, investigate, clean up, then fix the control** (§14.3) |
| Two sessions changed the same file | Shared checkout collision | Stop writers; inspect git; move to worktrees |
Use `claude doctor`, `/doctor`, `/hooks`, `/context` before applying a forum fix.

## Appendix I — Glossary (pp. 219–220) (paraphrased definitions)
| Term | Definition |
|---|---|
| Agent | A model in a loop with tools, state and a task |
| Agent team | Lead session coordinating peers with shared task list and mailboxes |
| Allow / ask / deny | Permission outcomes, evaluated **deny first**, then ask, then allow |
| Artifact | Live page published from a session to a claude.ai URL |
| Auto memory | Repository-scoped notes Claude maintains for future sessions |
| Auto mode | Permission mode where a classifier reviews actions instead of you |
| Channel | MCP server pushing events into a running session |
| Checkpoint | Saved conversation + file state used by rewind |
| Connector | A claude.ai account integration, distinct from a locally configured MCP server |
| Context engineering | Deliberate selection, organisation, persistence and removal of context |
| Effort | Configured reasoning allocation for a model |
| Fork | Subagent inheriting the parent conversation; fork mode (Claude starts one itself) on by default |
| Goal | Persistent completion condition evaluated after each turn by a separate model |
| Handoff | Compact state prepared for another session/agent |
| Headless mode | Non-interactive execution with `claude -p` |
| Hook | Executable action bound to a lifecycle event |
| Human gate | Point that cannot proceed without explicit human confirmation |
| Managed settings | Org policy applied above every other level |
| MCP | Model Context Protocol — open standard exposing tools/resources to AI clients |
| Output style | Role/tone/format instructions; **prompt composition, not a control** |
| Prompt injection | Untrusted content attempting to redirect a model or its tool use |
| Routine | Saved cloud configuration fired by schedule/API/GitHub; now "cloud scheduled task" |
| Sandbox | **OS-enforced** filesystem and network constraints on tool execution |
| Subagent | Specialised instance delegated a bounded task in its own context window |
| Surface | Interface Claude Code runs through: terminal, IDE, Desktop, web, mobile |
| Teleport | Pulling a cloud session and its branch into the local terminal |
| Tool Search | Deferred loading of tool definitions until needed |
| Transcript | Locally stored conversation and tool activity, plaintext JSONL |
| Ultracode | Setting for automatic dynamic-workflow orchestration at session effort; launch flag also sets xhigh |
| Workflow | Script orchestrating subagents, run by a runtime outside the conversation |
| Worktree | Separate git working tree and branch isolating concurrent change |
| Zero Data Retention | Enterprise configuration under which inference data is not stored |

## Appendix J — Verification and evidence ledger (pp. 221–228)
- **Baseline**: installed CLI **2.1.322 on 12 Nov 2026** (V1.0: 2.1.241 on 23 Aug 2026, re-verified vs 2.1.246 on 26 Aug). Docs under `code.claude.com/docs/en/` enumerated from the published index. "PRACTITIONER NOTE" = judgement, medium confidence. No third-party components installed or endorsed.
- **Method**: each atomic claim adjudicated against the **raw text** of the governing docs page, not a summary — automated summaries were wrong notably about the existence of `/sandbox`, `/workflows` and `--worktree`. Claims settleable only on a running CLI are not asserted from docs; those not exercised are UNVERIFIED with a local check.
- **Verdict classes**: **REJECTED** (false; mechanism does something else), **CORRECTED** (real mechanism stated wrongly — detail, quantifier, release), **QUALIFIED** (true only under an unlikely condition), **REFRAMED** (accurate but understates a governing risk).
- **Misconception ledger (Table 31)**:
  | ID | Claim | Verdict | Ch. |
  |---|---|---|---|
  | M01 | Run `/loop` with no arguments to see scheduled tasks | REJECTED | 23 |
  | M02 | Closing the session stops a loop | QUALIFIED | 23 |
  | M03 | A subagent gives an independent second opinion | QUALIFIED | 16 |
  | M04 | `.env` keeps credentials out of Claude's reach | REJECTED | 14 |
  | M05 | Scheduling jitter is unpredictable | CORRECTED | 23 |
  | M06 | `CLAUDE_CODE_DISABLE_AUTO_MEMORY` is how you turn auto memory off | CORRECTED | 10 |
  | M07 | The 30-day cleanup period governs local Claude Code state | CORRECTED | 10 |
  | M08 | Session history is capped at one month | CORRECTED | 12 |
  | M09 | `bypassPermissions` is a reasonable productivity setting | REFRAMED | 7 |
  | M10 | Every MCP tool definition always consumes context | CORRECTED | 13 |
  | M11 | Copying `.mcp.json` transfers an authenticated server | REJECTED | 13 |
  | M12 | A popular third-party skill is effectively safe | REJECTED | 15 |
  | M13 | `/agents` opens an agent editor | CORRECTED | 16 |
  | M14 | Workflows are beta and cannot be monitored in an IDE | CORRECTED | 22 |
  | M15 | Workflow agents inherit the session's permission mode | CORRECTED | 22 |
  | M16 | Claude in Chrome is a beta feature | CORRECTED | 20 |
  | M17 | `/loop` is equivalent to OS cron | REJECTED | 23 |
  | M18 | Plugins are convenient feature packages | REFRAMED | 18 |
  | M19 | Routines are simply sessions on a schedule | CORRECTED | 24 |
  | M20 | A green status on a routine run means the task succeeded | CORRECTED | 24 |
  | M21 | Remote Control keeps everything local | QUALIFIED | 25 |
  (Table 31 and the Part 0 register are generated from one record.)
- **Reference verification** (24 Aug 2026, 23 checks; re-checked 14–15 Nov): corrections V1–V7 (e.g. ISO/IEC 42001 clause 8 numbering; EU AI Act Art. 14(4) five capabilities; OWASP LLM Top 10 moved to the OWASP GenAI Security Project; SLSA v1.2; IEEE 1012-2016 superseded by 1012-2024). Methodological result: a second confirmed false claim from automated summarisation → raw-source adjudication is a rule.
- **Table 32 — corrections at 26 Aug 2026 (vs 2.1.246)**: R1 workflow subagents "always run in acceptEdits and inherit your tool allowlist" (**later superseded — see Conflicts**); R2 `/stats` is a documented alias of `/usage` (Stats tab); R3 Shift+Tab base cycle is **three modes**, two more slot in only when enabled; R4 Large-workflow warning fires **above** 25 agents, and a chosen size guideline replaces the number; R5 a resumed session has three permission-mode exceptions, conditions on restoring the model, and tasks/mid-session directories not restored; R6 `autoMemoryDirectory` in a project settings file honoured only under the workspace-trust rule for hooks; R7 a parent in auto also defeats a subagent's `permissionMode`.
- **Table 33 — principal corrections at 12 Nov 2026 (vs 2.1.322)**:
  - **N1** `auto` is the built-in starting mode of an interactive session **on every plan**; `claude -p`, the Agent SDK and the HIPAA configuration start in **Manual**.
  - **N2** plan mode **is restored** when resuming in the terminal (V1.0 said never).
  - **N3** On most events **a failing hook lets the action proceed** unless `onFailure` is `"block"` (ignored by Stop-class and background hooks); **on Windows without Git Bash a failing shell-form PreToolUse hook can block with it unset**; "deterministic" is narrower than it sounds.
  - **N4** Example managed policy errors (`strictKnownMarketplaces: true`; lock without allowlist); invalid managed values fail open/closed key by key.
  - **N5** Project-scoped MCP servers **load without an approval prompt in `claude -p`, the Agent SDK and cloud sessions** outside project threads; an allowlist no longer filters an org's own `managed-mcp.json` servers unless they use variable expansion outside `env`.
  - **N6** Fork mode lets Claude start a fork and stops it waiting for a subagent; it **does not turn a named subagent into a fork**; an `Agent(type)` list is ignored in a subagent's own definition.
  - **N7** **`AGENTS.md` is read where no CLAUDE.md exists** (V1.0 said never); project rules do not outrank user rules.
  - **N8** Each secret control reaches a different edge: **sandbox credential controls cover sandboxed shell commands only**, and **masking a credential authorises its use rather than redacting it**.
  - **N9** **A personal skill wins over a project skill of the same name**, and **`allowed-tools` pre-approves without restricting**.
  - **N10** `/output-style` exists, a switch applies from the next message, and keeps the prompt cache (V1.0 said the opposite of all three).
  - **N11** A plugin can carry a **mod** (code running inside Claude Code); by default — without managed settings, a `managed-mcp.json` or a Team/Enterprise login as the credential — **a mod can approve a call that a deny rule refuses**.
  - **N12** ultracode is a setting, not an effort level, and `/effort` accepts `auto`.
  - **N13** `/security-review` is a built-in command, not a bundled skill; managed version bounds stop Claude Code starting rather than failing open; managed `disableAllHooks` stops the org's own hooks too.
  - **N14** Fork mode on by default beyond the interactive terminal from 2.1.302; `claude doctor` is read-only (CLAUDE.md trims belong to `/doctor`).
- **Closed by direct observation (Table 34)**: `/effort` accepts five levels everywhere plus `auto` (command accepts, **flag refuses**); `ultracode` accepted by both, enumerated by neither. **Shift+Tab cycle never reaches `dontAsk`.** `claude --help`: 67 long options/18 subcommands on 2.1.322 vs 62/13 on 2.1.246 (zero delta 2.1.241→2.1.246) — "stable over days and not over months".
- **"A help string is not an enumeration"** (p. 227): `claude --permission-mode` accepts `default` though its refusal error lists six values without it — because **`manual` is a documented alias for `default`** (2.1.200+) and the validator lists the alias. Rule: a help string is evidence that a value is supported, **never evidence that an unlisted value is refused**.
- **Open UNVERIFIED items** (p. 228), each with a local check: exact `/effort` menu per plan; interactive terminal `/effort` selector contents; whether VS Code `/effort` accepts `ultracode`; whether Chrome click/typing/navigation prompts in Plan mode (test on a local fixture); **whether `/clear` clears session-scoped scheduled tasks** (schedule a 1-minute `/loop`, `/clear`, list tasks, wait 2 minutes); what a self-paced `/loop` does when an iteration neither reschedules nor stops (docs vs 2.1.319 notes; `CLAUDE_CODE_LOOP_KEEPALIVE=1`).

## Appendix K — Re-verification and version decay (pp. 229–230)
- Documented behaviour changed at **63 releases** between the course's recording and the verification baseline (2.1.154 … 2.1.319, including 2.1.318); "a reference work in this domain has a half-life measured in weeks".
- **Quarterly procedure** (or before a consequential decision): (1) establish the delta from changelog and weekly digest; (2) re-fetch the docs index and compare (new pages = new capability, removed = deprecation); (3) re-verify version-stamped claims; (4) re-run the local evidence script and reconcile with App. A/B; (5) **re-test security controls** ("a deny rule that blocked last quarter should be tested again, not assumed"); (6) update the ledger (App. J) with source and date.
- **Local evidence script** `collect-claude-evidence.sh` (bash, `set -uo pipefail`): writes `claude-evidence-<UTC timestamp>.txt` with date, `claude --version`, `claude doctor`, `claude --help`, `claude mcp --help`, `claude mcp list`, `claude plugin --help`, settings files present (user, project, local, Linux/macOS managed paths) with naive sed redaction of `*Token`/`*Key` values, rules and memory dirs, skills/agents/workflows dirs. Caveats: **`claude mcp list` health-checks servers by connecting — it starts each approved stdio server as a local process with your permissions**; redaction is "a convenience, not a guarantee" — read before sending. Then capture in-session: `/status`, `/permissions`, `/context`, `/memory`, `/hooks`, `/mcp`, `/usage`, the `/effort` menu, and `/export`.
- Windows note (ours): the script checks only Linux/macOS managed paths; on native Windows it would need `C:\Program Files\ClaudeCode\managed-settings.json` and the registry keys (see S013), and runs under Git Bash.

## Appendix L — Adoption maturity model (pp. 231–232)
Organising principle: **"adopt the capability at the pace at which you can evidence its output"**; a level is reached when evidence exists. Author's model, not a standard.
| Level | Name | Enforced controls | Evidence | Accountable |
|---|---|---|---|---|
| 0 | Unmanaged | None; defaults | None — org can't state modes, connectors, plugins in use | Nobody |
| 1 | Visible | Inventory only | List of users, surfaces, plans; sampled `/status`; telemetry on with content logging off | Engineering manager |
| 2 | Bounded | Managed settings deployed and verified: credential-path deny rules, `disableBypassPermissionsMode`, `allowManagedPermissionRulesOnly`, MCP allowlist, marketplace policy; sandboxing where supported | `/status` shows intended managed source; `claude doctor` no dropped entries; a tested deny demonstrably blocks | Security engineering |
| 3 | Evidenced | L2 + telemetry to a collector with retention; audit review of `tool_decision`, `permission_mode_changed`, `plugin_installed`, `mcp_server_connection`; release gate for anything published/merged/sent | Trace from one prompt ID to every action; completed release checklist per deliverable; named independent reviewer | Head of engineering + security assurance |
| 4 | Governed | L3 + residency/retention per cohort with `forceLoginOrgUUID`; autonomous execution (routines, unattended goals, teams) only under named approval; supply-chain review with pinned versions and re-review trigger; accessibility position | Maintained control-to-framework map (App. H); quarterly re-verification record (App. K); incident procedure exercised ≥ once; register of approved autonomous workloads with owners | Executive risk owner, reported to the board |
- **Transition failures**: 0→1 believing a procurement record is an inventory (ask for `/status`); 1→2 **writing standards into CLAUDE.md** (documents an intention; a managed settings file deploys a control) and a policy silently ignored due to a higher-priority source; 2→3 telemetry nobody reads ("an expense, not a control") and an "independent" reviewer that is a fork; 3→4 permitting autonomy because it's available rather than because a named person accepted residual risk. A disciplined two-person group at L2 can be in better shape than an enterprise at L3 that never tested a deny rule.

## Appendix N — Cross-reference (pp. 248–249)
Chapter dependency matrix (e.g. ch. 34 depends on nearly every chapter 1–33 except 2, 26, 28; ch. 7 permissions refers to 8, 12, 14, 17, 18, 22, 31) and a subject index — useful for sequencing lessons, no new facts.

## Common misconceptions / pitfalls
- Everything in the M01–M21 ledger above (ready-made true/false items with verdicts).
- "Absence from `--help` means unsupported" — App. J rule.
- "Writing policy in CLAUDE.md enforces it" — advisory; managed settings enforce (L 1→2).
- "Hooks are deterministic gates" — failing hooks mostly let actions proceed (N3).
- "`allowed-tools` in a skill restricts tools" — it pre-approves without restricting (N9).
- "Masking a credential redacts it" — it authorises use (N8).
- "Deny rules are absolute" — a plugin mod can approve a denied call by default (N11).

## Notable quotes (≤ 2, attributed, with page/section)
- "A help string is evidence that a value is supported; it is never evidence that an unlisted value is refused." — Soldani, App. J, p. 227.
- "An unread audit trail is an expense, not a control." — Soldani, App. L, p. 232.

## Conflicts with other sources
- **Internal**: Table 32 R1 (26 Aug) says workflow subagents "always run in acceptEdits"; ch. 22 (Nov, S010 p. 130) says V1.0's "always acceptEdits" is no longer stated — they take their mode by subagent rules. R1 is a historical correction superseded by the Nov adjudication; teach the ch. 22 version.
- App. A says the `/agents` editor "ended at 2.1.197"; App. G says behaviour "changed in 2.1.198" — consistent (last version with editor vs first without).
- Cross-source: N7 (AGENTS.md read when no CLAUDE.md), N9 (personal skill beats project skill), N3 (Windows hook blocking), N1 (auto as default start mode) should be checked against S001–S009/S020+ coverage of ch. 7/9/15/17.

## Usefulness for teaching
App. J's M01–M21 and N1–N14 are the richest single seed for misconception-based exam items across many subtopics; App. G gives diagnostic scenario questions; App. L and K suit ST20 governance and an "evidence over assertion" capstone theme; App. I gives standard definitions.
