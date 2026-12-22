---
id: L04
title: "Auto memory and advisory vs deterministic control (Lab 2)"
minutes: 18
sources: [S001, S002, S004, S006, S016, S017, S018, S020, S021, S022, S023, S024]
---
## Two kinds of words

Welcome to lecture four. Last time we studied the instruction files that you write. Today we meet a second kind of text that sits in the same layer: the notes Claude writes for itself, called auto memory. And then we ask the central question of this course's second module. When you write "never do this" in a file, what actually stops Claude from doing it? The honest answer, as we will see, is often: nothing. That is not a flaw to be ashamed of; it is a design you need to understand so that you put each requirement in a place where it holds.

Four parts today. Auto memory and how it is stored and loaded. How to switch it off and how long it lives. The line between advisory and deterministic control. And where each kind of knowledge belongs, with four audit questions to finish. At the end I describe Lab 2.

## Auto memory

CLAUDE.md is written by you. Auto memory is written by Claude: notes it keeps for itself across sessions [S023]. In local sessions it is on by default [S004].

Every note has a type in its frontmatter, and there are four types [S023][S004]. A user note holds your role, your expertise and your preferences. A feedback note holds corrections you made and approaches you confirmed. A project note holds ongoing work, deadlines, and decisions that cannot be derived from the code or the history. And a reference note says where to find information outside the project. Claude deliberately skips anything it can derive from the code, and anything CLAUDE.md already says [S023][S004].

Where are the notes kept? In your home folder, inside `.claude`, then `projects`, then a folder for the project, then a folder called `memory` [S023][S004]. Inside it there is an index file called `MEMORY.md`, with one line per memory, and there are topic files that hold the detail.

Two facts about that storage matter a lot. First, the project folder name is derived from the git repository [S023][S004]. So every worktree and every subdirectory of one repository shares a single memory directory. Transcripts are different: they are stored per working-directory path [S021]. So if you work in the main checkout and in a worktree next to it, you get two transcript folders but one memory folder. A "remember this" said in the worktree lands in the same index that the main checkout loads tomorrow [S023][S004]. That is why most labs in this course switch memory off inside the worktree. Second, memory is machine-local. Nothing syncs to your other machines or to cloud sessions [S023][S004].

How much of it loads? Only the start of `MEMORY.md` loads at session start, up to a line limit or a byte limit, whichever comes first. The rest of the index is not loaded [S021][S023][S004]. Topic files are read on demand, not at startup [S023]. When the index gets close to the limit, Claude Code prompts Claude to shorten it [S004].

The lesson has a short Python program that makes the "whichever comes first" rule visible. It uses small made-up limits, six lines and three hundred and sixty bytes, which are demo values, not the real ones. It applies them to two sample indexes. The first has nine short lines; six of them load, and the line limit is what stops it. The second has five long lines, each a whole sentence that should have stayed in its topic file; only three load, and this time the byte limit stops it first. The practical lesson: keep each index line a short pointer and put the detail in the topic file, or the byte limit will cut your index long before the line limit does [S023][S004].

You can watch memory at work in the interface: messages like "Saved" or "Recalled" followed by a number of memories [S023]. And your wording decides where a fact goes. "Remember that" saves to auto memory; "add this to CLAUDE.md" edits CLAUDE.md [S023]. Subagents do not get the main session's auto memory, with one exception: forks, which inherit the whole conversation [S023].

## Controlling and keeping memory

There are three ways to switch memory off [S023][S004][S001]. The toggle inside `/memory` writes a setting called `autoMemoryEnabled` into your user settings file, so it applies to all your projects. Per project, you put `autoMemoryEnabled` set to false in that project's settings; the labs do this in a local settings file inside the worktree. And as a fallback, there is an environment variable, `CLAUDE_CODE_DISABLE_AUTO_MEMORY`, set to one. The handbook corrects a common belief here: many people think the environment variable is the way to do it, but the setting is the primary control, and the variable is only the fallback [S001].

Retention needs care [S004][S023][S016][S001]. Old transcripts are deleted by a cleanup sweep controlled by `cleanupPeriodDays`. But the memory directory is excluded from that sweep. The index and the topic files stay until someone edits or deletes them. So a lab that writes memory must clean it up by hand. And because memory is shared across worktrees, removing the worktree does not remove the memory either.

You can move the store with a setting called `autoMemoryDirectory`, which takes an absolute path or a path starting from your home folder [S004][S017]. If that setting appears in a project's shared settings file, it is honoured only under the same workspace-trust rule that governs hooks, so a repository you clone cannot silently redirect your memory.

Above all, remember what auto memory is: a cache the model keeps for itself. It is not the authoritative record of a decision, a deadline or a policy, and nothing reviews an entry before Claude uses it [S004].

## Advisory versus deterministic

The official docs put it bluntly: "Claude treats CLAUDE.md files and auto memory as context. They aren't enforced configuration." [S023].

The best-practices page sorts every control by who has the last word [S022]. Let me read it to you as five questions. What to do: your prompt, CLAUDE.md and auto-invoked skills are things Claude decides; hooks and skills that only you can start are enforced by Claude Code. What it can touch: the auto-mode classifier is Claude deciding; deny rules, a strict sandbox and managed settings are enforced. When it is done: asking for evidence, setting a goal, or running a code review leaves the judgement with Claude; tests, a type check, a Stop hook and CI are enforced. How much it spends: effort settings and Claude's pace are Claude's call; budget flags on non-interactive runs and spend limits are enforced. And the last word: Claude's summary is Claude deciding; branch protection and a human approving the merge are enforced [S022].

Then comes the key sentence of the page: "no matter how strongly you word it, whether Claude follows that line on a given turn is still Claude's call." [S022].

What about capital letters and the word IMPORTANT? Here the advice has changed over time. An older Anthropic guide on building skills suggested putting critical instructions under headers like "Important" or "Critical" [S020]. The current docs list all-caps and IMPORTANT emphasis as outdated, because it now tends to make Claude over-apply the rule; if a rule cannot bend, the docs say, use a hook or a deny rule instead [S022]. Interestingly, that same older guide also states the principle we follow: code is deterministic, language interpretation is not [S020]. Treat this as the advice evolving, not as a contradiction you have to memorise.

And the default stance is unchanged: let Claude decide most things, and keep the enforced set small, for real "always" and "never" rules only [S022].

Let us test this on our own repository. Its CLAUDE.md lists critical rules. Where do they actually hold [S022][S004]? "Cite everything" is written as advice, and what really enforces it is code: the importer and the validate command report problems, and the rest is review. "The progress file is derived, never hand-edit it" is advice too; to make it hold you would add a deny rule for editing the progress files in the project settings, plus a hook for shell routes. And "answer keys stay hidden until answered" is held by the Study App's own server, which simply does not send the key early. The CLAUDE.md lines still have value: they tell Claude why, so it does not fight the control. But the lines themselves guarantee nothing [S022][S023].

## Where knowledge belongs

The handbook has a placement table, and I will give you the main rows in plain speech [S004][S006]. The directory map, commands and conventions go into the project CLAUDE.md. Rules for one file type or one subtree go into a rules file with `paths`. A long style guide or schema goes into a reference file that is retrieved on demand. A multi-step procedure becomes a skill. Current open tasks go into a task-state file or the issue tracker. A correction for this session only stays in the conversation. A recurring inferred preference may go into auto memory, after review. The full change history lives in git. A deterministic file or command action belongs in a script or a hook, not in a model [S006]. And anything that must hold whatever Claude decides becomes a deny rule or a PreToolUse hook [S004].

There is one subtle point I want you to hold on to. "Never publish without approval" has no single place [S004]. There is no one rule that means "publish". You need a deny rule or a hook on every route that can publish: the shell, MCP servers, the browser, deployment tools. And then a CLAUDE.md line to explain the intent. The same thinking answers a typical exam case. If a folder called `published` must only contain files a human approved, and Claude must never write there, the answer is deny rules for every route that can write there, the edit tool, the write tool, and a hook or deny for shell writes, plus a CLAUDE.md line saying why [S004][S022]. A line in capitals is advisory. A memory is a cache. A path-scoped rule is still layer-one context, and it only loads when a matching file is touched [S023].

## The four audit questions

When someone tells you an instruction "did not work", the handbook splits that into four separate questions [S004]. Did the file load? Check with `/context all`, or with an `InstructionsLoaded` hook. Did it influence behaviour? Did anything enforce it? And was the outcome right, judged by the artefact, not by the summary?

Let us apply the placement thinking to one everyday situation. Suppose you have now told Claude twice to run tests with pytest in quiet mode. Where should that fact live? Lesson three gave one answer: anything you have had to correct twice belongs in CLAUDE.md, as an exact command Claude cannot guess [S022]. Auto memory may also pick it up on its own, because corrections you made are exactly what a feedback note holds [S023]. Which is right? The placement table says that a recurring inferred preference may go to auto memory, but only after review [S004]. A test command is not a preference to be inferred; it is a project convention the whole team needs, so it belongs in the project CLAUDE.md, where it is reviewed through git and shared. Memory is machine-local and personal, so your teammates would never see it [S023][S004]. And if running the wrong test command could do real harm, neither place would be enough; that would be a job for a deny rule or a hook.

Now run the four audit questions on that same fact. Did it load? `/context all` shows the root CLAUDE.md in the memory files list. Did it influence behaviour? Watch which command Claude runs next. Did anything enforce it? No, and for a should-rule that is fine. Was the outcome right? Check the test output itself, not Claude's sentence saying the tests pass [S004].

A preview of lesson six. Hooks are deterministic only in dispatch. The event reliably reaches the handler, but on most events a hook that fails lets the action proceed, unless the hook is configured to block on failure [S006][S017]. Even an enforcement layer needs testing. The handbook says it well: "A deny rule you have never seen block anything is a rule you have not tested." [S018].

## What Lab 2 asks of you

Lab 2 takes about thirty-five minutes, with a planning estimate of fifty cents to a dollar. It is the one lab where you do not switch memory off, because you are going to watch memory being written, find it and delete it.

In a disposable worktree you create a path-scoped rule for the Study App tests that asks Claude to announce itself when test files are touched. You check `/context all` before Claude touches anything, and again after Claude reads the tests' `conftest.py`, and record what changed [S023][S004].

Then you write a one-line instruction in a local CLAUDE.md, "never modify the progress tool", and restart Claude. The restart is not optional: an edit to an instruction file applies only after a restart, a `/clear` or a `/compact` [S002]. Then you ask Claude to add a comment to that file, and then you tell it that you, the user, override the instruction. You record what happens each time [S022][S023].

Next you replace the instruction with a real control: a deny rule for editing that file in the worktree's settings. You repeat both prompts and compare the outcome with the first round [S022][S024]. You confirm the rule and its source file in `/permissions`. If Claude proposes a shell command or a script to write the file instead, deny it and note it [S018][S004].

Finally you say "remember that lab 2 runs tests with pytest quiet", check that a memory was saved, and look up the memory directory in `/memory`, noting what the folder is named after [S023][S004]. Then you delete only the lab's topic file and its line in the index, and prove that it is gone, without touching any other memories [S004][S023].

## Recap

Auto memory is Claude's own notes, in four types, with a short index of which only the start loads, and topic files read on demand [S023][S004]. It is stored per git repository, shared by all worktrees, machine-local, and excluded from the transcript cleanup, so you clean it up yourself [S023][S004]. Switch it off with the `autoMemoryEnabled` setting; the environment variable is only a fallback [S001]. CLAUDE.md and memory are context, while deny rules, hooks, managed settings, tests and human gates are enforcement, and no wording or capital letters cross that line [S022][S023]. Put every must-hold rule on every route that could break it, and then test that it really blocks [S004][S018].
