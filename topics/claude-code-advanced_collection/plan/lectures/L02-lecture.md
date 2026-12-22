---
id: L02
title: "Context hygiene and sessions (Lab 1)"
minutes: 18
sources: [S001, S002, S003, S004, S012, S017, S018, S021, S023, S024, S031, S035, S036]
---
## Two numbers, not one

Welcome back. In the last lecture we saw that the context window is already full of things before you type, and that every request sends the whole conversation again. Today is about keeping that window in good shape, and about the different ways of going back to, copying or restarting a session. This is the first lab day of the course, so at the end I will describe what you will do in Lab 1.

We have five parts. Reading the window with `/context`. Compaction and what survives it. Clearing, rewinding and checkpoints. Resuming, branching and forking. And finally, plan mode as a way of working.

Let us start with two commands that sound alike and are constantly confused [S002]. The command `/usage` reports allocation and spend: the cost of the session, your plan limits and activity, broken down by skill, subagent, plugin and MCP server. The command `/context` reports occupancy: what is in the window right now. These are not the same quantity [S002]. A long session can show a modest `/context` right after a compaction and still have spent a lot. One tells you how full the room is; the other tells you how much rent you have paid.

`/context` gives a live breakdown of the window by category, and it lists which CLAUDE.md and memory files were loaded [S021][S004]. If you add the word `all`, you get the full list of memory files, and in lesson three we will use that list as evidence of what actually loaded [S004].

Compaction also happens without you asking. Auto-compaction summarises the conversation when the window fills [S021]. There is also idle compaction: if you leave a large conversation alone for a while, it is summarised, and you will see a line that begins "Compacted while idle". A setting called `idleCompaction` switches that off; it arrived in version 2.1.290 [S004]. The exact thresholds are release details, and we do not memorise them.

## Compaction: what survives

Compaction replaces the conversation history with a structured summary [S021]. The important word is lossy. Some information is gone after a compaction, so the real question is what comes back afterwards [S021][S004].

Think of it as moving house. Some things are carried over intact: the system prompt and the output style still apply. Some things are fetched fresh from disk: the project-root CLAUDE.md, rules that have no path scope, and auto memory are all re-injected from disk [S021][S004]. Some things are left in the old house until you need them again: path-scoped rules and nested CLAUDE.md files in subdirectories are gone until Claude touches a matching file again. Files Claude had read or edited mostly do not come back; only a few of the most recently modified are re-read, and a large file comes back only as a reference. Skills you invoked earlier have their bodies re-injected, but truncated. And instructions you gave only in conversation survive only as far as the summary happens to keep them [S021][S004].

From this follows a practical rule worth remembering word for word: a rule that must persist either loses its `paths:` frontmatter or moves to the root CLAUDE.md [S021][S004]. And the reverse, for debugging. If an instruction vanished after compaction, there are three usual suspects. It was given only in conversation. Or it sits in a nested file that has not reloaded. Or it is a path rule whose files have not been touched since [S004].

Here is a typical exam case. A rule lives in a file under `.claude/rules` with a path pattern for the Android app's sources. It loaded earlier when Claude opened one of those source files. After `/compact`, is it still in context? No. It comes back only when a matching source file is touched again [S021][S004].

You can steer the summary in two ways [S021]. You can add a section called "Compact Instructions" to CLAUDE.md. Or you can pass a focus right on the command, for example `/compact` followed by "keep the list of API routes and the open bug".

Compaction has a price [S004]. It sends one summarisation request over the full history, and it invalidates the conversation layer of the prompt cache. The system prompt and unchanged project context can stay cached, but the conversation part must be paid again.

One related trap. If you edit a project-root or user CLAUDE.md that is already loaded, your edit applies only after the next `/clear`, the next `/compact`, or a restart [S002]. Editing the file does not reach into the running window.

To make this concrete, picture three snapshots of `/context` in one session [S021][S004]. At turn zero it shows the fixed load: system prompt, tools, memory files with the root CLAUDE.md, and skill descriptions. Then you ask Claude to read a large module and summarise it; the messages category grows by roughly the size of the file plus the summary. Then you run `/compact` with a focus on one topic. The messages category drops to the summary. The root CLAUDE.md is back from disk. And the large module may come back only as a reference. The docs' own illustration shows the same shape: about twenty-two thousand tokens in use before a compact, about seventeen thousand after [S021].

## Clear, rewind and checkpoints

`/clear` starts a fresh context. Project instructions and memory stay, and the previous conversation is still there to resume later [S004][S021]. Use it between unrelated tasks [S021]. Note one side effect: `/clear` also clears an active goal, the kind you set with `/goal`, which we meet in lesson thirteen [S004][S036].

Now checkpoints. Every prompt that starts a turn creates a checkpoint of the files that Claude's edit tools changed. Checkpoints are saved with the session, so they survive a resume [S021]. You open them with `/rewind`, which also has the alias `/undo`, or by pressing Escape twice on an empty prompt [S021]. Then you choose: restore code and conversation, restore only the conversation, restore only the code, or summarise from a point or up to a point, which compacts just part of the history [S021].

What checkpoints do not cover is the part that matters most [S021][S003]. They do not cover files changed only by shell commands: a `New-Item`, a `Remove-Item`, an `rm`, an `mv`, or a script. There is one nuance: once Claude has edited a file with its file tools, later shell changes to that same file are tracked [S003]. They do not cover most edits made by subagents [S021]. They skip writes through symbolic links or hard links [S021]. And they cannot reach anything outside your disk: a database, a deploy, a pushed commit, a sent message, a published page [S021][S003].

So a checkpoint is not a backup, and it is not a replacement for git [S021][S003]. Commit before risky work.

Here is a scene of the same kind. In one session you ask Claude to fix a typo in a Markdown note with its edit tool. Then you ask it to write a scratch file by redirecting output in a shell command. Then you rewind to before the first request and choose to restore code. Which of the two changes is gone, and which remains? Apply the rule above: a file-tool edit inside a checkpoint is reverted, and a shell-only change is not tracked [S021][S003]. If something survives, that is not a bug; rewind did exactly what it covers.

## Resume, branch, fork

Sessions are saved as plaintext JSONL transcripts in your home folder, under `.claude/projects`, one folder per project [S021][S035]. There are several ways back into one, and they differ in one key question: same session, or a copy?

`claude --continue` reopens the most recent session in this directory. It keeps the same session ID and appends to it [S021]. `claude --resume`, with an optional name or ID, and the `/resume` command, give you a picker or a named session; again the same ID, appending [S021].

The other commands make copies. `/branch`, with an optional name, copies the history into a new session ID and switches you into the copy. Because it stays in the same process, grants you gave as "allow for this session" carry over [S021][S004]. Resuming with `--fork-session` makes the same kind of copy, but in a new process, so those session grants are lost [S004]. `/fork` copies the conversation into a background session [S004]. And `/subtask` runs a fork subagent that inherits the whole conversation and returns a result [S004]. A common confusion is to think `/fork` and `/branch` are the same; they are not. Branch is a copy you step into; fork is a copy that runs in the background [S004].

Now the most important idea in this section. Resume is rehydration, not a snapshot [S004]. The conversation comes from the transcript. Everything else comes from now: the build of Claude Code, the settings, managed policy, the models, the state of the repository, and the definitions of agents, plugins and MCP servers [S004]. And launch flags are not restored. You must pass `--mcp-config`, `--settings`, `--plugin-dir`, `--add-dir`, `--allowedTools`, `--tools` and similar flags again [S021][S004].

What about the permission mode on a terminal resume? Two rules [S004][S017]. Bypass permissions is never restored. Plan mode is restored, unless you resume with `--fork-session`.

Try this case. Yesterday you launched Claude with a plugin directory and a pre-approved tool list, switched to plan mode, and ended the session while still planning. Today you run `claude --resume` on that session with no flags. You get the same session with its history, and plan mode is back, but the plugin and the pre-approved tools are gone until you pass those flags again [S021][S004].

Two more facts. Sessions created by `claude -p` or by the Agent SDK do not appear in the picker or in `--continue`, but you can still resume them by ID [S021]. And if two terminals resume the same session, both write to one transcript, and messages can go missing; add `--fork-session` to keep both [S021].

A quick decision guide to close this section [S021][S004]. A new, unrelated task: `/clear`. The same task, but the window is bloated with old tool output: `/compact` with a focus that says what must survive. Claude went wrong three prompts ago: `/rewind` to that checkpoint. You want to try an alternative without losing the current line: `/branch`. And if you want a second opinion with fresh eyes, use a fresh subagent rather than a fork, because a fork inherits the very conversation it is supposed to judge [S001].

## Plan mode as a working method

Plan mode lets Claude read and explore, but not edit source files, until you approve [S024][S003]. You enter it with Shift plus Tab, with the `/plan` command, or by launching Claude with the permission mode set to plan [S024][S003]. The handbook notes one documented exception: in an interactive terminal session with bypass permissions available, nothing stands in front of a planning command [S003].

Ask for a plan that would satisfy a contract. The handbook's minimum plan has eight points [S003]. The outcome, with explicit exclusions. The inputs and the source-of-truth files. Every file or system that will change. The ordered steps. The human decisions still open. The evidence for each result. The external side effects. And a rollback route.

Now a detail that catches people. Approving the plan changes the mode, and which mode you get depends on the option you pick [S003][S024]. "Yes, and use auto mode" switches to auto; where auto mode is not available, that option reads "Yes, auto-accept edits" and switches to accept-edits mode. "Yes, manually approve edits" switches to Manual. "No, keep planning" keeps you in plan mode. Before approving, Control plus G opens the plan in your editor [S024]. And at the approval prompt, press Escape before you press Shift plus Tab, because Shift plus Tab at that prompt approves [S024].

Finally, a plan is still only text. The handbook says it crisply: "Plan mode constrains what Claude may do, not what it may claim." [S018]. Check its claims against the files.

A side note that is not tested. The handbook has a figure that tabulates what each operation keeps, but its author marks several cells as inferences, and whether `/clear` removes session-scoped scheduled tasks is explicitly marked unverified [S004][S017]. If you have scheduled tasks, cancel them yourself rather than relying on `/clear`.

## What Lab 1 asks of you

The lab takes about thirty-five minutes, and the lesson gives a planning estimate of fifty cents to a dollar fifty; you measure the real spend with `/usage` at the start and the end. You work in a disposable git worktree next to the main checkout, never in the main checkout itself. In that worktree you switch off auto memory in a local settings file, because auto memory is stored per repository and shared by every worktree, so your lab notes would otherwise leak into the main checkout's memory [S023][S004]. You start Claude in Manual mode inside the worktree so that you see every tool call.

Then you take three `/context` readings: at turn zero, after Claude reads and summarises `server.py`, and after a focused compact. You compare the three numbers and say why each moved the way it did [S021]. You then ask what CLAUDE.md says about Stable IDs, and note whether Claude has to read a file to answer, and why [S021][S004]. Then you run a rewind experiment and record the `git status` output [S021][S003]. For the evidence, you paste the three totals with their largest categories, the memory files line, Claude's answer, and your interpretation; and for the rewind, the option you chose, the `git status` output, and an explanation of the mechanism, plus one more kind of change rewind would not undo in this repository and what you would use to protect against it [S021][S003].

Afterwards you remove the worktree and its branch, and check that `git worktree list` shows only the main checkout and that `git status` is unchanged. Also check that no new local settings file appeared in the main checkout; on Windows, a "don't ask again" approval given in a worktree stays with that worktree [S031][S012]. The lab's transcript stays in your home folder in plaintext for the retention period, which is one more reason why every canary secret in this course is synthetic [S035][S004].

## Recap

`/context` tells you what occupies the window, and `/usage` tells you what was spent; measure before you act [S002]. Compaction is a lossy summary: the root CLAUDE.md, unscoped rules and memory come back from disk, while path rules and nested files return only when a matching file is touched [S021][S004]. Use `/clear` for new tasks, `/rewind` for wrong turns, and `/branch` or `--fork-session` for alternatives, and remember that checkpoints track file-tool edits only, so they are not a backup [S021][S003]. Resume is rehydration: plan mode comes back, bypass never does, and launch flags must be passed again [S004]. And approving a plan sets your next permission mode, so pick the option deliberately [S003].
