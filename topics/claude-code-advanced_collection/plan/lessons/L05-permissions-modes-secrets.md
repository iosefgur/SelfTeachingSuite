---
id: L05
title: "Permission rules, modes, settings precedence and secrets"
subtopics: [ST05, ST06]
minutes: 60
prerequisites: [L04]
---
# L05 · Permission rules, modes, settings precedence and secrets

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S024, S025, S022, S035]

L04 separated two kinds of control. Advisory context (CLAUDE.md, memory, skills) shapes what Claude *tries*. Deterministic controls decide what Claude Code *lets through*. This lesson covers the second kind in detail: permission rules, the settings files they live in, the permission modes, and the secret-handling controls. On native Windows, these controls have to stand in for a sandbox you do not have. The handbook puts it in one line: "an instruction is a preference, a permission rule is a control, and a hook is executable enforcement" (Soldani, p. 31) [S003]. Hooks are L06.

## Objectives
By the end you can:
1. **Evaluate** a tool call against allow/ask/deny rules: deny → ask → allow, first match wins, specificity does not matter, and a deny at any level wins.
2. **Write** Bash, PowerShell, Read/Edit, WebFetch, MCP and Agent rules with the correct wildcard and path anchors.
3. **Resolve** settings precedence and list merging, and the starting-mode precedence (a repository cannot opt you into auto or bypass).
4. **Compare** the six permission modes, protected paths, and the actions that are never auto-approved.
5. **Explain** what the sandbox adds on WSL 2/macOS/Linux and what native Windows must do instead. Name the secret-protection layers and give the incident order.

## Theory

### Rule evaluation
**Rules, not the model, decide.** Every tool call Claude proposes is checked by Claude Code against three lists in `permissions`: `deny`, `ask` and `allow`. The model does not enforce them [S024]. **The order is fixed: deny first, then ask, then allow. The first match in that order decides, and specificity does not change the order** [S024, S003]. So a broad deny `Bash(aws *)` blocks `aws s3 ls` even if `Bash(aws s3 ls)` is allowed. An ask rule still prompts when a narrower allow also matches [S024]. A deny rule cannot carry allowlist exceptions [S003].

**A bare tool name in deny removes the tool.** A deny entry such as `Bash` (no specifier) takes the tool out of Claude's context entirely. A scoped rule like `Bash(rm *)` leaves the tool available and blocks only matching calls [S003, S024].

**Compound commands.** Claude Code splits a command at `&&`, `||`, `;`, `|`, `|&`, `&` and newlines. For the command to run without a prompt, **every** subcommand must be allowed. A deny or ask rule fires if it matches **any** subcommand, even one inside `$(...)`, a subshell or a loop [S024]. Approving a compound with "don't ask again" saves one rule per subcommand [S024].

**Wrappers and environment assignments.** Before matching, Claude Code strips wrappers such as `timeout`, `time`, `nice`, `nohup`, `stdbuf`, `command` and bare `xargs`. It does **not** strip `npx`, `docker exec`, `direnv exec` or `devbox run`, so an allow rule `Bash(devbox run *)` allows anything that follows it [S024]. Leading `VAR=value` assignments are treated asymmetrically: **deny and ask rules match past any leading assignment, while allow rules match past only known-safe ones** such as `NODE_ENV=test`. So deny `Bash(rm *)` still matches `FOO=bar rm -rf tmp/` [S003].

**Rules are not a boundary around a program.** A rule matches the text of a tool call, not the program that ends up running. `Bash(curl *)` in deny does not stop `/usr/bin/curl …` or `sh -c 'curl …'`, and `Bash(git push *)` does not stop `git -C . push` [S024]. Real enforcement around a program takes the sandbox or a PreToolUse hook [S024], and L06 shows that a hook has string-matching limits of its own.

**Where rules sit in the whole decision.** The handbook's Figure 2 gives the order for one tool call [S003]:
1. A **PreToolUse hook** runs first. Exit 2 or a hook "deny" blocks the call before any rule is read.
2. **Deny** rules (managed first).
3. **Ask** rules.
4. **Allow** rules.
5. The **permission mode** decides whatever no rule decided.
6. The **sandbox**, if enabled, enforces filesystem and network limits at OS level.

A hook's "allow" never overrides a deny or ask rule [S024, S003].

▶ Check: see L05-Q2

### Rule syntax
- **Bash.** `*` matches any text, spaces included. Put it after the subcommand: `Bash(git log *)`, not `Bash(git *)`. **The space before a trailing `*` matters.** `Bash(ls *)` matches `ls` and `ls -la` but not `lsof`, while `Bash(ls*)` also matches `lsof` [S024]. A trailing ` *` also matches the bare command, and `Bash(*)` is the same as `Bash` [S024].
- **PowerShell.** Rules have the same shape, e.g. `PowerShell(Get-ChildItem *)`. Aliases are canonicalised (`gci`, `ls` and `dir` all become `Get-ChildItem`), matching is case-insensitive, and compound commands are split on `|` and `;` (plus `&&`/`||` in PowerShell 7+) [S024]. On this machine, deny both forms (`Bash(git push *)` **and** `PowerShell(git push *)`). A Bash deny alone does not reliably switch PowerShell off [S018].
- **Read/Edit paths** use gitignore syntax with four anchors [S024]:
  - `//path` is absolute on the filesystem;
  - `~/path` is under your home directory;
  - `/path` is relative to the **settings source** (the project root for project or local settings, `~/.claude` for user settings);
  - `path` or `./path` is relative to the current directory.

  Pitfall: `/Users/alice/secrets` is **not** absolute. A Read rule also covers some shell reads, such as `cat .env` [S024].
- **`.claudeignore` has no effect.** Use Read deny rules [S024].
- **WebFetch.** `WebFetch(domain:example.com)` names one host. `WebFetch(domain:*.example.com)` matches subdomains at any depth **but not the apex `example.com`** [S024, S003].
- **MCP.** `mcp__<server>__*` (or `mcp__<server>`) covers all of a server's tools, and `mcp__<server>__<tool>` covers one. Plugin servers appear as `mcp__plugin_<plugin>_<server>__*` [S024].
- **Agent.** `Agent(Explore)` in deny blocks the built-in Explore subagent [S024].

▶ Check: see L05-Q2

### Settings files and precedence
There are four settings files plus managed policy [S024, S015]:
- **User**: `~/.claude/settings.json`, which on Windows is `%USERPROFILE%\.claude\settings.json`.
- **Shared project**: `.claude/settings.json`, committed to the repository.
- **Project local**: `.claude/settings.local.json`, personal and not committed.
- **Managed**: a system file, MDM policy, or server-managed settings.

**Precedence, highest first** [S024, S015]:
1. Managed.
2. Command line `--settings <file-or-json>`.
3. Project local.
4. Shared project.
5. User.

Environment variables are **not** a level: each env/setting pair is decided individually [S024].

**List settings merge** across files; `permissions.allow` and `permissions.deny` are both unions [S024]. Scalar settings take the highest-precedence value, with one exception: for a few security keys a **stricter** value from a lower scope is honoured. An example is `permissions.denyInsteadOfPrompting: true` from user settings or `--settings` [S024].

**Two separate precedences.** Settings precedence decides which file's *value* wins. It does not decide permission outcomes. Rule evaluation is still deny → ask → allow over the merged lists, so **"if a tool is denied at any level, no other level can allow it"** (docs, Configure permissions) [S024, S015]. A user deny blocks a project allow, and a managed deny beats even `--allowedTools` [S024].

**Where "don't ask again" goes.** Choosing "Yes, and don't ask again" writes a rule to `.claude/settings.local.json` [S022, S024]. From a worktree the rule normally lands in the main checkout's file. **On Windows it stays with the worktree** [S024, S012, S031].

**Workspace trust.** A project's `permissions.allow` and `additionalDirectories` take effect only after you accept the trust dialog for that folder. **Project deny and ask rules apply immediately** [S024, S022]. `claude -p` and the Agent SDK never show the dialog. They skip the untrusted project's allow rules with a warning, but its hooks and `.mcp.json` servers still run (more on this in L06) [S024].

▶ Check: see L05-Q1

### Modes
**The six modes** [S024, S003]:

| Mode (config value) | Runs without asking | Sensible use |
|---|---|---|
| Manual (`default`, alias `manual`) | Reads in working dirs and actions that need no approval | Sensitive or unfamiliar work |
| `acceptEdits` | The above, plus file edits and simple filesystem commands in working dirs | Iterating on bounded local edits |
| `plan` | Reads; source edits wait for plan approval | Exploring and designing first |
| `auto` | Everything, with a background classifier reviewing actions | Long bounded tasks with verification |
| `dontAsk` | Reads and pre-approved tools; **anything that would prompt is denied** | Locked-down, repeatable runs |
| `bypassPermissions` | Everything, protected paths included | Isolated containers or VMs only |

Sources spell the Manual mode two ways: the docs use `default`, and `claude --help` on 2.1.318 lists `manual` [S024, S003]. Both are accepted. A help string is evidence that a value is supported, never evidence that an unlisted value is refused [S017].

**The Shift+Tab cycle** has three modes in every session: Manual → acceptEdits → plan. `bypassPermissions` joins the cycle only if the session was started with bypass enabled, and `auto` joins when it is available. **`dontAsk` is never in the cycle**; you set it at launch with `--permission-mode dontAsk` [S003].

**Starting-mode precedence** [S024, S003]:
1. `--permission-mode` (or `--dangerously-skip-permissions`) on the command line.
2. `permissions.defaultMode` from a settings file. **`auto` or `bypassPermissions` written in a project's `.claude/settings.json` or `.claude/settings.local.json` is ignored.** A project `auto` falls to the built-in default, and a project `bypassPermissions` starts the session in Manual [S003]. A repository cannot opt you into a risky mode.
3. The built-in default. **From 2.1.283 an interactive terminal or VS Code session starts in `auto`** where auto is available. **`claude -p` and Agent SDK runs start in Manual** (2.1.302+), so a call that needs approval is denied rather than asked [S003, S017 N1]. If auto is unavailable, the session starts in Manual [S024].

**What holds in every mode:**
- **Deny rules block in every mode, including `bypassPermissions`** [S024, S022].
- These actions are **never auto-approved** in any mode [S024]:
  - explicit ask rules;
  - `AskUserQuestion` and MCP tools marked as requiring user interaction;
  - critical-path removals such as `rm -rf ~`.
- **Protected paths** (`.git`, `.vscode`, `.idea`, `.husky`, most of `.claude`, and others) prompt in Manual and acceptEdits, go to the classifier in auto, are denied in dontAsk, and are allowed only in bypass. An allow rule such as `Edit(.claude/**)` does **not** pre-approve them [S024].
- **On Windows**, `Remove-Item` on system paths (drive roots and their top-level folders, home) or with bare wildcards is denied in every mode without asking. Recursive removal of the working directory or a parent needs approval [S024].

**`bypassPermissions` belongs in isolated containers and VMs only.** It also propagates to workflow agents and agent-team teammates, and they cannot decline it [S001 M09, S024].

▶ Check: see L05-Q1

### Sandbox and secrets (conceptual on Windows)
**What the sandbox is.** The sandbox is an OS-enforced boundary around **shell commands** (Bash, PowerShell, Monitor) and their child processes. It uses Seatbelt on macOS and bubblewrap on Linux and WSL 2 [S025]. **On native Windows, Claude Code runs commands unsandboxed** (docs, Sandboxing). You need WSL 2 or a container to get it [S025, S002].

**What runs outside the sandbox even where it exists** [S025, S003]:
- the built-in Read/Edit/Write/WebFetch tools, which follow permission rules instead;
- command hooks, local MCP servers and plugin monitors;
- `!` commands you type;
- `excludedCommands`;
- any command Claude **retries unsandboxed**.

**Strict mode** (`allowUnsandboxedCommands: false`) removes that retry path [S025]. **Credential controls** come in two modes [S003, S017 N8]:
- `deny` leaves the file unreadable or the variable unset.
- `mask` shows a placeholder, and the proxy substitutes the real value for allowed hosts. Masking is "a grant of use, not a redaction".

**`.env` is not a boundary** (M04). If Claude may read `.env`, its contents enter tool output and then the transcript. A secret in Claude Code's environment is inherited by its shell commands, hooks and local MCP servers [S005, S001].

**Table 12 in short: what each control reaches** [S005]:

| Control | Reaches | Does not reach |
|---|---|---|
| Read deny rule | File tools, `@file`, shell commands it recognises (`cat`, `head`, `sed`, `tee`) | A script or program that opens the file itself, recursive grep (sandbox off) |
| `sandbox.credentials` deny/mask | Sandboxed shell commands | File tools, hooks, local MCP servers, unsandboxed retries; **unavailable on native Windows** |
| `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1` | The environment of **every** subprocess, hooks and stdio MCP servers included (by name or value shape) | Files; **GitHub tokens, proxy settings and Git config variables are left in place** |
| `WebFetch(domain:…)` rule | The WebFetch tool (and it feeds the sandbox domain lists) | Shell commands outside the sandbox |

**On native Windows** the defence is built from other parts [S005, S025]:
- least-privilege, short-lived credentials (the main limit on damage after exposure);
- Read deny rules for both shells' file reads;
- `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB`;
- output discipline;
- Git hygiene.

**Transcripts are plaintext.** Local transcripts are stored in plaintext under `~/.claude/projects/` for the retention period [S035, S015]. So a secret that was printed once is a secret on disk.

**Incident order** when a credential reaches a transcript, commit, log or untrusted service [S005]:
1. Stop the task.
2. **Revoke or rotate first.**
3. Preserve the evidence, under access control.
4. Trace where the value went.
5. Remove it from files, logs and artifacts (for a commit, follow the host's removal procedure).
6. Fix the control and add a regression test.

Rotation comes before cleanup because the copy you can see is not the only copy.

▶ Check: see L05-Q3

## Worked examples

### 1. Matching eight commands against one rule set
Rule set: deny `Bash(git push *)`, `Bash(curl *)`, `Read(./.env)`; ask `Bash(npm publish *)`; allow `Bash(npm run *)`, `Bash(ls *)`. Mode: Manual [S024, S003, S005].

| Command | Decision | Why |
|---|---|---|
| `npm run test` | allow | Matches `Bash(npm run *)`; no deny or ask matches |
| `npm run build && git push origin main` | **deny** | Deny matches *any* subcommand |
| `lsof -i :8080` | Manual prompts | `Bash(ls *)` needs `ls` followed by a space; `lsof` does not match |
| `/usr/bin/curl https://example.com` | Manual prompts | The deny matches `curl …`, not the program called by path: rules are not a boundary |
| `git -C . push` | Manual prompts | `Bash(git push *)` does not match `git -C . push` |
| `FOO=1 git push` | **deny** | Deny rules match past any leading assignment |
| `cat .env` | **deny** | The Read rule covers shell reads it recognises |
| `timeout 60 npm publish` | **ask** | `timeout` is stripped before matching |

Three of the eight fall through to the mode. In `dontAsk` those three would be **denied** rather than prompted [S024].

### 2. A precedence puzzle
- User settings: allow `Bash(npm run *)`.
- Shared project `.claude/settings.json`: deny `Bash(npm run deploy *)`.
- Project local: allow `Bash(npm run deploy staging)`.

What happens to `npm run deploy staging`? The lists merge, and evaluation goes deny → ask → allow. The project deny matches, so the call is **denied**, even though project local outranks the shared project file in *settings* precedence. Settings precedence picks scalar values; it never lets an allow beat a deny [S024, S015]. `npm run lint` is allowed by the user rule.

Next, a teammate commits `"defaultMode": "bypassPermissions"` to the shared `.claude/settings.json`. You launch `claude` with no flag, and the session **starts in Manual**. Project files cannot raise the starting mode to bypass or auto [S003, S024]. To lock bypass out completely, managed settings can set `permissions.disableBypassPermissionsMode: "disable"` [S024].

### 3. A runnable evaluator (Try it)
This teaching model implements four behaviours [S024, S003]:
- deny → ask → allow;
- a trailing ` *` that also matches the bare command;
- compound splitting, where deny and ask need *any* subcommand and allow needs *every* subcommand;
- "no rule → the mode decides".

It is not Claude Code's real parser: it ignores quoting, `$(...)` and wrappers.

```python
"""Teaching model of Bash permission rules: deny -> ask -> allow, compound commands split.
Not Claude Code's real parser; it shows the decision order [S024, S003]."""
import re

RULES = {
    "deny": ["Bash(git push *)", "Bash(rm -rf *)"],
    "ask": ["Bash(npm publish *)"],
    "allow": ["Bash(npm run *)", "Bash(git status)", "Bash(git diff *)", "Bash(ls *)"],
}
SEPARATORS = re.compile(r"\s*(?:&&|\|\||;|\|)\s*")


def matches(rule, cmd):
    spec = rule[len("Bash("):-1]
    if spec.endswith(" *"):                     # trailing " *" also matches the bare command
        prefix = spec[:-2]
        return cmd == prefix or cmd.startswith(prefix + " ")
    return cmd == spec                          # no wildcard: exact command only


def first_match(kind, cmd):
    for rule in RULES[kind]:
        if matches(rule, cmd):
            return rule
    return None


def decide(command):
    parts = [p for p in SEPARATORS.split(command.strip()) if p]
    for kind in ("deny", "ask"):                # deny/ask: ANY subcommand is enough
        for part in parts:
            rule = first_match(kind, part)
            if rule:
                return kind, f"'{part}' matches {rule}"
    if all(first_match("allow", p) for p in parts):  # allow: EVERY subcommand must match
        return "allow", "every subcommand is allowed"
    return "mode", "no rule covers every part, so the permission mode decides"


COMMANDS = [
    "npm run lint",
    "npm run lint && git push",
    "git status; ls",
    "ls",
    "lsof -i",
    "npm publish --dry-run",
    "git diff HEAD | grep TODO",
    "rm -rf build",
]

for c in COMMANDS:
    decision, why = decide(c)
    print(f"{c:28} -> {decision:5} ({why})")
```

Output:
```text
npm run lint                 -> allow (every subcommand is allowed)
npm run lint && git push     -> deny  ('git push' matches Bash(git push *))
git status; ls               -> allow (every subcommand is allowed)
ls                           -> allow (every subcommand is allowed)
lsof -i                      -> mode  (no rule covers every part, so the permission mode decides)
npm publish --dry-run        -> ask   ('npm publish --dry-run' matches Bash(npm publish *))
git diff HEAD | grep TODO    -> mode  (no rule covers every part, so the permission mode decides)
rm -rf build                 -> deny  ('rm -rf build' matches Bash(rm -rf *))
```
Try it: add `Bash(npm run lint)` to `deny` and confirm that `npm run lint` is denied although the broader allow still matches.

## Common misconceptions
- **"A narrower allow beats a broad deny."** False. The order is deny → ask → allow, and specificity is irrelevant [S024, S003, S015].
- **"A PreToolUse hook that returns allow skips the deny rules."** False. A hook allow never bypasses a deny or ask rule [S024].
- **"A Bash deny on `curl` stops network access."** False. It does not match `/usr/bin/curl` or `sh -c 'curl …'`, and it does nothing about other programs. Only the sandbox restricts network access at OS level, and native Windows has no sandbox [S022, S024].
- **"`/home/me/secret.txt` in a Read rule is an absolute path."** False. A single leading `/` anchors at the settings source. Use `//` for absolute paths [S024].
- **"Committing `defaultMode: bypassPermissions` puts the team in bypass."** False. The session starts in Manual, and a project `auto` is ignored too [S024, S003].
- **"Shift+Tab eventually reaches dontAsk."** False. dontAsk is never in the cycle [S003].
- **"`.env` keeps credentials out of Claude's reach"** (M04). False as a guarantee. Use deny rules, credential controls, least privilege and output discipline [S001, S005].
- **"Masking a credential redacts it"** (N8). False. Masking authorises use at allowed hosts [S003, S017].
- **"The sandbox covers hooks, MCP servers and the Read tool."** False. They all run outside it [S025].
- **"The sandbox runs on native Windows."** False. It needs WSL 2, macOS or Linux [S025, S002].

## Summary
- Rules are evaluated **deny → ask → allow, first match**, regardless of specificity or settings level. Deny and ask fire on any subcommand of a compound, while allow needs every subcommand [S024, S003].
- Rules match **command text, not programs**: a path-qualified binary, `sh -c` or `git -C . push` slips past. Write both `Bash(...)` and `PowerShell(...)` forms on Windows [S024, S018].
- Settings precedence is managed > `--settings` > local > project > user, and lists merge. Project allow rules wait for workspace trust, while deny and ask apply at once [S024, S015].
- The starting mode comes from the flag, then from settings (a project cannot choose auto or bypass), then from the built-in default (auto interactively from 2.1.283; Manual for `-p` and the SDK). Deny rules hold in every mode [S003, S024].
- Native Windows has **no sandbox**. Protect secrets with Read denies, least-privilege credentials, `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` (which leaves GitHub tokens in place) and output discipline. If a secret leaks, **rotate first** [S025, S005].

## Check questions

### L05-Q1
- subtopic: ST05
- type: true-false
- difficulty: 1
- question: Your user settings (`~/.claude/settings.json`) deny `Bash(git push *)`. Because `.claude/settings.local.json` has higher settings precedence than user settings, adding `Bash(git push *)` to the **allow** list of the project-local file lets Claude push without a prompt.
- answer: False
- grading: 1 = False, with the reason. Settings precedence decides scalar values, but permission lists merge, and evaluation runs deny → ask → allow over the merged rules: "if a tool is denied at any level, no other level can allow it" [S024, S015]. 0.5 = False without a correct reason, or with "local is lower than user" (that is wrong: local outranks user). 0 = True.

### L05-Q2
- subtopic: ST05
- type: exercise
- difficulty: 2
- language: python
- question: Extend the evaluator from worked example 3 into `decide(command)`, which returns `deny`, `ask`, `allow` or `prompt` (no rule decides every part, so Manual mode asks). Implement these rules, which are taken from the docs and handbook [S024, S003]:
  (1) **Split** compound commands at `&&`, `||`, `;` and `|`.
  (2) **Deny**, then **ask**, then **allow**. Deny or ask fires if it matches *any* subcommand. Allow needs *every* subcommand to match. Specificity does not matter.
  (3) **Rule forms.** `Bash(X)` matches exactly `X`. `Bash(X *)` matches `X` or `X ` followed by anything. `Bash(X*)` (no space) is a plain prefix match. `Bash` or `Bash(*)` matches everything.
  (4) **Wrappers.** Strip `timeout` (with its one argument), `nice`, `nohup` and `time` from the front before matching any rule.
  (5) **Assignments.** Leading `NAME=value` assignments are stripped for deny and ask matching. For allow matching, only safe names are stripped (here only `NODE_ENV`), and matching stops at the first unsafe one.
  Compare tokens split on whitespace. Print `<command> -> <decision>` for each sample command.
- starter:
  ```python
  import re

  RULES = {
      "deny": ["Bash(rm *)", "Bash(git push *)"],
      "ask": ["Bash(git commit *)"],
      "allow": ["Bash(git status)", "Bash(git log *)", "Bash(git commit *)",
                "Bash(npm run *)", "Bash(ls*)"],
  }
  SAFE_ENV_NAMES = {"NODE_ENV"}
  WRAPPERS = {"timeout": 1, "nice": 0, "nohup": 0, "time": 0}   # wrapper -> arguments it takes

  COMMANDS = [
      "git status",
      'git commit -m "wip"',
      "ls -la && rm -rf build",
      "FOO=1 rm -rf tmp",
      "NODE_ENV=test npm run test",
      "DEBUG=1 npm run test",
      "timeout 30 git push origin main",
      "lsof -i",
      "git log --oneline | head -5",
      "git -C . push",
      "nice git log -3",
  ]


  def decide(command):
      # your code: split, strip, then deny -> ask -> allow -> prompt
      return "prompt"


  def main():
      for c in COMMANDS:
          print(f"{c} -> {decide(c)}")


  main()
  ```
- expected:
  ```
  git status -> allow
  git commit -m "wip" -> ask
  ls -la && rm -rf build -> deny
  FOO=1 rm -rf tmp -> deny
  NODE_ENV=test npm run test -> allow
  DEBUG=1 npm run test -> prompt
  timeout 30 git push origin main -> deny
  lsof -i -> allow
  git log --oneline | head -5 -> prompt
  git -C . push -> prompt
  nice git log -3 -> allow
  ```
- solution:
  ```python
  import re

  RULES = {
      "deny": ["Bash(rm *)", "Bash(git push *)"],
      "ask": ["Bash(git commit *)"],
      "allow": ["Bash(git status)", "Bash(git log *)", "Bash(git commit *)",
                "Bash(npm run *)", "Bash(ls*)"],
  }
  SAFE_ENV_NAMES = {"NODE_ENV"}
  WRAPPERS = {"timeout": 1, "nice": 0, "nohup": 0, "time": 0}   # wrapper -> arguments it takes
  SEPARATORS = re.compile(r"\s*(?:&&|\|\||;|\|)\s*")
  ASSIGNMENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*=")

  COMMANDS = [
      "git status",
      'git commit -m "wip"',
      "ls -la && rm -rf build",
      "FOO=1 rm -rf tmp",
      "NODE_ENV=test npm run test",
      "DEBUG=1 npm run test",
      "timeout 30 git push origin main",
      "lsof -i",
      "git log --oneline | head -5",
      "git -C . push",
      "nice git log -3",
  ]


  def view(cmd, for_allow):
      """Strip wrappers and leading assignments the way the rule kind allows."""
      tokens = cmd.split()
      while tokens:
          first = tokens[0]
          if ASSIGNMENT.match(first):
              if for_allow and first.split("=", 1)[0] not in SAFE_ENV_NAMES:
                  break                           # allow rules stop at an unsafe assignment
              tokens = tokens[1:]
          elif first in WRAPPERS:
              tokens = tokens[1 + WRAPPERS[first]:]
          else:
              break
      return " ".join(tokens)


  def matches(rule, cmd):
      if rule == "Bash":
          return True
      spec = rule[len("Bash("):-1]
      if spec == "*":
          return True
      if spec.endswith(" *"):                     # word boundary: bare command or command + space
          prefix = spec[:-2]
          return cmd == prefix or cmd.startswith(prefix + " ")
      if spec.endswith("*"):                      # no space: plain prefix (ls* matches lsof)
          return cmd.startswith(spec[:-1])
      return cmd == spec


  def any_rule(kind, cmd):
      return any(matches(r, cmd) for r in RULES[kind])


  def decide(command):
      parts = [p for p in SEPARATORS.split(command.strip()) if p]
      if any(any_rule("deny", view(p, False)) for p in parts):
          return "deny"
      if any(any_rule("ask", view(p, False)) for p in parts):
          return "ask"
      if all(any_rule("allow", view(p, True)) for p in parts):
          return "allow"
      return "prompt"


  def main():
      for c in COMMANDS:
          print(f"{c} -> {decide(c)}")


  main()
  ```
- answer:
  - **Decision order.** Deny and ask are checked over all subcommands before any allow, so `git commit` asks although an allow also matches. One denied part (`rm -rf build`) denies the whole compound.
  - **Wrappers and assignments.** `timeout 30` is stripped, so the push is denied. `FOO=1` is skipped for deny, so `rm` is denied. For allow, only `NODE_ENV` is skipped, so `DEBUG=1 npm run test` falls through to a prompt.
  - **The space before `*`.** `Bash(ls*)` has no space, so it matches `lsof`.
  - **Text, not intent.** `git -C . push` is not matched by `Bash(git push *)`: rules match text, not intent [S024].
  - **Pipes.** `head -5` has no allow rule, so the pipe prompts.

  Sources: [S024, S003].
- grading: 1 = output matches and the logic follows the stated rules (deny and ask over any part before allow; allow over every part; asymmetric assignment stripping). 0.5 = output matches but via a shortcut that would fail other inputs (e.g. "most specific rule wins", per-command special cases, the same assignment stripping for allow as for deny), or one line wrong with otherwise correct logic. 0 = wrong output on several lines, a crash, or reading stdin.

### L05-Q3
- subtopic: ST06
- type: explain
- difficulty: 2
- question: A colleague on WSL 2 enables the sandbox and adds `sandbox.credentials.envVars` with `{"name": "GITHUB_TOKEN", "mode": "deny"}`. They then say: "Now no part of Claude Code can see the token." (a) Name **three** places where the token can still be reached on their machine, and explain why. (b) You are on **native Windows**. Which single setting reaches the environment of hooks and stdio MCP servers as well as shell commands, and what is its gap for *this particular* variable? (c) What is the first incident step if the token is ever printed in a session, and why does it come before cleaning up?
- answer: (a) The sandbox credential deny covers **sandboxed shell commands only** [S005, S017 N8]. Still outside it [S025, S003, S005]:
  - command hooks;
  - local (stdio) MCP servers and plugin monitors;
  - `!` commands the user types;
  - `excludedCommands`;
  - an unsandboxed retry approved by the mode or by an allow rule;
  - the built-in file tools, if the token also sits in a file.

  All of these run with the user's full rights and inherit the environment.

  (b) `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1` scrubs credentials from every subprocess, hooks and stdio MCP servers included. But it **leaves GitHub tokens in place**, along with proxy settings and Git config variables [S005, S025]. So for `GITHUB_TOKEN` the real control is a least-privilege, short-lived token [S005].

  (c) Stop the task, then **revoke or rotate first** [S005]:
  - The value has already left the process: transcripts are plaintext on disk for the retention period [S035].
  - It may also have reached logs or telemetry.

  Cleaning one copy does not recall the others, but rotation makes every copy worthless.
- grading: 1 = (a) three valid places with the reason (outside the sandbox / sandbox covers shell commands only), (b) ENV_SCRUB plus its GitHub-token gap, and (c) rotate first with the reason. 0.5 = two of the three parts correct, or (b) names ENV_SCRUB without the gap. 0 = claims the sandbox or ENV_SCRUB covers everything, or puts cleanup before rotation.
