---
id: S029
title: "Plugins overview; Create a Claude Code plugin; Create a marketplace; Install and manage plugins (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/plugins/overview ; https://code.claude.com/docs/en/plugins/create ; https://code.claude.com/docs/en/plugins/create-marketplace ; https://code.claude.com/docs/en/plugins/install"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST11 Plugins & marketplaces", "ST09 Skills & progressive disclosure", "ST07 Hooks", "ST10 MCP servers", "ST08 Prompt-injection threat model", "ST20 Managed policy, data governance, cost & observability"]
---
## Overview
Four pages forming the plugin lifecycle: what a plugin is and when to use one, building one
from an empty folder and testing it without a marketplace, publishing via a
`marketplace.json` catalog, and installing/managing at user, project or local scope.

## Key concepts
- **Plugin** = directory of components loaded as one unit: skills, agents (subagents), hooks,
  a hooks module (JavaScript - a plugin with one is a **mod**), MCP servers (also LSP servers,
  monitors etc. per components page). Usually with a manifest at
  **`.claude-plugin/plugin.json`**.
- **When to use**: standalone skills/agents/hooks/MCP work without plugins; make a plugin to
  package several pieces, share, install in many projects, or publish versioned releases.
- **Cost of an enabled plugin**: present in *every* session: names + descriptions of
  model-invocable skills/agents/commands in context every turn; its MCP servers run and its hooks
  fire; it runs code **as you**. Check "Context cost" in `/plugin` before installing; disable
  with `/plugin` or `claude plugin disable`.
- **Manifest** (`plugin.json`): `name` (required; no spaces; becomes the prefix), `description`,
  `version` (optional; pins users to that version until changed), `author{name, email?, url?}`.
  Without a manifest, `--plugin-dir` names the plugin after its folder.
- **Layout** (relative to plugin root): `.claude-plugin/plugin.json` (ONLY the manifest goes in
  `.claude-plugin/`), `skills/<name>/SKILL.md`, `commands/` (older flat form), `agents/*.md`,
  `hooks/hooks.json` (top-level `"hooks"` key, same shape as settings), `.mcp.json`.
  Components saved inside `.claude-plugin/` don't load.
- **Namespacing**: plugin skills/agents are prefixed: `/my-plugin:hello`; plugin MCP tools appear
  as `mcp__plugin_<plugin>_<server>__<tool>`; hook scripts reference `${CLAUDE_PLUGIN_ROOT}` and
  persistent `${CLAUDE_PLUGIN_DATA}`.
- **Develop without a marketplace**: `claude --plugin-dir ./my-plugin` (dir or `.zip`; repeatable;
  a folder of plugins loads each child, v2.1.265+), `--plugin-url <zip-url>`,
  `CLAUDE_CODE_PLUGIN_DIRS` env var, `claude plugin init` (scaffolds under `~/.claude/skills/`),
  `/reload-plugins` after edits. `claude plugin validate <dir>` checks manifest and skill
  frontmatter (`✔ Validation passed`). Anthropic's `plugin-dev` plugin helps scaffold.
- **Marketplace** = repo/dir with **`.claude-plugin/marketplace.json`**: required `name`,
  `owner{name}`, `plugins[]`; each entry needs `name` and `source` (relative path from the
  marketplace root, e.g. `"./plugins/my-first-plugin"`, or a source object for git/URL etc.);
  `..` in paths is invalid; entry name should match the plugin's `plugin.json` name. A catalog,
  not a store; can be private.
- **Commands**: `claude plugin marketplace add <path|owner/repo|url>` (recorded in user
  settings), `claude plugin install <plugin>@<marketplace> [--scope user|project|local]`,
  `claude plugin list`, `claude plugin details <name>`, `claude plugin enable|disable|uninstall
  <plugin>@<mkt> [--scope ...]`; in-session `/plugin` (tabs Discover, Installed, Marketplaces,
  Errors), `/plugin marketplace add`, `/plugin install`.
- **Install scopes**: user (you, every project), project (everyone, via committed
  `.claude/settings.json`; each collaborator still installs locally), local (you, this repo).
  Three layers must line up: settings (marketplaces + enabled plugins), disk
  (`~/.claude/plugins/`), session (load at startup or reload). Cloud sessions don't load local
  plugins.
- **Marketplace tiers**: official (e.g. `claude-plugins-official`, `claude-code-plugins`),
  community (e.g. `claude-community`), third-party (everything else, including your org's).
  The official marketplace is auto-added on first interactive start unless policy blocks it.
  Any tier can run code with your privileges.
- **Org controls** (managed settings): allowlist/block marketplaces, force-install plugins
  (`enabledPlugins`), turn off session-only loading; `strictPluginOnlyCustomization` can lock
  hooks etc. to plugins. `extraKnownMarketplaces` in repo settings suggests marketplaces
  (honoured only after trust).
- **Plugin evals**: `claude plugin eval` with graders such as `tool_used: Skill` (see
  plugin-evals page; not fetched in detail).

## Definitions
| Term | Definition |
|---|---|
| Plugin | Packaged unit of skills, agents, hooks, MCP servers (and more) |
| Manifest | `.claude-plugin/plugin.json` naming/describing the plugin |
| Marketplace | Catalog repo with `.claude-plugin/marketplace.json` listing plugins and sources |
| Mod | Plugin containing a JavaScript hooks module that can draw UI and add commands |
| Install scope | user / project / local enablement of a plugin |

## Worked examples
- First plugin: `mkdir -p my-first-plugin/.claude-plugin`; manifest `{"name":
  "my-first-plugin", "description": "...", "version": "1.0.0", "author": {"name": "..."}}`;
  `skills/hello/SKILL.md` with `disable-model-invocation: true`; `claude plugin validate
  ./my-first-plugin`; `claude --plugin-dir ./my-first-plugin`; run `/my-first-plugin:hello`.
- Local marketplace loop: `my-marketplace/.claude-plugin/marketplace.json` →
  `claude plugin marketplace add ./my-marketplace` → `claude plugin install
  my-first-plugin@my-marketplace` → `claude plugin list` shows `✔ enabled`.
- Team install: `claude plugin install formatter@your-org --scope project`.

## Common misconceptions / pitfalls
- Putting `skills/` inside `.claude-plugin/`.
- Expecting `/hello` instead of `/my-plugin:hello`.
- Writing marketplace `source` paths relative to `.claude-plugin/` instead of the root.
- Assuming project-scope install auto-installs for teammates (they still install).
- "Claude Marketplace" (claude.com website) ≠ a plugin marketplace.
- Treating official-tier plugins as sandboxed; all run as you.

## Notable quotes (≤ 2, attributed, with page/section)
- "An enabled plugin is part of every session, not only the sessions where you use it."
  (overview, What an enabled plugin adds)

## Conflicts with other sources
- None found. `claude --help` (v2.1.318) lists `--plugin-dir`, `--plugin-url` and the
  `plugin|plugins` subcommand, consistent with these pages.

## Usefulness for teaching
Primary for ST11. Good hands-on capstone-prep: convert the course's own `.claude/` skills and
hooks into a plugin and a local marketplace. Note Windows: `mkdir -p`/`cp -r` examples work in
Git Bash; in PowerShell use `New-Item -ItemType Directory -Force` and `Copy-Item -Recurse`.
