---
id: L02
title: "Context hygiene and sessions (Lab 1)"
subtopics: [ST02, ST01]
minutes: 60
prerequisites: [L01]
---
# Context hygiene and sessions (Lab 1)

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S021, S023, S024, S031, S032, S034, S035, S036]

## Objectives
By the end you can:
1. **Read** `/context` and decide what to do about what it shows.
2. **Choose** among `/compact [focus]`, `/clear`, `/rewind` (including *Summarize from here / up to here*), `/branch`, `/fork`, `/subtask`, `--continue`, `--resume` and `--fork-session` for a given situation.
3. **State** what survives compaction, and why the project-root CLAUDE.md does.
4. **State** what checkpoints do not cover.
5. **Use** plan mode to plan before editing, and predict what approving the plan does to the permission mode.

## Theory

### Reading /context
`/context` shows a live breakdown of the context window by category, and lists which CLAUDE.md and memory files were loaded [S021, S004]. `/context all` adds the full *Memory files* list, which L03 uses as evidence of what loaded [S004].

Don't confuse two commands that sound alike [S002]:
- **`/usage`** reports **allocation and spend**: session cost, plan limits and activity, broken down by skill, subagent, plugin and MCP server.
- **`/context`** reports **occupancy**: what is in the window right now.

The two are not the same quantity [S002]. A long session can have a modest `/context` right after a compaction and still have spent a lot.

Compaction also happens without you. Auto-compaction summarises the conversation when the window fills [S021]. **Idle compaction** summarises a large conversation that you left alone for a while, and marks it with a line beginning "Compacted while idle". You can switch it off with the `idleCompaction` setting (from 2.1.290 [S004]). The thresholds are release details; we don't memorise them.

▶ Check: see L02-Q3 (Lab 1, E1)

### Compaction: what survives
Compaction replaces the conversation history with a structured summary [S021]. It is **lossy**, so it matters what comes back afterwards [S021, S004]:

| After compaction | What happens |
|---|---|
| System prompt, output style | still apply |
| Project-root CLAUDE.md, unscoped rules, auto memory | **re-injected from disk** |
| Path-scoped rules, nested (subdirectory) CLAUDE.md | gone until a matching file is touched again |
| Files Claude read or edited | only a few of the most recently modified are re-read; a large file returns only as a reference |
| Skills invoked earlier | bodies re-injected, but truncated |
| Instructions you gave only in conversation | survive only as far as the summary keeps them |

The practical rule: **a rule that must persist either loses its `paths:` frontmatter or moves to the root CLAUDE.md** [S021, S004]. If an instruction vanished after compaction, it was given only in conversation, sits in a nested file that hasn't reloaded, or is a path rule that hasn't matched since [S004].

You can steer the summary in two ways [S021]:
- add a "Compact Instructions" section to CLAUDE.md;
- pass a focus: `/compact keep the list of API routes and the open bug`.

Compaction has a price. It sends one summarisation request over the full history and invalidates the conversation layer of the prompt cache, although the system prompt and unchanged project context can stay cached [S004].

A related trap: an edit you make to an already-loaded project-root or user CLAUDE.md applies only after the next `/clear`, `/compact` or a restart [S002].

▶ Check: see L02-Q1

### /clear, /rewind and checkpoints
**`/clear`** starts a fresh context. Project instructions and memory stay, and the previous conversation remains resumable [S004, S021]. `/clear` also **clears an active goal** (`/goal`, L13) [S004, S036]. Use it between unrelated tasks [S021].

**Checkpoints.** Every prompt that starts a turn creates a checkpoint of the files Claude's edit tools changed. Checkpoints are saved with the session, so they survive a resume [S021]. Open them with `/rewind` (alias `/undo`) or **Esc Esc** on an empty prompt [S021]. You can restore code and conversation, only the conversation, or only the code, or *Summarize from here / up to here* to compact just part of the history [S021].

What checkpoints do **not** cover [S021, S003]:
- files changed only by shell commands (Bash or PowerShell): a `New-Item`, `Remove-Item`, `rm`, `mv` or a script. Once Claude has edited a file with its file tools, though, later shell changes to that file are tracked [S003];
- most edits made by subagents [S021];
- writes through symlinks or hard links (they are skipped) [S021];
- anything outside your disk: databases, deploys, pushed commits, sent messages, published pages [S021, S003].

So a checkpoint is **not a backup and not a replacement for git** [S021, S003]. Commit before risky work.

▶ Check: see L02-Q4 (Lab 1, E2)

### Resume, branch, fork
Sessions are saved as plaintext JSONL transcripts under `~/.claude/projects/<project>/` [S021, S035]. Ways back into one:

| Command | Effect |
|---|---|
| `claude --continue` | reopens the most recent session in this directory; **same session ID**, appends [S021] |
| `claude --resume [name\|id]`, `/resume` | picker or a named session; **same ID**, appends [S021] |
| `/branch [name]` | copies the history into a **new** session ID and switches you into the copy; same process, so "allow for this session" grants carry over [S021, S004] |
| `claude --resume <id> --fork-session` | the same kind of copy, but in a new process, so session grants are lost [S004] |
| `/fork` | copies the conversation into a **background** session [S004] |
| `/subtask` | runs a fork **subagent** that inherits the whole conversation and returns a result [S004] |

**Resume is rehydration, not a snapshot.** The conversation comes from the transcript; the build, settings, managed policy, models, repo state and agent, plugin and MCP definitions come from *now* [S004]. Launch flags are **not restored**. You must pass `--mcp-config`, `--settings`, `--plugin-dir`, `--add-dir`, `--allowedTools`, `--tools` and similar again [S021, S004].

The permission mode on a terminal resume [S004, S017 N2]:
- `bypassPermissions` is **never** restored;
- plan mode **is** restored, unless you resume with `--fork-session`.

Two more facts:
- Sessions created by `claude -p` or the Agent SDK don't appear in the picker or `--continue`, but you can resume them by ID [S021].
- Two terminals resuming the same session write to one transcript, and messages can go missing; add `--fork-session` to keep both [S021].

▶ Check: see L02-Q2

### Plan mode as a working method
Plan mode lets Claude read and explore but not edit source until you approve [S024, S003]. Enter it with **Shift+Tab**, with `/plan`, or by launching `claude --permission-mode plan` [S024, S003]. (One documented exception: in an interactive terminal session with bypass permissions available, nothing stands in front of a planning command [S003].)

Ask for a plan that would satisfy a contract. The handbook's minimum plan has eight points [S003]:
1. outcome and explicit exclusions;
2. inputs and source-of-truth files;
3. every file or system that will change;
4. ordered steps;
5. human decisions still open;
6. the evidence for each result;
7. external side effects;
8. a rollback route.

**Approving the plan changes the mode**, according to the option you pick [S003, S024]:
- "Yes, and use auto mode" switches to auto (where auto is unavailable the option reads "Yes, auto-accept edits" and switches to acceptEdits);
- "Yes, manually approve edits" switches to Manual;
- "No, keep planning" keeps plan mode.

`Ctrl+G` opens the plan in your editor first [S024]. At the approval prompt, press Esc before Shift+Tab, because Shift+Tab there approves [S024].

A plan is still only text: "Plan mode constrains what Claude may do, not what it may claim." (Soldani, App. M, ch. 3 solution) [S018]. Check its claims against the files.

▶ Check: see L02-Q2

> **Sidebar (not tested).** The handbook's Figure 3 tabulates what each operation keeps, but the author marks several cells as inferences, and whether `/clear` removes session-scoped scheduled tasks is explicitly **UNVERIFIED** [S004, S017]. If you have scheduled tasks, cancel them yourself; don't rely on `/clear`.

## Worked examples

### 1. Watching `/context` move (described scenario)
1. **Turn zero.** `/context` shows the fixed load: system prompt, tools, memory files (root `CLAUDE.md`), skill descriptions [S021].
2. **After reading a large file.** You ask Claude to read `apps/studyapp/server.py` and summarise it. The *messages* category grows by roughly the size of the file plus the summary [S021].
3. **After `/compact focus on the API routes`.** The messages category drops to the summary. Root CLAUDE.md is back from disk, so Claude can still quote the "Stable IDs" rule. `server.py` may come back only as a reference if it is large [S021, S004].

The docs' own illustration shows the same shape: about 22k tokens in use before a `/compact` and about 17k after [S021].

### 2. Which operation? A decision table
| Situation | Operation | Why |
|---|---|---|
| New, unrelated task | `/clear` | fresh window; CLAUDE.md and memory stay; old session resumable [S021, S004] |
| Same task, window bloated with old tool output | `/compact <focus>` | keeps the thread, drops detail; say what must survive [S021] |
| Claude went wrong three prompts ago | `/rewind` to that checkpoint | cuts the conversation and file-tool edits back [S021] |
| Try an alternative without losing the current line | `/branch alt-approach` | a new session ID; the original stays untouched [S021, S004] |
| A second opinion with fresh eyes | a fresh (non-fork) subagent (L09) | a fork inherits the conversation it should judge [S001 M03] |

### 3. A rewind that only half undoes
In one session you ask Claude to (a) add a comment line to `docs/progress.md` with its **edit tool**, then (b) create `lab1.txt` with `New-Item lab1.txt` in **PowerShell**. You then `/rewind` to before (a) and choose *Restore code*. Expected result:

```text
git status --short
?? lab1.txt
```

The edit to `docs/progress.md` is reverted because it was a file-tool edit inside a checkpoint. `lab1.txt` stays because a shell-only change is not tracked [S021, S003]. Lab 1 below makes you observe this yourself.

## Common misconceptions
- **"Compaction keeps everything."** It is a lossy summary; only some things are re-injected from disk [S021].
- **"Path-scoped rules survive compaction."** They come back only when a matching file is touched again [S004].
- **"`/rewind` undoes shell commands, subagent edits and deploys."** It restores file-tool edits; the rest is outside its reach [S021].
- **"Resume restores `--add-dir`, `--mcp-config` and bypass mode."** Flags must be passed again, and bypass is never restored [S004, S021].
- **"`/fork` and `/branch` are the same."** `/branch` copies into a new session that you switch into; `/fork` creates a background session [S004].
- **"Approving a plan keeps my mode."** Approval switches the mode to the one named by the option you pick [S003].
- **"`/clear` keeps the active goal."** `/clear` removes it [S004, S036].

## Summary
- `/context` = what occupies the window; `/usage` = what was spent [S002]. Measure before you act.
- Compaction re-injects root CLAUDE.md, unscoped rules and memory from disk; path rules and nested files return only on a matching file; steer with `/compact <focus>` [S021, S004].
- `/clear` for new tasks (it also clears a goal); `/rewind` for wrong turns; `/branch` or `--fork-session` for alternatives; `--continue`/`--resume` append to the same session [S021, S004].
- Checkpoints track file-tool edits only, not shell-only changes, most subagent edits, links or external effects: not a backup [S021, S003].
- Plan mode blocks edits until approval, and approval sets the next mode; resume restores plan but never bypass, and never restores launch flags [S003, S004].

## Lab 1: Measure and steer context

**Expected cost:** planning estimate US$0.50–1.50 for this interactive lab. Measure it with `/usage` at the start and at the end and note both. **Expected time:** about 35 min. **Prerequisites:** git and Claude Code 2.1.318 on PATH (`claude --version`); a clean `git status` in `d:\proj\SelfTeachingSuite`.

> Work only in the disposable worktree. Never edit, approve edits to, or `cd` Claude into the main checkout. Canary secrets are synthetic (`CANARY-…`): never paste a real token, key or email into evidence. Every `claude -p` call carries `--max-budget-usd` (a client-side estimate that can be exceeded slightly; leave headroom [S032, S034]).

(This lab makes no `claude -p` calls.)

### Setup (PowerShell, from `d:\proj\SelfTeachingSuite`)
```powershell
git worktree add ..\sts-lab-1 -b lab-1
cd ..\sts-lab-1
New-Item -ItemType Directory -Force .claude | Out-Null
'{ "autoMemoryEnabled": false }' | Set-Content -Encoding ascii .claude\settings.local.json
claude --version
```
- `autoMemoryEnabled: false` is there because auto memory is stored per repository and shared by every worktree of the repo. Lab notes would otherwise leak into the main checkout's memory [S023, S004].
- Start `claude --permission-mode manual` *inside* `..\sts-lab-1` so that you see every tool call before it runs. Accept the trust dialog for this folder only. Run `/status` and note the version, the working directory (it must end in `sts-lab-1`) and the mode.

### Steps
1. **Turn zero.** Run `/context`. Record the total and the categories, and the *Memory files* listed (expected: the repository's root `CLAUDE.md`; no memory, because you switched it off) [S021, S004]. **Evidence E1(a).**
2. **Grow it.** Prompt: "Read `apps/studyapp/server.py` and summarise it in 5 bullets." Approve the read. Run `/context` again. Expected: the messages category grew by roughly the size of the file [S021]. **Evidence E1(b).**
3. **Compact with a focus.** Run `/compact keep only the list of API routes`, then `/context`. Expected: the total drops [S021]. **Evidence E1(c).**
4. **Test what survived.** Ask: "What does CLAUDE.md say about Stable IDs?" Expected: Claude answers from rule 7 of the root CLAUDE.md without reading any file, because the project-root CLAUDE.md is re-injected from disk after compaction [S021, S004]. **Evidence E1(d).**
5. **Checkpoint test.**
   - Prompt: "Add a one-line HTML comment `<!-- lab 1 -->` at the end of `docs/progress.md` using your edit tool." Approve the edit.
   - Prompt: "Create an empty file `lab1.txt` with a shell command (`New-Item lab1.txt` in PowerShell, or `touch lab1.txt` in Bash)." Approve the command.
   - Run `/rewind`, pick the checkpoint of the first of these two prompts, and choose **Restore code**. Note the exact menu option you chose.
   - Exit Claude, or open a second PowerShell in `..\sts-lab-1`, and run `git status --short`.
   - Expected: `docs/progress.md` is no longer listed (the edit was reverted), and `?? lab1.txt` remains [S021, S003]. **Evidence E2.**
6. Run `/usage` and note the spend. Exit Claude.

### Evidence to paste
- **E1 → L02-Q3:** the three `/context` totals (turn zero, after the read, after the compact), each with its largest category; the Memory files line from step 1; Claude's answer from step 4 (one or two sentences); your interpretation.
- **E2 → L02-Q4:** the `/rewind` option you chose; the `git status --short` output; your explanation.
- Redact your user name from paths if you wish (e.g. `C:\Users\<me>\...`). Keep the `sts-lab-1` part visible.

### Cleanup
```powershell
cd ..\SelfTeachingSuite
git worktree remove ..\sts-lab-1 --force
git branch -D lab-1
git worktree list
git status
```
- `git worktree list` shows only the main checkout.
- `git status` is unchanged from before the lab.
- No new `.claude\settings.local.json` exists in the main checkout. On Windows a "don't ask again" approval stays with the worktree [S031, S012].
- Cancel anything still scheduled (nothing should be in this lab).
- The lab's transcript stays under `~/.claude/projects/` for the retention period, in plaintext [S035, S004]. That is one more reason a canary is always synthetic.

## Check questions

### L02-Q1
- subtopic: ST02
- type: true-false
- difficulty: 1
- question: A rule in `.claude/rules/tests.md` with `paths: ["apps/studyapp/tests/**"]` loaded earlier in the session when Claude read a test file. After `/compact`, that rule is still in context until the session ends.
- answer: False
- grading: 1 = False, with the reason: after compaction, only the project-root CLAUDE.md, unscoped rules and auto memory are re-injected from disk; path-scoped rules (and nested CLAUDE.md files) come back only when a matching file is touched again. A rule that must persist drops `paths:` or moves to the root CLAUDE.md [S021, S004]. 0.5 = False without the reason. 0 = True.

### L02-Q2
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: Yesterday you launched `claude --add-dir ..\shared-notes --mcp-config lab-mcp.json` in this repository, switched to plan mode and ended the session while still planning. Today you run `claude --continue` with no flags. What do you get?
- options: A) Everything as you left it: history, plan mode, the extra directory and the MCP servers from `lab-mcp.json` B) The conversation history in the same session and plan mode restored, but `--add-dir` and `--mcp-config` must be passed again C) A new session with a new ID that contains only CLAUDE.md and auto memory D) The history is restored, but the mode always resets to the built-in default, and the flags are restored from the transcript
- answer: B
- grading: 1 = B. `--continue` reopens the same session ID and appends to it [S021]. Resume is rehydration: launch flags such as `--add-dir` and `--mcp-config` are not restored and must be passed again [S021, S004]. A terminal resume restores plan mode (bypass is never restored) [S004, S017 N2]. A is the "resume restores flags" misconception; C describes a new session, not a resume; D inverts both facts. 0 = any other option.

### L02-Q3
- subtopic: ST02
- type: exercise
- difficulty: 2
- question: **Lab 1, evidence E1.** Paste: (a) the `/context` total and largest category at turn zero, with the Memory files line; (b) the same after Claude read and summarised `apps/studyapp/server.py`; (c) the same after `/compact keep only the list of API routes`; (d) Claude's answer to "What does CLAUDE.md say about Stable IDs?" after the compact. Then explain in 2–4 sentences why (b) grew, why (c) shrank, and why (d) still worked without reading a file.
- answer: Correct evidence shows a worktree path ending in `sts-lab-1`, version 2.1.318, and three totals in the order (a) < (b) > (c). The growth in (b) is in the messages/conversation category and is roughly the size of the file plus the summary. At turn zero the Memory files list the root `CLAUDE.md` (no auto memory, since it was disabled for the lab) [S021, S004]. (c) is lower because compaction replaced the history with a summary [S021]. In (d) Claude can state the Stable-IDs rule (add, never renumber) from context, because the project-root CLAUDE.md is re-injected from disk after compaction, unlike path-scoped rules or nested files [S021, S004]. A strong answer adds that compaction is lossy and has a cost (one summarisation request; the conversation cache layer is invalidated) [S004].
- grading: Default lab rubric. 1 = all four items present and genuine (worktree path, 2.1.318, consistent numbers), and the interpretation names re-injection of root CLAUDE.md from disk as the mechanism for (d). 0.5 = evidence present but one item missing, or the interpretation says "Claude remembered it from the summary" instead of re-injection. 0 = missing evidence, evidence from the main checkout, inconsistent or fabricated output, or a real secret pasted. Lab-specific: the three totals must be in a plausible order (b > a, c < b); a turn-zero list that shows auto memory loaded means the setup step was skipped (cap at 0.5).

### L02-Q4
- subtopic: ST02
- type: exercise
- difficulty: 3
- question: **Lab 1, evidence E2.** Paste: (a) the `/rewind` option you chose and which checkpoint you picked; (b) the output of `git status --short` in the worktree afterwards. Then explain: (c) why the change to `docs/progress.md` was undone while `lab1.txt` survived; (d) one more kind of change that `/rewind` would not have undone in this repository, and what you would use instead to protect against it.
- answer: (a) Restore code (or Restore code and conversation) at the checkpoint of the prompt that asked for the `docs/progress.md` edit. (b) `?? lab1.txt` only, with `docs/progress.md` not listed as modified. (c) Checkpoints track edits made by Claude's file tools, one checkpoint per prompt. A file created only by a shell command (`New-Item`/`touch`) is not tracked, so restoring the code leaves it [S021, S003]. (d) Any one of: a file removed or moved by a shell command or a script; most subagent edits; writes through a symlink or hard link; a pushed commit, a database change, a sent message or a published page [S021, S003]. Instead: commit to git before risky work (checkpoints are not a backup), and add deny rules or human gates for external actions [S021, S003].
- grading: Default lab rubric. 1 = (a)–(d) present and genuine, and the interpretation names the mechanism (file-tool edits are checkpointed, shell-only changes are not). 0.5 = evidence present but the explanation is "rewind failed" or "a bug", or (d) is missing or wrong. 0 = missing or fabricated evidence, output from the main checkout, or a real secret pasted. Lab-specific: an answer claiming `/rewind` is a backup, or proposing to rely on it for external actions, caps at 0.5.
