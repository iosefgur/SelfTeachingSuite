---
id: S037
title: "Remote Control; Use Claude Code in the cloud (--cloud, --teleport); Channels (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/remote-control ; https://code.claude.com/docs/en/claude-code-on-the-web ; https://code.claude.com/docs/en/channels"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST19 Cloud sessions, remote control, teleport, channels", "ST08 Prompt-injection threat model", "ST10 MCP servers", "ST11 Plugins & marketplaces", "ST20 Managed policy, data governance, cost & observability", "ST13 Worktrees & parallel sessions"]
---
## Overview
Three ways to work with Claude Code beyond one local terminal:
- **Remote Control** steers a *local* session from claude.ai, the mobile app or Desktop.
- **Cloud sessions** run on Anthropic VMs. You start them with `--cloud` and pull them into
  the terminal with `--teleport`.
- **Channels** are MCP servers (installed as plugins) that push external events (Telegram,
  Discord, iMessage, CI webhooks) into a running local session.

## Key concepts
### Remote Control
- **Requirements**: Pro/Max/Ultra/Team/Enterprise; **API keys are not supported**. On
  Team/Enterprise an Owner enables it. You need a claude.ai login (`/login`), and workspace trust
  for the directory.
- **Start**:
  - `claude remote-control`, a server mode. It asks `Enable Remote Control? (y/n)` once.
  - `claude --remote-control ["name"]` (alias `--rc`): an interactive session that is also
    remote.
  - `/remote-control` or `/rc` inside a session, VS Code or Desktop. Run it again to disconnect.
  - `remoteControlAtStartup: true` in settings connects automatically.
- **Server flags**:
  - `--spawn same-dir|worktree|session`: `same-dir` shares files, so edits can conflict;
    `worktree` gives each session its own worktree.
  - `--capacity <N>` (default **32**), `--session-id <id>`,
    `--remote-control-session-name-prefix` (default hostname, e.g. `myhost-graceful-unicorn`).
  - `--sandbox`/`--no-sandbox` were removed in v2.1.300 and now cause an error.
- **Connect** by URL or QR code (spacebar toggles it); the session appears in claude.ai/code.
  The `/rc active` indicator shows status.
- **Security**:
  - The local process makes **outbound HTTPS only (port 443) and opens no inbound ports**.
  - It registers with and polls the Anthropic API over TLS, using multiple short-lived,
    single-purpose credentials.
  - Optional **Trusted Devices** require a verified device (Face ID / Touch ID / **Windows
    Hello** / security key) to view or steer.
- **Limitations**: an interactive session retries HTTP 403 for about 3 min; server mode gives up
  after about 10 min. Presence lost for about 30 min disconnects. Reconnect with
  `/remote-control`.

### Cloud sessions (Claude Code on the web)
- These run in a cloud environment (network access, env vars, setup script) in an
  Anthropic-managed VM. They need GitHub access: the Claude GitHub App or another connection
  method.
- **`claude --cloud "<task>"`** (deprecated alias `--remote`) creates a new cloud session.
  - The VM clones your **GitHub remote at the current branch, not your local checkout**, so push
    first.
  - Each `--cloud` call is its own parallel session.
  - Plan locally with `--permission-mode plan`, then hand the plan off to `--cloud`.
  - Follow-ups: `claude -p "msg" --cloud <session-id>`.
  - It needs an Anthropic account (no Bedrock/Vertex/Foundry).
- **No remote / no app installed**: the local repo is bundled and uploaded. A full clone includes
  history plus uncommitted tracked changes. The bundle must be under 100 MB, falling back to the
  current branch, then a snapshot. `CCR_FORCE_BUNDLE=1` forces bundling.
  - **Native Windows uploads uncommitted tracked changes as they are**, without the git ≥2.31 /
    layout checks done on other OSes. Stash anything private first.
- **One-way handoff from the CLI**: you can pull cloud → terminal, but not push an existing
  terminal session to the cloud.
  - Use `claude --teleport [session-id]`, `/teleport` (`/tp`), or `t` in `/tasks`.
  - Run it from a checkout of the **same repo** (not a fork). The branch must be pushed.
  - Fetches never prompt, so git/ssh credentials must work non-interactively.
- **Permission mode** is chosen in the mode dropdown and kept when a session resumes. Sessions
  can be shared, archived or deleted. Auto-fix for PRs reacts to PR activity.
- **Isolation** (from S035/data-usage): GitHub credentials never enter the VM (a proxy adds
  them), and all egress goes through an audit proxy.

### Channels (research preview)
- A channel is an **MCP server that pushes events into your open session**. It can be two-way:
  Claude replies through the channel, and the reply text shows on the other platform, not in
  the terminal.
  - It needs claude.ai or Console API-key auth; not available on Bedrock/Vertex/Foundry.
  - Telegram, Discord and iMessage plugins require **Bun**. A `fakechat` quickstart is also
    available.
- **Setup** (Telegram example):
  1. BotFather `/newbot`.
  2. `/plugin install telegram@claude-plugins-official`.
  3. `/telegram:configure <token>` (saved in `~/.claude/channels/telegram/.env`, or set
     `TELEGRAM_BOT_TOKEN`).
  4. Restart with **`claude --channels plugin:telegram@claude-plugins-official`**.
  5. Pair with `/telegram:access pair <code>`, then `/telegram:access policy allowlist`.
- **Security**:
  - Sender **allowlist** (pairing adds your ID).
  - `--channels` chooses the servers per session.
  - Org `channelsEnabled` master switch (Team/Enterprise/Console), plus `allowedChannelPlugins`
    to replace the Anthropic allowlist.
  - `--dangerously-load-development-channels` loads unlisted channels for testing.
  - **Permission relay**: if declared, anyone allowed to message the channel can approve or deny
    tool use, so allowlist only trusted senders.
- **Comparison**: channels deliver into the existing session. Routines/cloud tasks spawn new
  cloud sessions, and `/loop` polls.

## Definitions
| Term | Definition |
|---|---|
| Remote Control | Steering a local Claude Code session from another device via claude.ai |
| Cloud session | Claude Code session running in an Anthropic-managed (or self-hosted) VM |
| Teleport | Pulling a cloud session (conversation and branch) into a local terminal |
| Channel | MCP server pushing external events into a running session |
| Permission relay | Channel capability to answer permission prompts remotely |

## Worked examples
- `claude --cloud "Fix the authentication bug in src/auth/login.ts"`.
- Parallel: three `claude --cloud "..."` commands, then `/tasks` to watch and `t` to teleport.
- `CCR_FORCE_BUNDLE=1 claude --cloud "Run the test suite and fix any failures"`. On PowerShell,
  set `$env:CCR_FORCE_BUNDLE = "1"` first.
- `claude remote-control --spawn worktree --capacity 4`, using flags documented on the page.
- Telegram channel sequence above, ending with `policy allowlist`.

## Common misconceptions / pitfalls
- Confusing `--cloud` (new cloud session) with `--remote-control` (steer a local one); the page
  warns they are unrelated.
- Expecting `--cloud` to include unpushed local commits when the repo is on GitHub with the app.
- On native Windows, leaking uncommitted secrets via a bundle upload.
- Trying to push a terminal session to the cloud (only cloud → terminal works).
- Using Remote Control with an API key.
- Treating channel messages as trusted. They are external input (ST08); allowlist the senders.

## Notable quotes (≤ 2, attributed, with page/section)
- "Your local Claude Code session makes outbound HTTPS requests only and never opens inbound
  ports on your machine." (remote-control, Connection and security)

## Conflicts with other sources
- **`--channels` and `--dangerously-load-development-channels` are in the CLI reference but
  absent from `claude --help` v2.1.318** (no "channel" string at all). They may be hidden
  research-preview flags; test before teaching.
- `claude --help` lists `--cloud [description|session_id|url]`, `--environment <id>`,
  `--remote-control [name]`, `--remote-control-session-name-prefix` and `--teleport
  [session]`, consistent with the docs. `--rc` and `--remote` are not shown in the help
  excerpt checked.

## Usefulness for teaching
Primary for ST19. Labs on Windows:
- Phone → `/rc` on a local session.
- `claude --cloud` on a pushed GitHub repo, then `--teleport` back.
- The fakechat channel as a safe demo before a real bot.
The ST08 angle: channel and permission-relay trust boundaries, and Windows bundle-upload
behaviour.
