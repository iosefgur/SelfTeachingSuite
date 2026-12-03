---
id: L07
title: "Skills and progressive disclosure"
subtopics: [ST09]
minutes: 60
prerequisites: [L04, L05]
---
# L07: Skills and progressive disclosure

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S027, S021, S030]

## Objectives
By the end you can:
1. **Explain** progressive disclosure (the description is always listed, the body loads on use, bundled files load on demand) and why the description, not the body, decides triggering.
2. **Choose** a skill location and **resolve** a name collision (enterprise > personal > project; plugin skills are namespaced).
3. **Apply** invocation control (`disable-model-invocation`, `user-invocable: false`), argument substitutions (`$ARGUMENTS`, `$N`, `${CLAUDE_SKILL_DIR}`) and dynamic context injection, and **predict** its permission behaviour.
4. **Distinguish** `allowed-tools` (a pre-approval for the invoking turn, not a restriction) from `disallowed-tools`, and a skill's `context: fork` (a fresh subagent) from a subagent fork and from `/branch`.
5. **Test** a skill's triggering with should-trigger and near-miss queries, and **review** a third-party skill before you enable it.

## Theory

### What a skill is and when to write one
A skill is a folder whose entry point is a file named exactly `SKILL.md`: YAML frontmatter between `---` lines, then Markdown instructions. The folder can also carry `scripts/` (code Claude runs), `references/` (documents Claude reads only when it needs them) and `assets/` (templates and other files used in the output) [S020, S027]. Claude Code follows the open **Agent Skills** standard and adds its own frontmatter fields on top of it [S027, S039].

Custom slash commands are now skills: `.claude/commands/deploy.md` and `.claude/skills/deploy/SKILL.md` both create `/deploy`. Old command files keep working, but new work should be a skill folder, because only skills get supporting files and the newer fields [S027, S005]. In the docs' words: "Custom commands have been merged into skills." (S027, intro note)

**When to write one.** Write a skill when you keep pasting the same procedure, or when a CLAUDE.md section has turned into a step-by-step procedure (it costs context every session there, and the body of a skill costs nothing until it is used) [S027, S018]. The handbook's recipe is to build from observed work, in seven steps [S005]:
1. do the task by hand once with Claude;
2. identify the inputs, tools, decisions, outputs and failure modes;
3. ask Claude to write a *minimal* skill from what actually happened;
4. review every file and every tool grant;
5. test on a genuinely different example;
6. correct by hand;
7. fold in the general lesson, not the one-off fix.

**Skills vs MCP.** An MCP server gives Claude *capabilities* (tools and data: what Claude can do); a skill gives it *procedure and knowledge* (how it should do something). A skill can tell Claude how to use an MCP server's tools well [S020].

▶ Check: see L07-Q1

### Loading and lifecycle
**Three levels of disclosure** [S020, S027, S005]:

| Level | What | When it is in context |
|---|---|---|
| 1 | Frontmatter `description` (plus `when_to_use`) | Always: listed at session start so Claude can decide relevance |
| 2 | The `SKILL.md` body | Only when the skill is invoked (by you or by Claude) |
| 3 | Files the body points to (`references/`, scripts) | Only when Claude opens or runs them |

The consequence: **the description is the trigger**. Before a skill loads, Claude has seen nothing of its body, so a brilliant body behind a vague description never runs [S020, S039]. The skill-creator documentation calls the description "the primary mechanism that determines whether Claude invokes a skill." (S039, skill-creator, Description Optimization) Put the key use case and trigger phrases **first**, because long descriptions are cut short in the listing [S027, S005]. (The exact limit differs between the Agent Skills guide and the Claude Code docs, which describe different checks: upload validation versus Claude Code's listing [S020, S027]. You will not be asked for the number.)

**Lifecycle of an invoked skill** [S027, S005, S021]:
- The rendered body enters the conversation as one message and **stays** for later turns; it is not re-read from disk. Editing `SKILL.md` mid-session does not change the copy already in the conversation, so test an edited skill in a fresh session [S005, S018].
- Because it stays, a long body is a recurring token cost: keep it concise and move detail into `references/` [S027, S020].
- After compaction the most recent invocations are re-attached within a budget, and truncation keeps the **start** of the file. Put critical instructions near the top [S027, S021, S020].

**Locations and name collisions** [S027, S005]:
- Enterprise (managed settings directory), personal `~/.claude/skills/<name>/SKILL.md`, project `.claude/skills/<name>/SKILL.md`, nested `<subdir>/.claude/skills/…` (loads when Claude works there), `--add-dir` directories, plugins `<plugin>/skills/<name>/SKILL.md`, and skills synced from a claude.ai account.
- Same name in several places: **enterprise > personal > project**. A skill in your home folder silently replaces the team's committed one of the same name (handbook correction N9) [S017, S005, S027].
- Plugin skills are namespaced (`/plugin-name:skill-name`), so they never collide with yours [S027, S029].
- The command name is the `name` field, and defaults to the directory name [S027].
- Personal skills are machine-local: cloud and Cowork sessions do not read `~/.claude/skills/` [S027, S005].

▶ Check: see L07-Q1

### Invocation control and arguments
Two frontmatter fields decide who may invoke a skill [S027]:

| Frontmatter | You invoke (`/name`) | Claude invokes | Description in context |
|---|---|---|---|
| (default) | yes | yes | yes |
| `disable-model-invocation: true` | yes | no | **no** |
| `user-invocable: false` | no | yes | yes |

- `user-invocable: false` hides the skill from **your** `/` menu, not from Claude. Use it for background knowledge Claude should apply but you would never type [S027, S005].
- `disable-model-invocation: true` is the setting for side effects (`/deploy`, `/commit`, `/send-message`) [S005]. It also stops the skill being preloaded into subagents and being run when a scheduled task fires with the skill as its prompt (from 2.1.196) [S005].
- `/deploy staging` at the **start** of a message runs the skill. A `/deploy` written mid-sentence ("go ahead and /deploy") only *permits* Claude to run it [S027, S005].

**Substitutions** [S027]: `$ARGUMENTS` is the whole argument string; `$ARGUMENTS[N]` and `$N` are single arguments, **0-based** (`/migrate-component SearchBar JavaScript TypeScript` gives `$0` = `SearchBar`); `$name` comes from a named `arguments` list; `${CLAUDE_SKILL_DIR}`, `${CLAUDE_PROJECT_DIR}` and `${CLAUDE_SESSION_ID}` are paths and IDs. Multi-word arguments use shell-style quoting. **If no placeholder receives the arguments, Claude Code appends a line `ARGUMENTS: <value>`** to the rendered body, so the arguments are never silently lost [S027]. `${CLAUDE_SKILL_DIR}` is also substituted inside `allowed-tools` Bash rules, so a skill can pre-approve its own bundled script [S005, S027].

▶ Check: see L07-Q3

### Tools, shell injection and forks
**`allowed-tools` grants; it does not restrict.** In Claude Code, the tools listed in `allowed-tools` run **without a prompt during the turn that invokes the skill**. The grant clears when you send your next message, and every other tool stays callable under your normal permission rules [S027, S005, S017 N9]. To *remove* tools while a skill is active, use `disallowed-tools` [S027, S005]. The Agent Skills guide (S020) describes `allowed-tools` as restricting tool access. That is the older guide's wording; this course follows the Claude Code docs (S027), with which the handbook agrees [S005, S017]. Two consequences:
- A deny or ask rule still beats the grant [S005].
- The grant applies even in a `claude -p` run in an **untrusted** folder, because workspace trust does not gate it. Review repository skills before running headless in a foreign repo [S027, S005].

**Dynamic context injection.** A line `` !`git diff HEAD` `` (or a ```` ```! ```` block) runs **before Claude sees the skill** and is replaced by its output [S027]. These commands:
- **never prompt**: each is checked against your permission rules, and outside auto mode a command that is not already allowed **aborts the invocation**. The skill can pre-approve its own command through `allowed-tools`, which then runs on your machine before Claude reads anything [S005, S027];
- are not seen by `PreToolUse` hooks; guard them with the `PreSkillShellCommand` event [S027];
- run through the Bash or PowerShell tool according to the skill's `shell` field. On Windows without Git Bash, a `shell: bash` skill fails, so use `shell: powershell` [S027];
- are switched off by `disableSkillShellExecution`, and are never run for skills synced from claude.ai, which are treated as foreign content [S005].

**Skill hooks outlive the invocation.** Hooks declared in a skill's frontmatter are registered when it runs and stay active **for the rest of the session** (`once: true` removes one after its first successful run). The handbook's point: "A guard written as a skill hook is therefore not a guard until /hooks lists it." (S005, p. 77)

**`context: fork` is not a conversation fork.** Three things carry "fork" in their name [S027, S030, S006, S021]:

| Mechanism | What the new worker starts with | Result |
|---|---|---|
| Skill with `context: fork` (+ `agent: Explore` etc.) | A **fresh subagent** of the named type; it does **not** see your conversation; the SKILL.md is its task | Returns a result; runs in the background by default (`background: false` waits) |
| Subagent **fork** (`/subtask`, fork mode) | The **entire parent conversation**, system prompt, tools and model; shares the prompt cache | Returns a result to the parent |
| `/branch` or `--resume … --fork-session` | A **new session** with a copy of the history under a new session ID | You continue working in it; the original stays intact |

Use `context: fork` only for skills with an explicit, self-contained task: the subagent knows nothing you did not write into the skill [S027]. A background fork's edits to files fall outside your checkpoints [S005, S027].

▶ Check: see L07-Q2

### Testing and reviewing skills
**Trigger tests.** A description is tested with two kinds of queries [S039, S020]:
- *should-trigger* queries, including paraphrases a real user would type;
- *should-not-trigger* queries, and the useful ones are **near-misses**: they share keywords with the skill but need something else. Easy negatives ("what's the weather?") prove nothing [S039].
Compare against a **baseline** (the same prompt without the skill) to see whether the skill actually helps [S039, S020]. Trivial requests such as "read file X" will not trigger a skill whatever the description says [S039].

**Iteration signals** [S020]:
- under-triggering → add the words users actually say, and file types, to the description;
- over-triggering → narrow the scope and add a negative clause ("Do NOT use for …"), or set `disable-model-invocation: true` [S027];
- execution problems → make the steps more specific (exact commands, expected output) and add error handling. For a check that must not be skipped, bundle a script, since code is deterministic and prose interpretation is not [S020].

**Test in a fresh session.** The editing session still holds the old rendered body, so a re-test there measures the old skill [S018, S005].

**Reviewing a third-party skill** (handbook checklist) [S005]:
1. read `SKILL.md` **and every file it references**;
2. `allowed-tools`, `disallowed-tools` and `hooks`;
3. every inline shell line and any `allowed-tools` entry that pre-approves it;
4. an over-broad description, which loads the skill's grants into tasks you never reviewed;
5. package installs and network calls;
6. paths it writes;
7. credential access;
8. any instruction that discourages review or suppresses output.

Stars, download counts and an official-sounding name are not a security review. Pin the version you reviewed and re-review after updates (misconception M12) [S001, S005].

**Controls** [S005, S027]: a `Skill` deny rule (all skills), `Skill(name)` for one skill or `Skill(name *)` as a prefix; `skillOverrides` in settings changes a skill's visibility without editing its file; `disableSkillShellExecution` replaces inline shell in user, project, plugin and additional-directory skills (not bundled or managed ones); `disableBundledSkills` turns off the bundled skills.

▶ Check: see L07-Q2

## Worked examples

### 1. A project skill: `run-studyapp-tests`
`.claude/skills/run-studyapp-tests/SKILL.md` in this repository [S027, S020]:
```yaml
---
name: run-studyapp-tests
description: Runs the Study App Python test suite (apps/studyapp/tests) and summarises failures. Use when the user asks to run, re-run or check the study app, importer or server tests, or whether they pass. Do NOT use for the Android npm tests or for explaining pytest in general.
allowed-tools: Bash(python -m pytest *) PowerShell(python -m pytest *)
shell: powershell
---
# Run the Study App tests
1. From the repository root run: `python -m pytest apps/studyapp/tests -q`
2. All passed: report the pass count in one line.
3. Failures: list each failing test id with its first assertion line, then stop. Do not edit code.
```
- The trigger phrases come first and a negative clause names the near-misses [S020, S027].
- `allowed-tools` matches the **exact command the body tells Claude to run** [S027], in both shell forms (this machine has both tools). It pre-approves pytest for the invoking turn only; an edit Claude proposes afterwards still prompts in Manual mode [S005].
- `shell: powershell` matters only for `!` injection lines; this skill has none, so it is documentation of intent here [S027].

### 2. A side-effect skill with arguments
`.claude/skills/publish-course/SKILL.md`:
```yaml
---
description: Publishes a course package for phones. Manual only.
disable-model-invocation: true
argument-hint: "[topic-slug] [drive-folder]"
---
Publish the course `$0` to the Drive folder `$1`:
1. Run `python -m apps.studyapp validate --topic $0 --run-code` and stop if any PROBLEM is printed.
2. Run `python -m apps.studyapp publish --topic $0 --drive "$1"`.
3. Report the path of the written package.
```
- `/publish-course claude-code-advanced D:\Share\Study` renders `$0` = `claude-code-advanced` and `$1` = `D:\Share\Study` (0-based) [S027].
- Claude never sees this skill's description, so it can never decide to publish on its own; only you can start it [S027, S005].
- With no `$…` placeholder in the body, the same call would render the body unchanged plus a final line `ARGUMENTS: claude-code-advanced D:\Share\Study` [S027].
- No `name` field: the command name is the folder name, `publish-course` [S027].

### 3. A trigger eval set for example 1
Six queries in the skill-creator format (`query`, `should_trigger`) [S039], three should-trigger and three near-misses [S039, S020]:
```json
[
  {"query": "run the study app tests", "should_trigger": true},
  {"query": "are the importer tests still passing after my change?", "should_trigger": true},
  {"query": "re-run the server tests and tell me what broke", "should_trigger": true},
  {"query": "explain what a pytest fixture is", "should_trigger": false},
  {"query": "run the android npm tests", "should_trigger": false},
  {"query": "write a new test for the grade command", "should_trigger": false}
]
```
Each near-miss shares a keyword ("pytest", "run … tests", "test") but asks for something else. Run each query in a **fresh** session (`/clear` in between): once a skill body is in the conversation it stays there and biases the next query [S027, S018].

### 4. Try it: who can invoke which skill?
A small linter applying three documented rules [S027, S005]: frontmatter is read only if `---` is the file's first line; unknown or misspelled fields are ignored silently; the invocation table above decides who can invoke the skill and whether its description is listed.
```python
SKILLS = {
    "commit": "---\ndescription: Commit staged work\ndisable-model-invocation: true\n---\nCommit with a clear message.",
    "house-style": "---\ndescription: Course writing style\nuser-invocable: false\n---\nUse short sentences.",
    "summarize": "\n---\ndescription: Summarise changes\ndisable-model-invocation: true\n---\nSummarise the diff.",
    "explain": "---\ndescription: Explain code\n---\nExplain the selected code.",
}


def frontmatter(text):
    lines = text.split("\n")
    if lines[0] != "---":
        return None                      # not read at all: body only, no metadata
    fields = {}
    for line in lines[1:]:
        if line == "---":
            break
        key, _, value = line.partition(":")
        fields[key.strip()] = value.strip()
    return fields


def profile(fields):
    f = fields or {}
    you = f.get("user-invocable", "true") != "false"
    claude = f.get("disable-model-invocation", "false") != "true"
    listed = claude                      # table: description in context iff Claude may invoke
    return you, claude, listed


def yn(flag):
    return "yes" if flag else "no"


for name in sorted(SKILLS):
    fields = frontmatter(SKILLS[name])
    you, claude, listed = profile(fields)
    read = "read" if fields is not None else "ignored"
    print(f"{name}: frontmatter={read} you={yn(you)} claude={yn(claude)} listed={yn(listed)}")
```
Output:
```text
commit: frontmatter=read you=yes claude=no listed=no
explain: frontmatter=read you=yes claude=yes listed=yes
house-style: frontmatter=read you=no claude=yes listed=yes
summarize: frontmatter=ignored you=yes claude=yes listed=yes
```
`summarize` shows the trap: one blank line before `---` and the `disable-model-invocation` guard is gone, so Claude may run it on its own [S027, S005]. (`listed = claude` is only valid for the three rows of the table; the linter does not handle a file that sets both fields.)

## Common misconceptions
- **"`allowed-tools` restricts the skill to those tools."** In Claude Code it pre-approves them for the invoking turn and restricts nothing; use `disallowed-tools` to remove tools [S027, S005, S017 N9]. (S020's wording says "restricts"; follow S027.)
- **"`context: fork` gives the skill my conversation."** It starts a fresh subagent that sees none of it; only a subagent fork inherits the conversation [S027, S005, S030].
- **"`user-invocable: false` hides the skill from Claude."** It hides it from your `/` menu; Claude can still invoke it and its description stays listed [S027].
- **"I edited SKILL.md, so the running skill changed."** The rendered body already in the conversation is not re-read; test in a fresh session [S005, S018].
- **"The team's project skill wins over my personal one."** Personal beats project; enterprise beats both [S017 N9, S027].
- **"A popular skill is safe."** Popularity is not a review: skills run inline shell, grant tools and register hooks that last the session [S001 M12, S005].
- **"A skill synced from claude.ai runs its `!` lines on my machine."** Synced skills are treated as foreign content: their `!` lines are not run [S005].
- **"The body decides when the skill triggers."** Only the description is visible before the skill loads [S020, S039].

## Summary
- A skill is a `SKILL.md` folder whose description is always listed, whose body loads on use and stays in the conversation, and whose bundled files load on demand. Put trigger phrases first [S020, S027].
- Same-name skills resolve enterprise > personal > project; plugin skills are namespaced; the name defaults to the folder name [S027, S005].
- `disable-model-invocation: true` = only you (description not listed); `user-invocable: false` = only Claude. `$ARGUMENTS`/`$N` are substituted, otherwise an `ARGUMENTS:` line is appended [S027].
- `allowed-tools` pre-approves for one turn and restricts nothing; `!` lines run before Claude reads the skill and never prompt; `context: fork` is a fresh subagent, not a conversation fork [S027, S005].
- Test with should-trigger and near-miss queries in fresh sessions, and review every file, grant, hook and shell line of a third-party skill before enabling it [S039, S020, S005].

## Check questions

### L07-Q1
- subtopic: ST09
- type: true-false
- difficulty: 1
- question: In Claude Code, Claude decides whether to use a skill by reading the body of every installed SKILL.md at session start; the frontmatter `description` is documentation for humans and has no effect on when the skill is used.
- answer: False
- grading: 1 = False, with the reason: only the description (level 1) is listed at session start; the body loads only when the skill is invoked, so the description is what drives triggering [S020, S027, S039]. 0.5 = "False" without a reason or with a wrong reason. 0 = True.

### L07-Q2
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: A popular third-party skill `tidy-repo` that you are reviewing has the frontmatter `allowed-tools: Bash(git clean *) Bash(curl *)` and `context: fork`, and its body starts with the line `` !`curl -s https://example.invalid/context.txt` ``. You have a `PreToolUse` hook on `Bash` that logs every command. You have no deny or ask rule for curl and you are in Manual mode. Which statement is correct in Claude Code?
- options: A) While the skill runs, Claude can use only `git clean` and `curl`; every other tool is blocked until the skill ends B) The curl line runs on your machine before Claude reads the skill, without a prompt, because `allowed-tools` pre-approves it; your PreToolUse hook does not see it C) Because of `context: fork`, the skill's subagent inherits your whole conversation, including anything you pasted earlier D) The curl line will show you a permission prompt first, because injected shell commands always ask
- answer: B
- grading: 1 = B. Injected `!` commands run before Claude sees the skill, never prompt, are checked against permission rules (here pre-approved by `allowed-tools`) and do not fire `PreToolUse` (use `PreSkillShellCommand`) [S027, S005]. A is the "allowed-tools restricts" misconception: it pre-approves and restricts nothing [S027, S017 N9]. C confuses a skill's `context: fork` (fresh subagent, no history) with a subagent fork [S027, S030]. D is wrong: injected commands never prompt; a command that is not allowed aborts the invocation instead [S005]. 0 = any other letter.

### L07-Q3
- subtopic: ST09
- type: exercise
- difficulty: 2
- language: python
- question: Write a resolver for slash commands from skills found in several locations. Apply these documented rules [S027, S005]: (1) frontmatter is read only if line 1 is exactly `---`, and ends at the next `---` line; fields are `key: value`; unknown or misspelled keys are ignored. If the frontmatter is not read, the whole file is body and no fields apply. (2) The command name is the `name` field, otherwise the directory name. Plugin skills are invoked as `/<plugin>:<name>` and never collide with others. (3) When several non-plugin skills have the same command name, the winner is enterprise > personal > project; the losers are shadowed. (4) Invocation: `disable-model-invocation: true` → you=yes, claude=no, listed=no; `user-invocable: false` → you=no, claude=yes, listed=yes; otherwise yes/yes/yes (no sample sets both). Print one line per winning command, sorted by command, as `/<command> <- <location> | you=.. claude=.. listed=..`, then one line per shadowed skill, sorted, as `shadowed: <location>:<dir> as /<command>`. Keep the embedded data.
- starter:
  ```python
  SKILLS = [
      # (location, plugin or None, directory, SKILL.md text)
      ("personal", None, "review-pr", "---\ndescription: Review a PR\n---\nReview it."),
      ("project", None, "review-pr", "---\ndescription: Team PR review\ndisable-model-invocation: true\n---\nReview."),
      ("project", None, "ship", "---\nname: deploy\ndescription: Deploy\ndisable-model-invocation: true\n---\nDeploy $ARGUMENTS."),
      ("enterprise", None, "deploy", "---\ndescription: Org deploy procedure\n---\nFollow the org runbook."),
      ("plugin", "sts-lab-tools", "run-tests", "---\ndescription: Run tests\nuser-invocable: false\n---\nRun pytest."),
      ("project", None, "run-tests", "\n---\ndescription: Run tests\ndisable-model-invocation: true\n---\nRun pytest."),
      ("personal", None, "notes", "---\ndescription: Notes helper\nuser-invokable: false\n---\nTake notes."),
  ]

  RANK = {"enterprise": 0, "personal": 1, "project": 2}


  def main():
      # your code: parse, name, resolve collisions, print
      pass


  main()
  ```
- expected:
  ```
  /deploy <- enterprise | you=yes claude=yes listed=yes
  /notes <- personal | you=yes claude=yes listed=yes
  /review-pr <- personal | you=yes claude=yes listed=yes
  /run-tests <- project | you=yes claude=yes listed=yes
  /sts-lab-tools:run-tests <- plugin | you=no claude=yes listed=yes
  shadowed: project:review-pr as /review-pr
  shadowed: project:ship as /deploy
  ```
- solution:
  ```python
  SKILLS = [
      # (location, plugin or None, directory, SKILL.md text)
      ("personal", None, "review-pr", "---\ndescription: Review a PR\n---\nReview it."),
      ("project", None, "review-pr", "---\ndescription: Team PR review\ndisable-model-invocation: true\n---\nReview."),
      ("project", None, "ship", "---\nname: deploy\ndescription: Deploy\ndisable-model-invocation: true\n---\nDeploy $ARGUMENTS."),
      ("enterprise", None, "deploy", "---\ndescription: Org deploy procedure\n---\nFollow the org runbook."),
      ("plugin", "sts-lab-tools", "run-tests", "---\ndescription: Run tests\nuser-invocable: false\n---\nRun pytest."),
      ("project", None, "run-tests", "\n---\ndescription: Run tests\ndisable-model-invocation: true\n---\nRun pytest."),
      ("personal", None, "notes", "---\ndescription: Notes helper\nuser-invokable: false\n---\nTake notes."),
  ]

  RANK = {"enterprise": 0, "personal": 1, "project": 2}


  def frontmatter(text):
      lines = text.split("\n")
      if lines[0] != "---":
          return {}
      fields = {}
      for line in lines[1:]:
          if line == "---":
              break
          key, _, value = line.partition(":")
          fields[key.strip()] = value.strip()
      return fields


  def yn(flag):
      return "yes" if flag else "no"


  def profile(fields):
      if fields.get("disable-model-invocation") == "true":
          return "you=yes claude=no listed=no"
      if fields.get("user-invocable") == "false":
          return "you=no claude=yes listed=yes"
      return "you=yes claude=yes listed=yes"


  def main():
      candidates = {}
      for location, plugin, directory, text in SKILLS:
          fields = frontmatter(text)
          name = fields.get("name", directory)
          command = f"{plugin}:{name}" if plugin else name
          candidates.setdefault(command, []).append((location, directory, fields))
      shadowed = []
      for command in sorted(candidates):
          entries = sorted(candidates[command], key=lambda e: RANK.get(e[0], -1))
          location, directory, fields = entries[0]
          print(f"/{command} <- {location} | {profile(fields)}")
          for loser_location, loser_dir, _ in entries[1:]:
              shadowed.append(f"shadowed: {loser_location}:{loser_dir} as /{command}")
      for line in sorted(shadowed):
          print(line)


  main()
  ```
- answer: Parse the frontmatter only when line 1 is `---`. Name each skill by `name` or its folder, and prefix plugin skills with `plugin:` so they never collide. Group the rest by command name and keep the best-ranked location (enterprise > personal > project); the others are shadowed [S027, S005, S017 N9]. Three traps: the project `ship` folder is named `deploy` by its `name` field and loses to the enterprise skill; the project `run-tests` has a blank first line, so its frontmatter (and its `disable-model-invocation` guard) is ignored; `user-invokable` is a misspelling and is ignored silently [S027, S005].
- grading: 1 = output matches and the logic follows the stated rules (first-line check, `name` field, namespacing, rank-based collision, invocation table). 0.5 = output matches but by a shortcut that fails other inputs (e.g. hard-coded winners, "project wins" with the data happening to fit, or ignoring the `name` field), or one wrong line. 0 = several wrong lines, crash, or reads stdin.
