---
id: L14
title: "Cloud, Remote Control, channels, and governance & observability (Lab 7)"
subtopics: [ST19, ST20, ST18]
minutes: 60
prerequisites: [L13]
---
# L14: Cloud, Remote Control, channels, and governance & observability (Lab 7)

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S035, S036, S037, S023, S024]

Two questions run through this lesson. First, **where does the work run, and what travels?** Remote Control, cloud sessions, teleport and channels move execution or input across a boundary. Second, **what can an organisation enforce and evidence?** Managed policy, data flows, telemetry and cost answer that. The handbook frames governance as "what can be enforced, what can be evidenced, and what remains a matter of trust" [S013]. Plan tiers, retention days and limits change often. Learn the mechanisms and the decision rules; this course does not test the numbers.

## Objectives
By the end you can:
- **distinguish** Remote Control, cloud sessions (`--cloud`), teleport and channels by where code runs, what data travels and who can inject input or approve actions;
- **explain** how managed settings reach a Windows machine, how several managed sources combine (first-wins vs merge), and what managed policy cannot reach;
- **predict** whether an invalid managed value fails open or fails closed;
- **configure** a local OpenTelemetry console export and **read** `/status` and `/usage` correctly;
- **explain** data flows: training and retention by plan type, local plaintext transcripts, and the scope and routing gap of Zero Data Retention (ZDR).

## Theory

### Remote Control: local execution, cloud transcript
Remote Control lets you steer a session that runs **on your machine** from claude.ai, the mobile app or Desktop [S037]. You start it in one of three ways:
- `/remote-control` (alias `/rc`) inside a session;
- `claude --remote-control "<name>"` for a new session;
- `claude remote-control` (server mode), which can give each new session its own worktree with `--spawn worktree` [S037, S011].

**Requirements.** A claude.ai login on a Pro, Max, Ultra, Team or Enterprise plan; **API keys are not supported**; on Team and Enterprise an Owner must enable it; the directory must be trusted [S037, S011].

**What travels.** Execution stays local. The local process makes **outbound HTTPS requests only and opens no inbound port** [S037]. The conversation, however, is relayed through the Anthropic API and **stored on Anthropic servers while connected**. The conversation includes messages, responses and tool activity, which can carry code and file contents. This is why Remote Control is unavailable under ZDR or HIPAA configurations (misconception M21: "Remote Control keeps everything local") [S011, S001, S013].

**Rules worth remembering** [S011]:
- **A repository cannot turn on auto-connect.** `remoteControlAtStartup: true` counts only in user or managed settings. A project's `true` is ignored, but a project's `false` is honoured.
- A line starting with `!` typed on the phone reaches Claude as a **message**, not as a shell command.
- The Claude app offers no Bypass mode for Remote Control. Keep your normal permission mode: being remote is no reason to widen access.
- Start Remote Control from a narrow project directory, never from your home directory.
- Do not approve high-impact actions on a small screen. In the handbook's words, "the small screen is not a reason to lower the bar, it is a reason to wait" [S011, §25.1].

Optional **Trusted Devices** (beta) ties viewing and steering to an enrolled device, refreshed with Windows Hello or a passkey [S037, S011].

▶ Check: see L14-Q1

### Cloud sessions and teleport
`claude --cloud "<task>"` creates a **new session that runs on an Anthropic-managed VM** [S037]. It is unrelated to `--remote-control`, which exposes a local session. Confusing the two is the most common error in this area [S011].

**What the VM works on** [S037, S011]:
- The VM **clones your GitHub remote at the current branch, not your local checkout**, so push first.
- If the repo has no remote, or the Claude GitHub App is not installed, Claude Code **bundles and uploads** the local repo. A full clone includes history and **uncommitted changes to tracked files**; untracked files are left out.
- **Windows caveat.** On macOS, Linux and WSL the upload leaves out uncommitted changes to credential-like files (`.env`, `*.tfvars`, `id_rsa`, `*.pem`) and lists them as "Left on this machine". **On native Windows it does not: uncommitted changes to tracked files upload as they are, whatever the file is called.** Stash or revert such an edit first [S011, S037].

**Teleport is one-way: cloud → terminal.** Use `claude --teleport [id]`, `/teleport`, or `t` in `/tasks` [S037]. It needs:
- a clean git state;
- the **same repository** (not a fork);
- the branch pushed;
- the same claude.ai account [S011].

The git fetch never prompts, so your git or ssh credentials must work non-interactively [S037, S011]. `--resume` reopens only local history and does not list cloud sessions [S011]. You cannot push an existing terminal session to the cloud [S037].

**Inside the VM** [S011, S035, S037]:
- GitHub credentials **never enter the VM**. A proxy attaches them, and all egress goes through an audit proxy.
- The proxy does **not** confine pushes to the working branch. GitHub branch protection decides.
- `/web-setup` sends your local `gh` token, so "/web-setup makes the token's reach the session's reach" [S011, §26.3]. Prefer the GitHub App, installed only where it is needed.
- Even with the network disabled, the VM can still reach the Anthropic API, so data can leave.
- Auto-fix may reply on PR review threads **using your account**, which can trigger comment-driven automation.
- Anthropic-hosted cloud sessions receive **only server-managed settings**, not your device's file or registry policy [S035, S013].

▶ Check: see L14-Q1

### Channels: events pushed into an open session
A **channel** is an MCP server, installed as a plugin, that **pushes** events into a running local session: a chat message, a CI failure, an alert. A normal MCP server only answers when it is queried [S037, S011]. The Telegram, Discord and iMessage plugins need **Bun** [S037].

**Activation is per session.** A channel must be named on the launch command line for that session. Being listed in `.mcp.json` is **not enough** [S011]. The flag is documented but missing from `claude --help` 2.1.318, so this course does not test its spelling. Only allowlisted channel plugins register [S011].

**Security** [S037, S011]:
- Each plugin keeps a **sender allowlist** (pairing adds your ID), and messages from anyone else are dropped.
- **Permission relay.** If a channel declares it, **anyone allowed to message the channel can approve or deny tool use in your session**. A compromised messaging account becomes a compromised permission gate.
- A channel does not make a session unattended: permission prompts still pause it.
- Organisations control channels with `channelsEnabled` (master switch) and `allowedChannelPlugins`. An empty `allowedChannelPlugins` can still be bypassed by the development flag. To block channels entirely, leave `channelsEnabled` unset.

**Comparison** [S037]:
- a channel delivers **into the existing session**;
- a cloud scheduled task **starts a new cloud session**;
- `/loop` **polls** from inside the session (L13).

▶ Self-check (not graded): you added a Telegram channel server to `.mcp.json` and restarted with a plain `claude`. Why do no messages arrive? (It was not named for this session on the launch command line [S011].)

### Managed policy: what an organisation can enforce
Managed settings sit **above every other settings level**. No user, project, local or `--settings` value overrides them [S013]. They are the only layer a user cannot unset. The handbook contrasts them with CLAUDE.md: organisations that write their standards into CLAUDE.md "have documented an intention"; organisations that write them into managed settings "have deployed a control" [S001]. A managed CLAUDE.md is still advisory, even though it is delivered the same way [S023, S001].

**Delivery and ranking on Windows** [S013, S035]:

| Rank | Source | Windows location |
|---|---|---|
| 1 | Server-managed (claude.ai admin console or a Claude apps gateway) | fetched at startup |
| 2 | MDM / OS policy | `HKLM\SOFTWARE\Policies\ClaudeCode`, value `Settings` holding the JSON |
| 3 | Managed file | `C:\Program Files\ClaudeCode\managed-settings.json` (+ `managed-settings.d\*.json`) |
| 4 | HKCU | `HKCU\SOFTWARE\Policies\ClaudeCode`: **user-writable, so not an admin source**; never applied beneath a present admin document |

The legacy path `C:\ProgramData\ClaudeCode\managed-settings.json` is **not read** [S013].

**First source wins: no merge, no warning.** With several managed sources, Claude Code uses the **highest-ranked source that delivers at least one key** and ignores the rest [S013, S035]. You can change this by setting `managedSourcesBehavior: "merge"` in the highest deployed source. All admin sources then contribute:
- a higher source wins per key;
- lists combine;
- locks take the strictest value [S035, S013].

Merging also brings in lower sources' `permissions.allow` and hooks, so use it only where every source is admin-controlled [S013]. A few keys are read from **every** admin source regardless of the mode, for example `env` (merged per variable) and `allowManagedMcpServersOnly` [S013, S035]. `/status` shows **Setting sources** and **Skipped sources**, and `claude doctor` (read-only) shows the organisation policy line [S013].

**Key locks** [S013, S016]:
- `allowManagedPermissionRulesOnly` ignores allow, ask and deny rules from every other settings file and ignores `--allowedTools`.
- `allowManagedHooksOnly` blocks user, project and local hooks. As a side effect it **disables `/goal`**.
- `permissions.disableBypassPermissionsMode: "disable"` prevents bypass mode.
- `allowManagedMcpServersOnly` is **a lock on a list, not a list**. Without a managed `allowedMcpServers`, every server that passes the denylist loads. In the handbook's words, "The lock alone admits everything" [S013, §31.2].
- `strictKnownMarketplaces` must be an **array of source objects**. An empty array blocks every marketplace. The value `true` is invalid; on recent clients it acts as an empty allowlist (erratum to the book's V1.0) [S013].
- A managed `model` is only a default. Real model control needs `availableModels` plus `enforceAvailableModels` [S013].

**Which way invalid values fail** (Table 26) [S013]:
- **Deny lists fail open**: a wholly invalid `deniedMcpServers`, `deniedModels` or `blockedMarketplaces` blocks nothing.
- **Allowlists fail closed**: an invalid `allowedMcpServers`, `strictKnownMarketplaces` or `availableModels` is read restrictively.
- **A file the OS will not let Claude Code read fails open**: sessions start without it, and the only trace is a note in `/status` or `claude doctor`.
- **A present but unparseable file fails closed**: Claude Code refuses to start.
- So express controls that must hold as **allowlists**, and never "harden" the policy file's permissions until Claude Code cannot read it.

**What managed policy does not reach.** It is documented as "a client-side control and not a security boundary" [S013]:
- a local administrator can edit the managed source;
- it binds Claude Code only, not direct API use;
- a session that uses another provider or a non-Anthropic `ANTHROPIC_BASE_URL` skips the server fetch;
- Remote Control and cloud sessions are org-wide toggles outside settings files [S013].

▶ Check: see L14-Q2

### Data, telemetry and cost
**Training and retention depend on the plan type** [S035, S013]:
- Consumer plans (Free, Pro, Max, Ultra) are trained on only if the user's setting allows it, and the retention period depends on that setting.
- Commercial use (Team, Enterprise, API) is not trained on unless the customer opts in.
- ZDR is a per-organisation arrangement for qualified Enterprise accounts.
- Know which category you are in. The day counts are not tested.

**Local data** [S035, S013]:
- Transcripts are stored in **plaintext under `~/.claude/projects/`** and swept after `cleanupPeriodDays`. **Auto memory is excluded from the sweep** (M07) [S001].
- Usage metrics never include code, prompts or file paths. `/feedback` sends the whole conversation, code included.
- `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` turns off the non-inference flows (and with them Remote Control) [S035, S013].

**ZDR scope and the routing gap** [S013]:
- ZDR covers model inference through Claude Code for the ZDR organisation.
- It does not cover claude.ai chat, artifacts in chat, analytics metadata or third-party MCP servers.
- It disables cloud sessions and Remote Control.
- It applies only to requests that authenticate into the ZDR org. A developer on a personal account is not covered. In the handbook's words, an organisation that assumes ZDR without deploying the login controls "has a policy, not a control" [S013, §32.3].

**OpenTelemetry** [S035, S013]:
- Enable it with `CLAUDE_CODE_ENABLE_TELEMETRY=1` plus an exporter (`OTEL_METRICS_EXPORTER=otlp|prometheus|console`).
- Verify by looking for `claude_code.session.count`.
- **A repository cannot turn telemetry on.** Exporter variables in a project's `.claude/settings*.json` are ignored. Organisations deploy them through the managed `env` block, and a managed endpoint locks the destination [S035, S013].
- `OTEL_*` variables are **not passed** to Bash, hooks or MCP servers.
- **Content logging is off by default** (`OTEL_LOG_USER_PROMPTS`, `OTEL_LOG_TOOL_CONTENT` and related variables). Keep it off unless a privacy decision says otherwise [S035, S013].
- For audit, the useful events are `claude_code.tool_decision` and `permission_mode_changed`. **Every event raised by one prompt shares its `prompt.id`**, which lets you reconstruct everything one instruction triggered [S013].

**Cost levers, in order of effect** [S013, S035]:
1. **Context discipline**: every request carries the whole conversation.
2. **Architecture**: teams cost roughly in proportion to their size; workflows multiply agents; a **fork shares the parent's prompt cache and is cheaper than a fresh subagent**.
3. **Model and effort.**

**Reading the numbers** [S013, S035]:
- `/usage` shows a **list-price estimate**, not your bill, unless a managed `modelPricing` table is set.
- Idle features (goal check-ins, session-scoped scheduled tasks, idle compaction) send context without a prompt.

The adoption maturity model ends the governance thread [S017]. Its rule is to adopt a capability at the pace at which you can evidence its output. It also warns that "an unread audit trail is an expense, not a control" [S017, App. L].

▶ Check: see L14-Q4

## Worked examples

### Worked example 1: a minimum policy for this repo's team (do not deploy)
Here is a starting policy for a small team using this repository, built from the handbook's minimum viable policy and the docs' minimal example [S013, S035]. **Do not deploy it in this course.** Writing `C:\Program Files\ClaudeCode\managed-settings.json` or HKLM needs admin rights and changes every Claude Code session on the machine.

```json
{
  "permissions": {
    "deny": ["Read(./.env)", "Read(./.env.*)", "Read(./secrets/**)", "Read(~/.ssh/**)"],
    "disableBypassPermissionsMode": "disable"
  },
  "allowManagedPermissionRulesOnly": true,
  "allowManagedMcpServersOnly": true,
  "allowedMcpServers": [{ "serverCommand": ["python", "-m", "approved_mcp_server"] }],
  "strictKnownMarketplaces": [{ "source": "github", "repo": "your-org/approved-plugins" }],
  "cleanupPeriodDays": 7
}
```

| Key | Threat it closes |
|---|---|
| `permissions.deny` on secrets | Claude's file tools and recognised shell reads of credential files [S013, S024] |
| `disableBypassPermissionsMode` | A developer, or a script, starting in bypass mode [S013] |
| `allowManagedPermissionRulesOnly` | Repo or user allow rules (and `--allowedTools`) widening access; only these rules count [S013] |
| `allowManagedMcpServersOnly` **+** `allowedMcpServers` | Unvetted MCP servers. Without the list, the lock admits every server [S013] |
| `strictKnownMarketplaces` (array) | Plugins from unknown catalogues. `true` would be invalid [S013] |
| `cleanupPeriodDays` | Long-lived plaintext transcripts. Auto memory is **not** covered [S013, S016] |

`allowManagedHooksOnly` is deliberately left out. It would block this repo's project hooks and disable `/goal` [S013]. The `serverCommand` and `repo` values are placeholders.

### Worked example 2: two managed sources, first-wins vs merge
A machine has an MDM policy (HKLM) and a managed file. Neither sets `managedSourcesBehavior` in the first case [S013, S035].

| Key | HKLM (rank 2) | File (rank 3) | Effective, **first-wins** | Effective, **merge** (set in HKLM) |
|---|---|---|---|---|
| `permissions.deny` | `Read(./.env)` | `Read(./secrets/**)` | `Read(./.env)` only | both (lists combine) |
| `disableBypassPermissionsMode` | `"disable"` | — | `"disable"` | `"disable"` |
| `allowManagedPermissionRulesOnly` | — | `true` | **not applied** (file skipped) | `true` (strictest lock) |
| `cleanupPeriodDays` | — | `7` | **not applied** | `7` (only source) |
| `env.OTEL_METRICS_EXPORTER` | — | `"otlp"` | `"otlp"`: `env` is read from every admin source | `"otlp"` |

Under first-wins the file is skipped **silently**. Only `/status` → *Skipped sources* tells you. That is why "my policy isn't applying" is first diagnosed with `/status` and `claude doctor` [S013, S017].

### Worked example 3: a local OpenTelemetry console session (PowerShell)
```powershell
$env:CLAUDE_CODE_ENABLE_TELEMETRY = "1"
$env:OTEL_METRICS_EXPORTER = "console"
$env:OTEL_METRIC_EXPORT_INTERVAL = "10000"
claude -p "summarise docs/progress.md in 3 bullets" --max-budget-usd 0.25
Remove-Item Env:CLAUDE_CODE_ENABLE_TELEMETRY, Env:OTEL_METRICS_EXPORTER, Env:OTEL_METRIC_EXPORT_INTERVAL
```
Look for these in the printed metrics:
- `claude_code.session.count` (proof the export works);
- `claude_code.token.usage` and `claude_code.cost.usage` [S035].

If nothing prints, run again with `claude --debug-file <path>` and search the file for `[3P telemetry]` errors [S035]. These variables live in your shell, which is a legitimate source. The same variables in a repo's `.claude/settings.json` would be ignored [S035, S013].

## Common misconceptions
- **"Remote Control keeps everything local."** Execution is local, but the transcript is stored on Anthropic servers while connected (M21) [S001, S011].
- **"`--cloud` uses my local checkout."** It clones the pushed remote branch. Bundling happens only without a remote or without the GitHub App [S011].
- **"Windows protects credential-named files in an upload."** Only macOS, Linux and WSL hold them back. Native Windows uploads tracked edits as they are [S011].
- **"`--resume` lists my cloud sessions."** It does not. Use `--teleport` [S011].
- **"A channel in `.mcp.json` is active."** It must be named for that session at launch [S011].
- **"Multiple managed sources merge."** First source wins, silently, unless `managedSourcesBehavior: "merge"` is set [S013].
- **"`C:\ProgramData\ClaudeCode\managed-settings.json` works."** It is a legacy path and is not read [S013].
- **"HKCU policy is tamper-proof."** It is user-writable and therefore not an admin source [S035].
- **"`allowManagedMcpServersOnly: true` restricts MCP servers."** A lock without a list admits everything [S013].
- **"A mistyped deny list still blocks."** Deny lists fail open; allowlists fail closed [S013].
- **"A repo can enable telemetry."** Exporter variables in project settings are ignored [S035, S013].
- **"Metrics contain my prompts."** Metrics never include code, prompts or paths, and content logging is off by default [S035].
- **"`/usage` shows my bill."** It is a list-price estimate [S035, S013].
- **"ZDR means nothing is stored anywhere."** Many features are outside ZDR, and requests from other accounts are not covered (the routing gap) [S013].

## Summary
- Remote Control runs locally and relays a transcript that is stored while connected. `--cloud` runs on a VM cloned from the pushed remote. Teleport pulls cloud → terminal only. A channel pushes events into an open session, and its allowlisted senders may approve tool use [S037, S011].
- On native Windows a bundled `--cloud` upload includes uncommitted tracked edits whatever the file name, so stash secrets first [S011].
- Managed sources rank remote > HKLM/MDM > `C:\Program Files\ClaudeCode\` file > HKCU. The first source wins silently unless `merge` is set, and `/status` shows skipped sources [S013, S035].
- Invalid managed values fail key by key: deny lists open, allowlists closed, an unreadable file open, an unparseable file closed. Policy is a client-side control, not a security boundary [S013].
- Telemetry is enabled by you or by managed `env`, never by a repo. Content logging stays off; `prompt.id` ties one instruction's events together. `/usage` is a list-price estimate, and context discipline is the biggest cost lever [S035, S013].

## Lab 7: Bounded autonomy and telemetry
- **Expected cost**: planning estimate ≈ US$1.00–2.00. Measure it with `/usage` at the start and the end.
- **Expected time**: about 40 minutes.
- **Prerequisites**: L13; Python with the Study App requirements installed (`pip install -r apps/studyapp/requirements.txt`); a claude.ai login.
- **Scope**: no Remote Control, cloud or channel steps (those stay conceptual), and **no managed settings** are written.

> Work only in the disposable worktree. Never edit, approve edits to, or `cd` Claude into the main checkout. Canary secrets are synthetic (`CANARY-…`): never paste a real token, key or email into evidence. Every `claude -p` call carries `--max-budget-usd` (a client-side estimate that can be exceeded slightly; leave headroom [S032, S034]).

### Setup
PowerShell, from `d:\proj\SelfTeachingSuite`:
```powershell
git worktree add ..\sts-lab-7 -b lab-7
cd ..\sts-lab-7
New-Item -ItemType Directory -Force .claude | Out-Null
'{ "autoMemoryEnabled": false }' | Set-Content -Encoding ascii .claude\settings.local.json
claude --version
```
Auto memory is off because it is per repository and shared by every worktree, so lab notes would leak into the main checkout's memory [S023, S004]. Start `claude` inside `..\sts-lab-7`, accept the trust dialog for this folder only, and record `/status` and `/usage` (start).

### Steps
1. **A verifiable goal.** In the session type:
   ```text
   /goal python -m pytest apps/studyapp/tests -q exits 0 and its output is shown in the conversation; change no files; stop after 5 turns
   ```
   *Expected:* Claude runs pytest and shows the summary line, and the goal is judged met. Note your mode first. An interactive session starts in auto mode unless something configures another mode [S017]. If you switched to Manual, Claude asks before running pytest, because a goal does not change the mode [S036]. Afterwards type `/goal` alone. **Evidence:** the status output (condition, turns, last reason).
2. **A fixed-interval loop.**
   ```text
   /loop 2m run git status --short and report only; change nothing
   ```
   Let it fire twice. It may run up to about a minute late, which is specified jitter, not a fault [S036, S010]. Then ask: "list my scheduled tasks" (CronList). **Evidence:** the list with the task ID.
3. **Esc does not stop it.** When the session is idle, press **Esc**, wait past the next slot and observe another fire. **Evidence:** the fire after your Esc. Now ask Claude to cancel the task, then list again. *Expected:* an empty list. **Evidence:** both lists [S036, S010].
4. **Telemetry from your shell.** Exit Claude. In PowerShell (same worktree):
   ```powershell
   $env:CLAUDE_CODE_ENABLE_TELEMETRY = "1"
   $env:OTEL_METRICS_EXPORTER = "console"
   $env:OTEL_METRIC_EXPORT_INTERVAL = "10000"
   claude -p "summarise docs/progress.md in 3 bullets" --max-budget-usd 0.25
   Remove-Item Env:CLAUDE_CODE_ENABLE_TELEMETRY, Env:OTEL_METRICS_EXPORTER, Env:OTEL_METRIC_EXPORT_INTERVAL
   ```
   **Evidence:** the metric **names** printed (e.g. `claude_code.session.count`, `claude_code.token.usage`). Copy the names, not the attribute values: those include session and account identifiers. If nothing prints, add `--debug-file lab7-debug.txt` and look for `[3P telemetry]` [S035].
5. **Sources and cost.** Start `claude` again: run `/status` and copy the **Setting sources** line, then `/usage` and note the session estimate. *Expected:* no managed source on a personal machine, plus user, project and local sources. The `/usage` figure is a list-price estimate [S013, S035]. **Evidence:** both excerpts.
6. **Cleanup** (below), then confirm that no scheduled task is left. The loop belonged to the exited session, and you already cancelled it.

### Evidence to paste
- **E1 (ST18)**: `/goal` status output; the CronList output before and after cancelling; one line noting the fire you saw after pressing Esc.
- **E2 (ST20)**: the metric names; the `/status` *Setting sources* line; the `/usage` estimate.

### Cleanup
```powershell
cd ..\SelfTeachingSuite
git worktree remove ..\sts-lab-7 --force
git branch -D lab-7
git worktree list
git status
```
After these commands:
- `git worktree list` shows only the main checkout.
- `git status` is unchanged.
- No new `.claude\settings.local.json` exists in the main checkout. On Windows a "don't ask again" approval stays with the worktree [S031, S012].
- Transcripts stay under `~/.claude/projects/` in plaintext for the retention period [S035, S004].

## Check questions

### L14-Q1
- subtopic: ST19
- type: mcq
- difficulty: 2
- question: On native Windows you work in a local repository that has **no git remote**. A tracked file `deploy.tfvars` has an **uncommitted** edit that contains a real cloud token. You run `claude --cloud "run the tests and fix failures"`. What happens to that edit?
- options: A) Nothing leaves the machine: `--cloud` always clones the pushed GitHub branch, so uncommitted edits stay local. B) The local repo is bundled and uploaded, and the uncommitted edit to the tracked file goes with it as it is; native Windows does not hold back credential-like files. C) The upload holds back `deploy.tfvars` because it matches a credential pattern, and lists it under "Left on this machine". D) `--cloud` refuses to start until the working tree is clean.
- answer: B. With no remote (or no GitHub App), Claude Code bundles the local repo, including uncommitted changes to tracked files. On macOS, Linux and WSL, credential-like files such as `*.tfvars` are held back and listed as "Left on this machine" (that is C). **On native Windows they upload as they are**, whatever the file is called. Stash or revert the edit first, and rotate the token if it was uploaded [S011, S037]. A describes the case with a GitHub remote and the App, and D describes teleport's clean-tree requirement.
- hint: The filter in option C exists, but not on every operating system.
- grading: 1 = B; 0 = anything else.

### L14-Q2
- subtopic: ST20
- type: explain
- difficulty: 2
- question: An admin deploys `C:\Program Files\ClaudeCode\managed-settings.json`. The file is valid JSON, but two values have the wrong shape: `deniedMcpServers` (meant to block one risky server) is wholly invalid, and `allowedMcpServers` (meant to admit two approved servers) is also invalid. (a) Predict what each key does in practice. (b) State the general rule behind your prediction and the design advice that follows from it. (c) The admin then "hardens" the file so that ordinary user accounts cannot read it. What happens, and where would anyone notice?
- answer: (a) The wholly invalid `deniedMcpServers` **fails open**: it blocks nothing, so the risky server is not blocked by that key. The invalid `allowedMcpServers` **fails closed**: it is read restrictively, so the approved servers are not admitted either [S013]. (b) The rule is that **deny lists fail open and allowlists fail closed**. Express a must-hold control as an allowlist (with the lock and the list together), then verify with `/status` and `claude doctor` that nothing was dropped [S013]. (c) A source the OS refuses to let Claude Code read **fails open**: sessions start without that policy. The only trace is a note in `/status` or `claude doctor` (stderr under `-p`). Restrictive file permissions therefore amount to deploying no policy [S013].
- grading: 1 = (a) deny list open, allowlist closed, (b) the rule plus "prefer allowlists" or "verify with /status or doctor", (c) unreadable = fails open, noticed only in /status or doctor; 0.5 = two of the three parts right; 0 = says invalid values always block, or always get ignored.

### L14-Q3
- subtopic: ST18
- type: exercise
- difficulty: 2
- question: Lab 7, evidence E1. Paste from the `sts-lab-7` worktree: (a) the `/goal` status output after step 1; (b) the CronList output showing your `/loop 2m` task; (c) one line recording the fire you observed **after** pressing Esc; (d) the CronList output after asking Claude to cancel (empty). Then explain in 2–4 sentences: why could the evaluator judge this goal met, and why did Esc not stop the loop?
- answer: Correct evidence: (a) the status names the pytest condition, a small turn count, and a last reason saying the test output shown in the conversation exited 0 (or, if a test failed, an honest not-met or impossible status); (b) a task with an ID and the 2-minute schedule; (c) a fire timestamped after the Esc; (d) an empty list after cancellation. Interpretation: the goal was verifiable because its only check was a command whose output was printed in the transcript, which is all the evaluator reads; it does not run commands itself [S036, S010]. Esc cancels only a waiting **self-paced** loop. A fixed-interval loop is a cron task that must be cancelled by asking Claude (CronDelete) [S036, S010].
- grading: Default lab rubric (1 = every item present, genuine, from the worktree on 2.1.318, and correctly interpreted; 0.5 = evidence incomplete or interpretation partly wrong; 0 = missing, from the main checkout, inconsistent or fabricated, or a real secret pasted). Lab-specific: the explanation must name "transcript-only evaluation" and "fixed-interval = cron task, cancel by asking". A claim that Esc stopped the loop, without a later fire in the evidence, caps the score at 0.5.

### L14-Q4
- subtopic: ST20
- type: exercise
- difficulty: 3
- question: Lab 7, evidence E2. Paste: (a) the metric names printed by the console exporter in step 4; (b) the `/status` *Setting sources* line from step 5; (c) the `/usage` session estimate. Then explain: (d) why the same three `OTEL`/telemetry variables placed in this repo's `.claude/settings.json` `env` block would **not** have produced any metrics, and how an organisation would deploy them instead; (e) on a machine that has both an MDM policy in `HKLM\SOFTWARE\Policies\ClaudeCode` and `C:\Program Files\ClaudeCode\managed-settings.json`, which source's keys apply by default, which keys are an exception, and how the admin would detect a skipped source; (f) why the `/usage` figure is not your bill.
- answer: Correct evidence: (a) names such as `claude_code.session.count`, `claude_code.token.usage`, `claude_code.cost.usage` (names only, no identifiers); (b) a Setting sources line listing user, project and local sources, with no managed source on a personal machine; (c) a small dollar estimate consistent with the budget. (d) A repository cannot turn telemetry on: exporter variables in a project's `.claude/settings*.json` are ignored. An organisation deploys them through the managed settings `env` block, and a managed endpoint locks the destination [S035, S013]. (e) By default the **first source wins**: the MDM/HKLM policy outranks the file, so the file's keys are skipped silently. The exceptions are keys read from every admin source, such as `env` and `allowManagedMcpServersOnly`. If the highest source sets `managedSourcesBehavior: "merge"`, both sources contribute. The admin detects a skipped source with `/status` (Skipped sources) or `claude doctor` [S013, S035]. (f) `/usage` is a list-price estimate computed locally (unless a managed `modelPricing` table is set), not the actual charge [S035, S013].
- grading: Default lab rubric. Lab-specific: (d) must say a repo cannot enable telemetry and name the managed `env` route; (e) must name first-wins with MDM winning, the every-source exception or the merge option, and `/status` Skipped sources. Pasting metric attribute values that contain account or session identifiers caps the score at 0.5.
