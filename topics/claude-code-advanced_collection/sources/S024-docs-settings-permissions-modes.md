---
id: S024
title: "Settings files and precedence; Configure permissions; Choose a permission mode (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/settings ; https://code.claude.com/docs/en/permissions ; https://code.claude.com/docs/en/permission-modes"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST06 Sandboxing, secrets & environment", "ST08 Prompt-injection threat model", "ST20 Managed policy, data governance, cost & observability"]
---
## Overview
Three linked reference pages: where settings live and which wins; the permission rule system
(deny/ask/allow, rule syntax for Bash, PowerShell, Read/Edit paths, WebFetch, MCP, Agent, Cd;
hooks vs rules; working directories; workspace trust); and the six permission modes, plan mode,
protected paths and destructive-command checks (including PowerShell `Remove-Item` on Windows).
Very large pages; this summary extracts the testable core.

## Key concepts
### Settings files and precedence (settings)
- **Four files + managed**: User `~/.claude/settings.json` (Windows: `%USERPROFILE%\.claude`;
  relocatable with `CLAUDE_CONFIG_DIR`); Shared project `.claude/settings.json` (commit it);
  Project local `.claude/settings.local.json` (personal; Claude Code adds it to global git
  excludes when it creates it); Managed (`managed-settings.json`, MDM policy, or
  server-managed settings from the claude.ai console). `~/.claude.json` is Claude Code's own
  state file (account, MCP configs for user/local scope, per-project trust).
- **Precedence, highest first**: 1) Managed, 2) Command line `--settings <file-or-json>`, 3)
  Project local, 4) Shared project, 5) User. Env vars are *not* a level; each env/setting pair
  is decided individually (e.g. exported `ANTHROPIC_MODEL` beats `model`).
- **Lists merge** across files (e.g. `permissions.allow`), except special model keys
  (`fallbackModel`, `modelPicker`, `availableModels`, `modelSettings`).
- **Exceptions to managed precedence**: a stricter value from a lower scope is honoured for a
  few security keys, e.g. `disableClaudeAiConnectors: true`,
  `permissions.blockReadsOutsideWorkingDirectories: true`,
  `permissions.blockWritesOutsideWorkingDirectories: true`, `permissions.denyInsteadOfPrompting:
  true` (user/`--settings`), lower `maxEffortLevel`, `useAutoModeDuringPlan: false`.
- "Yes, and don't ask again" writes rules to `.claude/settings.local.json` at the **git repo
  root** (main checkout, even from a worktree).

### Rules (permissions)
- **Default approvals (Manual mode)**: read-only tools (Read, Grep) no prompt inside working
  dirs; Bash prompts except a built-in read-only set ("don't ask again" = permanent per repo +
  command); file edits prompt ("don't ask again" = until session end); WebFetch prompts except
  preapproved doc domains (permanent per repo + domain); WebSearch prompts.
- **Evaluation order: deny → ask → allow; first match wins; specificity doesn't matter.**
  `Bash(aws *)` deny beats `Bash(aws s3 ls)` allow; an ask rule prompts even if a narrower allow
  matches. A **bare tool name in deny** (e.g. `Bash`) removes the tool from Claude's context
  entirely. Rules are enforced by Claude Code, not the model. `/permissions` shows each rule and
  its source file; changes apply from the next tool call.
- **Across scopes**: rules from all levels and CLI args combine; "If a tool is denied at any
  level, no other level can allow it" (managed deny can't be overridden by `--allowedTools`; a
  user deny blocks a project allow).
- **Syntax** `Tool` or `Tool(specifier)`; `Bash(*)` == `Bash`. Labels shown in UI may differ from
  canonical names (e.g. `Stop Task` vs `TaskStop`); rules use canonical names.
- **Bash wildcards**: `*` matches any text incl. spaces; put it after the subcommand
  (`Bash(git log *)` not `Bash(git *)`); trailing ` *` also matches the bare command
  (`Bash(ls *)` matches `ls`, not `lsof`; `Bash(ls*)` matches `lsof`); `:*` suffix is
  equivalent to trailing ` *` only at the end.
- **Compound commands**: separators `&&`, `||`, `;`, `|`, `|&`, `&`, newline; every subcommand
  must be allowed; deny/ask match any subcommand, even inside `$(...)`, subshells, loops.
  "Don't ask again" on a compound saves one rule per subcommand.
- **Wrappers stripped** before matching: `timeout`, `time`, `nice`, `nohup`, `stdbuf`,
  `command`, `builtin`, `noglob`, bare `xargs`, and known-safe env assignments
  (`NODE_ENV=test`). Not stripped: `npx`, `docker exec`, `direnv exec`, `devbox run`... so a rule
  like `Bash(devbox run *)` allows anything after it.
- **Rules are not a security boundary around a program**: `Bash(curl *)` deny doesn't stop
  `/usr/bin/curl ...` or `sh -c 'curl ...'`; `Bash(git push *)` doesn't stop `git -C . push`.
  Use the sandbox or a PreToolUse hook for real enforcement.
- **PowerShell** rules have the same shape: `PowerShell(Get-ChildItem *)`; aliases are
  canonicalized (`gci`, `ls`, `dir`), case-insensitive; AST-parsed, compound split on `|`, `;`
  and (PS 7+) `&&`/`||`.
- **Read/Edit paths** use gitignore syntax with four anchors: `//path` = filesystem absolute;
  `~/path` = home; `/path` = relative to the **settings source** (project root for project/local
  settings, `~/.claude` for user settings, the file's dir for `--settings`); `path` or `./path`
  = relative to cwd. Pitfall: `/Users/alice/file` is NOT absolute. Read rules also cover some
  Bash reads like `cat .env`. `.claudeignore` has no effect - use Read deny rules.
- **WebFetch**: `WebFetch(domain:example.com)` (exact host); `domain:*.example.com` (subdomains
  at any depth, not the apex); `domain:*` vs bare `WebFetch` (only the `domain:` form feeds the
  sandbox domain lists).
- **MCP**: `mcp__<server>__*` or `mcp__<server>` for all tools, `mcp__<server>__<tool>` for one;
  plugin servers `mcp__plugin_<plugin>_<server>__*`; `.`/spaces become `_`; MCP allow rules
  must not carry a specifier.
- **Agent**: `Agent(Explore)`, `Agent(Plan)`, `Agent(my-agent)` (deny or `--disallowedTools`).
  **Cd**: `Cd(~/code/**)` rules govern the user's `/cd` command; any Cd allow rule = allowlist.
- **Hooks vs rules**: PreToolUse hooks run before the permission prompt and can deny, ask or
  allow, but **a hook "allow" never bypasses deny or ask rules**; a hook exiting **2** blocks
  even when an allow rule matches. Pattern: allow `Bash` broadly + PreToolUse hook to reject
  specific commands. In plan mode a hook's "allow" has no effect on non-read-only calls.
- **Working directories**: launch dir (moveable via `/cd`) + `--add-dir`/`/add-dir`/
  `additionalDirectories`; added dirs grant file access, not configuration.
- **Workspace trust**: project `permissions.allow` and `additionalDirectories` apply only after
  the trust dialog is accepted (deny/ask apply immediately). Trust is keyed on the git repo
  root. **`claude -p` and the SDK never show the dialog** and skip those allow rules with a
  "this workspace has not been trusted" warning, but `.mcp.json` servers connect without asking
  and settings hooks/`env` run. Hardening `-p` in a foreign repo: `--setting-sources user`,
  `--bare`, `--settings '{"disableAllHooks": true}'`, `disabledMcpjsonServers`.
- `permissions.disableBypassPermissionsMode` / `permissions.disableAutoMode` = `"disable"`
  (best in managed settings); `permissions.denyInsteadOfPrompting: true` turns prompts into
  denials in any mode.

### Modes (permission-modes)
| Mode | Runs without asking | For |
|---|---|---|
| `default` (UI label **Manual**, alias `manual`) | reads in working dirs, no-approval actions | sensitive work |
| `acceptEdits` | + file edits and `mkdir`, `touch`, `mv`, `cp` in working dirs | iterating |
| `plan` | reads (+ classifier-approved commands if auto available) | exploring first |
| `auto` | everything, with background classifier | long tasks |
| `dontAsk` | reads + pre-approved tools; anything that would prompt is **denied** | locked-down CI |
| `bypassPermissions` | everything (incl. protected paths) | isolated containers/VMs only |
- **Deny rules block in every mode, including bypassPermissions.**
- **Never auto-approved in any mode**: explicit ask rules; org connector tools set to ask;
  `AskUserQuestion` and MCP tools marked `requiresUserInteraction`; critical-path `rm`/`rmdir`
  (e.g. `rm -rf ~`); cross-session messaging safeguards; reads/writes outside working dirs when
  `blockReads/WritesOutsideWorkingDirectories` is on.
- **Starting mode**: 1) `--permission-mode` or `--dangerously-skip-permissions`; 2)
  `permissions.defaultMode` (but `"auto"` or `"bypassPermissions"` in *project/local* settings
  is ignored); 3) built-in default: `default` for `claude -p` and the Agent SDK, or if
  `disableAutoMode` is set; `auto` for terminal/VS Code from v2.1.283 (native Windows needs
  v2.1.233+ for auto default). Falls back to Manual if auto unavailable.
- **Plan mode**: Shift+Tab, `/plan <prompt>` for one prompt, or `claude --permission-mode
  plan`; Claude reads, explores and writes a plan but doesn't edit source; with auto available
  and `useAutoModeDuringPlan` on (default) the classifier reviews shell commands. Approval
  options: "Yes, and use auto mode" (or "Yes, auto-accept edits"), "Yes, manually approve
  edits", "No, keep planning"; `Ctrl+G` edits the plan in your editor; at the approval prompt
  press Esc before Shift+Tab (Shift+Tab there approves). Project default: `"defaultMode":
  "plan"` in `.claude/settings.json`.
- **Protected paths** (`.git`, `.config/git`, `.vscode`, `.idea`, `.husky`, `.cargo`,
  `.devcontainer`, `.yarn`, `.mvn`, `.claude` except e.g. `.claude/worktrees/`): prompted in
  default/acceptEdits, classifier in auto, denied in dontAsk, allowed in bypass; allow rules like
  `Edit(.claude/**)` do NOT pre-approve them.
- **Windows / PowerShell**: `Remove-Item` on system paths (drive roots and their top-level dirs,
  home) or bare wildcards (`*`, `\*`) is denied in every mode without asking; recursive removal
  of the working dir or a parent is treated as needing approval; `cmd /c rd|rmdir|del|erase` on
  system paths denied (v2.1.283+; opt out with env `CLAUDE_CODE_DISABLE_POWERSHELL_CMD_RM_DENY=1`,
  not via settings `env`). `--restricted` mode (v2.1.248+) removes code-running tools and
  ignores user/project/local settings.

## Definitions
| Term | Definition |
|---|---|
| Permission rule | `Tool` or `Tool(specifier)` entry in allow/ask/deny |
| Managed settings | Org-deployed settings nothing else can override |
| Workspace trust | Per-repo acceptance required before project allow rules, hooks etc. apply |
| Protected path | Repo/config dirs (`.git`, `.claude`...) with special per-mode write rules |
| dontAsk | Mode that denies instead of prompting |

## Worked examples
- Personal override of a team value: team `.claude/settings.json` sets `spinnerTipsEnabled:
  true`; put `false` in `.claude/settings.local.json` (local beats shared project).
- Allow npm scripts and commits, block pushes: `allow: ["Bash(npm run *)", "Bash(git commit
  *)"], deny: ["Bash(git push *)"]` - note `git -C . push` is not matched.
- PowerShell: `allow: ["PowerShell(Get-ChildItem *)", "PowerShell(git commit *)"], deny:
  ["PowerShell(Remove-Item *)"]`.
- Deny the Explore subagent: `{"permissions": {"deny": ["Agent(Explore)"]}}`.

## Common misconceptions / pitfalls
- "A more specific allow overrides a broad deny" - false.
- "Hooks returning allow skip deny rules" - false.
- Writing `/abs/path` in a Read rule (anchors to settings source, use `//`).
- Expecting `"defaultMode": "bypassPermissions"` in a committed project file to work.
- Relying on Bash deny rules as a sandbox.
- Running `claude -p` in an untrusted repo: its hooks and `.mcp.json` still run.

## Notable quotes (≤ 2, attributed, with page/section)
- "Rules are evaluated in order: deny, then ask, then allow." (permissions, Manage permissions)
- "If a tool is denied at any level, no other level can allow it." (permissions, Settings precedence)

## Conflicts with other sources
- **Docs vs `claude --help` (v2.1.318)**: docs call Manual mode's config value `default` with
  `manual` as alias; `--help` lists choices `acceptEdits, auto, bypassPermissions, manual,
  dontAsk, plan` (no `default`). Both forms are accepted per docs.
- `--setting-sources` in `--help` lists `user, project, local` (managed is always applied).
- `--max-turns` is cited throughout the docs (S022, S032) but does **not** appear in local
  `claude --help` output (v2.1.318); verify before teaching it as a visible flag.

## Usefulness for teaching
Core for ST05 (and parts of ST06/ST08/ST20). Ideal for rule-matching exercises ("does this rule
match this command?") and precedence puzzles. Windows-specific PowerShell content is valuable
for this student. Advanced.
