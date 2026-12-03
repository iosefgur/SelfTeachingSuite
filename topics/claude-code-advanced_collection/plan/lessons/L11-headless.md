---
id: L11
title: "Headless Claude Code (claude -p)"
subtopics: [ST15]
minutes: 60
prerequisites: [L05, L06, L08]
---
# L11: Headless Claude Code (`claude -p`)

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S032, S022, S024]

## Objectives
By the end you can:
1. **Run** `claude -p` with `text`, `json` and `stream-json` output and **parse** the results robustly: find result messages by `type`, and allow for a missing `structured_output`.
2. **Constrain** a run with `--allowedTools` (permission-rule syntax), `--tools` (built-in set only; MCP needs `--disallowedTools "mcp__*"`), `--permission-mode dontAsk`, `--permission-prompts none` and `--max-budget-usd`.
3. **Explain** `--bare` (what it skips, API-key-only auth, hooks never run) and the trust gaps of a non-bare `-p` run in a foreign repository, and **harden** such a run with `--setting-sources`, `--strict-mcp-config` and `disableAllHooks`.
4. **Use** `--json-schema` for structured output and `--resume <session_id>` to chain runs.
5. **Interpret** exit codes, SIGTERM, background work at exit and stdin piping.

## Theory

### Print mode basics
`claude -p "<prompt>"` (print mode) does one non-interactive run, prints a result and exits [S032].

- **Exit status**: 0 on success, non-zero on failure. An invalid flag is reported on stderr before the run starts [S032].
- **SIGTERM** ends the process with no result recorded. The turn in progress stays unfinished, Bash process trees are killed, and `SessionEnd` hooks still run. Send SIGINT instead if you want the turn to end cleanly [S032].
- **Stdin**: piped input is capped (a run over the cap exits non-zero) [S032]. Piping is the normal way to hand over a diff or a log: `git diff main | claude -p "…"` [S032, S031].
- **Background work at exit**: the run waits for background commands, subagents, workflows, Monitor watches and `/loop` wakeups, up to a ceiling. Reaching `--max-budget-usd` stops background work [S032]. A command that was moved to the background at its timeout can let `-p` exit **0 before that command finishes**. Raise `BASH_DEFAULT_TIMEOUT_MS` for long builds [S032]. MCP background work is not awaited [S032].
- **Starting mode**: `claude -p` and the Agent SDK start in **Manual** mode, not auto (handbook correction N1; 2.1.302+). In Manual `-p`, a call that needs approval is **denied**, not asked, unless a `PermissionRequest` hook or another mechanism approves it [S003, S017, S032].
- **Slash commands in `-p`**: user skills and commands work as `/name` in the prompt, but MCP skills do not. Terminal-only commands such as `/login` are unavailable [S032].

▶ Check: see L11-Q1

### Output formats
`--output-format` takes `text` (default), `json` or `stream-json` [S032].

- **`json`** gives one object containing `result`, `session_id`, `usage`, `total_cost_usd` and a per-model cost breakdown. When tool calls were denied, `permission_denials` lists them [S032].
- **`stream-json`** is NDJSON: one JSON event per line. Add `--verbose`, and `--include-partial-messages` for token deltas [S032]. Useful events [S032]:
  - `system` with subtype `init` lists the model, tools, MCP servers and plugins. A CI step can fail on its `plugin_errors` or `mcp_server_errors` (invalid `--mcp-config` entries are otherwise skipped silently when stderr is captured);
  - `system/api_retry` carries the attempt number and an error category such as `rate_limit` or `overloaded`;
  - messages from subagents carry `parent_tool_use_id`.
- **Find result messages by `type`, and take the last one.** A task notification can start another turn *after* a result message, so the first `result` in the stream is not necessarily the final answer [S032].

▶ Check: see L11-Q2

### Structured output
`--output-format json --json-schema '<schema>'` asks for an answer that matches a JSON Schema. The answer lands in the field **`structured_output`** [S032]. Four rules:
1. An invalid schema stops the run with an error (`--json-schema is not a valid JSON Schema`) [S032].
2. The schema keyword `format` is treated as an annotation only. It is not enforced [S032].
3. If Claude declines, **`structured_output` is absent**. Check that it exists before you use it [S032].
4. It works in print mode only [S032].

**Quoting on Windows.** PowerShell passes JSON to native programs differently from bash [S032]. Two reliable forms:
- Git Bash: `--json-schema "$(cat schema.json)"`;
- PowerShell: put the schema in a variable read from a file. If the quotes still get mangled, switch to Git Bash.

▶ Check: see L11-Q2

### Tool control and bounds
**`--allowedTools`** pre-approves tools and uses permission-rule syntax: `--allowedTools "Read,Grep,Glob,Bash(git diff *)"` [S032].
- **The space before `*` matters.** `Bash(git diff *)` matches `git diff --stat`. `Bash(git diff*)` also matches `git diff-index` [S032].
- **Pre-approval is not a whitelist.** Tools you did not list still run if they need no approval (reads in the working directory, for example) [S032].

**`--tools`** restricts which built-in tools *exist*: `""` (none), `"default"`, or a list. It does **not** touch MCP tools; remove those with `--disallowedTools "mcp__*"` [S032]. On macOS, Linux and WSL the default set leaves out Glob and Grep, but **native Windows keeps them** [S032]. The Agent SDK cookbook states the same split: `tools` decides which tools exist, `allowed_tools` which run without prompting. Restricting both to Read/Glob/Grep makes an agent read-only [S038].

**What happens to a call that would prompt** [S032, S024, S022]:
- **Manual (the `-p` default)**: denied, unless a `PermissionRequest` hook or another mechanism approves it.
- **`--permission-mode dontAsk`**: denies anything that would prompt. Reads in the working directories and read-only commands still run. This is the mode for locked-down CI.
- **`--permission-prompts none`** (v2.1.259+, one run only): prompts are denied unless a `PermissionRequest` hook allows them, Claude is told not to retry, and `AskUserQuestion` is removed. Denials appear as `permission_denied` events and in `permission_denials`. The persistent equivalent is `permissions.denyInsteadOfPrompting: true`.
- **`--permission-mode auto`**: a classifier decides. A blocked action is denied and the run continues [S022].

**Bounds** [S032, S034]:
- **`--max-budget-usd`** works in print mode only and is a **client-side estimate**. Subagent spend counts, and spend can go past the cap because the check runs after each response, so leave headroom. At the cap, new subagents fail with `Budget limit reached`.
- `--max-turns` appears in the docs' flag table but not in `claude --help` 2.1.318. The handbook's rule is that a help string shows what *is* supported and never proves that an unlisted flag is refused [S032, S017]. This course bounds runs with `--max-budget-usd`.

**Other flags** [S032]:
- `--restricted` (for evaluation harnesses: removes WebFetch and the command/code tools, loads only managed settings plus `--settings`, refuses bypassPermissions);
- `--safe-mode` (customisations off; auth, tools and permissions normal);
- `--system-prompt` replaces the system prompt (and drops the git status snapshot), while `--append-system-prompt` adds to it.

Before any unattended run, answer the docs' checklist [S022]:
1. What is "done"?
2. Can it check itself?
3. What may it touch?
4. What stops it?
5. Where does the result go, and who signs off?

▶ Check: see L11-Q3

### Bare mode and untrusted repositories
**`--bare`** skips auto-discovery of hooks, skills, custom commands, subagents, MCP servers, auto memory and CLAUDE.md [S032]. What still holds [S032]:
- Settings files and their **permission rules are still read**.
- **Auth comes only from `ANTHROPIC_API_KEY` or an `apiKeyHelper`** in `--settings`. Your Pro/Max login (OAuth, keychain) is not used.
- **Hooks never run in bare mode**, not even hooks passed with `--settings` or a plugin.
- Extras must be passed explicitly (`--settings`, `--mcp-config`, `--agents`, `--append-system-prompt`, `--plugin-dir`).
- The docs recommend it for scripts. Quote: "`--bare` is the recommended mode for scripted and SDK calls that don't need hooks, and will become the default for `-p` in a future release." (headless docs, *Start faster with bare mode*) [S032].

**Without `--bare`, `-p` trusts the folder it runs in.** It runs the project's `.claude/settings.json` hooks and connects the servers in `.mcp.json` **even in a folder you never trusted**. There is no trust dialog and no per-server approval [S032, S005]. The handbook puts it as: "A pipeline that checks out a branch and runs claude -p in it therefore connects whatever that branch's .mcp.json names." (p. 66) [S005]. A skill's `allowed-tools` is applied in such a run too [S005]. These are prompt-injection paths (ST08): the repository you analyse can bring its own code and tools.

Hardening options [S005, S032, S006]:
- `--bare`, if you have an API key and need no hooks or skills;
- `--setting-sources` to leave out project settings (for example `--setting-sources user`);
- `--strict-mcp-config` so that only servers passed with `--mcp-config` connect;
- `disabledMcpjsonServers` for a named server;
- `disableAllHooks` (subject to settings precedence).

**Sessions.** `--no-session-persistence` (print only) keeps no transcript [S032]. To chain runs, capture `session_id` from the JSON and pass it to `--resume <session_id>`, which finds the session by ID across projects. `--continue` picks the most recent session [S032].

▶ Check: see L11-Q1

## Worked examples

### Example 1: review a diff, read-only, with a budget (Git Bash)
```bash
git diff main | claude -p "List the risky changes in this diff, most severe first." \
  --output-format json \
  --allowedTools "Read,Grep,Glob" \
  --permission-mode dontAsk \
  --max-budget-usd 0.30 > review.json
python -c "import json; d=json.load(open('review.json', encoding='utf-8')); print(d['result']); print('cost', d['total_cost_usd'], 'denied', d.get('permission_denials'))"
```
- The diff arrives on stdin.
- `dontAsk` turns every would-be prompt into a denial, so the run cannot hang waiting for you.
- `--allowedTools` pre-approves the read tools.
- `result` and `total_cost_usd` come from the JSON object [S032].

Run it in a disposable worktree: without `--bare`, the repository's hooks and `.mcp.json` would load [S032].

### Example 2: structured output, and the "declined" case (Git Bash)
```bash
cat > schema.json <<'EOF'
{"type":"object","properties":{"functions":{"type":"array","items":{"type":"string"}}},"required":["functions"]}
EOF
claude -p "Extract the top-level function names from tools/progress.py" \
  --output-format json --json-schema "$(cat schema.json)" \
  --allowedTools "Read" --permission-mode dontAsk --max-budget-usd 0.20 > fn.json
python -c "import json; d=json.load(open('fn.json', encoding='utf-8')); print(d['structured_output']['functions'] if 'structured_output' in d else 'NO_STRUCTURED_OUTPUT: ' + d['result'])"
```
When Claude answers, `structured_output` holds `{"functions": [...]}`. When it declines (for example, the file is missing), the field is **absent**, and only `result` explains why [S032]. A script that indexes `d['structured_output']` blindly crashes on exactly the runs you most need to notice.

### Example 3: summarise a stream-json run
This program reads an embedded, abridged NDJSON stream. It prints the tools from the `init` event, the number of `mcp_server_errors`, and the **last** result's text and cost, then OK or FAIL. Two result messages simulate a task notification that started a second turn [S032].

```python
"""Summarise a claude -p --output-format stream-json --verbose run (abridged sample, field names from S032)."""
import json

# Abridged sample: one JSON object per line (NDJSON). Real events carry many more fields.
STREAM = """\
{"type": "system", "subtype": "init", "session_id": "a1b2c3", "tools": ["Read", "Grep", "Glob"], "mcp_server_errors": []}
{"type": "result", "session_id": "a1b2c3", "result": "First answer, before a task notification.", "total_cost_usd": 0.041}
{"type": "result", "session_id": "a1b2c3", "result": "Final answer: 2 risky changes.", "total_cost_usd": 0.067}
"""


def summarise(stream: str) -> None:
    init, last_result = None, None
    for line in stream.splitlines():
        if not line.strip():
            continue
        event = json.loads(line)
        if event.get("type") == "system" and event.get("subtype") == "init":
            init = event
        elif event.get("type") == "result":      # keep the LAST result, not the first
            last_result = event
    errors = init.get("mcp_server_errors", []) if init else ["no init event"]
    print("tools:", ", ".join(sorted(init["tools"])) if init else "-")
    print("mcp_server_errors:", len(errors))
    if last_result is None:
        print("status: FAIL (no result message)")
        return
    print("result:", last_result["result"])
    print(f"cost_usd: {last_result['total_cost_usd']:.3f}")
    print("status:", "FAIL" if errors else "OK")


summarise(STREAM)
```
Change `"mcp_server_errors": []` to `["db: connection refused"]` and the status becomes FAIL: that is how CI fails fast on a broken server [S032].

## Common misconceptions
- **"`-p` asks before running a repository's hooks or `.mcp.json` servers."** It doesn't, even in a never-trusted folder [S032, S005].
- **"`--bare` uses my Pro/Max login."** Only `ANTHROPIC_API_KEY` or an `apiKeyHelper` [S032].
- **"`--bare` still runs hooks I pass with `--settings`."** Hooks never run in bare mode [S032].
- **"`structured_output` is always present."** It is absent when Claude declines [S032].
- **"`Bash(git diff*)` means the same as `Bash(git diff *)`."** Without the space it also matches `git diff-index` [S032].
- **"`--max-budget-usd` is a hard billing cap."** It is a client-side estimate, checked after each response, and spend can pass it [S032, S034].
- **"`--tools` blocks MCP tools."** It restricts built-ins only. Use `--disallowedTools "mcp__*"` [S032].
- **"The first result message is the final one."** A task notification can start another turn. Take the last result [S032].
- **"If a flag is missing from `--help`, it is unsupported."** A help string is evidence of support, never of refusal [S017].

## Summary
- `-p` starts in Manual mode, and a call that needs approval is denied. Exit codes, SIGTERM (no result recorded) and background work at exit all affect what "success" means.
- `json` gives `result`, `session_id`, `total_cost_usd` and `permission_denials`. In `stream-json`, find events by `type` and take the last `result`.
- `--json-schema` puts the answer in `structured_output`, which can be missing. Always check for it.
- `--allowedTools` pre-approves (mind the space before `*`), `--tools` limits which built-ins exist (not MCP), `dontAsk` and `--permission-prompts none` deny instead of asking, and `--max-budget-usd` is an estimate with overshoot.
- Non-bare `-p` runs a repository's hooks and `.mcp.json` without asking. Use `--bare` (API key only, no hooks) or `--setting-sources`, `--strict-mcp-config` and `disableAllHooks` for untrusted checkouts, and chain runs with `--resume <session_id>`.

## Check questions

### L11-Q1
- subtopic: ST15
- type: true-false
- difficulty: 1
- question: If you run `claude -p "summarise this repo"` (without `--bare`) inside a freshly cloned repository that you have never opened interactively, Claude Code first asks for workspace trust before it runs that repository's hooks or connects the servers in its `.mcp.json`.
- answer: False
- grading: 1 = False, with the reason: non-bare `-p` runs project hooks and connects `.mcp.json` servers even in a never-trusted folder, with no trust dialog and no per-server approval [S032, S005]. Defences are `--bare`, `--setting-sources`, `--strict-mcp-config` or `disableAllHooks`. 0.5 = False without the reason. 0 = True.

### L11-Q2
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: python
- question: A nightly script stores each `claude -p --output-format json --json-schema …` result. Write `check(run)` for the embedded, abridged results (field names from [S032]) and print `<session_id>: <flags>`. Rules, applied in this order, with all matching flags separated by one space:
  1. `NO_STRUCTURED_OUTPUT` if the key `structured_output` is absent;
  2. `DENIALS:n` if `permission_denials` is non-empty (n = its length; each entry is abridged to a tool name);
  3. `OVER_BUDGET` if `total_cost_usd` is greater than the given `BUDGET_ALERT_USD` (0.25);
  4. `OK` if none of the above apply.
- starter:
  ```python
  import json

  BUDGET_ALERT_USD = 0.25   # given threshold for this exercise

  RUNS = [
      '{"result": "done", "session_id": "s1", "total_cost_usd": 0.12, "structured_output": {"functions": ["login"]}, "permission_denials": []}',
      '{"result": "I could not produce that format.", "session_id": "s2", "total_cost_usd": 0.08, "permission_denials": []}',
      '{"result": "done", "session_id": "s3", "total_cost_usd": 0.31, "structured_output": {"functions": []}, "permission_denials": ["Bash", "Bash"]}',
      '{"result": "partial", "session_id": "s4", "total_cost_usd": 0.40, "permission_denials": ["Edit"]}',
  ]


  def check(run: dict) -> list[str]:
      # your code: return the list of flags, or ["OK"]
      return []


  def main() -> None:
      for raw in RUNS:
          run = json.loads(raw)
          print(f"{run['session_id']}: {' '.join(check(run))}")


  main()
  ```
- expected:
  ```
  s1: OK
  s2: NO_STRUCTURED_OUTPUT
  s3: DENIALS:2 OVER_BUDGET
  s4: NO_STRUCTURED_OUTPUT DENIALS:1 OVER_BUDGET
  ```
- solution:
  ```python
  import json

  BUDGET_ALERT_USD = 0.25   # given threshold for this exercise

  RUNS = [
      '{"result": "done", "session_id": "s1", "total_cost_usd": 0.12, "structured_output": {"functions": ["login"]}, "permission_denials": []}',
      '{"result": "I could not produce that format.", "session_id": "s2", "total_cost_usd": 0.08, "permission_denials": []}',
      '{"result": "done", "session_id": "s3", "total_cost_usd": 0.31, "structured_output": {"functions": []}, "permission_denials": ["Bash", "Bash"]}',
      '{"result": "partial", "session_id": "s4", "total_cost_usd": 0.40, "permission_denials": ["Edit"]}',
  ]


  def check(run: dict) -> list[str]:
      flags = []
      if "structured_output" not in run:
          flags.append("NO_STRUCTURED_OUTPUT")
      denials = run.get("permission_denials") or []
      if denials:
          flags.append(f"DENIALS:{len(denials)}")
      if run["total_cost_usd"] > BUDGET_ALERT_USD:
          flags.append("OVER_BUDGET")
      return flags or ["OK"]


  def main() -> None:
      for raw in RUNS:
          run = json.loads(raw)
          print(f"{run['session_id']}: {' '.join(check(run))}")


  main()
  ```
- answer: Test for the *presence* of `structured_output` (`"structured_output" not in run`), because a declined answer simply omits it [S032]. Note that s3 has `structured_output` with an empty list, which is present and valid, so a truthiness test (`if not run.get("structured_output")`) would wrongly flag it. Count `permission_denials` [S032], and compare the estimated cost with the threshold, remembering that the budget flag is an estimate [S032].
- hint: An empty list inside `structured_output` is still structured output.
- grading: 1 = output matches with a key-presence test and the stated flag order. 0.5 = output matches but the logic uses a truthiness test that would flag `{"structured_output": {}}` or `[]`, or reads `run["structured_output"]` unguarded, or a minor format error. 0 = wrong output, a crash, or reads stdin.

### L11-Q3
- subtopic: ST15
- type: mcq
- difficulty: 2
- question: A commit-message bot runs `claude -p … --permission-mode dontAsk --allowedTools "<rule>"`. It must be able to run `git diff --stat` and `git diff --cached` without a prompt, but **not** `git diff-index HEAD`. Which rule fits?
- options: A) `Bash(git diff*)` B) `Bash(git diff *)` C) `Bash(git *)` D) `Bash(git diff)`
- answer: B
- grading: 1 = B: the space before `*` limits the match to `git diff` followed by arguments, while `git diff*` also matches `git diff-index` [S032, S024]. C pre-approves every git command, including `push`, and the docs advise putting the wildcard after the subcommand [S024]. D has no wildcard, so it does not cover the commands with arguments. 0 = any other option.
