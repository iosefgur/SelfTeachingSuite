---
id: L09
title: "Subagents: context, tools, models and permission inheritance"
subtopics: [ST12]
minutes: 60
prerequisites: [L05, L07]
---
# L09: Subagents: context, tools, models and permission inheritance

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S030, S022]

## Objectives
By the end you can:
1. **State** what an ordinary (non-fork) subagent receives at startup and what it does not, and what a fork inherits instead (fork mode is on by default).
2. **Write** an agent definition with the required `name` and `description`, camelCase fields, and a deliberate choice between `tools` and `disallowedTools`, and **predict** what a misspelled field does.
3. **Resolve** which definition wins when two share a name, and which model a subagent runs on.
4. **Compute** a subagent's effective permission mode from the parent's mode and the subagent's own `permissionMode`.
5. **Design** an independent read-only reviewer and **verify** its independence (an @-mention, and a `tools` allowlist without `Agent`).

## Theory

### Why delegate, and what it costs
A subagent is a specialised assistant with its own context window, its own system prompt, its own tool access and its own permission mode. It does side work and hands back only a summary [S030, S006]. The docs list the benefits as keeping noisy output out of the main conversation, running work in parallel, giving a task fresh eyes, enforcing constraints through a narrower tool set, and controlling cost with a smaller model [S030, S022]. The price is real: a subagent makes its own requests from the same usage pool, so it spends extra tokens [S030, S022].

Two old reasons for delegating are now on the docs' list of outdated advice: "use subagents to protect context" and "delegate for a better answer" [S022]. Delegate when separation itself is what you need, not by reflex.

The handbook's mechanism-choice table (Table 15) is a good decision aid [S006]:

| You need… | Use |
|---|---|
| a procedure applied in the current context | a skill |
| an independent judgement from a fresh context | an ordinary (non-fork) subagent |
| to continue the same reasoning elsewhere without cluttering the main thread | a fork (`/subtask`) |
| several bounded analyses in parallel | several subagents |
| a deterministic file or command action | a script or a hook, not a model |
| peers that talk to each other over a shared task list | an agent team (L10) |

For review work the handbook ranks independence as **subagent > teammate > workflow agent > fork** (Figure 5) [S006]. A fork is the *least* independent reviewer you can pick, because it has read everything the author read.

▶ Check: see L09-Q3

### What a subagent sees
An **ordinary subagent starts fresh** [S030, S006]. At startup it receives:
- its own system prompt plus environment details (not Claude Code's full system prompt);
- the delegation message Claude wrote for it;
- all CLAUDE.md levels, unless its definition sets `omitClaudeMd`;
- a git status snapshot;
- the skills its definition preloads (and a roster of sibling agents).

It does **not** receive the conversation history, skills invoked earlier in the session, files already read, the output style or the main session's auto memory [S030, S006]. Restate critical rules in the delegation prompt, because the subagent has not heard them [S030].

Two exceptions to "CLAUDE.md is always there": the built-in **Explore** and **Plan** agents skip CLAUDE.md and git status for speed [S030, S006]. A project rule written only in CLAUDE.md does not bind them.

**Fresh is not independent.** An ordinary subagent still reads the same project instructions, runs under the same credentials and by default uses the same model [S006]. Fresh context removes the conversation's anchoring; it does not give you a second organisation.

A **fork** is different: it inherits the *entire* conversation, the parent's system prompt, tools and model, and it shares the parent's prompt cache, which makes it cheaper. Its own tool calls stay out of the parent, and only its final result comes back [S030, S006]. You start one with `/subtask <task>` [S030].

**Fork mode is on by default** (interactive terminal since 2.1.232; also `-p`, the SDK, Desktop and VS Code since 2.1.302) [S006]. With fork mode on, Claude may start a fork on its own, and it cannot wait for a subagent it spawns from the main conversation, which runs in the background [S006, S030]. To stop forks, deny `Agent(fork)` in `permissions.deny` or set `CLAUDE_CODE_FORK_SUBAGENT=0` [S030, S006]. Fork mode does **not** turn a named subagent into a fork (handbook correction N6) [S017].

The word "fork" means three different things, and L07 already showed this table [S027, S030, S006]:

| Name | What starts | History? |
|---|---|---|
| skill with `context: fork` | the skill runs in a **fresh** subagent | no |
| subagent **fork** (`/subtask`, or Claude's own choice) | a subagent with the parent's whole conversation | yes |
| `/branch` or `--fork-session` | a **new session** that copies the conversation | yes, as a separate session |

▶ Check: see L09-Q1

### Definitions, scopes and models
A subagent is a Markdown file with YAML frontmatter, and the body becomes its system prompt. **Only `name` and `description` are required** [S030, S006]. Field names are **camelCase**: `tools`, `disallowedTools`, `model`, `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `effort`, `isolation`, `omitClaudeMd` and others [S030]. Skills use kebab-case, and subagents use camelCase [S030].

**Which definition wins** when two share a `name` (identity comes from the `name` field, not the file name) [S030, S006]:
1. managed settings (highest);
2. the `--agents` JSON flag (this session);
3. project `.claude/agents/` (the closest one to the working directory wins);
4. user `~/.claude/agents/`;
5. a plugin's `agents/` (lowest).

**Four behaviours that are easy to get wrong** [S006, S030]:
1. **A misspelled field is ignored silently.** `max_turns` or `permissionmode` restricts nothing. From 2.1.296 the debug log names unrecognised fields [S006].
2. **`Agent(worker, researcher)` in `tools` limits spawning only for an agent that runs as the main thread** (`claude --agent`). In a subagent's own definition the type list is ignored. To stop a subagent from spawning, leave `Agent` out of `tools` or put it in `disallowedTools` [S006, S017].
3. **Plugin subagents ignore `permissionMode`, `hooks` and `mcpServers`** [S030, S006].
4. **`disallowedTools` removes whole tools.** `disallowedTools: Bash(git push *)` removes Bash entirely, not just pushes [S030, S006].

If `tools` is omitted, the subagent inherits all the tools it is allowed (built-in and MCP, minus a fixed list) [S030].

**Model resolution order** [S030, S006]:
1. the per-invocation `model` parameter Claude passes;
2. the definition's `model`;
3. `CLAUDE_CODE_SUBAGENT_MODEL`;
4. the main conversation's model.

So the environment variable does **not** override a definition's model (before 2.1.251 it did). Forcing one model everywhere needs `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` (2.1.257+) [S006].

Two interface facts: `/agents` no longer opens an editor (since 2.1.198). It tells you to ask Claude to manage agents or to edit the files yourself (M13) [S001, S006]. `claude --agent <name>` runs the *whole session* as that agent, and its prompt **replaces** the default system prompt [S030].

▶ Check: see L09-Q3

### Permission inheritance
The subagent's effective permission mode depends on the parent's mode first [S030, S006, S017]:

| Parent mode | Subagent runs in |
|---|---|
| `bypassPermissions`, `acceptEdits` or `auto` | the **parent's** mode; the subagent's own `permissionMode` is ignored |
| `plan` | `plan`, whatever the subagent asks for |
| Manual (`default`, alias `manual`) or `dontAsk` | the subagent's own `permissionMode`, but it cannot escalate to `bypassPermissions` |
| any mode, subagent's `permissionMode` unset | the parent's mode (inherit) |

Permission **rules** (allow, ask, deny) are always inherited [S030]. In auto mode the classifier uses the parent's rules and also reviews the subagent's final report [S030]. The handbook's correction R7 added `auto` to the list of parent modes that defeat a subagent's `permissionMode` [S017].

The practical consequence: **auto is the default starting mode of an interactive session from 2.1.283** [S003, S006]. So in an ordinary session the override is the *normal* case, not an edge case. A reviewer with `permissionMode: plan` launched from an auto session runs in auto.

That is why the handbook calls the **`tools` allowlist the strong line**: a reviewer with `tools: Read, Grep, Glob` has no write tool in any mode, while `permissionMode` is the weaker layer [S006, S014].

▶ Check: see L09-Q2

### Background, nesting and the delegation brief
Subagents that Claude spawns from the main conversation **run in the background by default**. Their permission prompts surface in your main session and name the subagent, and their results arrive later as a completion notification [S030, S006]. Background subagents get a smaller built-in tool set (MCP tools stay) [S030]. If you answer such a prompt with a grant that lasts beyond one call, that grant applies **to the whole session, main conversation included** [S006]. **Ctrl+B** sends a waiting subagent to the background, and `/tasks` shows the running subagents with their actual model and effort [S030, S006].

Nesting is limited (a few layers by default; `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` turns nesting off), and so is the number of concurrent subagents (`CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`) [S030, S006]. The numbers change between releases, so learn the variable names and the fact that limits exist.

A **delegation brief** says [S006]:
- the exact question;
- which files or sources it may use;
- which tools and actions are allowed;
- the return format;
- the success criteria;
- when to stop and report uncertainty.

The handbook's rule is short: never delegate "fix everything" [S006].

▶ Check: see L09-Q3

## Worked examples

### Example 1: a read-only reviewer for this repository
`.claude/agents/lab-reviewer.md` (adapted from the handbook's evidence reviewer [S006, S014]):

```text
---
name: lab-reviewer
description: Independent read-only reviewer. Use when asked to review a proposed change to tools/ or apps/ against the repository's rules and tests.
tools: Read, Grep, Glob
permissionMode: plan
model: inherit
maxTurns: 25
---
You review; you never edit. Before anything else, state in one sentence what you know
about the conversation that led to this request (expected answer: nothing except the
delegation message). Then, for each claim in the proposal:
- quote the file and line that supports or contradicts it;
- classify it as supports / partially supports / contradicts / missing evidence.
Return findings ordered by severity, then a one-word verdict: PASS or FAIL.
```

Why each line is there:
- `tools: Read, Grep, Glob` is the control. It has no Edit, no Write, no Bash, and **no `Agent`**, so the reviewer cannot hand work to a subagent with more tools [S006, S014].
- `permissionMode: plan` is a backup only. Under an auto, acceptEdits or bypass parent it is ignored [S030, S006].
- `maxTurns` is camelCase. `max_turns` would be ignored without a warning [S030].
- The opening sentence makes independence **observable**. Because fork mode is on by default, @-mention the agent (`@agent-lab-reviewer`) so that this agent runs, and check from its opening line that it knows nothing about your conversation [S006, S014].

### Example 2: effective modes for six parent/child pairs
| # | Parent mode | Subagent `permissionMode` | Effective | Rule [S030, S006] |
|---|---|---|---|---|
| 1 | auto | plan | auto | parent in auto overrides |
| 2 | acceptEdits | plan | acceptEdits | parent in acceptEdits overrides |
| 3 | plan | acceptEdits | plan | parent in plan keeps plan |
| 4 | Manual (`default`) | plan | plan | child's mode applies |
| 5 | dontAsk | (unset) | dontAsk | unset inherits |
| 6 | Manual (`default`) | bypassPermissions | not bypass | no escalation to bypass |

The sources state that row 6 cannot escalate. They do not state the exact resulting mode, so the program below prints `ESCALATION-REFUSED` instead of guessing.

### Example 3: a resolver you can run
The rules of the table above as a program. It prints the full matrix (`default` is the docs' spelling of Manual mode):

```python
"""Effective permission mode of a non-plugin subagent (rules from S030 and S006)."""

PROPAGATING = {"bypassPermissions", "acceptEdits", "auto"}


def effective_mode(parent: str, child: str | None) -> str:
    if parent in PROPAGATING:          # the parent's mode wins; the child's permissionMode is ignored
        return parent
    if parent == "plan":               # a parent in plan keeps the subagent in plan
        return "plan"
    if child is None:                  # parent is default (Manual) or dontAsk, child unset -> inherit
        return parent
    if child == "bypassPermissions":   # the child's mode applies, but it cannot escalate to bypass
        return "ESCALATION-REFUSED"
    return child


PARENTS = ["auto", "acceptEdits", "bypassPermissions", "plan", "default", "dontAsk"]
CHILDREN = [None, "plan", "acceptEdits", "bypassPermissions"]


def main() -> None:
    header = ["parent / child"] + [c or "(unset)" for c in CHILDREN]
    print(" | ".join(f"{h:<18}" for h in header).rstrip())
    for p in PARENTS:
        row = [p] + [effective_mode(p, c) for c in CHILDREN]
        print(" | ".join(f"{cell:<18}" for cell in row).rstrip())


main()
```

Read the output by rows: the first four rows are constant, because the parent decides. Only the Manual and dontAsk rows let the subagent's own field matter.

## Common misconceptions
- **"A subagent is an independent second opinion."** Only if you make it one: fork mode is on by default, a fork inherits the whole conversation, and the parent's mode can override the subagent's (M03) [S001, S006].
- **"My reviewer's `permissionMode: plan` keeps it read-only."** Not under an auto, acceptEdits or bypassPermissions parent. Use the `tools` allowlist [S030, S006].
- **"`disallowedTools: Bash(git push *)` blocks only pushes."** It removes Bash completely [S030, S006].
- **"`max_turns` works."** Subagent fields are camelCase. A snake_case field is ignored silently [S030].
- **"Explore follows CLAUDE.md."** Explore and Plan start without CLAUDE.md and git status [S030].
- **"`Agent(worker)` in a subagent's `tools` limits what it can spawn."** The type list counts only for a `--agent` main thread. In a subagent definition it is ignored (N6) [S017, S006].
- **"`CLAUDE_CODE_SUBAGENT_MODEL` overrides the definition's model."** Not since 2.1.251: it comes after the definition's `model` [S006].
- **"`/agents` opens an editor."** Not since 2.1.198 (M13) [S001, S006].

## Summary
- An ordinary subagent starts fresh (own prompt, delegation message, CLAUDE.md, git status, preloaded skills, no history). A fork inherits the whole conversation and cache. Fork mode is on by default, so @-mention a named agent when independence matters.
- Only `name` and `description` are required. Fields are camelCase, and misspellings are silently ignored. `disallowedTools` removes whole tools.
- Definitions resolve managed > `--agents` > project > user > plugin. Models resolve per-invocation > definition > `CLAUDE_CODE_SUBAGENT_MODEL` > parent.
- A parent in bypass, acceptEdits or auto imposes its mode, plan keeps plan, and only Manual or dontAsk parents let the subagent's `permissionMode` apply (never escalating to bypass). Rules are always inherited.
- The `tools` allowlist (without `Agent`) is the strong control for a reviewer. Brief subagents precisely and never delegate "fix everything".

## Check questions

### L09-Q1
- subtopic: ST12
- type: true-false
- difficulty: 1
- question: Fork mode is on by default. Therefore, when you @-mention a reviewer that you defined in `.claude/agents/reviewer.md`, it runs as a fork and inherits your whole conversation.
- answer: False
- grading: 1 = False, with the reason: fork mode lets Claude start forks itself and stops it waiting for subagents, but it does not turn a named subagent into a fork (correction N6) [S017, S006]. A defined, @-mentioned agent starts fresh, with no conversation history [S030]. 0.5 = False without a correct reason. 0 = True.

### L09-Q2
- subtopic: ST12
- type: exercise
- difficulty: 2
- language: python
- question: Write `effective_mode(case)` for the embedded cases and print one line per case in the format shown by `expected`. Apply these rules [S030, S006, S017]:
  1. Parent in `bypassPermissions`, `acceptEdits` or `auto` → the parent's mode (the subagent's `permissionMode` is ignored).
  2. Parent in `plan` → `plan`.
  3. Parent in `default` (Manual) or `dontAsk` → the subagent's `permissionMode` if set, else the parent's mode. If the subagent asks for `bypassPermissions`, print `ESCALATION-REFUSED`.
  4. A **plugin** subagent's `permissionMode` is ignored, so treat it as unset.

  A case with no `permissionMode` key prints `child=(unset)`.
- starter:
  ```python
  PROPAGATING = {"bypassPermissions", "acceptEdits", "auto"}

  CASES = [
      {"name": "reviewer",   "parent": "auto",        "permissionMode": "plan",              "plugin": False},
      {"name": "reviewer",   "parent": "default",     "permissionMode": "plan",              "plugin": False},
      {"name": "fixer",      "parent": "dontAsk",     "permissionMode": "acceptEdits",       "plugin": False},
      {"name": "yolo",       "parent": "default",     "permissionMode": "bypassPermissions", "plugin": False},
      {"name": "linter",     "parent": "default",     "permissionMode": "plan",              "plugin": True},
      {"name": "scout",      "parent": "plan",        "permissionMode": "acceptEdits",       "plugin": False},
      {"name": "helper",     "parent": "dontAsk",                                             "plugin": False},
      {"name": "plugin-fix", "parent": "acceptEdits", "permissionMode": "plan",              "plugin": True},
  ]


  def effective_mode(case: dict) -> str:
      # your code: apply rules 1-4
      return "?"


  def main() -> None:
      for i, case in enumerate(CASES, 1):
          child = case.get("permissionMode", "(unset)")
          print(f"case {i} {case['name']}: parent={case['parent']} child={child} -> {effective_mode(case)}")


  main()
  ```
- expected:
  ```
  case 1 reviewer: parent=auto child=plan -> auto
  case 2 reviewer: parent=default child=plan -> plan
  case 3 fixer: parent=dontAsk child=acceptEdits -> acceptEdits
  case 4 yolo: parent=default child=bypassPermissions -> ESCALATION-REFUSED
  case 5 linter: parent=default child=plan -> default
  case 6 scout: parent=plan child=acceptEdits -> plan
  case 7 helper: parent=dontAsk child=(unset) -> dontAsk
  case 8 plugin-fix: parent=acceptEdits child=plan -> acceptEdits
  ```
- solution:
  ```python
  PROPAGATING = {"bypassPermissions", "acceptEdits", "auto"}

  CASES = [
      {"name": "reviewer",   "parent": "auto",        "permissionMode": "plan",              "plugin": False},
      {"name": "reviewer",   "parent": "default",     "permissionMode": "plan",              "plugin": False},
      {"name": "fixer",      "parent": "dontAsk",     "permissionMode": "acceptEdits",       "plugin": False},
      {"name": "yolo",       "parent": "default",     "permissionMode": "bypassPermissions", "plugin": False},
      {"name": "linter",     "parent": "default",     "permissionMode": "plan",              "plugin": True},
      {"name": "scout",      "parent": "plan",        "permissionMode": "acceptEdits",       "plugin": False},
      {"name": "helper",     "parent": "dontAsk",                                             "plugin": False},
      {"name": "plugin-fix", "parent": "acceptEdits", "permissionMode": "plan",              "plugin": True},
  ]


  def effective_mode(case: dict) -> str:
      parent = case["parent"]
      child = None if case["plugin"] else case.get("permissionMode")   # rule 4: plugins' field ignored
      if parent in PROPAGATING:                                         # rule 1
          return parent
      if parent == "plan":                                              # rule 2
          return "plan"
      if child is None:                                                 # rule 3: unset -> inherit
          return parent
      if child == "bypassPermissions":                                  # rule 3: no escalation
          return "ESCALATION-REFUSED"
      return child


  def main() -> None:
      for i, case in enumerate(CASES, 1):
          child = case.get("permissionMode", "(unset)")
          print(f"case {i} {case['name']}: parent={case['parent']} child={child} -> {effective_mode(case)}")


  main()
  ```
- answer: Check the parent first (rules 1 and 2), and only then look at the subagent's field. For plugin subagents, drop the field before any of that (rule 4) [S030, S006]. Case 5 is the plugin trap: `plan` is ignored, so the agent inherits `default`. Case 8 gives `acceptEdits` because of rule 1, whether or not the plugin flag is set.
- hint: Decide by the parent's mode before you even read the subagent's `permissionMode`.
- grading: 1 = output matches and the logic follows the stated order (parent first, plugin field dropped). 0.5 = output matches but by a shortcut that fails other inputs (e.g. hard-coded per name, or "the child's mode always wins unless plugin"), or one case wrong. 0 = several wrong lines, a crash, or reads stdin.

### L09-Q3
- subtopic: ST12
- type: explain
- difficulty: 3
- question: A teammate wants an independent reviewer for changes to `tools/progress.py`. Their session started normally (no mode flag, no `defaultMode` set). They wrote `.claude/agents/checker.md` with the frontmatter `name: checker`, `description: reviews changes`, `permissionMode: plan`, `disallowedTools: Bash(git push *)`, `max_turns: 10`, and no `tools` line. They then type "please get a reviewer to look at my change". List every reason this reviewer is neither reliably read-only nor reliably independent, and give the corrected definition and invocation.
- answer: Problems:
  (1) The session starts in **auto** (the default interactive mode from 2.1.283), so the reviewer runs in auto and `permissionMode: plan` is ignored [S003, S030, S006].
  (2) With no `tools` line it inherits all tools, including Edit, Write and Agent [S030].
  (3) `disallowedTools: Bash(git push *)` removes Bash entirely. That is harmless here but shows a misunderstanding, and it does not make the agent read-only [S030, S006].
  (4) `max_turns` is snake_case and is silently ignored. The field is `maxTurns` [S030].
  (5) Naming the task in prose leaves Claude free to choose, and with fork mode on by default it may start a **fork** that inherits the whole conversation, which is the least independent option [S006, S014].
  (6) Even a fresh subagent shares CLAUDE.md, credentials and model, so fresh is not the same as independent [S006].
  Fix:
  - `tools: Read, Grep, Glob` (no `Agent`) and `maxTurns: 25`; keep `permissionMode: plan` as a backup only.
  - Put the parent in Manual (or plan) before reviewing.
  - Invoke with `@agent-checker` and require an opening statement of what it knows about the prior conversation (expected: nothing beyond the delegation message).
  - Pass only the change and the relevant files [S006, S014].
- grading: 1 = names at least four of (1)–(5), including both the auto-parent override and the missing `tools` allowlist, and gives a fix with a `tools` allowlist without `Agent` plus an @-mention and an independence check. 0.5 = two or three problems, or a fix that relies on `permissionMode` alone. 0 = says `permissionMode: plan` makes it read-only.
