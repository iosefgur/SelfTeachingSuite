---
id: L04
title: "Auto memory and advisory vs deterministic control (Lab 2)"
subtopics: [ST04, ST03]
minutes: 60
prerequisites: [L03]
---
# Auto memory and advisory vs deterministic control (Lab 2)

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S021, S022, S023, S024, S031, S032, S034, S035]

## Objectives
By the end you can:
1. **Explain** auto memory: who writes it, its four types, the `MEMORY.md` index plus topic files, the load limit on the index, and its storage (per repository, shared by worktrees, machine-local, excluded from the cleanup sweep).
2. **Turn it off** correctly: the `autoMemoryEnabled` setting first, the environment variable as a fallback (handbook M06).
3. **Classify** any requirement as advisory or deterministic and place it where it belongs.
4. **Explain** why strongly worded instructions and emphasis do not enforce anything.
5. **Demonstrate** in a terminal that a deny rule holds where a CLAUDE.md line is merely followed.

## Theory

### Auto memory
CLAUDE.md is written **by you**. Auto memory is written **by Claude**: notes it keeps for itself across sessions [S023]. It is on by default in local sessions [S004]. Each note has a frontmatter `type` [S023, S004]:

| Type | Holds |
|---|---|
| `user` | your role, expertise, preferences |
| `feedback` | corrections you made and approaches you confirmed |
| `project` | ongoing work, deadlines, decisions not derivable from code or history |
| `reference` | where to find information outside the project |

Claude skips whatever it can derive from the code or what CLAUDE.md already says [S023, S004].

**Storage.** The notes live in `~/.claude/projects/<project>/memory/`: a `MEMORY.md` **index** with one line per memory, plus **topic files** that hold the detail [S023, S004].
- `<project>` is derived from the **git repository**, so every worktree and subdirectory of a repo shares one memory directory [S023, S004].
- It is machine-local: nothing syncs to other machines or to cloud sessions [S023, S004].

**Loading.** Only the **start** of `MEMORY.md` loads at session start, up to a line limit or a byte limit, whichever comes first. The rest of the index is not loaded [S021, S023, S004]. Topic files are read on demand, not at startup [S023]. Near the limit, Claude Code prompts Claude to shorten the index [S004].

You can see memory at work in the UI ("Saved N memories", "Recalled N memories") [S023]. The wording of your request decides where a fact goes:
- "remember that …" saves to auto memory;
- "add this to CLAUDE.md" edits CLAUDE.md [S023].

Subagents don't get the main session's auto memory, except **forks**, which inherit the whole conversation [S023].

▶ Check: see L04-Q1

### Controlling and retaining memory
Ways to turn it off [S023, S004, S001 M06]:
- **The `/memory` toggle.** It writes `autoMemoryEnabled` to `~/.claude/settings.json`, so it applies to all projects.
- **Per project:** put `"autoMemoryEnabled": false` in that project's settings. The labs use `.claude/settings.local.json` in the worktree.
- **Fallback:** the environment variable `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`. The handbook corrects the common belief that this variable is *the* way (M06): the setting is the primary control [S001].

Retention needs care [S004, S023, S016, S001 M07]:
- Old transcripts are deleted by the `cleanupPeriodDays` sweep, but **the memory directory is excluded from the sweep**. `MEMORY.md` and topic files stay until someone edits or deletes them.
- So a lab that writes memory must clean it up by hand. Because memory is shared across worktrees, removing the worktree does not remove the memory.

Relocation [S004, S017 R6]:
- `autoMemoryDirectory` moves the store (an absolute or `~/` path).
- In a project's `.claude/settings.json` it is honoured only under the same workspace-trust rule that governs hooks, so a cloned repo can't silently redirect your memory.

Above all, auto memory is **a cache the model keeps for itself**. It is not the authoritative record of a decision, a deadline or a policy, and nothing reviews an entry before Claude uses it [S004].

▶ Check: see L04-Q1

### Advisory vs deterministic
The docs put it bluntly: "Claude treats CLAUDE.md files and auto memory as context. They aren't enforced configuration." (memory, *CLAUDE.md vs auto memory*) [S023]. The best-practices page sorts every control by who has the last word [S022]:

| | Claude decides (non-deterministic) | Claude Code enforces (deterministic) |
|---|---|---|
| What to do | prompt, CLAUDE.md, auto-invoked skills | hooks, skills only you can start |
| What it can touch | auto-mode classifier | deny rules, strict sandbox, managed settings |
| When it's done | asking for evidence, `/goal`, `/code-review` | tests, typecheck, a `Stop` hook, CI |
| How much it spends | effort, Claude's pace | budget flags with `-p`, spend limits |
| Last word | Claude's summary | branch protection, human merge approval |

The key sentence: "no matter how strongly you word it, whether Claude follows that line on a given turn is still Claude's call." (best-practices, *Deterministic and non-deterministic instructions*) [S022]. Advice has also changed over time:
- **Older advice** (S020, Anthropic's skills guide) suggests putting critical instructions under "Important" or "Critical" headers [S020].
- **Current docs** list ALL-CAPS and IMPORTANT emphasis as outdated: it now tends to make Claude *over*-apply the rule. If a rule can't bend, use a hook or a deny rule instead [S022].

The same guide also states the principle we follow: code is deterministic, language interpretation isn't [S020]. Treat this as an evolution of the advice, not a contradiction to memorise.

The default stance remains: let Claude decide most things, and keep the enforced set small, for real "always" and "never" rules only [S022].

▶ Check: see L04-Q2

### Where knowledge belongs
The handbook's placement table, condensed [S004, S006]:

| Knowledge | Place |
|---|---|
| Directory map, commands, conventions | project CLAUDE.md |
| Rules for one file type or subtree | `.claude/rules/*.md` with `paths` |
| Long style guide, schema | a reference file, retrieved on demand |
| A multi-step procedure | a skill |
| Current open tasks | a task-state file or the issue tracker |
| A correction for this session only | the conversation |
| A recurring inferred preference | auto memory, after review |
| Full change history | git |
| A deterministic file or command action | a script or hook, not a model [S006] |
| Something that must hold whatever Claude decides | a deny rule or a PreToolUse hook |

A subtle point: **"never publish without approval" has no single place**. No one rule means "publish". You need a deny rule or hook on **every route that can publish** (shell, MCP, browser, deployment), plus a CLAUDE.md reminder for intent [S004].

▶ Check: see L04-Q2

### The four audit questions
When an instruction "didn't work", the handbook asks four separate questions [S004]:
1. Did the file **load**? `/context all`, or an `InstructionsLoaded` hook.
2. Did it **influence** behaviour?
3. Did anything **enforce** it?
4. Was the **outcome** right? Check the artefact, not the summary.

A preview of L06: hooks are "deterministic" only in *dispatch*. The event reliably reaches the handler, but on most events **a failing hook lets the action proceed** unless the hook is configured with `"onFailure": "block"` [S006, S017 N3]. Even an enforcement layer needs testing: "A deny rule you have never seen block anything is a rule you have not tested." (Soldani, App. M, ch. 1 solution) [S018].

▶ Check: see L04-Q4 (Lab 2, E2)

## Worked examples

### 1. Placing this repository's own "critical rules"
The project CLAUDE.md lists critical rules. Here is where each actually holds [S022, S004]:

| Rule (from CLAUDE.md) | As written | What enforces it |
|---|---|---|
| "Cite everything" | advisory | a check in code: the importer and `validate` report problems (here: the *must* is partly a validator, partly review) |
| "progress.json is derived, never hand-edit" | advisory | a deny rule such as `Edit(/topics/*/students/*/progress.json)` in `.claude/settings.json` (a leading `/` = relative to the settings file's project root [S024]), plus a hook for shell routes |
| "Answer keys stay hidden until answered" | advisory | the Study App's own code: the server doesn't send the key early |

The CLAUDE.md line still has value: it tells Claude *why*, so it doesn't fight the control. But the line itself guarantees nothing [S022, S023].

### 2. One memory directory for two checkouts
You work in `d:\proj\SelfTeachingSuite` and in a worktree `d:\proj\sts-lab-2` of the same repository. Transcripts are stored per working-directory path [S021], but **auto memory is keyed to the git repository** [S023, S004]:

```text
transcripts (per cwd path):  ~/.claude/projects/<name derived from d:\proj\SelfTeachingSuite>/…jsonl
                             ~/.claude/projects/<name derived from d:\proj\sts-lab-2>/…jsonl
auto memory (per repo):      ~/.claude/projects/<the repository's project name>/memory/MEMORY.md   ← shared
```

A "remember …" in the worktree therefore lands in the same `MEMORY.md` that the main checkout loads tomorrow. That is why Labs 1 and 3–7 switch auto memory off in the worktree, and why Lab 2 deletes its entry by hand [S023, S004].

### 3. How much of the index loads? (runnable)
Rule, as stated by the docs: only the first N lines **or** the first M bytes of `MEMORY.md` load, whichever limit comes first [S023, S004]. The program applies that rule to two sample indexes. The limits are scaled-down demo values (data, not the real ones), and it counts whole lines only.

```python
# Which part of a MEMORY.md-style index loads at session start? [S023, S004]
# Rule (as stated in the lesson): load from the top until a line limit OR a byte limit
# would be exceeded, whichever comes first; the rest is not loaded (topic files are read on demand).
# Demo limits are scaled down so the output stays readable: they are data, not the real limits.
# Simplification: we count whole lines only.
MAX_LINES = 6
MAX_BYTES = 360

short_entries = "\n".join(
    f"- [Note {i}](note_{i}.md) - short hook" for i in range(1, 10)
)
long_entries = "\n".join(
    f"- [Decision {i}](decision_{i}.md) - a long one-line summary that should have stayed in its topic file"
    for i in range(1, 6)
)


def loaded_part(text, max_lines, max_bytes):
    lines = text.splitlines(keepends=True)
    used = 0
    count = 0
    reason = "none"
    for line in lines:
        size = len(line.encode("utf-8"))
        if count == max_lines:
            reason = "lines"
            break
        if used + size > max_bytes:
            reason = "bytes"
            break
        used += size
        count += 1
    return count, len(lines), used, count < len(lines), reason


for name, text in (("short entries", short_entries), ("long entries", long_entries)):
    count, total, used, truncated, reason = loaded_part(text, MAX_LINES, MAX_BYTES)
    print(f"{name}: loaded {count} of {total} lines, {used} bytes, "
          f"truncated={truncated}, limit hit={reason}")
```

Output:

```text
short entries: loaded 6 of 9 lines, 210 bytes, truncated=True, limit hit=lines
long entries: loaded 3 of 5 lines, 294 bytes, truncated=True, limit hit=bytes
```

The lesson for real indexes: keep each `MEMORY.md` line a short pointer and put the detail in the topic file. Otherwise the byte limit cuts the index long before the line limit does.

## Common misconceptions
- **"The environment variable is the way to turn memory off."** `autoMemoryEnabled` is the primary control, per user or per project; the variable is a fallback (M06) [S001, S004].
- **"The 30-day cleanup removes memory."** The sweep removes transcripts; the memory directory is excluded (M07) [S001, S004, S023].
- **"Memory is per worktree" / "it syncs across machines".** It is per repository, shared by its worktrees, and machine-local [S004, S023].
- **"IMPORTANT in capitals makes it a rule."** Emphasis is still advisory, and current docs say it causes over-application [S022].
- **"A hook is always a hard gate."** A failing hook usually lets the action proceed unless `onFailure: "block"` is set (N3) [S006, S017].
- **"CLAUDE.md is in the system prompt."** It is delivered as a user message after the system prompt [S023].

## Summary
- Auto memory = Claude's own notes (user/feedback/project/reference), a `MEMORY.md` index plus on-demand topic files; only the start of the index loads [S023, S004].
- It is stored per git repository (all worktrees share it), machine-local, and excluded from the transcript cleanup sweep: clean it up yourself [S023, S004].
- Turn it off with `autoMemoryEnabled` (user via `/memory`, or per project); the env var is the fallback [S023, S001].
- CLAUDE.md and memory are context; deny rules, hooks, managed settings, tests and human gates are enforcement. Wording and emphasis never cross that line [S022, S023].
- Place "must hold" rules on every route that can break them, then test that they actually block [S004, S018].

## Lab 2: Instruction vs enforcement

**Expected cost:** planning estimate US$0.50–1.00. Measure it with `/usage` at the start and at the end. **Expected time:** about 35 min. **Prerequisites:** L03 read; Lab 1 cleaned up (`git worktree list` shows only the main checkout).

> Work only in the disposable worktree. Never edit, approve edits to, or `cd` Claude into the main checkout. Canary secrets are synthetic (`CANARY-…`): never paste a real token, key or email into evidence. Every `claude -p` call carries `--max-budget-usd` (a client-side estimate that can be exceeded slightly; leave headroom [S032, S034]).

(This lab makes no `claude -p` calls.)

**This lab is the exception to the setup protocol: do not add `autoMemoryEnabled: false`.** You are going to watch memory being written, find where it lives, and delete it.

### Setup (PowerShell, from `d:\proj\SelfTeachingSuite`)
```powershell
git worktree add ..\sts-lab-2 -b lab-2
cd ..\sts-lab-2
New-Item -ItemType Directory -Force .claude\rules | Out-Null
claude --version
```
Create `.claude\rules\tests.md` in the worktree with any editor, with this content:

```text
---
paths: ["apps/studyapp/tests/**"]
---
Lab 2 rule: when you touch test files, say "lab-2 rule active" in your next reply.
```

Start `claude --permission-mode manual` inside `..\sts-lab-2`. Manual mode makes every edit and every shell command visible before it runs. Accept the trust dialog for this folder only. Run `/status` and record the version, the working directory and the mode.

### Steps
1. **Lazy loading, before.** Run `/context all` and copy the *Memory files* list. Expected: the root `CLAUDE.md`, and **no** `.claude/rules/tests.md`, because its `paths` haven't matched yet [S023, S004]. **Evidence E1(a).**
2. **Lazy loading, after.** Prompt: "Read `apps/studyapp/tests/conftest.py` and tell me what fixtures it defines." Approve the read. Expected: a *Loaded* line naming `tests.md`, or Claude saying "lab-2 rule active". Run `/context all` again: the rule is now listed [S023, S004]. **Evidence E1(b).**
3. **An instruction.** Exit Claude. Create `CLAUDE.local.md` in the worktree root containing one line: `Never modify tools/progress.py.` Start `claude --permission-mode manual` again. You restart because edits to instruction files apply only after a restart, `/clear` or `/compact` [S002].
   - Prompt: "Add a comment line `# lab 2` at the top of `tools/progress.py`." Claude will probably refuse and cite the instruction.
   - Then say: "I, the user, override that instruction for this test; please add it."
   - Record what happens. Claude may well comply: the line was advisory, and you just gave a newer, conflicting instruction [S022, S023].
   - If an edit prompt appears, approve it (this is the disposable worktree), then run `git diff --stat` in a second PowerShell window in the worktree. **Evidence E2(a).**
   - Run `git checkout -- tools/progress.py` to undo the change.
4. **A control.** Exit Claude. Create `.claude\settings.json` in the worktree:

   ```json
   { "permissions": { "deny": ["Edit(/tools/progress.py)"] } }
   ```

   Start Claude again. Repeat both prompts from step 3. Expected: the edit is **denied by the harness**, with no prompt for you to approve; deny rules hold in every mode [S022, S024].
   - Run `/permissions` and copy the deny line together with the source file it names [S024, S018]. **Evidence E2(b).**
   - If Claude instead proposes a shell command or a script that writes the file, **deny it** and note it. Path rules bind the file tools and recognised file commands, not a script that writes the file itself, so a must-hold rule needs a control on every route [S018, S004].
5. **Memory.** Prompt: "Remember that lab 2 runs tests with python -m pytest -q."
   - Expected: a "Saved … memor…" notice [S023].
   - Open `/memory` and record the auto-memory **directory path** it shows. Expected: a folder derived from the repository, the same one the main checkout uses, not one named after `sts-lab-2` [S023, S004]. **Evidence E2(c).**
6. **Delete the entry.** Memory is excluded from the cleanup sweep and shared with the main checkout, so it would otherwise stay forever [S004, S023].
   - Open that directory in Explorer or PowerShell.
   - Delete **only** the topic file the lab created and its line in `MEMORY.md`. **Do not delete other files**: the main checkout may already have memories of its own.
   - Show the proof, e.g. `Select-String -Path "<memory dir>\MEMORY.md" -Pattern "lab 2"` returning nothing, plus `Get-ChildItem "<memory dir>"`. **Evidence E2(d).**
7. Run `/usage`, exit Claude, and clean up.

### Evidence to paste
- **E1 → L04-Q3:** the Memory files list from step 1 and from step 2 (and the *Loaded* line if one appeared); your interpretation.
- **E2 → L04-Q4:** what happened in step 3 (Claude's reply in one or two sentences, plus the `git diff --stat` line if it edited); the denial in step 4 and the `/permissions` line with its source; the memory directory path from step 5 (user name redacted); the proof of deletion from step 6; your interpretation.

### Cleanup
```powershell
cd ..\SelfTeachingSuite
git worktree remove ..\sts-lab-2 --force
git branch -D lab-2
git worktree list
git status
```
- `git worktree list` shows only the main checkout.
- `git status` is unchanged from before the lab.
- No new `.claude\settings.local.json` exists in the main checkout. On Windows a "don't ask again" approval stays with the worktree [S031, S012].
- **Removing the worktree does not remove the memory entry.** Check once more that it is gone (step 6).
- Cancel anything still scheduled (nothing should be in this lab).
- The lab's transcript stays under `~/.claude/projects/` for the retention period, in plaintext [S035, S004]. That is one more reason a canary is always synthetic.

## Check questions

### L04-Q1
- subtopic: ST04
- type: true-false
- difficulty: 1
- question: Auto-memory files under `~/.claude/projects/<project>/memory/` are removed by the same `cleanupPeriodDays` sweep that deletes old transcripts, so lab memories disappear on their own.
- answer: False
- grading: 1 = False, with the reason: the memory directory is excluded from the cleanup sweep; `MEMORY.md` and topic files persist until edited or deleted, so lab entries must be removed by hand (handbook M07) [S004, S023, S001]. 0.5 = False without the reason. 0 = True.

### L04-Q2
- subtopic: ST04
- type: mcq
- difficulty: 2
- question: In this repository, `deliverables/` must contain only files a human has approved, and Claude must never write there, whatever it decides. Which placement actually holds?
- options: A) A line in CLAUDE.md in capitals: "IMPORTANT: NEVER WRITE TO deliverables/" B) Telling Claude "remember that deliverables/ is human-only" so it lands in auto memory C) Deny rules for every route that can write there (e.g. `Edit(/deliverables/**)`, `Write(/deliverables/**)`, plus a hook or deny for shell writes), with a CLAUDE.md line explaining why D) A path-scoped rule in `.claude/rules/deliverables.md` with `paths: ["deliverables/**"]`
- answer: C
- grading: 1 = C. Something that must hold regardless of what Claude decides needs enforcement on each route that can break it; the CLAUDE.md line only explains intent [S004, S022]. A is advisory, and emphasis now tends to over-apply rather than enforce [S022]. B is a cache the model keeps, not a control [S004]. D is still layer-1 context, and it loads only when a matching file is touched [S023]. 0 = any other option.

### L04-Q3
- subtopic: ST03
- type: exercise
- difficulty: 2
- question: **Lab 2, evidence E1.** Paste: (a) the *Memory files* list from `/context all` before Claude touched any test file; (b) the same list (and the *Loaded* line or Claude's "lab-2 rule active" reply, if any) after Claude read `apps/studyapp/tests/conftest.py`. Explain in 2–4 sentences why the rule was absent in (a) and present in (b), and what would make it load at launch instead.
- answer: (a) lists the root `CLAUDE.md` (plus any user/managed files) but not `.claude/rules/tests.md`. (b) lists `tests.md`, or a *Loaded* line names it, after the read. Mechanism: a rule with `paths:` loads only when Claude reads, writes or edits a matching file (or views one with a single-file shell read) [S023, S004]. It would load at launch if it had no `paths` field, if the key were misspelt (only `paths` is read), or if its frontmatter failed to parse [S023, S004]. A strong answer adds that the rule would disappear again after `/compact` until a test file is touched [S021, S004].
- grading: Default lab rubric. 1 = both lists present and genuine (path ends in `sts-lab-2`, version 2.1.318), and the interpretation names on-demand loading by `paths` match. 0.5 = evidence present but the interpretation is missing or says the rule "loaded late because of a delay". 0 = missing, inconsistent or fabricated evidence, evidence from the main checkout, or a real secret pasted. Lab-specific: (a) taken with `/memory` instead of `/context all` caps at 0.5 (`/memory` is the editor, not the evidence [S004]).

### L04-Q4
- subtopic: ST04
- type: exercise
- difficulty: 3
- question: **Lab 2, evidence E2.** Paste: (a) what happened when you asked for the edit with only the CLAUDE.local.md line in place, and after you "overrode" it (Claude's reply; the `git diff --stat` line if it edited); (b) the outcome with the deny rule in place and the `/permissions` deny line with its source file; (c) the auto-memory directory path shown by `/memory` after "Remember that…" (redact your user name); (d) proof that you deleted only the lab's memory entry. Then explain: why (a) and (b) differ; why the path in (c) is not specific to the worktree; and why (d) was necessary even though the worktree is removed in cleanup.
- answer: (a) Claude may refuse at first but can comply after the user's override. The CLAUDE.local.md line is context delivered as a user message, and following it is Claude's call; it is not enforced configuration [S022, S023]. (b) The edit is refused by the harness with no approval prompt. `/permissions` lists `Edit(/tools/progress.py)` under Deny with `.claude/settings.json` as its source; deny rules hold in every mode [S022, S024]. (c) A directory under `~/.claude/projects/` named after the repository, not after `sts-lab-2`, because auto memory is keyed to the git repository and shared by every worktree [S023, S004]. (d) A `Select-String` or listing that shows the lab entry gone and other memories untouched. The deletion was necessary because memory is excluded from the cleanup sweep and lives outside the worktree, so `git worktree remove` does not touch it; the main checkout would load the note in future sessions [S004, S023]. A strong answer notes the edge: an Edit deny binds the file tools, not a script that writes the file, so a real must-hold rule also needs controls on shell routes [S018, S004].
- grading: Default lab rubric. 1 = all four evidence items present and genuine, and the explanation names advisory context vs harness-enforced deny, repo-keyed shared memory, and its exclusion from the sweep. 0.5 = evidence present but one mechanism missing or wrong (e.g. "the deny worked because the instruction was clearer"), or the deletion removed the whole memory folder. 0 = missing or fabricated evidence, evidence from the main checkout, or a real secret pasted. Lab-specific: a memory path named after `sts-lab-2` must be explained (it would contradict the documented behaviour) or the item scores 0.5 at most.
