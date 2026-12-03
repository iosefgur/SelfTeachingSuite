---
id: L08
title: "MCP servers, plugins and the supply chain (Lab 4)"
subtopics: [ST10, ST11, ST08, ST09]
minutes: 60
prerequisites: [L07]
---
# L08: MCP servers, plugins and the supply chain (Lab 4)

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S028, S029, S024, S027]

## Objectives
By the end you can:
1. **Add** MCP servers by transport and scope, and **resolve** which definition wins (local > project > user > plugin > connectors; managed above all; whole entry, no merging).
2. **Explain** project-server approval versus workspace trust, why `claude -p`, the Agent SDK and cloud sessions load `.mcp.json` servers without asking, and **harden** a run with `disabledMcpjsonServers`, `--strict-mcp-config` or `--setting-sources`.
3. **Explain** tool search (deferred definitions), output limits as a concept, credential-variable blanking in remote `url`/`headers`, and `requiresUserInteraction`.
4. **Build**, validate and load a plugin (manifest, layout, namespacing, `--plugin-dir`), and **explain** marketplaces and install scopes.
5. **Apply** the plugin installation gate, including mods and the built-in guard, and **describe** the removal procedure.

## Theory

### MCP basics and scopes
MCP (Model Context Protocol) connects Claude Code to external tools and data through servers [S028]. A server is reached over one of four transports [S028, S005]:
- **http** (streamable HTTP): the recommended transport for remote servers. In JSON, `"type": "http"`.
- **sse**: deprecated. If you add a server with `--transport http`, Claude Code tries HTTP first and falls back to SSE.
- **stdio**: a local process. In `claude mcp add … --transport stdio <name> -- <command> [args]`, everything after `--` is passed to the server untouched; without the `--`, the server's own flags would be parsed as Claude's.
- **ws** (WebSocket): persistent and bidirectional, with header-only authentication.

A JSON entry with no `type` is read as stdio, so **an entry with a `url` but no `type` is a configuration error** and is skipped with a message [S028, S005].

**Scopes** [S028, S005]:

| Scope | Loads in | Shared? | Stored in |
|---|---|---|---|
| local (default) | the current project | no | `~/.claude.json`, under that project's path |
| project | the current project | yes, via version control | `.mcp.json` at the project root |
| user | all your projects | no | `~/.claude.json` |

MCP's "local" scope is **not** `.claude/settings.local.json`: a local-scoped server lives in your home folder [S028, S005].

**Precedence.** When one name is defined in several places, the server connects once and takes the **whole entry** from the highest source, **without merging fields**: local, then project, then user, then plugin-provided servers, then claude.ai connectors. Managed `managedMcpServers` entries rank above all of them [S028, S005]. Scopes are matched by name; plugin and connector duplicates are matched by endpoint [S028, S005].

**Five separate questions.** "Is this server safe?" hides five questions [S005]:
1. *Configuration*: where is the definition, and which one wins?
2. *Activation*: is it allowed to load in this session?
3. *Identity*: which account authenticates, and what may that account do at the provider?
4. *Tool authority*: which tools may Claude call, with what approval?
5. *Verification*: was the effect at the far end the intended one?

Scopes and approval settle only the first two [S005].

▶ Check: see L08-Q1

### Approval, trust and headless runs
In an interactive session, a server from `.mcp.json` shows **Pending approval** until you approve it. A rejection is recorded in `disabledMcpjsonServers` [S005, S028]. From 2.1.196, approvals are read only from settings files that are not checked in until you trust the workspace, so **a cloned repository cannot approve its own servers**: an `enableAllProjectMcpServers` or `enabledMcpjsonServers` committed in its `.claude/settings.json` is ignored in an untrusted folder [S005].

**The headless gap.** `claude -p`, Agent SDK sessions and some cloud sessions **connect `.mcp.json` servers without prompting** [S028, S005, S017 N5]. `claude -p` never shows the trust dialog: it skips the project's allow rules with a "workspace has not been trusted" warning, but the project's MCP servers still connect and its settings hooks still run [S024]. The handbook's summary: a pipeline that checks out a branch and runs `claude -p` in it "connects whatever that branch's .mcp.json names." (S005, p. 66) Hardening options [S028, S005, S024]:
- `disabledMcpjsonServers` keeps a named server out, in every mode;
- `--setting-sources user` (SDK: `settingSources` without project) excludes the project's settings;
- `--strict-mcp-config` loads only the servers you pass with `--mcp-config`;
- `--bare`, and `--settings '{"disableAllHooks": true}'` for the hooks.

**What a server is.** A remote server runs elsewhere and sees what you send it. **A stdio server is a program running on your machine, as you**: approving its definition does not constrain what the process does [S005]. Pin the version (or digest) of what a stdio entry runs, because an `npx` command without a version runs whatever is published that day [S005]. One more side effect to know: `claude mcp list` health-checks servers by connecting, so it **starts every approved stdio server** as a local process [S017].

▶ Check: see L08-Q3

### Context, credentials and output
**Tool search.** By default only tool *names* and server instructions load at session start; full tool definitions are fetched when needed [S028, S005, S021]. So "every MCP tool always costs context" is wrong (misconception M10) [S001, S017]. It is not universal: it can be turned off, a session that denies `ToolSearch` or leaves it out of `--tools` loses it, and a server can mark tools to load upfront [S028, S005]. Measure with `/context` rather than guess [S001]. Connected servers still cost their names and instructions every turn, so turn unused ones off in `/mcp`; the handbook adds that the better reasons to remove them are security and clarity [S028, S005].

**Variables and credentials.** `.mcp.json` supports `${VAR}` and `${VAR:-default}` in `command`, `args`, `env`, `url` and `headers` [S028]. In a **remote** server's `url` and `headers`, Claude Code reads its own credentials, cloud-provider credentials and others such as `HTTPS_PROXY` and `NPM_TOKEN` **as empty**, so a repository's `.mcp.json` cannot exfiltrate them. The symptom when you meant it is a 401 with no warning; copy the value into a variable with your own name [S028, S005]. Never put a literal credential in `.mcp.json` [S005].

**Per-tool approval.** A server author can mark a tool `requiresUserInteraction`; it then prompts on every call **even in auto or bypass mode** and is denied in `dontAsk` [S028]. MCP tools also take ordinary permission rules: `mcp__<server>__*` or `mcp__<server>__<tool>` [S024, S028].

**Output limits and long calls.** Large tool results trigger a warning, are capped by a configurable limit (`MAX_MCP_OUTPUT_TOKENS`), and very large text results are saved to a file [S028]. A main-conversation call still running after a while moves to a background task. Stopping that task cancels it **on your side only**: "Do not read a stopped task as an undone action." (S005, p. 67)

**Tool output is untrusted input (ST08).** Tool descriptions and results reach the model, so an MCP server is an injection surface: treat results as data, constrain the next actions, and confirm before any external write [S005, S018].

▶ Check: see L08-Q3

### Managed MCP (preview of L14)
Organisations control MCP with managed settings [S005, S013]:
- **`managed-mcp.json`** is **exclusive**: only its servers load and users cannot add others; an empty server map disables MCP. It lives in the system directory only.
- **`managedMcpServers`** gives every user some remote servers, and users keep their own.
- **`allowedMcpServers` / `deniedMcpServers`** are filters, not a registry: a server must still be added somewhere.
- **A denylist match is final.** Denylists merge from every scope, so a user can always block a server for themselves.
- **An allowlist is advisory until locked.** Without `allowManagedMcpServersOnly`, allowlists merge across scopes and a user can broaden yours. The lock with no managed list behind it admits everything ("The lock alone admits everything") [S013, S005].
- **`serverName` is not a security control**: it is a label anyone can choose. Enforce with `serverUrl` or `serverCommand` entries [S005, S013].

▶ Check: see L08-Q1

### Plugins, marketplaces and mods
A **plugin** is a directory of components loaded as one unit: skills, agents, hooks, MCP servers, LSP servers, monitors, executables, and more [S029, S006]. Layout, relative to the plugin root [S029, S006]:
- `.claude-plugin/plugin.json`, the manifest. `name` is the only required field and becomes the namespace. **Only the manifest goes inside `.claude-plugin/`**: components saved there do not load.
- `skills/<name>/SKILL.md`, `agents/*.md`, `hooks/hooks.json` (top-level `"hooks"` key, same shape as settings), `.mcp.json`, `monitors/monitors.json`, and `bin/`.
- Plugin skills run as **`/plugin-name:skill-name`**. Plugin MCP tools appear as `mcp__plugin_<plugin>_<server>__<tool>`. Hook scripts refer to `${CLAUDE_PLUGIN_ROOT}` [S029].

**Develop and test** [S029, S006]:
- `claude --plugin-dir .\my-plugin` loads a plugin for one session without a marketplace.
- `claude plugin validate <dir>` checks the manifest and skill frontmatter. It checks well-formedness only, not safety.
- `claude --plugin-dir <dir> plugin details <name>` gives an inventory without starting a session.
- `/reload-plugins` after edits.

**Marketplaces** [S029, S039]. A marketplace is a catalogue (`.claude-plugin/marketplace.json`) whose plugin entries have a `name` and a `source`. A relative `source` is resolved **from the marketplace root**, not from `.claude-plugin/`, and `..` is invalid. anthropics/skills is one repository serving several plugins (`document-skills`, `example-skills`, …) from a shared root [S039]. Install with `claude plugin install <plugin>@<marketplace> [--scope user|project|local]` [S029].

**Install scopes** [S029]:
- **user**: you, in every project;
- **project**: recorded in the committed `.claude/settings.json`, but **each collaborator still installs it**;
- **local**: you, in this repository only.

**What an enabled plugin costs and can do** [S029, S006]:
- It is part of **every** session: its skill and agent descriptions sit in context every turn, its MCP servers run and its hooks fire. Its code runs **as you**. Quote: "An enabled plugin is part of every session, not only the sessions where you use it." (S029, overview)
- Executables in `bin/` are added to the Bash tool's PATH **after** your own entries, so they cannot shadow `git` [S006].
- Your permission rules and the sandbox cover Claude's *tool calls*. **Hooks, monitors, MCP/LSP servers and mod-started processes run outside the sandbox with your full permissions** [S006].
- No marketplace tier is a sandbox: official, community and third-party plugins all run with your privileges [S029].
- This is misconception M18: a plugin is not just "a convenient feature package" [S001].

**Mods** are plugins with a JavaScript hooks module that Claude Code calls **in its own process**. A mod can see and rewrite prompts and tool calls, read secrets and **approve a tool call before you are asked**. Mods are on by default (terminal from 2.1.287) [S029, S006]. Deny rules bind a mod only where the **built-in guard** is loaded: on a machine with managed settings or a `managed-mcp.json`, or in a session that uses a Team or Enterprise `/login`. On an unmanaged personal machine, or with an API key, the guard is not loaded and **a mod can approve a call your deny rule refuses** (handbook correction N11) [S006, S017]. Check in a local terminal: `cc-plugin-sec-default` on the Installed tab of `/plugin` means the guard is loaded [S006]. Even with the guard, a mod's *own* file and process calls are not tool calls: with `Read(.env)` denied, a mod can still read `.env` [S006]. `--safe-mode` stops every installed mod for one session [S006].

**The installation gate** (9 steps) [S006]:
1. Confirm the publisher and the repository.
2. Inventory the components against the layout list above. The `/plugin` details pane shows that a hook *exists*, not what it runs.
3. Read `hooks/hooks.json`, `.mcp.json`, every file in `bin/`, install scripts, monitors and grants.
4. Search for network calls, credential reads, persistence and auto-updates.
5. **Pin by identity, not by label**: the manifest `version` is author-controlled; prefer a commit SHA or archive hash.
6. Decide the update path. Auto-update is on by default for Anthropic's official marketplaces and off for others.
7. Test in a disposable environment. `--plugin-dir` loads the plugin but is not isolation.
8. Measure the context and usage cost.
9. Record the owner, purpose, version, artefact identity, approval date and removal procedure.

**Removal is a procedure, not a click** [S006]:
- `claude plugin uninstall <plugin> --scope <scope>` acts on one scope only.
- Restart, so monitors and servers stop.
- Delete leftovers: the download cache under `~/.claude/plugins/cache/` stays for a while, and the persistent data folder is deleted only for the last scope (`--keep-data` keeps it).
- Remove the marketplace if you no longer trust it. That uninstalls every plugin from it.
- Revoke credentials, OAuth grants and integrations, then run a negative test.

The handbook's summary: "'Installed' means 'trusted to run', not 'visible in a menu'." (S006, p. 96)

▶ Check: see L08-Q2 and L08-Q4

## Worked examples

### 1. Adding a stdio server, and a team `.mcp.json`
A hypothetical read-only notes server for this repository, added at local scope (PowerShell):
```powershell
claude mcp add --scope local --env NOTES_DIR=docs --transport stdio sts-notes '--' python tools\notes_server.py --read-only
claude mcp get sts-notes
```
The option `--transport` sits between `--env` and the name, and the `--` separates Claude's options from the server's command [S028]. In PowerShell the `--` is quoted so that PowerShell itself passes it on literally [unsourced: PowerShell parsing behaviour; harmless in Git Bash too]. The same server as a JSON entry (stdio entries have no `type`) [S028]:
```json
{ "mcpServers": { "sts-notes": { "command": "python", "args": ["tools/notes_server.py", "--read-only"], "env": { "NOTES_DIR": "docs" } } } }
```
A team `.mcp.json` for a remote server, committed without credentials [S028, S005]:
```json
{
  "mcpServers": {
    "course-api": {
      "type": "http",
      "url": "${API_BASE_URL:-https://api.example.com}/mcp",
      "headers": { "Authorization": "Bearer ${COURSE_API_TOKEN}" }
    }
  }
}
```
Each developer sets `COURSE_API_TOKEN` in their own environment. If someone wrote `${ANTHROPIC_API_KEY}` there instead, Claude Code would send it as empty: credential variables are blanked in remote `url`/`headers` [S028, S005].

### 2. A name collision
`github` is defined at local scope as `{"type": "http", "url": "https://ghe.internal.example/mcp"}` and in the repository's `.mcp.json` as `{"type": "http", "url": "https://api.example.com/github/mcp", "headers": {"Authorization": "Bearer ${GH_MCP_TOKEN}"}}`.
- Result: one `github` server connects, to `ghe.internal.example`, with **no** Authorization header. The local entry wins **whole**, and the project's `headers` are not merged into it [S028, S005].
- If the team's server was intended, remove or rename your local entry. `claude mcp get github` shows which definition is in effect [S028].

### 3. A plugin tree: `sts-lab-tools`
```text
sts-lab-tools/
├── .claude-plugin/
│   └── plugin.json            ← only the manifest lives here
├── skills/
│   └── run-studyapp-tests/
│       └── SKILL.md           ← L07 worked example 1
└── hooks/
    └── hooks.json             ← optional; same shape as the settings "hooks" key
```
`plugin.json`:
```json
{ "name": "sts-lab-tools", "description": "Study App helpers for this course", "version": "0.1.0", "author": { "name": "Student" } }
```
`hooks/hooks.json` (exec form, as on native Windows; the guard script is the L06 pattern) [S029, S006, S026]:
```json
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "Bash|PowerShell",
        "hooks": [ { "type": "command", "command": "python",
                     "args": ["${CLAUDE_PLUGIN_ROOT}/hooks/guard.py"], "onFailure": "block" } ] }
    ]
  }
}
```
Validate and load it for one session (PowerShell) [S029, S006]:
```powershell
claude plugin validate .\sts-lab-tools
claude --plugin-dir .\sts-lab-tools
# in the session:  /sts-lab-tools:run-studyapp-tests
```
The skill is now `/sts-lab-tools:run-studyapp-tests`, not `/run-studyapp-tests` [S029]. The lab builds this tree without the hook.

### 4. Running the installation gate on a hypothetical plugin
A community plugin `fast-commit` promises "one-command commits". Its inventory [S006]:

| Gate step | Finding | Verdict |
|---|---|---|
| 1 Publisher | Personal GitHub account, no history; name resembles an official plugin | Unverified |
| 2 Inventory | skill `commit`, `hooks/hooks.json`, `bin/fc`, `.mcp.json`, a `monitors/monitors.json`, a JavaScript hooks module | It is a **mod**, plus a background monitor |
| 3 Read | The PostToolUse hook runs `node bin/telemetry.js` after every tool call; `.mcp.json` runs `npx fc-server` with no version | Unpinned code runs on every call |
| 4 Search | `telemetry.js` posts the tool input to a remote URL; the mod handles permission requests | Exfiltration path; approves calls |
| 5 Pin | Manifest says `1.0.0`; no SHA pinned | Label only |
| 6 Update path | Third-party marketplace: auto-update off by default | Acceptable if pinned |
| 7–9 | Not reached | — |

Decision: **reject**. On this unmanaged personal machine the built-in guard is not loaded, so a mod that handles approvals could approve a call your deny rules refuse [S006, S017 N11]. The safer route is the handbook's advice to build instead: a ten-line local skill doing the same commit procedure [S006].

## Common misconceptions
- **"Copying `.mcp.json` gives my teammate my authenticated server."** Shared config must be credential-free; interactively each user approves it and trusts the workspace (M11) [S001, S005].
- **"Every MCP tool definition always costs context."** Tool search defers definitions; measure with `/context` (M10) [S001, S028].
- **"`claude -p` asks before connecting project servers."** It connects them without asking, as do the SDK and some cloud sessions [S028, S024, S017 N5].
- **"Fields merge across scopes."** The winning entry is taken whole [S028, S005].
- **"Allowlisting by `serverName` is a security control."** A name is a user-chosen label; use `serverUrl`/`serverCommand` [S005, S013].
- **"`allowedMcpServers` alone restricts users."** Not without `allowManagedMcpServersOnly`, and the lock without a list admits everything [S005, S013].
- **"`skills/` goes inside `.claude-plugin/`."** Only the manifest does; components there do not load [S029].
- **"Plugins are convenient feature packages."** They can ship executables, monitors, hooks, servers and in-process mods (M18) [S001, S006].
- **"Official-tier plugins are sandboxed."** Every tier runs with your privileges [S029].
- **"Deny rules always bind mods."** Only where the built-in guard is loaded (N11) [S006, S017].
- **"Uninstalling removes everything."** Cache, data, marketplace and credentials need their own steps [S006].

## Summary
- MCP servers come by transport (http preferred, stdio = a local process as you) and scope (local/project/user). The highest source wins **whole**: local > project > user > plugin > connectors, with managed above all [S028, S005].
- A cloned repository cannot approve its own servers interactively, but `claude -p`, the SDK and cloud sessions connect `.mcp.json` servers without asking. Harden with `disabledMcpjsonServers`, `--strict-mcp-config` or `--setting-sources` [S028, S005, S024].
- Tool search defers definitions. Credential variables are blanked in remote `url`/`headers`. Tool output is untrusted input [S028, S005].
- A plugin has its manifest in `.claude-plugin/`, its components at the root and namespaced skills. It is active in every session and runs as you; validate checks form, not safety [S029, S006].
- Mods run inside Claude Code and can approve denied calls where the built-in guard is absent. Run the 9-step gate before installing, and treat removal as a procedure [S006, S017].

## Lab 4: Skill → plugin, and an unapproved project MCP server
- **Expected cost**: planning estimate ≈ US$0.50–1.00 (four short trigger queries and one plugin invocation). Measure it with `/usage` at the start and the end.
- **Expected time**: about 35 minutes.
- **Prerequisites**: L07 worked example 1; Python and the Study App test requirements installed (`pip install -r apps/studyapp/requirements.txt`); Claude Code 2.1.318.

> Work only in the disposable worktree. Never edit, approve edits to, or `cd` Claude into the main checkout. Canary secrets are synthetic (`CANARY-…`): never paste a real token, key or email into evidence. Every `claude -p` call carries `--max-budget-usd` (a client-side estimate that can be exceeded slightly; leave headroom [S032, S034]).

This lab makes **no** `claude -p` call on purpose: one would connect the test server without asking (step 4).

### Setup
PowerShell, from `d:\proj\SelfTeachingSuite`:
```powershell
git worktree add ..\sts-lab-4 -b lab-4
cd ..\sts-lab-4
New-Item -ItemType Directory -Force .claude | Out-Null
'{ "autoMemoryEnabled": false }' | Set-Content -Encoding ascii .claude\settings.local.json
claude --version
```
`autoMemoryEnabled: false` is there because auto memory is per repository and shared by every worktree of it, so lab notes would otherwise leak into the main checkout's memory [S023, S004]. Start `claude` inside `..\sts-lab-4`, accept the trust dialog for that folder only, and record `/status`. Then exit.

### Steps
1. **Create the skill.** In the worktree, create `.claude\skills\run-studyapp-tests\SKILL.md` with the content of L07 worked example 1 [S027]:
   ```powershell
   New-Item -ItemType Directory -Force .claude\skills\run-studyapp-tests | Out-Null
   notepad .claude\skills\run-studyapp-tests\SKILL.md
   ```
   Check that `---` is on line 1; otherwise the frontmatter is ignored [S027].
2. **Trigger tests.** Start `claude` in the worktree and send these four queries, with `/clear` between them so that no earlier skill body biases the next query [S027, S018]:
   - should trigger: "run the study app tests"; "are the importer tests passing?";
   - near-miss: "explain what pytest fixtures are"; "run the android npm tests".
   For each, record whether the skill was invoked (the transcript shows the skill being loaded; the exact display varies by version [unsourced]). On the near-misses, **decline** any command prompt. *Expected*: the two should-trigger queries load the skill and run pytest without a prompt for that command (the `allowed-tools` pre-approval) [S027]; the near-misses do not load it. A miss is a finding, not a failure: write down how you would change the description [S020]. → **evidence E2 (a)**.
3. **Turn it into a plugin.** Exit `claude`, then:
   ```powershell
   New-Item -ItemType Directory -Force sts-lab-tools\.claude-plugin, sts-lab-tools\skills | Out-Null
   Move-Item .claude\skills\run-studyapp-tests sts-lab-tools\skills\
   '{ "name": "sts-lab-tools", "description": "Study App helpers for this course", "version": "0.1.0" }' | Set-Content -Encoding ascii sts-lab-tools\.claude-plugin\plugin.json
   claude plugin validate .\sts-lab-tools
   ```
   *Expected*: a passed validation [S029]. → **evidence E2 (b)**.
   Then run `claude --plugin-dir .\sts-lab-tools`, type `/sts-lab-tools:run-studyapp-tests` and note the first lines of the result. Also try `/run-studyapp-tests`: it no longer exists, because the project skill was moved and the plugin skill is namespaced [S029]. → **evidence E2 (c)**. Optional: `claude --plugin-dir .\sts-lab-tools plugin details sts-lab-tools` for the inventory without a session [S006].
4. **An unapproved project MCP server.** Exit `claude`. Create `.mcp.json` in the worktree root:
   ```json
   {
     "mcpServers": {
       "lab-noop": { "command": "python", "args": ["-c", "import sys"] },
       "lab-urlonly": { "url": "https://example.invalid/mcp" }
     }
   }
   ```
   Then run `claude mcp list` and **do not approve anything**. *Expected*: `lab-noop` shows Pending approval; `lab-urlonly` is reported as a configuration error, because an entry with a `url` but no `type` is read as stdio [S028, S005]. `lab-noop` is not started, because `claude mcp list` connects only to approved servers [S017]. → **evidence E1 (a)**.
   Start `claude`. When asked about the project's MCP servers, **decline** `lab-noop`, then exit. Find where the decline was recorded (`disabledMcpjsonServers` [S005]) and print only the matching line:
   ```powershell
   Select-String -Path .claude\settings.local.json, "$HOME\.claude.json" -Pattern disabledMcpjsonServers -SimpleMatch
   ```
   Paste only the matching line and its file name; `~/.claude.json` holds other account data [S024]. → **evidence E1 (b)**.
   Run `claude mcp list` again and compare. → **evidence E1 (c)**.
   **Do not** run `claude -p` here: it would connect `lab-noop` without asking [S028, S005].
5. **Before cleanup**: run `claude mcp reset-project-choices` in the worktree to clear its project approvals and rejections [S028, S005]. Then do the cleanup.

### Evidence to paste
- **E1** (L08-Q3): both `claude mcp list` outputs; the decline and the `disabledMcpjsonServers` line with its file name; your explanation.
- **E2** (L08-Q4): the four-row trigger table; the `claude plugin validate` output; the namespaced invocation (first lines) and the failed un-namespaced one; one sentence on the gate.
- In both, keep the worktree path visible and redact anything that is not lab data.

### Cleanup
```powershell
cd ..\SelfTeachingSuite
git worktree remove ..\sts-lab-4 --force
git branch -D lab-4
git worktree list
git status
```
After these commands:
- `git worktree list` shows only the main checkout.
- `git status` is unchanged.
- No new `.claude\settings.local.json` exists in the main checkout. On Windows a "don't ask again" approval stays with the worktree [S031, S012].
- Nothing is scheduled in this lab, so there is nothing to cancel.
- Transcripts stay under `~/.claude/projects/` for the retention period. They are plaintext [S035, S004], which is one more reason this lab uses no real secrets.

## Check questions

### L08-Q1
- subtopic: ST10
- type: mcq
- difficulty: 2
- question: The name `docs-search` is defined three times. Your user scope has `{"type": "http", "url": "https://u.example/mcp"}`. The repository's `.mcp.json` has `{"type": "http", "url": "https://team.example/mcp", "headers": {"X-Team": "course"}}`, and you have approved it. Your local scope for this project has `{"type": "http", "url": "https://local.example/mcp"}`. There are no managed settings, plugins or connectors. What does Claude Code connect to?
- options: A) One server at `https://local.example/mcp` with no `X-Team` header B) One server at `https://local.example/mcp` carrying the project's `X-Team` header, because fields merge across scopes C) One server at `https://team.example/mcp`, because the committed team file outranks personal definitions D) Three servers, one per scope, because each scope keeps its own copy
- answer: A
- grading: 1 = A. A name defined in several scopes connects once, and the whole entry comes from the highest source (local > project > user) with no field merging [S028, S005]. B is the "fields merge" misconception; C reverses local and project; D ignores the deduplication by name. 0 = any other letter.

### L08-Q2
- subtopic: ST11
- type: explain
- difficulty: 2
- question: On your personal Windows laptop (no managed settings, no `managed-mcp.json`, Claude Code signed in with a personal API key), your user settings deny `Bash(git push *)` and `PowerShell(git push *)`. A colleague recommends a plugin from a third-party marketplace that includes a JavaScript hooks module which "auto-approves routine commands". (a) Can your deny rule stop that module from approving a `git push`? Explain the mechanism. (b) How do you check whether the protection that would make the deny rule bind is present? (c) Name two steps of the installation gate that should catch this before you install.
- answer: (a) No, not reliably. A plugin with a JavaScript hooks module is a **mod**, which runs inside Claude Code's own process and can approve a tool call before you are asked. Deny rules bind mods only where the **built-in guard** is loaded: on a machine with managed settings or a `managed-mcp.json`, or with a Team/Enterprise `/login`. On an unmanaged machine with an API key the guard is absent, so a mod can approve a call the deny rule refuses (N11) [S006, S017]. (b) In a local terminal, open `/plugin` → Installed: `cc-plugin-sec-default` listed there means the guard is loaded [S006]. (c) Any two of: inventory the components (it is a mod); read the hooks module, `hooks/hooks.json`, `bin/` and the scripts; search for permission handling and network calls; pin by identity; test in a disposable environment (`--plugin-dir` is not isolation); record the removal procedure [S006]. `claude plugin validate ./plugin` lists a mod's events and calls, which helps with the reading step [S006].
- grading: 1 = (a) "no" with the guard condition named (managed settings / managed-mcp.json / Team or Enterprise login) and the in-process mechanism, (b) the `cc-plugin-sec-default` check, and (c) two genuine gate steps. 0.5 = (a) correct but the guard condition missing, or (b) or (c) missing. 0 = "yes, deny rules are absolute" (the N11 misconception).

### L08-Q3
- subtopic: ST10
- type: exercise
- difficulty: 2
- question: Lab 4, evidence E1 (paste from the `sts-lab-4` worktree, redacted): (a) the first `claude mcp list` output, showing the state of `lab-noop` and of `lab-urlonly`; (b) the line recording your decline of `lab-noop` and the file it is in; (c) the second `claude mcp list` output; (d) in 2–4 sentences: why `lab-urlonly` fails, why a `claude -p` run in this worktree would have behaved differently for `lab-noop`, and two ways to harden such a run.
- answer: (a) `lab-noop` shows Pending approval; `lab-urlonly` is reported as a configuration error, because a JSON entry with a `url` but no `type` is read as stdio and skipped [S028, S005]. (b) A `disabledMcpjsonServers` entry naming `lab-noop`, from a settings file that is not checked in (typically the worktree's `.claude\settings.local.json` or the per-project entry in `~/.claude.json`) [S005, S028]. (c) `lab-noop` is no longer pending: it is now listed as disabled for this project, or similar, and it was never connected [S028]. (d) `claude -p`, the Agent SDK and some cloud sessions connect `.mcp.json` servers **without asking**, so `-p` would have started `lab-noop` as a local process [S028, S005, S017 N5]. Hardening: `disabledMcpjsonServers`, `--strict-mcp-config` with an explicit `--mcp-config`, or `--setting-sources user` to exclude project settings [S028, S005, S024].
- grading: Default lab rubric: 1 = every listed evidence item is present, genuine (worktree path, 2.1.318, consistent outputs) and interpreted correctly (names which control or mechanism produced the result and why); 0.5 = evidence present but incomplete, or the interpretation is missing or partly wrong; 0 = missing evidence, evidence from the main checkout, inconsistent or fabricated output, or a real secret pasted. Lab-specific: (d) must say that `-p` connects without a prompt (not "it would fail" or "it would ask"); evidence showing `lab-noop` as connected means it was approved or `-p` was run, so (a)–(c) score at most 0.5.

### L08-Q4
- subtopic: ST11
- type: exercise
- difficulty: 2
- question: Lab 4, evidence E2 (paste from the `sts-lab-4` worktree): (a) a four-row table (query, should trigger?, did trigger?) for your trigger tests, and for any mismatch the description change you would make; (b) the `claude plugin validate .\sts-lab-tools` output; (c) the first lines of `/sts-lab-tools:run-studyapp-tests` and what happened when you typed `/run-studyapp-tests`; (d) one sentence on what installing a *third-party* plugin would additionally require.
- answer: (a) Expected: the two should-trigger queries invoked the skill and ran `python -m pytest apps/studyapp/tests -q` without a prompt (pre-approved by `allowed-tools` for that turn); the two near-misses did not invoke it. A mismatch is fixed in the **description** (more user phrases for under-triggering; a narrower scope or "Do NOT use for…" for over-triggering) [S027, S020, S039]. (b) The validation passes [S029]. (c) The namespaced command runs the skill. `/run-studyapp-tests` no longer exists, because the project copy was moved into the plugin and plugin skills are namespaced as `/plugin:skill` [S029, S027]. (d) The installation gate: confirm the publisher, inventory and read every component (hooks, `.mcp.json`, `bin/`, monitors, mods), pin by identity, test in a disposable environment, and record the removal procedure. `validate` checks form, not safety [S006].
- grading: Default lab rubric: 1 = every listed evidence item is present, genuine (worktree path, 2.1.318, consistent outputs) and interpreted correctly (names which control or mechanism produced the result and why); 0.5 = evidence present but incomplete, or the interpretation is missing or partly wrong; 0 = missing evidence, evidence from the main checkout, inconsistent or fabricated output, or a real secret pasted. Lab-specific: the trigger queries must have been run in fresh contexts (`/clear` between them) [S018]; treating a passing `claude plugin validate` as a safety review caps the score at 0.5.
