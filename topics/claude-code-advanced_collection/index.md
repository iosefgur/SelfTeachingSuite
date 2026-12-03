# Advanced Claude Code — Source Index
Updated: 2026-12-03

Baseline: the student runs Claude Code **2.1.318** (native Windows). The handbook (S001–S018, Soldani, v1.1, CC BY 4.0) was verified against 2.1.322 on 2026-11-12; the official docs (S021–S037) were read on 2026-12-03 and already describe some later releases (e.g. 2.1.330). Lessons state the version a fact belongs to and test concepts and decision rules, not volatile numbers.

## Sources
| ID | Title | Type | Reliability | Subtopics |
|---|---|---|---|---|
| S001 | Handbook — Front matter and Part 0 (Superseded guidance and common misconceptions) | book | B | ST01, ST04, ST05, ST06, ST08, ST09, ST10, ST11, ST12, ST18, ST19, ST20, ST21 |
| S002 | Handbook — Part I: Foundations (Ch. 1–4) | book | B | ST01, ST02, ST03, ST04, ST05, ST06, ST20 |
| S003 | Handbook — Part II: A safe working method (Ch. 5–8) | book | B | ST01, ST02, ST05, ST06, ST07, ST12, ST14, ST16, ST18, ST20 |
| S004 | Handbook — Part III: Project knowledge and context (Ch. 9–12) | book | B | ST02, ST03, ST04, ST05, ST07, ST12, ST13, ST15, ST18, ST20 |
| S005 | Handbook — Part IV (a): Extending Claude Code — MCP, secrets, skills (Ch. 13–15) | book | B | ST05, ST06, ST07, ST08, ST09, ST10, ST15, ST16, ST20 |
| S006 | Handbook — Part IV (b): Subagents, hooks, plugins and output styles (Ch. 16–19) | book | B | ST04, ST05, ST07, ST08, ST11, ST12, ST13, ST14, ST18, ST20 |
| S010 | Claude Code: The Complete User Handbook — Part V: Browser use, autonomy and orchestration (ch. 20–24) | book | B | ST05, ST07, ST08, ST12, ST15, ST18, ST19 |
| S011 | Claude Code: The Complete User Handbook — Part VI: Distributed and cloud operation (ch. 25–28) | book | B | ST05, ST06, ST08, ST10, ST11, ST19, ST20 |
| S012 | Claude Code: The Complete User Handbook — Part VII: Operating at scale (ch. 29–30) | book | B | ST05, ST07, ST08, ST12, ST13, ST14 |
| S013 | Claude Code: The Complete User Handbook — Part VIII: Governance, assurance and compliance (ch. 31–33) | book | B | ST05, ST06, ST07, ST10, ST11, ST19, ST20 |
| S014 | Claude Code: The Complete User Handbook — Part IX: Capstone, Build a verified research-brief agent (ch. 34) and Closing perspective | book | B | ST02, ST03, ST04, ST05, ST06, ST07, ST09, ST12, ST14, ST18, ST21 |
| S015 | Claude Code: The Complete User Handbook — Appendices A–C: In-session commands, shell commands and flags, files/directories/scope and settings precedence | book | B | ST02, ST03, ST04, ST05, ST06, ST09, ST10, ST11, ST12, ST13, ST15, ST18, ST19 |
| S016 | Claude Code: The Complete User Handbook — Appendices D–F: Settings of security consequence, security release checklist, threat model and control map | book | B | ST04, ST05, ST06, ST07, ST08, ST10, ST11, ST12, ST20, ST21 |
| S017 | Claude Code: The Complete User Handbook — Appendices G, I–L (and H, N in brief): Troubleshooting, glossary, verification ledger, version decay, adoption maturity model | book | B | ST02, ST03, ST04, ST05, ST06, ST07, ST09, ST10, ST11, ST12, ST14, ST18, ST20 |
| S018 | Claude Code: The Complete User Handbook — Appendix M: Worked solutions to the exercises | book | B | ST02, ST03, ST05, ST06, ST07, ST08, ST09, ST10, ST18, ST19, ST21 |
| S020 | The Complete Guide to Building Skills for Claude | book | A | ST04, ST09, ST10, ST11 |
| S021 | How Claude Code works; Explore the context window; Checkpointing; Manage sessions (Claude Code docs) | docs | A | ST01, ST02, ST04 |
| S022 | Best practices for Claude Code (Claude Code docs) | docs | A | ST01, ST02, ST03, ST04, ST05, ST07, ST12, ST13, ST15, ST18 |
| S023 | How Claude remembers your project (memory: CLAUDE.md, AGENTS.md, .claude/rules, auto memory) - Claude Code docs | docs | A | ST03, ST04, ST20 |
| S024 | Settings files and precedence; Configure permissions; Choose a permission mode (Claude Code docs) | docs | A | ST02, ST05, ST06, ST08, ST20 |
| S025 | Configure the sandboxed Bash tool; Security (Claude Code docs) | docs | A | ST05, ST06, ST08, ST19, ST20 |
| S026 | Hooks reference; Automate actions with hooks (guide) - Claude Code docs | docs | A | ST02, ST04, ST05, ST07, ST08 |
| S027 | Extend Claude with skills (Claude Code docs) | docs | A | ST02, ST05, ST08, ST09, ST12 |
| S028 | Connect Claude Code to tools via MCP (Claude Code docs) | docs | A | ST02, ST05, ST08, ST10, ST20 |
| S029 | Plugins overview; Create a Claude Code plugin; Create a marketplace; Install and manage plugins (Claude Code docs) | docs | A | ST07, ST08, ST09, ST10, ST11, ST20 |
| S030 | Create custom subagents (Claude Code docs) | docs | A | ST02, ST05, ST09, ST12, ST13 |
| S031 | Run agents in parallel; Run parallel sessions with worktrees; Orchestrate teams of Claude Code sessions; Common workflows (Claude Code docs) | docs | A | ST01, ST07, ST12, ST13, ST14 |
| S032 | Run Claude Code programmatically (headless); CLI reference (Claude Code docs) | docs | A | ST05, ST08, ST12, ST15, ST16 |
| S033 | Claude Code GitHub Actions (Claude Code docs) | docs | A | ST06, ST08, ST11, ST15, ST16, ST20 |
| S034 | Agent SDK overview; How the agent loop works (Claude Code docs) | docs | A | ST01, ST02, ST05, ST15, ST17, ST20 |
| S035 | Manage costs effectively; Monitoring (OpenTelemetry); Deploy managed settings; Data usage (Claude Code docs) | docs | A | ST02, ST05, ST06, ST14, ST20 |
| S036 | Run prompts on a schedule (/loop); Keep Claude working toward a goal (/goal); Dynamic workflows; Cloud scheduled tasks, formerly routines (Claude Code docs) | docs | A | ST07, ST08, ST12, ST14, ST15, ST18, ST19 |
| S037 | Remote Control; Use Claude Code in the cloud (--cloud, --teleport); Channels (Claude Code docs) | docs | A | ST08, ST10, ST11, ST13, ST19, ST20 |
| S038 | claude-cookbooks: claude_agent_sdk recipes and coding/prompting_for_frontend_aesthetics | repo | A | ST03, ST07, ST10, ST12, ST15, ST17, ST18, ST21 |
| S039 | anthropics/skills: example Agent Skills, template, spec pointer and plugin marketplace | repo | A | ST09, ST10, ST11, ST12, ST15 |

## Coverage matrix
| Subtopic | Sources | Examples? | Status |
|---|---|---|---|
| ST01 Agentic loop & tools | S001, S002, S003, S021, S022, S031, S034 | yes | ok |
| ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode) | S002, S003, S004, S014, S015, S017, S018, S021, S022, S024, S026, S027, S028, S030, S034, S035 | yes | ok |
| ST03 CLAUDE.md hierarchy, imports & .claude/rules | S002, S004, S014, S015, S017, S018, S022, S023, S038 | yes | ok |
| ST04 Auto memory; advisory vs deterministic control | S001, S002, S004, S006, S014, S015, S016, S017, S020, S021, S022, S023, S026 | yes | ok |
| ST05 Permissions & modes (deny/ask/allow, settings precedence) | S001, S002, S003, S004, S005, S006, S010, S011, S012, S013, S014, S015, S016, S017, S018, S022, S024, S025, S026, S027, S028, S030, S032, S034, S035 | yes | conflict (see below) |
| ST06 Sandboxing, secrets & environment | S001, S002, S003, S005, S011, S013, S014, S015, S016, S017, S018, S024, S025, S033, S035 | yes | ok |
| ST07 Hooks | S003, S004, S005, S006, S010, S012, S013, S014, S016, S017, S018, S022, S026, S029, S031, S036, S038 | yes | ok |
| ST08 Prompt-injection threat model | S001, S005, S006, S010, S011, S012, S016, S018, S024, S025, S026, S027, S028, S029, S032, S033, S036, S037 | yes | ok |
| ST09 Skills & progressive disclosure | S001, S005, S014, S015, S017, S018, S020, S027, S029, S030, S039 | yes | conflict (see below) |
| ST10 MCP servers | S001, S005, S011, S013, S015, S016, S017, S018, S020, S028, S029, S037, S038, S039 | yes | ok |
| ST11 Plugins & marketplaces | S001, S006, S011, S013, S015, S016, S017, S020, S029, S033, S037, S039 | yes | ok |
| ST12 Subagents (tools, fork vs fresh context, permission inheritance) | S001, S003, S004, S006, S010, S012, S014, S015, S016, S017, S022, S027, S030, S031, S032, S036, S038, S039 | yes | ok |
| ST13 Worktrees & parallel sessions | S004, S006, S012, S015, S022, S030, S031, S037 | yes | ok |
| ST14 Agent teams | S003, S006, S012, S014, S017, S031, S035, S036 | yes | ok |
| ST15 Headless mode (claude -p, output formats, --json-schema, budget, tool allowlists) | S004, S005, S010, S015, S022, S032, S033, S034, S036, S038, S039 | yes | conflict (see below) |
| ST16 CI/CD & GitHub Actions | S003, S005, S032, S033 | yes | ok |
| ST17 Agent SDK | S034, S038 | yes | ok |
| ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks | S001, S003, S004, S006, S010, S014, S015, S017, S018, S022, S036, S038 | yes | conflict (see below) |
| ST19 Cloud sessions, remote control, teleport, channels | S001, S010, S011, S013, S015, S018, S025, S036, S037 | yes | ok |
| ST20 Managed policy, data governance, cost & observability | S001, S002, S003, S004, S005, S006, S011, S013, S016, S017, S023, S024, S025, S028, S029, S033, S034, S035, S037 | yes | ok |
| ST21 Capstone: verified research-brief agent | S001, S014, S016, S018, S038 | yes | ok |

## Conflicts (teach the newest official statement, name the version; do not test the disputed number)
- `/loop` recurring-task expiry: 7 days (S010, S015, book baseline 2.1.322) vs 30 days (S036, docs; changed in 2.1.330). On the student's 2.1.318 the 7-day rule applies.
- Skill `allowed-tools`: S020 (Skills guide PDF) says it restricts tools; S027 and S005 say it pre-approves tools for the turn and does not restrict. Teach S027.
- Skill frontmatter: S020 says `name` is required and the description is ≤ 1024 chars; S027 makes all fields optional and caps the listing at 1,536 chars. SKILL.md size: < 5,000 words (S020) vs < 500 lines (S039 skill-creator).
- Permission mode name: docs and SDK say `default`; `claude --help` 2.1.318 says `manual` (S032). Same mode.
- `--max-turns`, `--channels`, `--dangerously-load-development-channels` are in the docs (S032, S037) but not in `claude --help` 2.1.318.
- Dynamic-workflow subagent mode: an Aug correction said 'always acceptEdits'; ch. 22 (Nov) withdraws it (S010). Teach ch. 22.
- Skill `context: fork` starts a fresh context, while a subagent fork inherits the conversation (S027 vs S030/S006): a naming trap, teach explicitly.

## Gaps
- ST21 capstone: only the handbook (S014, S018) describes it; S032/S034/S038 supply headless and SDK building blocks.
- ST08 prompt injection: spread over S005, S016, S025, S028, S032, S033, S036, S037; mostly defensive guidance.
- ST14 agent teams: experimental (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`); split panes need tmux/iTerm2, so not on native Windows. Teach conceptually.
- ST06 sandboxing: not available on native Windows (WSL 2 only); Windows labs use deny rules, hooks and least-privilege credentials instead.
- Items the handbook marks UNVERIFIED (e.g. whether `/clear` removes scheduled tasks, inferred cells of its Figure 3) are never tested.
- Not read in detail: docs env-vars, plugin-evals, cloud-environments, SDK permissions/sessions subpages, cookbook notebooks 01–08.
