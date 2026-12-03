---
id: S016
title: "Claude Code: The Complete User Handbook — Appendices D–F: Settings of security consequence, security release checklist, threat model and control map"
book_title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work (Version 1.1)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, app. D–F, pp. 210–213 (PDF pages; printed pp. 192–195)"
published: "2026 (Version 1.1, Nov 2026; arXiv:2608.26742v2)"
verified_against: "Claude Code 2.1.322, official docs fetched 12 November 2026"
license: "CC BY 4.0"
accessed: 2026-12-03
reliability: B
subtopics: ["ST08 Prompt-injection threat model", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST06 Sandboxing, secrets & environment", "ST07 Hooks", "ST04 Auto memory; advisory vs deterministic control", "ST11 Plugins & marketplaces", "ST10 MCP servers", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST20 Managed policy, data governance, cost & observability", "ST21 Capstone: verified research-brief agent"]
---
<!-- PDF page numbers (printed = PDF − 18). App. D/E/F are compact tables; transcribed as facts, wording paraphrased. -->

## Overview
**Appendix D** is a working set of settings keys and environment variables that matter in a security review, each with its effect. **Appendix E** is a three-phase security release checklist (before / during / before release). **Appendix F** maps ten threats to their vectors, primary and secondary controls, and chapters — the book's threat model. Together they condense the security content of the whole book and are directly usable as exam and lab material.

## Appendix D — Settings and variables of security consequence (pp. 210–211)
| Key / variable | Effect |
|---|---|
| `permissions.deny` / `ask` / `allow` | Tool access; evaluation **deny → ask → allow** |
| `permissions.disableBypassPermissionsMode` | Prevents `bypassPermissions` |
| `allowManagedPermissionRulesOnly` | Only managed settings supply permission rules; `--disallowedTools` and the session's own deny/ask rules still restrict |
| `allowManagedHooksOnly` | Blocks user/project/local hooks and hooks of plugins not force-enabled by managed settings — **and `/goal`** |
| `allowManagedMcpServersOnly` · `allowedMcpServers` · `deniedMcpServers` | Org-level MCP allow/deny |
| `disableAllHooks` | Turns hooks off. **Outside managed settings, managed hooks keep running; in managed settings, every configured hook stops** (SDK in-process hooks excepted) |
| `allowedHttpHookUrls` · `httpHookAllowedEnvVars` | Restrict HTTP hook destinations and header interpolation |
| `sandbox.enabled` · `sandbox.filesystem.denyRead` / `denyWrite` / `allowRead` | Filesystem isolation |
| `sandbox.credentials.files` / `.envVars` | Credential **deny or mask** |
| `sandbox.network.allowManagedDomainsOnly` · `strictAllowlist` | Network allowlist locks |
| `sandbox.autoAllowBashIfSandboxed` | **Defaults to true**; `false` sends sandboxed commands through the regular permission flow |
| `strictKnownMarketplaces` · `blockedMarketplaces` · `pluginTrustMessage` | Plugin supply chain |
| `strictPluginOnlyCustomization` | Blocks skills, agents, hooks and MCP from user and project sources: `true` for all four or an array naming those to lock |
| `disableSideloadFlags` | Rejects `--plugin-dir`, `--plugin-url`, `--agents`, `--mcp-config` at startup (except in-process SDK `--mcp-config`); in cloud sessions filters delivered servers |
| `disableBundledSkills` · `skillOverrides` · `disableSkillShellExecution` | Skill exposure and inline shell |
| `channelsEnabled` · `allowedChannelPlugins` | Channels (which can relay permission decisions) |
| `enableArtifact` · `CLAUDE_CODE_DISABLE_ARTIFACT` | Artifact publishing (`disableArtifact` deprecated) |
| `disableWorkflows` · `CLAUDE_CODE_DISABLE_WORKFLOWS` · `workflowSizeGuideline` | Dynamic workflows |
| `disableRemoteControl` | Remote Control off everywhere it can start; in managed settings, per-device enforcement |
| `forceLoginMethod` · `forceLoginOrgUUID` | Login method; from a managed source restricts claude.ai logins to the org (elsewhere only pre-selects). Part of ZDR routing; Console credentials not checked |
| `availableModels` · `enforceAvailableModels` | Model allowlist; a managed `model` is only a default |
| `cleanupPeriodDays` | Local transcript retention; **does not cover auto memory** |
| `autoMemoryEnabled` · `autoMemoryDirectory` · `CLAUDE_CODE_DISABLE_AUTO_MEMORY` | Auto memory |
| `claudeMd` · `claudeMdExcludes` | Managed instruction content and monorepo exclusions |
| `requiredMinimumVersion` · `requiredMaximumVersion` | Version floor/ceiling — outside range Claude Code refuses to start; invalid value ignored; key ignored outside managed settings |
| `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` | Agent teams; changes ordinary delegation when on |
| `CLAUDE_CODE_FORK_SUBAGENT` | **Fork mode; on by default** (interactive terminal from 2.1.232; `-p`, Agent SDK, Desktop, VS Code from 2.1.302; never under `claude mcp serve`) |
| `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` · `..._MAX_CONCURRENT_SUBAGENTS` | Subagent nesting and concurrency |
| `CLAUDE_CODE_DISABLE_CRON` | Disables the scheduler and `/loop` |
| `CLAUDE_CODE_SKIP_PROMPT_HISTORY` · `CLAUDE_CONFIG_DIR` · `CLAUDE_CODE_PROJECT_DIR_NAME` | Transcript writing and location |
| `DISABLE_TELEMETRY` · `DISABLE_ERROR_REPORTING` · `DISABLE_FEEDBACK_COMMAND` · `CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY` | Individual egress flows |
| `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` | All of the above at once; also disables Remote Control feature flags and `/schedule` |
| `skipWebFetchPreflight` | Skips WebFetch hostname safety check (blocklist not consulted) — pair with WebFetch rules |
| `OTEL_LOG_USER_PROMPTS` · `OTEL_LOG_ASSISTANT_RESPONSES` · `OTEL_LOG_TOOL_CONTENT` · `OTEL_LOG_RAW_API_BODIES` | Content logging into telemetry; off by default — leave off unless decided with your privacy function |

## Appendix E — Security release checklist (p. 212)
**Before the task** (11): correct machine/account/org/project/repo/branch; narrow working dir, not home; clean baseline or recoverable backup; no secret in prompts, in-scope files or VCS; least-privilege permission rules **and tested that a deny actually blocks**; sandboxing and credential protection where supported; test/least-privilege external accounts; third-party skills, plugins, marketplaces, MCP servers, channels, hooks and scripts reviewed; human approval gates written into the plan; explicit token/time/turn/agent bounds; **fork mode and permission-mode inheritance understood for any delegated reviewer**.
**During the task** (8): initial tool calls match intended direction; every permission request understood before approval; unexpected network/credential/package/account access stops the task; browser stays in approved profile and domains; parallel sessions have isolated ownership or worktrees; decisions and findings written to files; no stale goal or loop competing; inter-agent messages treated as coordination, never approval.
**Before release** (9): diff reviewed file by file; automated checks actually ran and output inspected; behaviour/rendering observed directly; independent review completed and confirmed independent; external side effects enumerated (incl. published/messaged); links and citations checked; no secret in output, logs, artifacts or quoted transcript excerpts; publication/merge/push/payment/account change separately approved; rollback route and monitoring owner known.

## Appendix F — Threat model and control map (p. 213)
| Threat | Vector | Primary control | Secondary control | Ch. |
|---|---|---|---|---|
| **Indirect prompt injection** | Web page, tool output, PR comment, fire payload, channel message | Separate model call for most web fetches; untrusted-input wrappers; auto-mode classifier review of inter-agent messages | Explicit objective and domain allowlist; human gate on external writes | 20, 13, 24 |
| **Credential exposure** | `.env` read, command output, transcript, artifact | Deny rules; sandbox credential deny/mask | Least-privilege keys; rotation; output discipline | 14 |
| **Malicious/careless third-party code** | Skill, plugin, marketplace, MCP server, channel plugin | Review before install; pinned versions; `strictKnownMarketplaces` | Isolated test profile; `disableSideloadFlags` | 15, 18, 13 |
| **Unreviewed autonomous action** | Routine, `/loop`, goal, auto-fix, agent team | Human gates in the prompt; least-privilege connectors; bounded turns | Notifications; inspect first several runs | 23, 24, 21 |
| **Loss of oversight through delegation** | Fork inheriting authoring context; teammate inheriting permissive parent | Explicit agent definitions; verify independence | `permissionMode`; parent mode discipline | 16, 30 |
| **Data leaving the boundary** | Telemetry, feedback, artifacts, cloud sessions, Remote Control transcript | Egress opt-outs; ZDR where eligible | `forceLoginOrgUUID`; artifact and sharing controls | 32 |
| **Irreversible external action** | Push, publish, payment, deploy, account change | Human gate; branch protection; ask rules | Separate approval step; scoped credentials | 8, App. E |
| **Concurrent-edit corruption** | Two sessions, one checkout | Worktrees or file ownership | Sequential integration | 29 |
| **Configuration drift / shadow policy** | User settings, plugin settings, unselected managed source | `allowManaged*Only` locks; `/status` verification | `ConfigChange` hooks; `claude doctor` | 31 |
| **Over-trust in agent self-report** | "Done" without evidence | Evidence-based completion conditions | Independent review; release checklist | 21, 34 |

## Definitions
| Term | Definition |
|---|---|
| Indirect prompt injection | Instructions planted in content the agent reads (pages, tool output, comments, payloads, messages) rather than typed by the user (App. F) |
| Credential deny vs mask | The two `sandbox.credentials` modes (App. D). These pages do not define "mask" further (see ch. 7/14 sources); Table 26 notes a recoverable invalid entry degrades to `mode: "deny"` — "the credential stays blocked, not masked" (S013) |
| Shadow policy | Effective configuration coming from an unexpected/unselected source (App. F) |
| Fork mode | `CLAUDE_CODE_FORK_SUBAGENT`; delegation by forking (inherits conversation) — on by default (App. D) |

## Worked examples
- **Lab: "test that a deny actually blocks"** (App. E item) — add `Read(./.env)` deny, ask Claude to read `.env`, observe refusal; also test via a shell command to see what path rules do/don't bind (see S014 Stage 1).
- **Threat-model drill**: for a proposed automation (e.g. a routine reviewing PRs), fill the App. F columns — vector (PR comment, fire payload), primary control (human gate, least-privilege connectors), secondary (inspect first runs).

## Common misconceptions / pitfalls
- "`disableAllHooks: true` in my user settings stops all hooks" — managed hooks keep running unless set in managed settings.
- "`allowManagedPermissionRulesOnly` disables `--disallowedTools`" — those and the session's own deny/ask still restrict.
- "Sandboxed bash still prompts" — `autoAllowBashIfSandboxed` defaults to true.
- "`requiredMinimumVersion` in project settings enforces a floor" — ignored outside managed settings.
- "Delegated reviewers are independent by default" — fork mode is on by default.
- "`cleanupPeriodDays` removes auto memory" — it does not.

## Notable quotes (≤ 2, attributed, with page/section)
- "Inter-agent messages are treated as coordination, never as approval" — Soldani, App. E, p. 212.

## Conflicts with other sources
- None internal. Cross-source: not checked.

## Usefulness for teaching
App. F is a ready-made ST08 threat model (10 threats incl. indirect injection vectors); App. D is a compact key/variable glossary for ST05/ST06/ST07/ST20 MCQs; App. E is a checklist to reuse in the capstone (ST21) and as practical rubric.
