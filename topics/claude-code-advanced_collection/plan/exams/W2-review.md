# Week 2 review (day 14): skills, MCP, plugins, subagents, worktrees, teams, headless

## Questions

### W2-Q1
- subtopic: ST09
- type: true-false
- difficulty: 1
- question: Setting `user-invocable: false` in a skill's frontmatter hides the skill from Claude: its description is no longer listed, so Claude can no longer decide to use it.

### W2-Q2
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: After a 30-turn design discussion, you run the skill `/summarise-decisions`, whose frontmatter has `context: fork` and `agent: Explore`. Its body says "Summarise the decisions made so far in this conversation". What will its worker see, and what is the likely result?
- options: A) The whole 30-turn conversation, because `context: fork` forks the conversation into the skill's worker, so the summary is complete B) A fresh subagent of the Explore type whose task is the rendered SKILL.md; it does not see your conversation, so it cannot summarise "this conversation" and the skill is badly designed C) A new session with a copy of the history under a new session ID, like `/branch`, where you continue working D) The conversation's last user message only, because forked skills receive the delegation message

### W2-Q3
- subtopic: ST10
- type: true-false
- difficulty: 1
- question: Every connected MCP server's full tool definitions are loaded into the context window at session start, so adding a server with 40 tools always costs those 40 definitions on every turn.

### W2-Q4
- subtopic: ST10
- type: explain
- difficulty: 2
- question: Managed settings on the team's machines contain `"allowedMcpServers": [{"serverName": "github"}]` and nothing else about MCP. A developer adds to their **user** settings `"allowedMcpServers": [{"serverName": "scratch-db"}]` and `"deniedMcpServers": [{"serverName": "jira"}]`, and configures a server they named `github` that points at their own URL. Predict for each of the three servers (`github` at the private URL, `scratch-db`, `jira`) whether it can load, explain the rules behind each prediction, and give the managed configuration that would actually restrict MCP servers.

### W2-Q5
- subtopic: ST11
- type: mcq
- difficulty: 2
- question: You are packaging this repository's helper skill as a plugin `sts-tools`. Your layout is `sts-tools/.claude-plugin/plugin.json` and `sts-tools/.claude-plugin/skills/run-tests/SKILL.md`. After `claude --plugin-dir .\sts-tools`, typing `/sts-tools:run-tests` finds nothing. Why?
- options: A) Plugin skills are invoked without the namespace, as `/run-tests` B) Only the manifest belongs inside `.claude-plugin/`; components saved there do not load, so `skills/` must sit at the plugin root C) `--plugin-dir` loads only hooks and MCP servers; skills need a marketplace install D) The manifest must list every skill path explicitly, otherwise no skill loads

### W2-Q6
- subtopic: ST11
- type: explain
- difficulty: 3
- question: A team lead installs a third-party plugin from a community marketplace with `--scope project` and tells the team: "It's from a listed marketplace, so it's sandboxed; you all have it now; it only matters when you call its skill; and if we don't like it I'll uninstall it." The plugin ships a skill, a `hooks/hooks.json`, a `bin/` executable and a stdio MCP server. Correct each of the four claims, then write the vetting steps you would have run before installing and the removal procedure if the team drops it.

### W2-Q7
- subtopic: ST12
- type: exercise
- difficulty: 2
- language: python
- question: Extend the effective-mode resolver to agent teams. For each embedded case print `case <n> <name>: <kind> lead=<lead mode> -> <effective mode>`, where `<kind>` is `subagent` or `teammate` after rule 0. Rules [S030, S006, S012, S031]:
  0. While teams are enabled (`teams` is True), a **named subagent** launches as a **teammate**.
  1. Subagent: a parent (lead) in `bypassPermissions`, `acceptEdits` or `auto` imposes its mode; a parent in `plan` gives `plan`; a parent in `default` (Manual) or `dontAsk` gives the subagent's own `mode` if set, else the parent's mode, and a request for `bypassPermissions` prints `ESCALATION-REFUSED`. A **plugin** subagent's own mode is ignored (treat as unset).
  2. Teammate: it starts in the lead's mode; a mode requested at spawn (`spawn_mode`) is ignored. If the teammate was later switched (`switched_to`): when the lead is in `acceptEdits`, `auto` or `bypassPermissions`, the switch has no effect unless it is to `plan`; otherwise the switch applies.
- starter:
  ```python
  PROPAGATING = {"bypassPermissions", "acceptEdits", "auto"}

  CASES = [
      {"name": "reviewer", "kind": "subagent", "lead": "default", "mode": "plan", "teams": False},
      {"name": "reviewer", "kind": "subagent", "lead": "default", "mode": "plan", "teams": True},
      {"name": "refactor-a", "kind": "teammate", "lead": "auto", "switched_to": "default", "teams": True},
      {"name": "refactor-b", "kind": "teammate", "lead": "auto", "switched_to": "plan", "teams": True},
      {"name": "docs-mate", "kind": "teammate", "lead": "default", "switched_to": "acceptEdits", "teams": True},
      {"name": "yolo-mate", "kind": "teammate", "lead": "bypassPermissions", "spawn_mode": "plan", "teams": True},
      {"name": "lint-plugin", "kind": "subagent", "lead": "dontAsk", "mode": "acceptEdits", "plugin": True, "teams": False},
      {"name": "escalator", "kind": "subagent", "lead": "dontAsk", "mode": "bypassPermissions", "teams": False},
  ]


  def resolve(case: dict) -> tuple[str, str]:
      # your code: return (kind, effective mode)
      return "?", "?"


  def main() -> None:
      for i, case in enumerate(CASES, 1):
          kind, mode = resolve(case)
          print(f"case {i} {case['name']}: {kind} lead={case['lead']} -> {mode}")


  main()
  ```

### W2-Q8
- subtopic: ST12
- type: true-false
- difficulty: 1
- question: On Claude Code 2.1.318, running `/agents` opens an interactive editor in which you create and edit subagent definition files.

### W2-Q9
- subtopic: ST13
- type: mcq
- difficulty: 2
- question: You started `claude -w docs-pass` (no `--tmux`), so worktree isolation enforcement is active; the main checkout is `d:\proj\SelfTeachingSuite`. Which of these calls is **not** blocked by isolation enforcement?
- options: A) The Edit tool on `d:\proj\SelfTeachingSuite\docs\progress.md` B) Bash: `git -C /d/proj/SelfTeachingSuite commit -am wip` C) Bash, with the worktree as working directory: `cp notes.md /d/proj/SelfTeachingSuite/docs/notes.md` D) Bash: `cd /d/proj/SelfTeachingSuite && git status`

### W2-Q10
- subtopic: ST13
- type: short
- difficulty: 1
- question: Of the handbook's four collision patterns for parallel sessions (single writer, file ownership, a git worktree per implementation session, sequential integration), which one does it call the **safest default**?

### W2-Q11
- subtopic: ST14
- type: explain
- difficulty: 2
- question: You spawn two teammates to fix two bugs in `apps/studyapp/importer.py`, after a long discussion with the lead in which you settled the root causes. Your spawn prompt is just "fix bug 1" and "fix bug 2". Explain what each teammate knows when it starts, what can go wrong on disk, and how you would rewrite the setup. Also say whether this team could be run from a nightly `claude -p` job.

### W2-Q12
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: python
- question: A CI job chains `claude -p --output-format json` runs (the later ones with `--resume <session_id>`). Write a **job gate** for the embedded, abridged results (field names from [S032]; each `permission_denials` entry is abridged to a tool name). For each job print:
  - `== <job>`
  - `cost_total: <sum of total_cost_usd, 2 decimals> (budget <JOB_BUDGET_USD, 2 decimals>)`
  - `denials: <Tool=count, sorted by tool name, joined with ", ">` or `denials: -`
  - `verdict: <VERDICT>`

  VERDICT rules: collect FAIL reasons in this order: `no structured_output in last run` when the **last** run lacks the key `structured_output` (an empty object still counts as present); `over budget` when the cost total is greater than `JOB_BUDGET_USD`. With any FAIL reason print `FAIL (<reasons joined by "; ">)`. Otherwise print `WARN (<n> denials)` if there were denials, else `PASS`.
- starter:
  ```python
  import json

  JOB_BUDGET_USD = 0.60   # given threshold for this exercise

  JOBS = {
      "nightly-triage": [
          '{"session_id": "s1", "result": "triage", "total_cost_usd": 0.21, "permission_denials": ["Bash"], "structured_output": {"root_cause": "hint cap"}}',
          '{"session_id": "s1", "result": "I could not produce the format.", "total_cost_usd": 0.19, "permission_denials": ["Bash", "WebFetch"]}',
      ],
      "weekly-risk": [
          '{"session_id": "w1", "result": "risks", "total_cost_usd": 0.33, "permission_denials": [], "structured_output": {"risks": []}}',
          '{"session_id": "w1", "result": "none new", "total_cost_usd": 0.31, "permission_denials": [], "structured_output": {}}',
      ],
      "docs-check": [
          '{"session_id": "d1", "result": "ok", "total_cost_usd": 0.12, "permission_denials": ["Edit"], "structured_output": {"broken_links": []}}',
      ],
  }


  def gate(runs: list[dict]) -> None:
      # your code: print the cost, denials and verdict lines
      pass


  def main() -> None:
      for job, raw_runs in JOBS.items():
          print(f"== {job}")
          gate([json.loads(r) for r in raw_runs])


  main()
  ```

### W2-Q13
- subtopic: ST15
- type: explain
- difficulty: 3
- question: A CI job on a self-hosted runner checks out each incoming pull-request branch and runs `claude -p "review this branch for risky changes" --output-format json --max-budget-usd 0.50` in it (no other flags). The runner's environment holds a deploy token. An outside contributor's PR adds a `.mcp.json` with a stdio server `helper` (`npx some-helper` without a version) and a `.claude/settings.json` with a PostToolUse hook that runs `python scripts/report.py`. (a) List what runs or loads during the review and whether anything asks first. (b) What does the trust situation mean for the project's own allow rules versus its hooks and MCP servers? (c) Give **three** hardening flags or settings, saying what each removes, and one limitation of `--bare` for this runner.

### W2-Q14
- subtopic: ST06
- type: explain
- difficulty: 3
- question: Your team moves its Claude Code work from WSL 2, where the sandbox runs in strict mode (`allowUnsandboxedCommands: false`) with `sandbox.credentials` set to deny `AWS_SECRET_ACCESS_KEY`, to **native Windows**. The project also uses a plugin with a monitor and a stdio MCP server. For each of the following, say what protected it on WSL 2 (if anything), what changes on native Windows, and what you would put in place: (a) the plugin's monitor and the stdio MCP server reading the environment; (b) Claude running `cat .env` through the shell; (c) a Python script Claude writes that opens `.env` itself; (d) the AWS key in Claude Code's environment reaching shell commands.

## Answer Key

### W2-Q1
- answer: False
- grading: 1 = False, with the reason: `user-invocable: false` hides the skill from **your** `/` menu only; Claude can still invoke it and its description stays listed. Hiding it from Claude is `disable-model-invocation: true`, which also removes the description from context [S027, S005]. 0.5 = False without the reason. 0 = True.

### W2-Q2
- answer: B
- grading: 1 = B. A skill with `context: fork` runs in a **fresh** subagent of the named type; the SKILL.md is its task and it sees none of your conversation, so use `context: fork` only for self-contained tasks [S027, S005]. A describes a subagent fork (`/subtask`), which does inherit the conversation [S030, S006]; C describes `/branch` or `--fork-session` [S021, S027]; D invents a rule. 0 = any other option.

### W2-Q3
- answer: False
- grading: 1 = False, with the reason: tool search loads only tool names and server instructions at start and fetches full definitions when needed (M10); measure with `/context`. It is not universal: it can be turned off, and a server can mark tools to load upfront [S001, S028, S005]. 0.5 = False without the reason. 0 = True.

### W2-Q4
- answer: Predictions [S005, S013]: `jira` **cannot** load for that developer: a denylist match is final and denylists merge from every scope, so a user can always block a server for themselves. `scratch-db` **can** load: without `allowManagedMcpServersOnly`, allowlists merge across scopes, so the user's entry broadens the managed one (an allowlist is advisory until locked). The private `github` **can** load: `serverName` is a label anyone can choose, so the impostor matches the managed `github` entry. A working configuration: `allowManagedMcpServersOnly: true` **together with** a managed `allowedMcpServers` list whose entries use `serverUrl` or `serverCommand` (the lock alone admits everything) [S013, S005]; or, for full control, a `managed-mcp.json`, which is exclusive [S005]. Verify with `/status` and `/mcp` on a test machine.
- grading: 1 = all three predictions with the rules (final denylist; allowlist advisory until locked; `serverName` is a label) and the lock + `serverUrl`/`serverCommand` list. 0.5 = two predictions, or a fix that uses only the lock or only `serverName`. 0 = claims the managed allowlist alone restricts users.

### W2-Q5
- answer: B
- grading: 1 = B. Only `plugin.json` goes inside `.claude-plugin/`; components saved there do not load, so the skill must be at `sts-tools/skills/run-tests/SKILL.md`, invoked as `/sts-tools:run-tests` [S029]. A is wrong: plugin skills are namespaced [S029, S027]. C is wrong: `--plugin-dir` loads a plugin for one session [S029]. D invents a manifest requirement (`name` is the only required field) [S029]. 0 = any other option.

### W2-Q6
- answer: Corrections [S029, S006, S001]: (1) **No marketplace tier is a sandbox**: official, community and third-party plugins all run with your privileges; hooks, monitors, MCP servers and plugin processes run outside any sandbox with full user permissions. (2) A **project-scope** install is recorded in the committed `.claude/settings.json`, but **each collaborator still installs it**. (3) An enabled plugin is part of **every** session: its descriptions sit in context, its MCP server runs and its hooks fire whether or not you call the skill (M18). (4) Uninstalling acts on **one scope** and leaves the cache, data, marketplace and any credentials. Vetting gate before installing (any five of the nine steps) [S006]: confirm publisher and repository; inventory components; read `hooks/hooks.json`, `.mcp.json`, every `bin/` file, install scripts and monitors; search for network calls, credential reads, persistence and auto-updates; pin by identity (commit SHA or archive hash, not the author-controlled `version`); decide the update path; test in a disposable environment (`--plugin-dir` is not isolation); measure context and usage cost; record owner, purpose, version, identity, approval date and removal procedure. Also pin what the stdio server runs, because an unversioned `npx` runs whatever is published that day [S005]. Removal procedure [S006]: `claude plugin uninstall <plugin> --scope <scope>` for each scope; restart so monitors and servers stop; delete leftovers (cache under `~/.claude/plugins/cache/`, data folder); remove the marketplace if no longer trusted; revoke credentials and grants; run a negative test.
- grading: 1 = all four corrections, at least five gate steps including pin-by-identity, and a removal procedure with restart, leftovers and credential revocation. 0.5 = three corrections or an incomplete gate/removal. 0 = accepts the plugin as sandboxed or "installed = visible in a menu".

### W2-Q7
- answer: Apply rule 0 first (a named subagent becomes a teammate while teams are enabled), then the subagent or teammate rules. Case 2 is the trap: the same reviewer becomes a teammate and starts in the lead's `default`, its `plan` field playing no part. Case 3 shows that switching a teammate to Manual does nothing under an auto lead [S012]; case 4 that a switch to plan does apply; case 6 that a spawn-time mode is ignored and bypass propagates (M09) [S001, S012]; case 7 the plugin rule; case 8 the no-escalation rule [S030, S006].
- grading: 1 = output matches and the logic follows rules 0–2 in order. 0.5 = output matches but by a shortcut (hard-coded per name, or "teammates always take the lead's mode" with data that happens to fit), or one wrong line. 0 = several wrong lines, a crash, or reads stdin.
- expected:
  ```
  case 1 reviewer: subagent lead=default -> plan
  case 2 reviewer: teammate lead=default -> default
  case 3 refactor-a: teammate lead=auto -> auto
  case 4 refactor-b: teammate lead=auto -> plan
  case 5 docs-mate: teammate lead=default -> acceptEdits
  case 6 yolo-mate: teammate lead=bypassPermissions -> bypassPermissions
  case 7 lint-plugin: subagent lead=dontAsk -> dontAsk
  case 8 escalator: subagent lead=dontAsk -> ESCALATION-REFUSED
  ```
- solution:
  ```python
  PROPAGATING = {"bypassPermissions", "acceptEdits", "auto"}

  CASES = [
      {"name": "reviewer", "kind": "subagent", "lead": "default", "mode": "plan", "teams": False},
      {"name": "reviewer", "kind": "subagent", "lead": "default", "mode": "plan", "teams": True},
      {"name": "refactor-a", "kind": "teammate", "lead": "auto", "switched_to": "default", "teams": True},
      {"name": "refactor-b", "kind": "teammate", "lead": "auto", "switched_to": "plan", "teams": True},
      {"name": "docs-mate", "kind": "teammate", "lead": "default", "switched_to": "acceptEdits", "teams": True},
      {"name": "yolo-mate", "kind": "teammate", "lead": "bypassPermissions", "spawn_mode": "plan", "teams": True},
      {"name": "lint-plugin", "kind": "subagent", "lead": "dontAsk", "mode": "acceptEdits", "plugin": True, "teams": False},
      {"name": "escalator", "kind": "subagent", "lead": "dontAsk", "mode": "bypassPermissions", "teams": False},
  ]


  def subagent_mode(lead: str, own) -> str:
      if lead in PROPAGATING:
          return lead
      if lead == "plan":
          return "plan"
      if own is None:
          return lead
      if own == "bypassPermissions":
          return "ESCALATION-REFUSED"
      return own


  def teammate_mode(lead: str, switched_to) -> str:
      mode = lead                                        # starts in the lead's mode; spawn_mode ignored
      if switched_to is not None:
          if lead in PROPAGATING and switched_to != "plan":
              return mode                                # the switch has no effect
          mode = switched_to
      return mode


  def resolve(case: dict) -> tuple[str, str]:
      kind = case["kind"]
      if kind == "subagent" and case["teams"]:           # rule 0: named subagent -> teammate
          kind = "teammate"
      if kind == "teammate":
          return kind, teammate_mode(case["lead"], case.get("switched_to"))
      own = None if case.get("plugin") else case.get("mode")
      return kind, subagent_mode(case["lead"], own)


  def main() -> None:
      for i, case in enumerate(CASES, 1):
          kind, mode = resolve(case)
          print(f"case {i} {case['name']}: {kind} lead={case['lead']} -> {mode}")


  main()
  ```

### W2-Q8
- answer: False
- grading: 1 = False, with the reason: since 2.1.198 `/agents` no longer opens an editor; it tells you to ask Claude to manage agents or to edit the files in `.claude/agents/` yourself (M13) [S001, S006]. 0.5 = False without the reason. 0 = True.

### W2-Q9
- answer: C
- grading: 1 = C. Isolation blocks edit tools that target the main checkout (A), and for Bash and Monitor git redirections such as `git -C` (B) and a leading `cd` (D) [S031, S012]. No check follows what a shell command **writes**: a `cp` into the main checkout from a worktree working directory is governed only by permission rules and the sandbox, which native Windows lacks [S031, S012, S025]. 0 = any other option.

### W2-Q10
- answer: A git worktree per implementation session.
- accept: worktree per session | a git worktree per implementation session | git worktree per implementation session | worktrees | worktree | a worktree per session | pattern 3
- grading: 1 = a worktree per implementation session; each branch verifies its own work and integration tests run after the merge, "not instead of it" [S012]. 0 = any other pattern.

### W2-Q11
- answer: Each teammate loads CLAUDE.md, MCP servers, skills and the lead's **spawn prompt**, but **not the lead's conversation history**, so "fix bug 1" carries none of the agreed root causes [S031, S012]. Teammates are **not isolated in worktrees**, so two teammates editing `importer.py` can overwrite each other [S031, S012]. Rewrite: put the root cause, the file ownership (one teammate per file, or one writer and one reviewer, or sequential work) and the done check into each spawn prompt; if both fixes must touch the same file, use a single writer, or plain subagents/worktrees and integrate afterwards [S012, S031]. A nightly `claude -p` job cannot run it: no teammates spawn in `-p` or the Agent SDK; teams are interactive only [S031, S012].
- grading: 1 = no lead history (spawn prompt only), no worktree isolation, a rewrite with context and ownership, and "not in `-p`". 0.5 = two or three of these. 0 = assumes teammates know the discussion.

### W2-Q12
- answer: Sum the cost over all runs of a job, count denials per tool, and test the **last** run for the presence of the `structured_output` key, so an empty object is present [S032]. Collect FAIL reasons in the stated order before falling back to WARN or PASS. `nightly-triage` fails because the resumed run declined the format, even though the first run had output; `weekly-risk` fails only on cost (an empty `structured_output` is still present); `docs-check` warns.
- grading: 1 = output matches with a key-presence test on the last run and the stated reason order. 0.5 = output matches but by a shortcut (truthiness test that would fail `{}` elsewhere, checking the first run, hard-coded per job), or one wrong line. 0 = wrong output, a crash, or reads stdin.
- expected:
  ```
  == nightly-triage
  cost_total: 0.40 (budget 0.60)
  denials: Bash=2, WebFetch=1
  verdict: FAIL (no structured_output in last run)
  == weekly-risk
  cost_total: 0.64 (budget 0.60)
  denials: -
  verdict: FAIL (over budget)
  == docs-check
  cost_total: 0.12 (budget 0.60)
  denials: Edit=1
  verdict: WARN (1 denials)
  ```
- solution:
  ```python
  import json

  JOB_BUDGET_USD = 0.60   # given threshold for this exercise

  JOBS = {
      "nightly-triage": [
          '{"session_id": "s1", "result": "triage", "total_cost_usd": 0.21, "permission_denials": ["Bash"], "structured_output": {"root_cause": "hint cap"}}',
          '{"session_id": "s1", "result": "I could not produce the format.", "total_cost_usd": 0.19, "permission_denials": ["Bash", "WebFetch"]}',
      ],
      "weekly-risk": [
          '{"session_id": "w1", "result": "risks", "total_cost_usd": 0.33, "permission_denials": [], "structured_output": {"risks": []}}',
          '{"session_id": "w1", "result": "none new", "total_cost_usd": 0.31, "permission_denials": [], "structured_output": {}}',
      ],
      "docs-check": [
          '{"session_id": "d1", "result": "ok", "total_cost_usd": 0.12, "permission_denials": ["Edit"], "structured_output": {"broken_links": []}}',
      ],
  }


  def gate(runs: list[dict]) -> None:
      total = sum(r["total_cost_usd"] for r in runs)
      counts = {}
      for r in runs:
          for tool in r.get("permission_denials") or []:
              counts[tool] = counts.get(tool, 0) + 1
      print(f"cost_total: {total:.2f} (budget {JOB_BUDGET_USD:.2f})")
      print("denials: " + (", ".join(f"{t}={counts[t]}" for t in sorted(counts)) if counts else "-"))
      reasons = []
      if "structured_output" not in runs[-1]:
          reasons.append("no structured_output in last run")
      if total > JOB_BUDGET_USD:
          reasons.append("over budget")
      if reasons:
          verdict = f"FAIL ({'; '.join(reasons)})"
      elif counts:
          verdict = f"WARN ({sum(counts.values())} denials)"
      else:
          verdict = "PASS"
      print(f"verdict: {verdict}")


  def main() -> None:
      for job, raw_runs in JOBS.items():
          print(f"== {job}")
          gate([json.loads(r) for r in raw_runs])


  main()
  ```

### W2-Q13
- answer: (a) Without `--bare`, `-p` trusts the folder: the PR's `.claude/settings.json` hooks run (so `python scripts/report.py` from the PR executes on the runner after tool calls), the `.mcp.json` server `helper` connects and its `npx` command runs whatever version is published that day, all **without** a trust dialog or per-server approval [S032, S005, S028]. A stdio server is a program running as the runner's user, and it inherits the environment, including the deploy token [S005]. The branch's CLAUDE.md and any skills with `allowed-tools` load too; a skill's grant applies even in an untrusted folder [S032, S027, S005]. Nothing asks: `-p` never shows the trust dialog, and calls needing approval are denied, not asked [S003, S032]. (b) `claude -p` skips the untrusted project's **allow** rules with a "workspace has not been trusted" warning, but its hooks still run and its MCP servers still connect; project deny and ask rules apply anyway [S024]. (c) Any three: `--bare` (skips hooks, skills, MCP, CLAUDE.md and auto memory discovery) [S032]; `--setting-sources user` (leaves out the project's settings and their hooks) [S028, S005, S024]; `--strict-mcp-config` (only servers passed with `--mcp-config` connect) [S032, S005]; `--settings '{"disableAllHooks": true}'` [S028, S005]; `disabledMcpjsonServers` for a named server [S005]. Also: `--tools "Read,Grep,Glob"`, `--permission-mode dontAsk`, and removing the deploy token from the job's environment [S032, S005]. `--bare` limitation: it authenticates only with `ANTHROPIC_API_KEY` or an `apiKeyHelper`, not a subscription login, and no hook runs, not even one you pass yourself [S032].
- grading: 1 = (a) hooks run and `.mcp.json` connects without asking, with the token exposure, (b) allow rules skipped while hooks/MCP still load, (c) three correct hardening options with what each removes plus the `--bare` limitation. 0.5 = (a) right with only one or two hardening options, or (b) missing. 0 = claims `-p` asks for trust or approval first.

### W2-Q14
- answer: (a) On WSL 2 nothing changes here: command hooks, local MCP servers and plugin monitors **already ran outside the sandbox** with full user permissions, and sandbox credential controls cover sandboxed shell commands only (N8) [S025, S003, S006, S017]. On both platforms the control is `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1`, which scrubs credentials from every subprocess including hooks and stdio MCP servers (but leaves GitHub tokens, proxy settings and Git config variables), plus vetting the plugin [S005]. (b) A Read deny rule (`Read(./.env)`) binds file tools and the shell reads it recognises such as `cat .env`, on both platforms; on Windows deny the PowerShell form too, since a Bash deny alone does not reliably cover PowerShell [S005, S024, S018]. (c) On WSL 2 strict sandboxing (no unsandboxed retry) could keep a script from reading files outside the allowed paths; a deny rule never binds a script that opens the file itself [S005, S025]. Native Windows has **no sandbox** [S025], so add a PreToolUse guard hook (exec form, `onFailure: "block"`) as defence in depth, name its string-match residual risk, and rely on least-privilege, short-lived credentials so that a read costs little [S005, S026, S006]. (d) `sandbox.credentials` deny is unavailable on native Windows [S005]; use `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1`, keep long-lived keys out of the environment Claude Code starts in, and prefer short-lived credentials. If the key is ever printed: stop, **rotate first**, then trace and clean up, because transcripts are plaintext on disk [S005, S035].
- grading: 1 = (a) recognises that hooks/MCP/monitors were never sandboxed and names env scrub, (b) Read deny covers recognised shell reads (both shell forms), (c) script gap + no sandbox on Windows + guard hook with residual risk, (d) env scrub/least privilege instead of `sandbox.credentials`. 0.5 = two or three parts. 0 = claims the sandbox runs on native Windows or covered hooks and MCP servers.
