---
id: S005
title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work — Part IV (a): Extending Claude Code — MCP, secrets, skills (Ch. 13–15)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, Part IV intro + ch. 13–15, pp. 63–79 (PDF pp. 81–97); Appendix M solutions for Ch. 13–15, pp. 221–224 (PDF pp. 239–242)"
published: "Version 1.1, Nov. 2026; verified 12 November 2026 against Claude Code 2.1.322. CC BY 4.0."
accessed: 2026-12-03
reliability: B
subtopics: ["ST06 Sandboxing, secrets & environment", "ST08 Prompt-injection threat model", "ST09 Skills & progressive disclosure", "ST10 MCP servers", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST07 Hooks", "ST15 Headless mode (claude -p, output formats, --json-schema, budget, tool allowlists)", "ST16 CI/CD & GitHub Actions", "ST20 Managed policy, data governance, cost & observability"]
---
Page numbers are the book's printed numbers (PDF = printed + 18).

## Overview
The Part IV intro frames every extension as a **supply-chain and prompt-injection** problem (Figure 4).
Ch. 13 covers MCP: the five questions behind "is this server safe", scopes and precedence, project-server
approval and its CI blind spot, transports, the 2-minute auto-background, a 12-step install procedure, tool
search/deferral, and organisational controls (managed-mcp.json, managedMcpServers, allow/deny lists).
Ch. 14 explains why `.env` is not a boundary and maps each secret control to the edge it covers (Table 12),
plus incident response. Ch. 15 covers skills: locations and precedence, the five planes a skill acts on,
safety-relevant frontmatter (Table 13), inline shell, claude.ai-synced skills, and a security review checklist.

## Key concepts
### Part IV intro — untrusted input (p. 63)
- **Figure 4 — injection channels** into the session's context: web page, tool result, PR comment, channel
  message, fire payload, peer session, file content, imported CLAUDE.md, search result. Context proposes
  actions → the control stack → filesystem, accounts (MCP, browser, git, connectors), published output
  (artifacts, PRs, messages). "none of them is the network perimeter."
- **Product mitigations, all partial**: most web fetches go through a separate model call; routine fire text
  arrives wrapped and labelled untrusted; inter-agent messages are classifier-reviewed and cannot carry
  consent; connectors are listing-reviewed but not security-audited.
- Principle: **Anthropic does not security-audit MCP servers; plugins and marketplaces can execute arbitrary
  code with your user privileges**; Directory connectors get a *listing* review, not a security audit.

### Ch. 13 — MCP (pp. 64–69)
- **Five separate questions** (p. 65): (1) Configuration — where the definition is found and which wins;
  (2) Activation — allowed to load in this session; (3) Identity — which account authenticates and what it may
  do at the provider; (4) Tool authority — which tools Claude may call, with what approval; (5) Verification —
  was the far-end effect the intended one. **Scope and approval settle only the first two.**
- **Table 10 — scopes** (p. 65): **Local (default)** stored in `~/.claude.json` under the project's path,
  loads in current project only (private, experiments, creds out of VCS); **Project** `.mcp.json` at repo root,
  current project, committed/shared; **User** `~/.claude.json`, all projects. Note: "local" here ≠ settings'
  local — a local-scoped server lives in your home dir, not in `.claude/settings.local.json`.
- **Precedence** (p. 65): one server defined in several places → connects once, takes the **whole entry from
  the highest-precedence source without merging fields**: **local → project → user → plugin-provided →
  claude.ai connectors**. Duplicates matched by name across the three scopes and by endpoint for plugins/
  connectors. **`managedMcpServers` ranks above all** (2.1.259+). Exception: Desktop Code tab, for a stdio
  server named both in user scope and `.mcp.json`, uses the user-scope definition.
- **Project-server approval** (p. 65): a `.mcp.json` server shows **"Pending approval"** until approved in an
  interactive `claude`; rejected ones are recorded in **`disabledMcpjsonServers`**. From **2.1.196**, approvals
  are read only from non-checked-in settings files until you trust the workspace, so **a cloned repo cannot
  approve its own servers** — `enableAllProjectMcpServers` or `enabledMcpjsonServers` committed in a project's
  `.claude/settings.json` is **ignored in an untrusted folder**.
- CAUTION — **no prompt, no approval** (p. 66): `claude -p`, Agent SDK sessions and cloud sessions outside a
  project's threads **load project-scoped servers without asking**; also skipped in a session started in
  bypassPermissions with `skipDangerousModePermissionPrompt` in user/managed settings. "A pipeline that checks
  out a branch and runs claude -p in it therefore connects whatever that branch's .mcp.json names." Keep a
  server out with **`disabledMcpjsonServers`** (holds in every mode), exclude project settings with
  **`--setting-sources`**, or use **`--strict-mcp-config`** (only servers passed with `--mcp-config`).
- CAUTION — **credentials** (p. 66): never a literal credential in `.mcp.json`; use OAuth or **`${VAR}`
  expansion** and a least-privilege account. In a remote server's `url` and `headers`, Claude Code reads **its
  own credentials, your cloud provider's, and others such as `HTTPS_PROXY` and `NPM_TOKEN` as empty**, so a
  repo's `.mcp.json` can't exfiltrate them — symptom: **a 401 with no warning**; copy the value into a variable
  with your own name if intended.
- **Commands** (p. 66): `claude mcp add --transport http notion https://mcp.notion.com/mcp --scope project`;
  `claude mcp list`; `claude mcp get notion`. Shell subcommands: **add, add-json, list, get, remove, login,
  logout, reset-project-choices** (clears project approvals). In-session **`/mcp`**: status, OAuth, list a
  server's tools, turn a server off for the project without deleting config.
- **Four transports** (p. 66): **HTTP** — preferred; JSON `type: "http"`, `streamable-http` accepted as alias.
  **SSE — deprecated**; for SSE-only services add with `--transport http` anyway: Claude Code tries HTTP first and
  falls back to SSE (2.1.265+). **stdio** — a local process; everything after `--` is passed untouched:
  `claude mcp add --env KEY=value --transport stdio myserver -- python server.py --port 8080`. **WebSocket**
  (`type: "ws"`) — persistent bidirectional for push; **no OAuth, no `--transport` flag; header-only auth**.
  **A JSON entry with a `url` but no `type` is a configuration error**: read as stdio and skipped with an
  explicit message.
- **Execution locus** (p. 66): a remote server runs elsewhere and sees what you send; **a stdio server is a
  program running on your machine, as you**; approving its definition doesn't constrain the process.
- **Auto-background** (pp. 66–67): an MCP tool call in the main conversation of an interactive session still
  running after **two minutes** moves to a background task; result arrives as a notification. Not for subagent
  calls, IDE servers, or calls awaiting an elicitation dialog. **`CLAUDE_CODE_MCP_AUTO_BACKGROUND_MS`** changes
  the threshold; **0 disables**. Stopping the task cancels on your side only — "Do not read a stopped task as
  an undone action."
- **12-step safe installation** (p. 67): official repo/docs, URL char by char; define minimum data/actions;
  test or least-privilege account; inspect source/publisher/package/network destinations — **pin the version or
  digest for stdio (an `npx` command without one runs whatever is published that day)**; narrowest scope; secrets
  out of `.mcp.json` and VCS; start a new session; authenticate and inspect tools with `/mcp`, record which
  account; read-only operation first; ask rule or human gate for writes; **one negative test** (an operation the
  account should not be able to do, refused at the provider); write down removal at both ends. Effective
  authority = intersection of credential scopes, provider roles/resource perms, server implementation, exposed
  tools, your permission rules — a successful read tests none of its limits.
- CAUTION — **tool output is untrusted input** (indirect prompt injection); treat results as data, constrain
  next actions, confirm before external writes (p. 67).
- **Context cost** (pp. 67–68): **tool search is on by default** and defers definitions — only tool names and
  server instructions load at start. **Not universal**: older models, some third-party deployments, the HIPAA
  configuration, a session that **denies `ToolSearch` or leaves it out of `--tools`**, and tools the server
  author marks to load upfront. Server **`alwaysLoad: true`** exempts its tools from deferral (except a tool
  with `_meta["anthropic/alwaysLoad"]: false` from `--mcp-config`, SDK app or plugin, 2.1.285+);
  **`alwaysLoad: false`** keeps them deferred even if the author marked upfront (2.1.287+). Remove unneeded
  servers for security and clarity, not tokens.
- **Table 11 — organisational control** (p. 68): **`managed-mcp.json`** — exclusive: only its servers load
  (plus exceptions); users can't add; **an empty server map disables MCP**; **file in the system directory only,
  cannot be delivered via server-managed settings**. **`managedMcpServers`** — provides remote servers to every
  user, who keep their own (2.1.259+), any managed source. **`allowedMcpServers` / `deniedMcpServers`** —
  filters; **not a registry** (server must still be added); any scope, managed for enforcement.
- **Filter properties** (p. 68): **a denylist match is final**, applies to all sources including the org's
  own, denylists merge from every scope (a user can always block a server for themselves); `deniedMcpServers`
  can block **`claude-in-chrome`** (central browser-integration off). **An allowlist is advisory until locked**:
  without **`allowManagedMcpServersOnly`** allowlists merge across scopes, so a user can broaden yours; the lock
  with no list behind it admits everything (unless an embedding host supplies one). **`serverName` is not a
  security control** (user-assigned label; anyone can call a server "github") — enforce with `serverUrl` or
  `serverCommand`; once an allowlist contains one of those, a name match no longer admits that type.
  **`serverCommand` matches command+args exactly and ignores `env`**; a `serverUrl` with full hostname matches
  the scheme's **default port only** (a deny for a staging host without port doesn't block :8443).
- CAUTION (pp. 68–69): servers in `managed-mcp.json` need no `allowedMcpServers` entry unless they use `${VAR}`
  outside `env` (before 2.1.305 `${VAR}` only in `env` was checked too; before 2.1.259 every managed server was)
  — orgs that used the allowlist to suppress their own managed servers find them loading after upgrade.
- **Not reached by filters** (p. 69): outside both lists — in-process servers registered by the launching app
  (VS Code extension's own; claude.ai connectors the desktop app delivers to local/SSH sessions; governed from
  claude.ai org settings). Outside the allowlist only (still denylist-able): built-ins like Claude in Chrome;
  every `managedMcpServers` entry; managed-mcp.json servers without `${VAR}` outside `env`.
- **Per-tool controls for claude.ai connectors** (p. 69): a tool set to **ask** prompts on every call, **even in
  acceptEdits, auto and bypassPermissions, regardless of allow rules**, and is **denied in dontAsk**; **blocked**
  removes it before Claude sees it. Exception: desktop app local/SSH sessions — blocked withheld, but ask doesn't
  reach Claude Code (ordinary rules apply). The only MCP control here acting on *tool authority*.

### Ch. 14 — Environment variables and secrets (pp. 70–73)
- `.env` is a developer convenience, not a boundary; commit only a template (`.env.example`, names only).
- **Why "Claude cannot see it" is unsafe** (p. 71): if Claude may read `.env`, contents enter tool output; a
  printed env var enters the plaintext transcript; a subprocess may transmit it; a CLAUDE.md sentence is a
  preference. **A secret in Claude Code's environment is inherited by its shell commands (sandboxed or not),
  hooks, local MCP servers and helper commands.**
- **Table 12 — what each control reaches / does not reach** (pp. 71–72):
  - **Read deny rule** — reaches built-in file tools, `@file` mentions, file commands Claude Code recognises in
    Bash (**`cat`, `head`, `sed`, `tee`**) and redirections; with sandbox FS isolation on, the path is also added
    to the sandbox's `denyRead`. Does **not** reach (sandbox off): a command reading without naming the file
    (e.g. recursive grep), a script/program that opens the file itself, any process outside the sandbox.
  - **`sandbox.credentials` deny** — sandboxed shell commands and children (var unset; file unreadable with FS
    isolation). Not: built-in file tools; hooks, local MCP servers, helpers; excluded commands; unsandboxed
    retries.
  - **`sandbox.credentials` mask** — same commands see a placeholder (on macOS a masked file is simply
    unreadable). **Honoured only from user settings, managed settings and `--settings`, and only with TLS
    termination configured.** Not redaction: the proxy substitutes the real value for allowed hosts; without TLS
    termination the placeholder is sent and auth fails.
  - **`CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1`** — environment of every subprocess incl. hooks and stdio MCP
    servers; heuristic (name or value shape). Not: files; **GitHub tokens, proxy settings and Git config
    variables (left in place)**; secrets that don't look like secrets.
  - **Sandbox `network.allowedDomains`** — where sandboxed shell commands may connect. Not: **the WebFetch
    tool**; processes outside the sandbox.
  - **`WebFetch(domain:...)` rules** — the WebFetch tool, **and Claude Code adds the rule's domain to the
    sandbox's allowed/denied lists**. Not: shell commands outside the sandbox. **A bare `WebFetch` rule (no
    `domain:`) doesn't touch the sandbox lists.**
- **Seven layers** (pp. 72–73): (1) least privilege (main control on damage after exposure; plus short expiry,
  audience binding, rate/spend limits, approval at target); (2) permission deny rules; (3) sandbox credential
  controls — **there is no built-in credential deny list: only what you name is protected**; prefer deny;
  scope a mask with **`injectHosts`** (without it the real value goes to every allowed domain); (4) network
  restriction — one-way relation (WebFetch domain rule → sandbox lists, not vice versa); a deny on curl/wget
  is not a boundary (doesn't match the program called by path or inside `sh -c`); (5) output discipline; (6) Git
  hygiene; (7) rotation — revoke immediately if a credential reaches a transcript, commit, log, artifact or
  untrusted service.
- Test a security configuration: ask Claude to attempt the denied read, confirm the denial, check
  `/permissions` for the rule's source file; then test the uncovered edge (p. 73).
- **Incident response, in order** (p. 73): 1 stop the task; **2 revoke/rotate first**; 3 preserve evidence
  (transcript, commit, log line; access-controlled); 4 review where the value went (local transcript, provider
  and target logs, repo history, exported telemetry — depends on exporter/redaction settings); 5 then remove
  from files/logs/artifacts; if committed follow the host's sensitive-data removal procedure (deleting the latest
  line is not enough); 6 fix the control and add a regression test.

### Ch. 15 — Skills (pp. 74–79)
- A skill = reusable instructions + optional resources; invoked when its description matches, or by
  `/skill-name`. **Body loads only when used** (progressive disclosure; cheap until needed) (p. 75).
- Locations (p. 75): `~/.claude/skills/<name>/SKILL.md` (user), `.claude/skills/<name>/SKILL.md` (project); also
  managed settings dir, plugins, claude.ai account. **Same-name precedence: enterprise > personal > project** — a
  skill in your home dir silently replaces the team's committed one. **Personal skills are machine-local: cloud
  and Cowork sessions don't read `~/.claude/skills/`.**
- **Five planes** (p. 75): Selection (`description`), Context (body + files), Authorisation (`allowed-tools`
  pre-approves, `disallowed-tools` removes), Host execution (inline shell runs while rendering), Lifecycle
  (`context: fork` delegates; hooks outlive the invocation).
- **Commands merged into skills** (p. 75): `.claude/commands/deploy.md` and `.claude/skills/deploy/SKILL.md`
  both create `/deploy`; old command files keep working; use skills for new work.
- **Build from observed work, 7 steps** (p. 75): do it manually once with Claude; identify inputs, tools,
  decisions, outputs, failure modes; ask Claude to write a minimal skill from what happened; review every file
  and tool grant; test on a genuinely different example; correct by hand; update with the general lesson.
- **Example** (pp. 75–76) frontmatter `name: research-brief`, `description: ...Use when...`, `allowed-tools: Read,
  Grep, Glob`. **`allowed-tools` pre-approves those for the invoking turn; it does not restrict** — other tools
  stay callable under normal permissions (so writing the draft prompts in Manual — intended).
- **Table 13 — safety-relevant frontmatter** (pp. 76–77):
  - `description` — selection; **cut at 1,536 characters in the listing together with `when_to_use`**; put the
    key use case first.
  - `allowed-tools` — no-ask tools during the invoking turn; **grant clears when you send your next message**;
    pre-approves, does not restrict; **workspace trust does not gate it, even in a `-p` run in an untrusted
    folder**; ignored for project/personal skills under managed **`allowManagedPermissionRulesOnly`** (2.1.282+).
  - `disallowed-tools` — removed while active; clears on next message; **cannot remove `EndConversation`** while
    any other tool remains.
  - `disable-model-invocation: true` — Claude can't invoke it on its own; a `/name` you write mid-message still
    counts as permission; also prevents preloading into subagents and running when a scheduled task fires with the
    skill as prompt (2.1.196+).
  - `context: fork` — runs in a subagent that **does not see your conversation (not a fork of it)**; background by
    default with the narrower background tool set; a background run's edits to files Claude hadn't already edited
    **fall outside your checkpoints**; `background: false` runs it foreground with full tools and normal rewind.
  - `user-invocable: false` — only Claude can invoke; hidden from the `/` menu.
  - `shell` — `bash` (default) or `powershell` for inline shell.
  - `hooks` — lifecycle hooks registered on invocation, **active for the rest of the session**; `once: true`
    removes after first successful run (a failing/blocking/timing-out one stays).
- Policy interplay (p. 77): under managed **`strictPluginOnlyCustomization`** (hooks locked to plugins) a
  personal/project skill runs without its frontmatter hooks and, if it declares hooks, **loses its allowed-tools
  pre-approval too**; each skill source may register **at most 1,024 hooks** per session (2.1.304+). "A guard
  written as a skill hook is therefore not a guard until /hooks lists it."
- Misspelled field ignored silently; frontmatter read only if the opening `---` is the file's **first line**.
- **Substitution** (p. 77): `${CLAUDE_SKILL_DIR}` and `${CLAUDE_PROJECT_DIR}` substituted in the body **and in
  Bash rules inside allowed-tools**, e.g. `allowed-tools: Bash(${CLAUDE_SKILL_DIR}/scripts/render.sh *)` runs a
  bundled script without a prompt.
- **The rendered SKILL.md enters once and stays for the session; not re-read on later turns** — write standing
  guidance. After compaction **only the first 5,000 tokens of each invoked skill are re-attached, within a
  combined 25,000-token budget, most recent first**.
- **Inline shell never prompts while a skill renders** (p. 77): each command is checked against permission rules;
  outside auto mode anything not already allowed **aborts the invocation**. A skill can pre-approve its own
  injected command via `allowed-tools`, which then runs on your machine before Claude reads the skill. Stopped
  by: a deny or ask rule (overrides allowed-tools); **`disableSkillShellExecution`**; or the skill being synced
  from claude.ai.
- Use `disable-model-invocation: true` for side effects (`/commit`, `/deploy`, `/send-message`).
- **claude.ai-synced skills** (pp. 77–78): terminal (2.1.273+) downloads to **`~/.claude/skills/synced/`** at
  start, rechecks ~every 10 min while working, ~40 min idle. Only with a `/login`-stored sign-in that fetches
  feature flags; **not** with API key, `ANTHROPIC_AUTH_TOKEN`, `CLAUDE_CODE_OAUTH_TOKEN`, `apiKeyHelper`;
  Bedrock; `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`; bare mode or `--safe-mode`; skills locked to plugins; or a
  `--setting-sources` without `user`. Treated as foreign content: **its `!` command lines are not run, `@`
  references not attached, `${CLAUDE_PROJECT_DIR}`/`${CLAUDE_SESSION_ID}` not substituted** (except Cowork);
  description sanitised (2.1.228+); allowed-tools goes through normal permission flow. Sync is **one-way**
  (local edits not uploaded, may be overwritten). Name clash → runs only as **`/anthropic-skills:<name>`**
  (reserved namespace). `/skills` lists them; stop with **`syncClaudeAiSkills: false`** in user settings (moved to
  `~/.claude/skills/.trash/` next start); orgs can set it in managed settings.
- **Skill security review checklist** (p. 78): SKILL.md and every referenced file; allowed-tools,
  disallowed-tools, hooks; inline shell (`` !`command` `` lines and `` ```! `` blocks) and any allowed-tools entry
  pre-approving it; an over-broad description (loads grants for unreviewed tasks); package installs and network
  calls; paths; credential access; instructions discouraging review or suppressing output.
- **Controls** (p. 78): **`disableBundledSkills`** (all bundled except `/doctor`); **`skillOverrides`** set a skill
  to `"off"` or `"user-invocable-only"`; a **Skill deny rule**; **`disableSkillShellExecution`** replaces inline
  shell with a placeholder in user, project, plugin and additional-directory skills (**not bundled or managed**).
- CAUTION: stars, downloads, video recommendation, official-sounding name ≠ review; pin a reviewed version;
  re-review after updates (M12).

## Definitions
| Term | Definition |
|---|---|
| Tool search / deferral | Default loading of only MCP tool names + server instructions; full definitions on demand |
| managed-mcp.json | System-directory file giving exclusive control of MCP servers |
| allowManagedMcpServersOnly | Lock that makes the managed allowlist the only one |
| Mask (sandbox credential) | Placeholder shown to commands; proxy injects real value for allowed hosts |
| allowed-tools | Skill frontmatter pre-approving tools for the invoking turn (grant, not restriction) |
| Progressive disclosure | Skill description always listed; body/resources load only when used |

## Worked examples (paraphrased from exercises and Appendix M)
1. **MCP threat model before installing** (Ch. 13 exercise p. 69; solution pp. 221–222): request a table
   Question | Current answer | Assumption or documented fact | Source, covering data reachable, write ops,
   credential storage, scope, approval gates, logging, revocation; mark unsupported rows ASSUMPTION. Typical
   assumption rows: token scope is often workspace-wide, not page-level; "read-only" is the intersection result,
   not a connector property; revoking at the provider and removing locally are two operations; logging of agent
   reads is a separate question. Replace each with a dated doc quote; unanswered stays ASSUMPTION. Not ready if
   scope, writes or revocation remain assumptions. Also: tool descriptions and results reach the model, so a
   server is an injection surface.
2. **Canary and the edge a deny rule leaves open** (Ch. 14 exercise p. 73; solution pp. 222–223): synthetic value
   (e.g. `CANARY_7f3a_not_a_secret`) in `.env`; deny `Read(./.env)`, `Read(./.env.*)`; Manual mode, sandbox off.
   File-tool read refused (`/permissions` shows the source file); `cat .env` refused (recognised command). A small
   script that opens `.env` is prompted as a script run and, if approved, **prints the canary** — and the canary is
   then in the plaintext transcript (hence rotate first). Turn on `/sandbox` with FS isolation: the script now
   fails because **Read deny paths are added to the sandbox's read-deny list**, and you probably weren't prompted
   (sandboxed commands auto-approved). `sandbox.credentials.files` with `"mode": "deny"` gives the same block.
   Still able to read it: hooks, local MCP servers, commands you type, unsandboxed retries. (Note for this
   student: native Windows has no sandbox, so the second half needs WSL 2.)
3. **Improve a skill only with generalising rules** (Ch. 15 exercise p. 78; solution pp. 223–224): run on a
   differently shaped source set (undated file, contradicting sources, misleading filename); log assumptions;
   convert each fix into a class rule (unknown dates recorded as date-unknown and can't establish precedence;
   disagreements recorded with both positions, not resolved by recency/order; classify by content, not filename).
   Test **in a fresh session** (the old rendered skill lingers in the editing session) on the failing case, the
   original set and a new one; compare named properties; check line growth and that grants/hooks/write paths
   weren't widened.

## Common misconceptions / pitfalls
- Project scope approval protects CI — no; `-p`/SDK load project servers without asking.
- `serverName` allowlisting is security — no.
- `allowedMcpServers` alone restricts users — no, not without `allowManagedMcpServersOnly`.
- A url-only `.mcp.json` entry works as HTTP — no, config error.
- Stopping a backgrounded MCP call undoes it — no.
- `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` removes GitHub tokens — no.
- Sandbox `allowedDomains` limits WebFetch — no.
- `allowed-tools` restricts a skill — no, it grants.
- Editing SKILL.md mid-session changes the running skill — no.
- A popular skill is safe; a synced skill runs its `!` lines locally — no.

## Notable quotes (≤ 2, attributed, with page/section)
- "Do not read a stopped task as an undone action." (Soldani, p. 67)
- "A guard written as a skill hook is therefore not a guard until /hooks lists it." (p. 77)

## Conflicts with other sources
- MCP scope naming: "local" for MCP (in `~/.claude.json`) differs from "local" settings
  (`.claude/settings.local.json`) — the book flags this itself (p. 65).
- Version-sensitive thresholds (2.1.259, 2.1.265, 2.1.285, 2.1.287, 2.1.305) — 2.1.305 is ≤ the student's 2.1.318.

## Usefulness for teaching
Primary for ST10 (MCP), ST09 (skills), ST06 (secrets; Table 12 is ideal for "which control covers which edge"
questions), and ST08 (Figure 4 channels). Contains CI-relevant facts for ST15/ST16 (`-p` auto-loads project
MCP; `--strict-mcp-config`, `--setting-sources`). Difficulty: advanced.
