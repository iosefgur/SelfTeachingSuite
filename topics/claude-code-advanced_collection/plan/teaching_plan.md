# Advanced Claude Code: 21-day plan (advanced, 75 min/day)

Audience: experienced software engineers who already use Claude Code daily and want to run it
safely and deliberately at scale: context hygiene, instruction files, enforced controls, extensions,
delegation, headless/CI use, autonomy and governance. The course has seven modules and a capstone,
and is checked against the student's install: **Claude Code 2.1.318 on native Windows 11** (Git Bash +
PowerShell). The handbook (S001–S018) is verified against 2.1.322 (12 Nov 2026) and the official docs
(S021–S037) were read on 2026-12-03. The course tests concepts, decision rules, precedence and "what
happens if" behaviour. It does not test volatile numbers or flag spellings (see *Weak areas*).

Modules: M1 agentic loop & context hygiene (L01–L02) · M2 CLAUDE.md hierarchy & memory (L03–L04) ·
M3 security, permissions & hooks (L05–L06) · M4 skills, MCP & plugins (L07–L08) · M5 subagents,
worktrees, parallel sessions & agent teams (L09–L10) · M6 headless, CI/CD & Agent SDK (L11–L12) ·
M7 autonomy, scheduling & governance (L13–L14) · Capstone: verified research-brief agent (L15–L16).
Each module's second lesson carries its **lab**, done in a real terminal on this repository
(SelfTeachingSuite) **inside a disposable git worktree** (`git worktree add ..\sts-lab-<n>`, never the
main checkout, removed afterwards). Labs are graded as evidence questions.

## Learning goals
By day 21 the student can:
1. Describe the agentic loop and the harness, and predict which tool category a step uses (ST01). Read `/context`, choose between `/compact`, `/clear`, `/rewind`, `/branch`, `--resume` and `--fork-session`, and say what each keeps or loses, including what survives compaction (ST02).
2. Build an instruction hierarchy: CLAUDE.md levels and concatenation, `@` imports, path-scoped `.claude/rules/` and AGENTS.md interplay. Prove what loaded with `/context all` (ST03).
3. Separate advisory context (CLAUDE.md, auto memory, skills) from deterministic controls (permission rules, hooks, managed settings, sandbox), and place each requirement at the right layer of the control stack. Manage auto memory, including its storage, its scope and its exclusion from the cleanup sweep (ST04).
4. Write and debug permission rules. Predict evaluation (deny → ask → allow, first match wins), settings precedence, starting-mode precedence and mode behaviour, including the cases a rule cannot cover (ST05).
5. Protect secrets on a machine with no sandbox (native Windows): use deny rules, least privilege, `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB`, output discipline and the incident order. Explain what the sandbox (WSL 2/macOS/Linux) adds and what it leaves outside (ST06).
6. Write, test and threat-model hooks: events, matchers, exit codes 0/2/other, JSON decisions, `onFailure`, the Stop-loop guard, exec form on Windows. Explain why a hook "allow" never beats a deny rule (ST07).
7. Map every channel of untrusted input (web, tool and MCP output, PR comments, fire payloads, channel and peer messages, a repo's own `.mcp.json` and hooks under `-p`) to the controls that do and do not hold (ST08).
8. Author, test (trigger and near-miss) and review skills. Use invocation control, `allowed-tools` (pre-approval), `context: fork` and dynamic context injection correctly (ST09).
9. Configure MCP servers by scope and transport. Explain approval versus workspace trust, tool search, output limits and managed MCP allow/deny semantics (ST10). Package and vet plugins and marketplaces as supply-chain dependencies, including mods (ST11).
10. Delegate with subagents and predict their context, tools, model and effective permission mode. Distinguish a fork from a fresh subagent and from a skill's `context: fork`, and verify reviewer independence (ST12).
11. Run parallel work safely with worktrees and an ownership pattern, and know what worktree isolation does and does not enforce on Windows (ST13). Explain agent teams (experimental), their permission propagation and their limits (ST14).
12. Script Claude Code with `claude -p`: output formats, `--json-schema`/`structured_output`, `--allowedTools`/`--tools`, `dontAsk`, `--max-budget-usd`, `--bare`, and the trust gaps of `-p` in a foreign repo (ST15). Design a least-privilege GitHub Actions workflow with `claude-code-action@v1` (ST16). Handle Agent SDK messages and result subtypes (ST17).
13. Choose among `/goal`, `/loop`, dynamic workflows, Desktop and cloud scheduled tasks, and write goal conditions an evaluator can actually check (ST18). Explain cloud sessions, Remote Control, teleport and channels and their data and trust implications (ST19).
14. Read and design managed policy (sources, first-wins vs merge, fail-open vs fail-closed keys), data-retention and telemetry choices, OpenTelemetry export and cost levers (ST20).
15. Deliver a research brief under Evidence-Gated Delivery. A deny rule plus the procedure hold the human release gate, an independent reviewer checks the draft, one bounded automation runs, the checks print their output in the transcript, and the work is done when the evidence exists, not when Claude says so (ST21).

## Schedule
16 new-material days (14 module lessons + 2 capstone lessons), 3 review-exam days, 1 buffer day, and the
final on day 21. Every day reserves about 15 min (20 %) for repetitions that the teacher picks from
`progress.py due`; due repetitions come before new material. On new-material days the lesson quiz
`Q-L##` is taken at the end of the session. Lab days (L02, L04, L06, L08, L10, L12, L14, L15, L16) use
about 35 of the 60 lesson minutes for the terminal lab.

| Day | Type | Lessons | Subtopics | Exam |
|---|---|---|---|---|
| 1 | new | L01 | ST01, ST02 | Q-L01 |
| 2 | new | L02 | ST02 | Q-L02 |
| 3 | new | L03 | ST03 | Q-L03 |
| 4 | new | L04 | ST04, ST03 | Q-L04 |
| 5 | new | L05 | ST05, ST06 | Q-L05 |
| 6 | new | L06 | ST07, ST08, ST06 | Q-L06 |
| 7 | review | — | ST01–ST08 | W1-review |
| 8 | new | L07 | ST09 | Q-L07 |
| 9 | new | L08 | ST10, ST11 | Q-L08 |
| 10 | buffer | — (repetitions; weakest of ST01–ST11; finish any open lab) | ST01–ST11 | — |
| 11 | new | L09 | ST12 | Q-L09 |
| 12 | new | L10 | ST13, ST14, ST12 | Q-L10 |
| 13 | new | L11 | ST15 | Q-L11 |
| 14 | review | — | ST09–ST15 (+ ST06 cumulative) | W2-review |
| 15 | new | L12 | ST16, ST17, ST15 | Q-L12 |
| 16 | new | L13 | ST18 | Q-L13 |
| 17 | new | L14 | ST19, ST20, ST18 | Q-L14 |
| 18 | new | L15 | ST21 | Q-L15 |
| 19 | new | L16 | ST21 | Q-L16 |
| 20 | review | — | ST16–ST21 (+ ST05, ST08, ST14 cumulative) | W3-review |
| 21 | exam | — | ST01–ST21 | final |

Buffer day (day 10): no new material. The teacher runs `progress.py due` and re-teaches the
lowest-accuracy subtopics (or a remedial `L##R` lesson if one exists). The student finishes any lab whose
evidence was incomplete, in a fresh worktree. If nothing is due, the student answers any unanswered check
question. The first week has no buffer because the daily 15-minute repetition block absorbs it. If W1
shows two or more subtopics below 70 %, the teacher may convert day 10's slot earlier (swap day 8 ↔ day 10).

Capstone (days 18–19): L15 covers Evidence-Gated Delivery stages 1–4 (control, knowledge, register,
procedure) and L16 covers stages 5–8 (independent review, one bounded automation, render & verify, human
release gate, final `/goal`) [S014]. Both days use one worktree (`..\sts-capstone`) that is kept between
the two days and removed after L16.

## Assessment policy
- **Check questions** (in each lesson, 3–4; lab lessons include 2 lab evidence questions; capstone lessons 3 evidence questions): formative, hints allowed (score capped at 0.5).
- **Lesson quizzes** `Q-L##` (5 questions each): end of each lesson day. A quiz with a code question tells the student nothing about output match before submission.
- **Weekly reviews**: W1 (day 7, 12 q), W2 (day 14, 14 q), W3 (day 20, 14 q). Questions per subtopic follow the weights, each review has ≥ 2 code questions, and they contain no lab evidence questions.
- **Final** (day 21, 42 q): every subtopic gets exactly 2 questions, with ≥ 4 code questions and ≈ 30 % d1 / 50 % d2 / 20 % d3. 42 is above the skill's 20–40 range because the binding "≥ 2 per subtopic" rule with 21 subtopics needs it. The time stays within 75 min because ≥ 28 items are quick (mcq/true-false/short).
- **Pass mark 70 %** on every quiz and exam. Mastery and repetition rules come from the `progress-tracking` skill (`repetitions_required = ceil(5 × (1 − recent_accuracy))`; due repetitions before new material).
- **Code questions** (`language: python`, standard library only, < 5 s, deterministic `expected`): hook programs with embedded sample events (never real stdin), permission-rule evaluators, settings and MCP precedence resolvers, `-p` JSON and stream-json parsers, `--json-schema` result validators and SDK result-subtype handlers. They run on submission, and the teacher still grades with the rubric. A program that prints the right output with the wrong rule logic (e.g. "most specific rule wins") earns at most 0.5.
- **Lab evidence questions** (`explain`/`exercise`, no code fields): the student pastes real terminal evidence (settings JSON, `/context`, `/permissions`, `/hooks`, hook test output, `claude -p` JSON, subagent opening lines, `git worktree list`, etc.) plus a 2–4 sentence interpretation. The teacher grades them with the default lab rubric in `lesson_specs.md`. Evidence taken from the main checkout, evidence that contains a real secret, or evidence that is fabricated or inconsistent scores 0. Every lab states its expected cost, and every `claude -p` call in a lab uses `--max-budget-usd`.
- Planned question bank: **217 distinct questions**: 55 lesson checks (including 20 lab or capstone evidence items) + 80 quiz + 12 W1 + 14 W2 + 14 W3 + 42 final. Every subtopic has ≥ 8 (see `lesson_specs.md` → *Question totals*). About 30 are code questions.

## Weak areas / flagged subtopics
Research ran with no open requests (`research_requests.md`: none). The conflicts and gaps listed in
`index.md` are handled as follows. They are binding on every writer.

| Area | Subtopic | Status | How the course handles it |
|---|---|---|---|
| `/loop` recurring-task expiry: 7 days (S010, S015, S001 M17; baseline 2.1.322) vs 30 days (S036, changed in 2.1.330) | ST18 | conflict, version-dependent | L13 says: "on your 2.1.318 the 7-day rule applies; the docs now say 30 days from 2.1.330". The expiry number is **never tested**. What is tested: recurring tasks expire, are session-scoped, fire only between turns, and do not catch up. |
| Skill `allowed-tools`: restricts (S020) vs pre-approves for the invoking turn and does not restrict (S027, S005, S017 N9) | ST09 | conflict, resolved | Teach S027. Questions are phrased "in Claude Code [S027]". S020's reading is shown as the older Agent Skills guide wording. The "restricts" claim is a legitimate true/false distractor because three sources agree against it. |
| Skill frontmatter: `name` required + description ≤ 1024 chars (S020, S039) vs all fields optional + 1,536-char listing cap (S027); SKILL.md size < 5,000 words (S020) vs < 500 lines (S039) | ST09 | conflict, numbers | Teach the context: Agent Skills standard/upload validation vs Claude Code loading. **No question on any of these numbers**, and no question on "is `name` required". It is tested that the description drives triggering and that key triggers belong at the start. |
| Permission-mode name `default` (docs, SDK) vs `manual` (`claude --help` 2.1.318) | ST05 | conflict, spelling | Teach "Manual mode (`default`, alias `manual`)" [S024, S003, S017]. Never test the spelling. The rule "a help string is evidence of support, never of refusal" [S017] is testable. |
| `--max-turns`, `--channels`, `--dangerously-load-development-channels` are in the docs but absent from `claude --help` 2.1.318 | ST15, ST16, ST19 | flag presence | They are mentioned as documented, but labs use `--max-budget-usd` (in help) for bounds and no flag-existence question is asked. The Actions YAML in Lab 6 keeps turns bounded with `timeout-minutes` and `--max-budget-usd` in `claude_args`. |
| Dynamic-workflow subagent mode: an Aug correction said "always acceptEdits", ch. 22 (Nov) withdraws it (S010, S017 R1) | ST18 | conflict, resolved | Teach ch. 22: workflow agents take their mode by the ordinary subagent rules [S010, S030]. Questions may test this only as "same rules as subagents". The "always acceptEdits" claim is a distractor (M15). |
| Skill `context: fork` (fresh subagent, no history; S027, S005) vs a subagent **fork** (inherits the whole conversation; S030, S006) vs `/branch` / `--fork-session` (new session) | ST09, ST12 | naming trap | L07 and L09 each teach it explicitly with a three-row table. It is testable (the semantics agree across sources), and it is the prime distractor material. |
| Agent SDK `settingSources` default (S034 unclear; S038: since SDK 0.2 user + project settings load by default) | ST17 | resolved by S038 | Teach "pass `setting_sources=[]` for a self-contained, reproducible run" [S038]. The default itself is not tested as a version fact. |
| ST21 capstone sourced only by the handbook (S014, S018) | ST21 | gap (single source) | Accepted. S032, S034 and S038 supply the headless and SDK building blocks. The capstone is graded on evidence artefacts, not on recall of handbook wording. |
| ST08 prompt injection spread over many sources, mostly defensive | ST08 | gap (no single source) | ST08 is taught as a thread: core in L06 [S005 Fig. 4, S016 App. F], then one ST08 item each in L08 (`.mcp.json`, tool output), L12 (PR/CI log text), L13 (fire payload, `ultracode` keyword) and L14 (channels, permission relay). |
| ST14 agent teams: experimental (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`); split panes need tmux/iTerm2 | ST14 | platform gap | Conceptual only, with **no lab step**. In-process mode is described. Questions test the concepts (no lead history, lead's mode propagates, plan approval by the lead, one team per session, named subagent → teammate). |
| ST06 sandbox not available on native Windows (WSL 2 only) | ST06 | platform gap | Sandbox is taught conceptually (what it wraps, what runs outside, strict mode, credential deny vs mask). The Windows lab uses deny rules, a PreToolUse hook, a synthetic canary and `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB`, and records the uncovered edge. |
| Items the handbook marks UNVERIFIED: `/clear` vs scheduled tasks; the inferred cells of Figure 3 (S004); a self-paced loop iteration that neither reschedules nor stops; browser clicks in Plan mode; `/effort` menu contents | ST02, ST18, ST19 | unverified | Mentioned as UNVERIFIED (or omitted). **Never tested.** |
| Features stamped after 2.1.318 (e.g. 2.1.319 loop ending, 2.1.330 expiry), model names, plan prices, cost benchmarks ($13/day etc.), routine beta header | various | volatile | Mentioned with their version or date at most. Never tested. |
| Not read in detail: docs env-vars page, plugin-evals, cloud-environments, SDK permissions/sessions subpages, cookbook notebooks 01–08 | ST15, ST11, ST19, ST17 | thin | No questions on details from these pages. The truncated `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_…` variable is not mentioned. |
| GitHub Actions event wiring (e.g. `workflow_run`, `if: failure()`) used in the Lab 6 YAML | ST16 | not in the collection | Shown as **[unsourced]** general GitHub knowledge and not tested. The reviewed and tested parts are the sourced ones: `claude-code-action@v1`, `prompt`, `claude_args`, secrets, permissions, `github_token` pitfall, bot/write-access guards, `timeout-minutes`/`concurrency` [S033]. |
