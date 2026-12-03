---
id: S006
title: "Claude Code Complete User Handbook: A Verified Practitioner's Reference for Agentic Work — Part IV (b): Subagents, hooks, plugins and output styles (Ch. 16–19)"
authors: "David Soldani"
type: book
location: "library/ClaudeCode/ClaudeCodeCompleteUserHandBook.pdf, ch. 16–19, pp. 80–100 (PDF pp. 98–118); Appendix M solution for Ch. 17, pp. 224–226 (PDF pp. 242–244)"
published: "Version 1.1, Nov. 2026; verified 12 November 2026 against Claude Code 2.1.322. CC BY 4.0."
accessed: 2026-12-03
reliability: B
subtopics: ["ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST07 Hooks", "ST11 Plugins & marketplaces", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST04 Auto memory; advisory vs deterministic control", "ST13 Worktrees & parallel sessions", "ST14 Agent teams", "ST18 Goals, dynamic workflows, /loop, routines & scheduled tasks", "ST20 Managed policy, data governance, cost & observability", "ST08 Prompt-injection threat model"]
---
Page numbers are the book's printed numbers (PDF = printed + 18).

## Overview
Ch. 16 covers subagents: fresh context vs forks (fork mode on by default), definition precedence, a read-only
reviewer and why `tools` beats `permissionMode`, frontmatter, model/effort resolution order, limits (background
default, depth 3, 20 concurrent), built-ins, five delegation topologies (Figure 5) and a mechanism-choice table.
Ch. 17 covers hooks: the event list, five handler types and timeouts, a blocking PreToolUse example with JSON
output, the **three-outcome exit-code semantics and `onFailure`**, the hook/permission asymmetry, a creation
workflow and threat model. Ch. 18 covers plugins: components (Table 16), the four decisions behind "install",
an installation gate, official marketplaces, **mods** and the built-in guard, managed controls, and removal.
Ch. 19 covers output styles.

## Key concepts
### Ch. 16 — Subagents (pp. 80–85)
- A subagent = specialised instance with its **own context window, system prompt, tool access and
  permissions** (p. 81). Delegate for independence, focus or parallelism.
- **Ordinary subagent starts fresh** (p. 81): receives its own system prompt, the delegation message, the
  **CLAUDE.md hierarchy, a git-status snapshot and preloaded skills**; does **not** receive the parent's
  conversation history, output style or auto memory. **Fresh ≠ independent**: unless its definition sets
  **`omitClaudeMd`** (2.1.271+), it reads the same project instructions, runs under the same credentials and by
  default the same model.
- **A fork** inherits the entire conversation, the parent's system prompt, tools and model, and **shares the
  parent's prompt cache**. `/subtask` creates one whether or not fork mode is on (with agent view off, `/fork`
  does). Right for continuing reasoning elsewhere; wrong for checking it.
- CAUTION — **fork mode is on by default** (p. 81): interactive terminal from **2.1.232**; from **2.1.302** also
  in `-p`, the Agent SDK, Desktop and VS Code (`claude mcp serve` never offers it); controlled by
  **`CLAUDE_CODE_FORK_SUBAGENT`** (1 on, 0 off). Effects: Claude may start a fork **on its own**; and while on,
  Claude **cannot wait** for a subagent it spawns from the main conversation of an interactive terminal/VS Code/
  desktop session — it runs in the background and reports in a later turn, unless
  **`CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1`**. A defined agent is not a fork, but naming it in prose leaves
  Claude to decide whether to delegate; for genuine independence **@-mention the agent** (docs: ensures that
  subagent runs) and confirm its context from its output. **To stop forking: add `Agent(fork)` to
  `permissions.deny`.** (M03)
- A skill with **`context: fork`** is a third thing: runs the skill in a (fresh) subagent, not a fork.
- **Table 14 — definition precedence** (p. 81): 1 managed settings (org-wide, highest); 2 **`--agents` CLI flag**
  (session); 3 **`.claude/agents/`** (project); 4 **`~/.claude/agents/`** (user); 5 plugin `agents/` (lowest).
  Project definitions found by walking up from the working dir; **nested same-name: the one closest to the working
  dir wins**.
- **`/agents` no longer opens an editor (since 2.1.198)**; it directs you to ask Claude to create/update an agent.
  **`/list-agents` (alias `/peers`)** lists subagents, teammates and other sessions (p. 82).
- **Read-only reviewer example** (p. 82): `.claude/agents/evidence-reviewer.md` with `name`, `description`,
  **`tools: Read, Grep, Glob`**, `permissionMode: plan`, `model: inherit`, `maxTurns: 25`, and a body that
  classifies each claim's support (supports / partially / contradicts / missing) and returns a severity-ordered
  review with pass/fail. **The `tools` allowlist is the strong line** (no write tool in any mode);
  `permissionMode` is weaker.
- CAUTION — **when `permissionMode` does not apply** (p. 82): parent in **bypassPermissions or acceptEdits**
  takes precedence; parent in **auto** hands the subagent auto mode and its frontmatter `permissionMode` is
  ignored (classifier uses parent's block/allow rules); **auto is the default starting mode from 2.1.283**, so
  this is the ordinary case; parent in **plan** keeps the subagent in plan whatever it asks. Rely on `tools`, and
  **omit `Agent`** from it so the reviewer can't hand work to a subagent with more.
- **Frontmatter** (p. 82): only **`name` and `description` required**. Others: `tools`, `disallowedTools` (both
  accept MCP patterns like `mcp__server__*`); `model` (`sonnet`, `opus`, `haiku`, `fable`, full ID, or
  `inherit`); `permissionMode`; `maxTurns`; `skills` (preload); `mcpServers`; `hooks`; `memory` (`user`,
  `project` or `local`, each with its own agent-memory dir and the same 200-line/25 KB index limit);
  `background`; `effort`; **`isolation: worktree`** (temporary git worktree); `omitClaudeMd`;
  `autoCompactWindow` (2.1.296+); `color`; `initialPrompt`.
- **Four easy-to-get-wrong behaviours** (p. 83): (1) **misspelled field ignored silently**; camelCase, exact
  (`permissionmode: plan` restricts nothing); from 2.1.296 the debug log names unrecognised fields; outside
  plugins a file with no name, no description or unparseable YAML is skipped silently — **`claude plugin
  validate .claude/agents`** finds unparseable ones; a plugin's agent with no name loads under its filename, and
  one with unparseable frontmatter loads with **every field, tool restrictions included, ignored**. (2)
  **`Agent(worker, researcher)` restricts spawning only for an agent run as main thread with `claude --agent`**;
  in a subagent definition listing `Agent` lets it spawn (type list ignored) — to stop spawning omit `Agent` or
  put it in `disallowedTools`. (3) **Plugin subagents ignore `permissionMode`, `mcpServers`, `hooks`,
  `initialPrompt`.** (4) **`disallowedTools` removes whole tools** — `Bash(git push *)` there removes Bash
  entirely.
- **Model resolution order** (p. 83): per-invocation model Claude passes → definition's `model` → 
  **`CLAUDE_CODE_SUBAGENT_MODEL`** → main conversation's model. (Before 2.1.251 the env var came first.)
  **`CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1`** (2.1.257+) applies one model to subagents, teammates and workflow
  agents — except a fork and a skill run in a subagent with `model: inherit`. All values checked against
  `availableModels`; a blocked value is **substituted with a warning, not refused**. **Effort**: `effort` field,
  overridden by a per-invocation value (2.1.292+), with **`CLAUDE_CODE_EFFORT_LEVEL` above both**; a subagent
  without its own effort runs at the session's level only when on the session's model. **`/tasks`** shows the
  actual model and effort of each running subagent (2.1.242+).
- **Limits and defaults** (pp. 83–84): **background is the default** for subagents spawned from the main
  conversation; they run concurrently, surface permission prompts in your main session, have a smaller built-in
  tool set, return in a later turn; **a grant beyond a single call given to such a prompt applies to the whole
  session, main conversation included**. **Nesting: three layers deep by default**; at the limit the Agent tool is
  withheld; **`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` disables nesting**. **20 concurrent subagents** by default
  ("Concurrent subagent limit reached"); **`CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`** changes it; a `/subtask` fork
  and a resumed subagent aren't blocked by the limit; **ultracode sessions don't enforce it**.
- **Built-ins** (pp. 83–84): **Explore and Plan (read-only)** and **General-purpose**. Explore and Plan **skip
  CLAUDE.md and git status** for speed. Explore runs on the main model, except when the main model is Fable on a
  Claude subscription, Console account or LLM gateway — then Opus. Block one with `permissions.deny:
  ["Agent(Explore)"]`; remove both with **`CLAUDE_CODE_DISABLE_EXPLORE_PLAN_AGENTS=1`** (2.1.198+).
- **Figure 5 — five topologies** (p. 84): *Subagent (non-fork)*: own context, own prompt, own tools, CLAUDE.md ✓,
  no history, returns a result. *Fork (`/subtask`)*: full parent conversation, parent tools, same model, shared
  cache, returns a result. *Teammate*: own context, own session, lead's perms, CLAUDE.md ✓, no history, messages
  peers + task list. *Workflow agent*: spawned by a script, mode by subagent rules, result → script variable,
  **up to 16 at once, 1,000 per run**. *Agent team lead*: your session, teammate plans approved, **unreviewed by
  default**, one team per session, no nested teams. **Independence for review: subagent > teammate > workflow
  agent > fork.**
- **Table 15 — choosing a mechanism** (p. 84): apply a procedure in current context → skill; independent
  judgement, fresh context → subagent (non-fork); continue reasoning elsewhere without polluting → fork /
  `/subtask`; parallel bounded analysis → several subagents; **deterministic file or command action → a script or
  hook, not a model**; reusable procedure coordinating reviewers → skill that invokes subagents; dozens–hundreds of
  agents with codified orchestration → dynamic workflow (Ch. 22); peers talking with a shared task list → agent
  teams (Ch. 30).
- **Delegation brief** (p. 84): exact question; files/sources it may use; tools/actions allowed; return format;
  success criteria; when to stop and report uncertainty. "Never delegate 'fix everything'."

### Ch. 17 — Hooks (pp. 86–90)
- "Deterministic" is narrower than it sounds (p. 87): the event is **dispatched** to a matching handler every
  time; whether the handler works is separate — prompt/agent handlers are model judgements; command/http/
  mcp_tool can be missing, time out or print unparseable output; **on most events a failing hook lets the action
  go ahead**.
- **Events** (p. 87): `SessionStart`, `SessionEnd` (matchable by start type **startup, resume, clear, compact,
  fork**, and by end reason); **`UserPromptSubmit`** (before processing; **exit 2 rejects the prompt**);
  **`PreToolUse`** (**exit 2 blocks** the call); **`PermissionRequest`** (when a call needs a permission
  decision — **return a JSON decision rather than exit 2**); **`PermissionDenied`** (after auto mode denies a
  call; may set retry); `PostToolUse`, `PostToolUseFailure`, `PostToolBatch` (after the fact; **cannot undo an
  external side effect**); `Stop`, `StopFailure`, `SubagentStart`, `SubagentStop`, `TeammateIdle` (**exit 2 on
  Stop prevents stopping**); `TaskCreated`, `TaskCompleted` (shared task list; exit 2 blocks); `PreModelSwitch`
  (can block the switch), `PostModelSwitch`; `PreCompact`, `PostCompact`, `InstructionsLoaded`,
  **`ConfigChange`** (lets an org audit or block settings changes mid-session), `CwdChanged`, `DirectoryAdded`,
  `FileChanged`, `WorktreeCreate`, `WorktreeRemove`, `Notification`, `MessageDisplay`, `Elicitation`,
  `ElicitationResult`.
- **Five handler types** (p. 87): **command** (shell or exec form; `async`, `asyncRewake`), **http** (POST;
  `allowedEnvVars` header interpolation), **mcp_tool** (call a tool on an already-connected server), **prompt**
  (single-turn model evaluation, `$ARGUMENTS` placeholder), **agent** (spawns a subagent; experimental).
- **Default timeouts** (p. 87): **600 s** for command, http, mcp_tool — but **30 s under UserPromptSubmit,
  PreModelSwitch, PostModelSwitch** and **10 s under MessageDisplay**; **30 s for prompt; 60 s for agent**;
  **SessionEnd hooks share a 1.5-second budget** by default.
- **Variables** (p. 87): `${CLAUDE_PROJECT_DIR}`, `${CLAUDE_PLUGIN_ROOT}`, `${CLAUDE_PLUGIN_DATA}` substituted in
  hook commands; **`${CLAUDE_PROJECT_DIR}` stays at the project root even inside a worktree**.
- **Blocking example** (p. 88), settings JSON shape:
  `{"hooks":{"PreToolUse":[{"matcher":"Bash","hooks":[{"type":"command","if":"Bash(rm *)","command":"bash",
  "args":["${CLAUDE_PROJECT_DIR}/.claude/hooks/guard-rm.sh"],"timeout":20,"onFailure":"block",
  "statusMessage":"Checking destructive command..."}]}]}}`. The script (`set -euo pipefail`) reads
  `.tool_input.command` from stdin JSON with `jq`; if it contains `rm -rf` it prints
  `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"..."}}`,
  else `exit 0`.
- **Exec form** (p. 88): with `args` set, the command is spawned directly with **no shell** (paths with spaces
  need no quoting). **On native Windows exec form needs a real executable on PATH, not a `.sh` script** — so name
  `bash` and pass the script as an argument.
- **Three outcomes, not two** (p. 88): **exit 0 = success** (any JSON decision printed is applied); **exit 2 =
  blocking error**; **anything else** (other exit code, missing script, timeout, unparseable output) = **non-
  blocking error**: a notice is shown and **the action is carried out**. Exception: another exit code with
  **schema-valid JSON on stdout** → the code is ignored and the JSON fields decide. "A policy hook with a mistyped
  path therefore lets everything through."
- **`"onFailure": "block"`** (2.1.295+) for command and http hooks makes a failure behave like exit 2 for that
  event. `set -euo pipefail` is what makes it bite (otherwise a missing `jq` → empty COMMAND → "success"). **No
  effect on Stop, SubagentStop, TaskCompleted, TeammateIdle, nor on `async`/`asyncRewake` background hooks.** On
  **Windows without Git Bash** the default differs: a failing shell-form PreToolUse or PermissionRequest hook
  **can block with the field unset** — set it explicitly.
- **Hooks vs permission rules** (p. 89): **hooks do not bypass permission rules** — a matching deny still blocks
  and a matching ask still prompts even if the hook returned allow; conversely **exit 2 stops the call before
  rules are evaluated, overriding an allow**. The docs' pattern "allow Bash broadly, reject specifics in a hook" is
  **not recommended as a control** by the book: string matching `rm -rf` misses `rm -fr`, `rm -r -f`, variables,
  other languages — defence in depth only; the control is a narrow allow list + deny rule + sandbox.
- **Safer creation workflow, 7 steps** (p. 89): exact event and narrowest matcher; standalone script with
  deterministic I/O; manual test with benign fixtures; Claude proposes config as a diff; confirm paths, quoting,
  timeout, exit behaviour; test in practice repo **including the failure path**; add failure logging and a
  removal note. **`/hooks`** shows event, matcher, type, source file and full command.
- **Threat model questions** (p. 89): untrusted filenames/prompt text/tool output in inputs? shell built by string
  concatenation? **can it approve a permission request (PermissionRequest hooks can — privileged code)**? runs
  twice/in parallel? network — is the URL on **`allowedHttpHookUrls`**? fail-block or fail-open (default open)?
  post-action check mistaken for prevention?
- **Org controls** (p. 89): **`disableAllHooks`** — subject to settings precedence; set anywhere but managed it
  cannot disable managed hooks; set in managed it disables those too. **`allowManagedHooksOnly`** (managed) blocks
  user, project, local hooks and hooks of plugins not force-enabled by managed settings. **`allowedHttpHookUrls`**
  restricts HTTP hook destinations from every source.
- CAUTION (p. 89): **`/goal` is implemented as a session-scoped prompt Stop hook**, so `disableAllHooks` or
  `allowManagedHooksOnly` disables it too.

### Ch. 18 — Plugins (pp. 91–96)
- Plugin = distributable bundle; **marketplace = catalogue, not an app-store security review** (p. 92).
- **"Install" hides four decisions** (p. 92): trust a catalogue and its update path; acquire an artefact (which
  files at which version); enable in a scope (user, project, local — installed can be off); authorise what
  components do (no install step reviews this).
- **Table 16 — components at the plugin root** (p. 92): `.claude-plugin/plugin.json` (manifest: name = skill
  namespace, description, version, author; **optional; only `name` required inside**); `skills/` (invoked as
  **`/plugin-name:skill-name`**); `commands/` (legacy flat-file skills); `agents/`; `hooks/hooks.json` (all
  handler kinds; can point at a **mod**); `.mcp.json` (stdio = local process); `.lsp.json`;
  **`monitors/monitors.json`** (background shell commands started at session start, on reload, or first run of a
  named skill); **`bin/`** (executables added to the Bash tool's PATH while enabled — **after your own PATH
  entries, so cannot shadow `git`**); `settings.json` (only two keys take effect: **`subagentStatusLine`** and
  **`agent`**, which runs one of the plugin's agents as the main thread with its system prompt and model; plugin
  defaults are the lowest settings layer, so your own `agent` setting overrides); `output-styles/`, `themes/`;
  `workflows/`. **Installing also enables, unless the author set `defaultEnabled: false`.**
- **What your controls see** (p. 93): permission rules and sandbox cover Claude's **tool calls** (calls to plugin
  MCP tools, Bash running something from `bin/`), not code the plugin runs by itself — **hooks, monitors, MCP/LSP
  servers and mod-started processes run outside the sandbox with full user permissions**. Skills/commands/agents
  are instructions entering context.
- **Commands** (p. 93): `/plugin marketplace add owner/repository`; `/plugin install plugin-name@marketplace-name`;
  `/reload-plugins`; `claude plugin validate ./your-plugin`; `claude --plugin-dir ./my-plugin` (one session; also
  accepts a `.zip`); `claude --plugin-dir ./my-plugin plugin details my-plugin` (inventory without a session);
  `claude plugin marketplace list` (shows each marketplace's source).
- **Installation gate, 9 steps** (pp. 93–94): confirm publisher/repo; inventory components against Table 16 (the
  `/plugin` details pane shows a hook exists, not what it runs); read `hooks/hooks.json`, `.mcp.json`, every file
  in `bin/`, install scripts, monitors, grants; search for network calls, credential reads, persistence,
  auto-updates; **pin by identity, not label** (manifest version is author-controlled; if neither manifest nor
  marketplace sets `version`, Claude Code computes it — **commit SHA for Git sources, SHA-256 for archives, each
  shortened to 12 characters**; a command source derives version from its output and re-runs once per session
  regardless of auto-update); decide update path — **auto-update on by default for Anthropic's official
  marketplaces (two excepted) and for a marketplace added from claude.ai; off for every other, community
  included**; test in a disposable environment (`--plugin-dir` is not isolation); measure context/usage; record
  owner, purpose, version, artefact identity, approval date, removal procedure. `claude plugin validate` checks
  well-formedness only (except mods: lists events and calls).
- **Anthropic marketplaces** (p. 94): **`claude-plugins-official`** (Anthropic-maintained + partner/other
  plugins; **added automatically on the first interactive terminal session**) and **`claude-community`**
  (third-party submissions; you add it yourself). These names are accepted only for marketplaces sourced from
  Anthropic's GitHub org; where the community catalogue pins a commit SHA (nearly every entry), **Claude Code
  refuses to install a different commit**. Neither is a warranty.
- **Mods** (pp. 94–95): JS/TS event handlers Claude Code calls **in its own process** (tool call, prompt submit,
  UI drawing); **on by default (2.1.287+ terminal, 2.1.286 desktop)**. A mod can act on the machine as you, read
  secrets (env vars, settings incl. API keys), see/rewrite every prompt and tool call, submit prompts, message other
  sessions, **approve a tool call before you're asked**, spend your usage. **Not sandboxed.**
- CAUTION — **the built-in guard** (p. 94): deny rules bind mods only where the guard is loaded: machine has
  **managed settings or `managed-mcp.json`**, or the session runs on a **Team or Enterprise `/login`**. Not loaded
  on a personal machine, an API-key session, or a long-lived **`CLAUDE_CODE_OAUTH_TOKEN`** (even with a Team login
  stored) — then a mod handling approval can approve a denied/hook-blocked call and skip ask prompts. Check: in a
  local terminal, **`cc-plugin-sec-default` on the Installed tab of `/plugin`** means the guard is loaded.
- **With the guard** (pp. 94–95): a user's mod can't approve what deny refuses, ask prompts for, or a PreToolUse
  hook blocked, unless an admin sets **`allowModsToOverrideDenyRules`**; can't change managed hooks, the system
  prompt, managed instructions or managed MCP tools; a managed PreToolUse hook runs before any mod and again on a
  rewritten call; **the guard fails closed** (can't read managed settings → refuses every user mod). Residual
  limits: permission rules/hooks apply to Claude's tool calls, not a mod's own file/process calls (with
  `Read(.env)` denied a mod can still read it); in auto mode a mod-approved call skips the classifier, except with
  the guard plus `--permission-prompt-tool` or an SDK permission callback. A mod cannot restyle the permission
  prompt.
- **Table 17 — managed controls over mods, narrow → wide** (p. 95): **`allowManagedModsOnly`** (guard option; no
  user-brought mod runs its hooks — installed, `--plugin-dir`, or Claude-written; user settings hooks, status lines
  and `/goal` keep working); **`disableSideloadFlags`** (rejects `--plugin-dir` and `--plugin-url`; blocks
  Claude-written mods); **`allowManagedHooksOnly`** (only org and built-in mods; user settings hooks blocked);
  **`disableAllHooks` in managed** (stops every mod and settings hook incl. managed). A mod copied from GitHub/git/
  URL/npm counts as the user's; to be the org's it must be in an admin-placed directory. **Built-in mods (AGENTS.md
  support, the `/diff` pane) are not stopped by `disableAllHooks`, `--bare` or `--safe-mode`.**
- Inspect before install: `claude plugin validate ./some-mod` — the `hooks:` and `calls:` lines list events and
  calls (possible because mods reach files/processes/network only through the mods API). **`--safe-mode`** stops
  every installed mod for one session.
- **Removal is a procedure** (pp. 95–96): `claude plugin uninstall <plugin> --scope <scope>` (acts on one scope;
  from the UI, a plugin enabled by the repo's `.claude/settings.json` asks: disable for you or uninstall for
  everyone); reload/restart and confirm no forced output style or main-thread agent remains; restart to stop
  monitors/servers; delete leftovers — **cache under `~/.claude/plugins/cache/` stays 14 days** (and after
  uninstalling the last plugin, until another is installed); persistent data dir deleted when it was the last
  scope, kept with **`--keep-data`**; remove the marketplace if untrusted (**uninstalls every plugin from it**);
  revoke credentials/OAuth/integrations; negative test.
- Build instead of bundle: a small local skill using one idea is often safer than importing opaque code; preserve
  licences/attribution. "'Installed' means 'trusted to run', not 'visible in a menu'" (p. 96).

### Ch. 19 — Output styles (pp. 97–100)
- An output style sets **role, tone and response format for every response**; a **custom** style leaves out the
  built-in software-engineering instructions section. It is **prompt composition only** — no identity, tool
  boundary, permission mode, credential scope, sandbox or reviewer (p. 98).
- **Table 18 — built-ins** (p. 98): **Default** (no style; standard SE instructions); **Proactive** (starts at once,
  reasonable assumptions, doesn't switch to plan mode unless asked); **Concise** (result first, no narration —
  always preserves error reports, security warnings and destructive-action confirmations in full; 2.1.237+);
  **Explanatory** (Insight blocks); **Learning** (Insight blocks + leaves design-decision pieces marked
  **`TODO(human)`**). Each of the four keeps the SE instructions.
- CAUTION (p. 98): **Proactive ≠ permission mode** — prompts appear exactly as before; Proactive + Manual is
  reasonable, Proactive + bypassPermissions is not; its "check before deleting data" is an instruction, not a
  permission prompt.
- **Setting** (p. 98): `/output-style <style>` or `/config` → Output style; saved as **`outputStyle` in
  `.claude/settings.local.json`**; works again in non-interactive and SDK sessions (2.1.269+). **Switch applies
  from the next message (2.1.251+)**; **does not discard the prompt cache** (delivered as a conversation message);
  **value is case-sensitive in a settings file** (`explanatory` silently gives Default; the command ignores case).
- **Custom style** (p. 99): Markdown in `~/.claude/output-styles`, project `.claude/output-styles`, or managed
  settings dir; frontmatter `name`, `description`, **`keep-coding-instructions`** (true = keep SE behaviour; acts
  only on the full system prompt; with the shorter prompt it has no effect — **`CLAUDE_CODE_SIMPLE_SYSTEM_PROMPT=0`**
  selects the full prompt). Misspelled fields ignored; terminal reads style files at start — **edits need a
  restart**.
- **Scope** (p. 99): applies to the main conversation and a fork; **other subagents are unaffected** (own system
  prompt) — put the instruction in the agent definition. A plugin style with **`force-for-plugin: true`**
  overrides your `outputStyle`; several → first loaded wins.
- **Mechanism comparison** (p. 99): output style = session role/register; CLAUDE.md = project knowledge, loaded
  whatever the style; **`--append-system-prompt`** appends for one invocation; **`--system-prompt`** replaces it;
  an agent runs a separate prompt; a skill loads task instructions on demand.

## Definitions
| Term | Definition |
|---|---|
| Fork | Subagent inheriting full conversation, system prompt, tools, model and prompt cache |
| Fork mode | Default-on setting letting Claude start forks itself and backgrounding spawned subagents |
| Non-blocking error (hook) | Any exit other than 0/2, missing script, timeout or bad output — action proceeds |
| onFailure: block | Makes a failing command/http hook act like exit 2 |
| Mod | JS/TS plugin code running inside the Claude Code process |
| Built-in guard | `cc-plugin-sec-default`; enforces deny/ask/hook decisions against mods |
| Output style | Session-wide role/tone/format instructions; not a control |

## Worked examples (paraphrased from exercises and Appendix M)
1. **Project-only Stop hook logging completion** (Ch. 17 exercise p. 90; solution pp. 224–226): a standalone bash
   script with `set -euo pipefail` that **reads nothing from stdin** (so no conversation content can leak), appends
   a fixed three-field TSV row (UTC timestamp, "stop", project basename) to `${CLAUDE_PROJECT_DIR}/drafts/
   session-log.tsv`, and ends `exit 0`. Configured in the project's `.claude/settings.json` under `"Stop"` with
   `"type":"command"`, `"command":"bash"`, `"args":["${CLAUDE_PROJECT_DIR}/.claude/hooks/record-stop.sh"]`,
   `"timeout":10`. Key lessons: **never exit 2 from a Stop hook** (it sends Claude back to work — a logging
   failure becomes a turn that won't finish); other non-zero codes are non-blocking errors (right failure here); a
   row proves a turn ended, not that the task was done; use `${CLAUDE_PROJECT_DIR}` (stable in worktrees) and exec
   form (Windows needs a real executable). Tests: success (one 3-field row), **failure** (unwritable path — turn
   still ends, failure visible), **removal** (fix the failure first, delete the block, new session, `/hooks` shows
   no Stop hook, no new row — config file alone is insufficient because hooks come from several sources). Check the
   script has no curl/wget/URL and returns no `permissionDecision`.
2. (Ch. 16, 18, 19 have no exercises.)

## Common misconceptions / pitfalls
- A subagent is independent by default — no (fork mode; same CLAUDE.md, creds, model).
- `permissionMode: plan` makes a reviewer read-only — not under auto/acceptEdits/bypass parents; use `tools`.
- `disallowedTools: Bash(git push *)` blocks only pushes — no, removes Bash.
- `Agent(type)` in a subagent's tools restricts which types it spawns — no.
- `CLAUDE_CODE_SUBAGENT_MODEL` overrides definitions — not since 2.1.251 (use `..._FORCE=1`).
- A hook that crashes blocks the action — no, by default it proceeds (except Windows-without-Git-Bash nuance).
- A hook returning allow overrides a deny rule — no.
- A PostToolUse hook can prevent damage — no.
- `/plugin` details pane shows what a hook runs — no.
- A plugin's `bin/` can shadow `git` — no.
- Deny rules always bind mods — only with the guard loaded.
- `--plugin-dir` isolates a plugin — no.
- Uninstall removes everything — no (cache 14 days, data dir, other scopes, external grants).
- Proactive style raises autonomy/permissions — no.
- `outputStyle: "explanatory"` works in settings — no, case-sensitive.

## Notable quotes (≤ 2, attributed, with page/section)
- "Prevention happens at PreToolUse or not at all." (Soldani, Key points p. 90)
- "'Installed' means 'trusted to run', not 'visible in a menu'." (p. 96)

## Conflicts with other sources
- The book disagrees in emphasis with the official docs' pattern of "allow Bash broadly, block specifics in a
  hook" (p. 89): it calls this defence in depth, not a control.
- Model aliases (`fable`, Opus fallback for Explore) reflect the book's date; check current docs.
- Figure 5 numbers for workflows (16 concurrent, 1,000 per run) and teams belong to Ch. 22/30 (outside this
  share) — confirm against those chapters/other sources before testing.

## Usefulness for teaching
Primary for ST12 (subagents: fork vs fresh, precedence, inheritance, limits, model resolution), ST07 (hooks:
events, handler types, timeouts, exit-code semantics, onFailure, JSON decision shape, threat model), ST11
(plugins, marketplaces, mods, guard, removal). Touches ST13 (`isolation: worktree`, `${CLAUDE_PROJECT_DIR}` in
worktrees), ST14/ST18 (Figure 5, `/goal` as a Stop hook), ST20 (managed hook/mod controls). Difficulty: advanced.
