---
id: S027
title: "Extend Claude with skills (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/skills"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST09 Skills & progressive disclosure", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST08 Prompt-injection threat model", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)"]
---
## Overview
The authoritative Claude Code page on skills: where they load from, name resolution, the full
frontmatter reference (Claude Code extends the Agent Skills open standard), string
substitutions and arguments, invocation control, content lifecycle and compaction,
`allowed-tools`, dynamic context injection, running a skill in a forked subagent, permission
rules for skills, `skillOverrides`, evaluation, and troubleshooting. Custom commands
(`.claude/commands/*.md`) have been **merged into skills**.

## Key concepts
- **What and when**: a skill = `SKILL.md` (YAML frontmatter + Markdown body) in a folder; use it
  when you keep pasting the same procedure, or a CLAUDE.md section has become a procedure. Body
  loads only when used. Follows the **Agent Skills** standard (agentskills.io).
- **Bundled skills**: prompt-based, e.g. `/doctor`, `/code-review`, `/batch`, `/debug`, `/loop`,
  `/claude-api`; turn off with `disableBundledSkills`.
- **Locations**: Enterprise (`.claude/skills/<name>/SKILL.md` in the managed settings
  directory); Personal `~/.claude/skills/<name>/SKILL.md` (not in Cowork/cloud sessions); Project
  `.claude/skills/<name>/SKILL.md`; Nested `<subdir>/.claude/skills/...` (loads when working
  there); `--add-dir` directories; Plugin `<plugin>/skills/<name>/SKILL.md` (invoked as
  `/plugin-name:skill-name`); claude.ai account (synced). Reserved folder names: `synced`,
  `anthropic-skills`.
- **Name collisions**: enterprise > personal > project; your skill overrides a bundled skill or
  built-in command of the same name (aliases still run the built-in, e.g. `/cost`); a skill beats
  a `.claude/commands/` file; plugin skills are namespaced so both load.
- **Frontmatter (all optional; `description` recommended)**: `name` (command name; defaults to
  directory name), `description` (if omitted, first non-empty body line; `description` +
  `when_to_use` truncated at **1,536 chars** in the listing), `when_to_use`, `argument-hint`,
  `arguments` (named positional args), `disable-model-invocation`, `user-invocable`,
  `allowed-tools`, `disallowed-tools`, `model` (incl. `inherit`), `effort`, `context: fork`,
  `agent` (subagent type for the fork), `background` (fork only; default true), `hooks`,
  `paths` (globs that activate the skill), `shell` (`bash`|`powershell`), `metadata`,
  `license`, `compatibility` (≤ 500 chars). Unknown fields ignored silently; frontmatter read
  only if `---` is on line 1; unparsable YAML → body loads with no metadata.
- **Portability limit**: claude.ai uploads, the Skills API and `package_skill.py` accept only
  `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`; others cause
  "Unexpected key(s) in SKILL.md frontmatter".
- **Substitutions**: `$ARGUMENTS`, `$ARGUMENTS[N]`, `$N` (0-based), `$name` (from `arguments`),
  `${CLAUDE_SESSION_ID}`, `${CLAUDE_EFFORT}`, `${CLAUDE_SKILL_DIR}`, `${CLAUDE_PROJECT_DIR}`,
  `${CLAUDE_PLUGIN_ROOT}`, `${CLAUDE_PLUGIN_DATA}`. If no placeholder receives arguments, Claude
  Code appends `ARGUMENTS: <value>`. Shell-style quoting for multi-word args; `\$1.00` escapes.
- **Invocation control**:
  | Frontmatter | You invoke | Claude invokes | Description in context |
  |---|---|---|---|
  | default | yes | yes | yes |
  | `disable-model-invocation: true` | yes | no | **no** |
  | `user-invocable: false` | no | yes | yes |
  `/deploy staging` at message start runs it; "go ahead and /deploy" only *permits* Claude to
  run it. Up to 1 + 5 stacked skills in one terminal message (`-p`/SDK load only the first).
- **Content lifecycle**: invoked SKILL.md enters the conversation as one message and stays
  across turns (recurring token cost - keep the body concise); not re-read from disk; after
  compaction the most recent invocation is re-attached within budget (start of file kept).
- **`allowed-tools`** = pre-approval for the **turn that invokes the skill** (clears on your
  next message); does not restrict other tools (use `disallowed-tools` for that). Applied even in
  `-p` in an untrusted folder - review repo skills. Example: `allowed-tools: Bash(git add *)
  Bash(git commit *) Bash(git status *)`.
- **Dynamic context injection**: `` !`git diff HEAD` `` (or a ```` ```! ```` block) runs before
  Claude sees the skill and is replaced by its output. Runs via Bash or PowerShell tool per
  `shell`; on Windows without Git Bash a `shell: bash` skill fails. Injected commands never
  prompt: they are checked against permission rules and abort the skill if not allowed (pre-
  approve via `allowed-tools`); `PreToolUse` hooks don't fire for them, use
  `PreSkillShellCommand`.
- **`context: fork`**: runs the skill as the prompt of a **new subagent** of type `agent`
  (e.g. `Explore`) that does **not** see your conversation (despite the name it is not a
  conversation fork). Runs in background by default; `background: false` waits. Only for skills
  with an explicit task. Background fork edits are outside checkpoints.
- **Skill vs subagent composition**: skill with `context: fork` → system prompt from agent type,
  task = SKILL.md; subagent with `skills:` field → system prompt = agent body, task = delegation
  message, skills preloaded in full.
- **Permission rules for skills**: deny `Skill` disables all; `Skill(commit)` exact,
  `Skill(review-pr *)` prefix; deny of an alias also blocks the target.
  `skillOverrides` in settings: `"on"`, `"name-only"`, ... (hide skills you can't edit).
- **Troubleshooting**: not triggering → keywords in description, ask "What skills are
  available?", `--debug` for YAML errors, `claude plugin validate .claude/skills`; triggers too
  often → narrower description or `disable-model-invocation`; stops following → hook for hard
  rules, whole-task wording, re-invoke after compaction; descriptions cut short → listing budget
  (`skillListingBudgetFraction`, `SLASH_COMMAND_TOOL_CHAR_BUDGET`, `/doctor`, `/skill-doctor`);
  `<`/`>` in descriptions display as entities - use `[branch]` or `argument-hint`.

## Definitions
| Term | Definition |
|---|---|
| Skill | Folder with SKILL.md; invocable as `/name` and/or auto-loaded by Claude |
| Bundled skill | Prompt-based skill shipped with Claude Code |
| Dynamic context injection | `` !`cmd` `` lines executed at render time and replaced by output |
| `context: fork` | Run the skill in a fresh subagent with no conversation history |
| skillOverrides | Settings key controlling skill visibility without editing SKILL.md |

## Worked examples
- `~/.claude/skills/summarize-changes/SKILL.md`: description "Summarizes uncommitted changes and
  flags anything risky. Use when the user asks what changed...", body injects `` !`git diff
  HEAD` `` then asks for 2-3 bullets + risks. Test with "What did I change?" or
  `/summarize-changes`.
- `/migrate-component SearchBar JavaScript TypeScript` → `$0`, `$1`, `$2`.
- `allowed-tools: Bash("${CLAUDE_SKILL_DIR}/scripts/render.sh" *)` matching the exact command the
  body tells Claude to run.
- Deploy skill with `disable-model-invocation: true` and `$ARGUMENTS`.

## Common misconceptions / pitfalls
- `allowed-tools` restricts tools - no, it pre-approves (S020 describes it as restricting).
- `context: fork` inherits the conversation - no.
- `user-invocable: false` hides the skill from Claude - no, only from the `/` menu.
- Forgetting the 1,536-char listing truncation; putting key triggers at the end.
- Using Claude Code-only fields in a skill uploaded to claude.ai/API.
- `.claude/commands/` files still work but lack `name`/`paths` and supporting files.

## Notable quotes (≤ 2, attributed, with page/section)
- "Custom commands have been merged into skills." (skills, intro note)

## Conflicts with other sources
- **S020** gives description limit "under 1024 characters" and calls `allowed-tools` a
  restriction; this page gives a **1,536-char** listing cap for description + when_to_use and
  defines `allowed-tools` as a per-turn pre-approval (with `disallowed-tools` for removal).
  S020's 1024 likely reflects the Agent Skills spec/upload validation; teach both contexts.
- S020 says `name` is required; in Claude Code all fields are optional (name defaults to folder).

## Usefulness for teaching
Primary for ST09 mechanics (pair with S020 for authoring craft). Strong exam material: the
invocation-control table, substitutions, fork semantics, `allowed-tools` lifetime. Windows note:
`shell: powershell` and Git Bash dependency for `!` injection.
