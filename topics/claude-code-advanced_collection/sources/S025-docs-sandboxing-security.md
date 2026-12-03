---
id: S025
title: "Configure the sandboxed Bash tool; Security (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/sandboxing ; https://code.claude.com/docs/en/security"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST06 Sandboxing, secrets & environment", "ST08 Prompt-injection threat model", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST19 Cloud sessions, remote control, teleport, channels", "ST20 Managed policy, data governance, cost & observability"]
---
## Overview
The sandboxing page explains the OS-enforced boundary around Claude's shell commands: what it
restricts by default, what runs outside it, modes, the unsandboxed-retry escape hatch, strict
mode, filesystem/network/credential settings, and its limitations. The security page summarizes
Claude Code's safeguards and the prompt-injection defences, cloud execution security, and team
practices. **Key Windows fact: the sandbox does not run on native Windows** (only macOS, Linux,
WSL2).

## Key concepts
### Sandbox
- **Scope**: OS-level boundary for shell commands (Bash, PowerShell, Monitor) and their child
  processes. Off by default; enable with `/sandbox` (saves to `.claude/settings.local.json`) or
  `"sandbox": {"enabled": true}`. Built on open-source `@anthropic-ai/sandbox-runtime`.
  macOS uses **Seatbelt**; Linux/WSL2 need **bubblewrap** and **socat**. "On native Windows,
  Claude Code runs commands unsandboxed" - use WSL2 to get it.
- **Defaults**: writes = working dir + per-user temp dir (`$TMPDIR` set to it) + added dirs
  (protected paths still denied); reads = most of the machine *including `~/.ssh` and
  `~/.aws/credentials`*; network = no direct route, all traffic via a local proxy checking
  hosts against `allowedDomains` (starts empty); env vars inherited incl. secrets.
- **Outside the sandbox**: built-in Read/Edit/Write/WebFetch/WebSearch (governed by permission
  rules instead; `denyRead` doesn't stop Read, `allowedDomains` doesn't limit WebFetch); command
  hooks, local MCP servers, plugin monitors, LSP servers; mods; `!` shell-mode commands you type;
  `excludedCommands`; unsandboxed retries. To cover everything, run Claude Code itself in a
  container/VM/dev container/sandbox runtime.
- **/sandbox panel**: tabs Mode (auto-allow vs regular permissions), Overrides
  (`allowUnsandboxedCommands`), Config (+ Dependencies on Linux).
- **Auto-allow mode**: sandboxed commands run without prompting, but Bash deny rules, critical
  `rm`, content-scoped ask rules (e.g. `Bash(git push *)`) still apply; `FOO=bar npm test`,
  `make CC=clang`, `eval "ls"` still prompt unless an exact-ish allow rule matches. **Regular
  permissions mode**: every command prompts as usual, sandbox still enforces.
- **Unsandboxed retry** (`dangerouslyDisableSandbox` parameter): after a failure Claude may retry
  outside; bypass = no prompt, Manual/acceptEdits = "Bash command (unsandboxed)" prompt, auto =
  classifier, dontAsk = denied. A matching allow rule also approves the retry. Ask rule
  `Bash(dangerouslyDisableSandbox:true)` forces a prompt. **Strict mode**:
  `"allowUnsandboxedCommands": false` (a false in user/`--settings`/managed beats a project true;
  in managed or `--settings` it makes the sandbox *admin-required*, ignoring loosening repo
  settings).
- `sandbox.failIfUnavailable: true` makes Claude Code exit instead of silently running
  unsandboxed when the platform/deps fail.
- **Filesystem settings**: `sandbox.filesystem.allowWrite`, `denyWrite`, `denyRead`, `allowRead`
  (narrower path wins; a deny inside a broad allow holds). Path convention differs from
  permission rules: `/tmp/build` absolute, `~/.kube` home (vs `//` and `/` in Read/Edit rules).
  Arrays merge across scopes.
- **Credentials**: `sandbox.credentials.files[{path, mode}]` and `envVars[{name, mode}]` with
  `mode: "deny"` (unreadable / unset) or `"mask"` (sentinel placeholder; proxy injects the real
  value only to `injectHosts`, needs `network.tlsTerminate` and a trusted scope). No built-in
  credential deny list. `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` strips credentials from *all*
  subprocesses regardless of sandbox.
- **Network**: tools honouring `HTTP(S)_PROXY` (curl, npm, git over HTTPS) work for allowed
  hosts; plain `ssh`, DB drivers, UDP/QUIC/ICMP can't get out. Approving a host "Yes" = this
  session; "Yes, and don't ask again" saves a `WebFetch(domain:...)` allow rule (which also
  pre-allows the domain). `strictAllowlist`, managed `allowManagedDomainsOnly`.
- **Verification test**: ask Claude (not `!`) to run `touch ~/sandbox-probe` (should fail) and
  `curl --noproxy '*' https://example.com` (should fail to resolve).
- **Limitations**: no TLS inspection by default → broad domains like `github.com` enable
  exfiltration / domain fronting; `allowUnixSockets` (e.g. docker.sock) can escape; broad
  write access to `$PATH` dirs or `.bashrc` enables escalation; `enableWeakerNestedSandbox`
  weakens Linux; subagents share the parent's sandbox config. Need *both* filesystem and network
  isolation to be effective.

### Security page
- **Safeguards**: permission modes (auto classifier vs Manual), sandboxed Bash, working
  directory boundary (a permission prompt, not an OS boundary), allowlisting, accept-edits.
- **Prompt-injection protections**: permission system; network commands (`curl`, `wget`) prompt
  in Manual mode; **WebFetch summaries** - for most fetches a separate model call reads the page
  and Claude gets that answer rather than raw HTML; **trust verification** (workspace trust
  dialog, separate `.mcp.json` approval; `-p` shows neither); **command injection detection**
  (commands it can't fully analyze prompt even if `Bash(git *)` is allowed); **fail-closed
  matching** (unmatched commands need approval).
- **Best practices with untrusted content**: review commands before approving; don't pipe
  untrusted content straight to Claude; verify changes to critical files; use VMs for scripts
  touching external services; report with `/feedback`.
- **Credentials storage**: macOS Keychain; Linux file mode `0600`; **Windows: a file inheriting
  your user-profile ACLs**. Windows warning: avoid enabling WebDAV or letting Claude access
  `\\*` paths.
- **Trust in home dir**: starting in your home directory keeps trust for that session only.
- **Cloud execution**: isolated Anthropic-managed VM; configurable network access; GitHub
  credentials never enter the VM (proxy attaches them; rejects branch deletions/tag pushes);
  audit logging; VM cleanup. Remote Control executes locally, traffic over TLS via the API.
- **Team security**: managed settings, versioned permission configs, OpenTelemetry monitoring,
  `ConfigChange` hooks to audit/block settings changes; report vulns via HackerOne.

## Definitions
| Term | Definition |
|---|---|
| Sandbox (Bash) | OS-enforced filesystem+network boundary around shell commands |
| Auto-allow mode | Sandbox mode where sandboxed commands are auto-approved |
| Strict sandbox mode | `allowUnsandboxedCommands: false`; no escape-hatch retries |
| Prompt injection | Malicious text that tries to override the assistant's instructions |
| Domain fronting | Reaching a disallowed host behind an allowed hostname, possible without TLS inspection |

## Worked examples
- One-off strict session: `claude --settings '{"sandbox": {"enabled": true,
  "allowUnsandboxedCommands": false}}'`.
- Home lock-down in project settings: `"filesystem": {"denyRead": ["~/"], "allowRead": ["."]}`
  (in user settings `.` would mean `~/.claude`).
- Credential deny: files `~/.aws/credentials`, `~/.ssh` and env `GITHUB_TOKEN`, `NPM_TOKEN`
  with `"mode": "deny"`.

## Common misconceptions / pitfalls
- Expecting the sandbox on native Windows (it is off; WSL2 only).
- Believing the sandbox protects against the Read tool or MCP servers.
- Testing with `!` commands (those usually run outside).
- Allowing `github.com` and assuming no exfiltration path.
- Forgetting that hooks and local MCP servers run unsandboxed with full user rights.

## Notable quotes (≤ 2, attributed, with page/section)
- "On native Windows, Claude Code runs commands unsandboxed." (sandboxing, intro)

## Conflicts with other sources
- S022 says the sandbox works on "macOS, Linux, and WSL2"; consistent. The security page lists
  `rm` and `sed` among acceptEdits auto-approved commands while permission-modes lists `mkdir,
  touch, mv, cp, etc.` - minor wording difference, not a contradiction.

## Usefulness for teaching
Primary for ST06 and the defensive half of ST08. For the Windows student, frame sandboxing as
"WSL2 or container" and emphasize permission rules + hooks + `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB`
on native Windows. Advanced.
