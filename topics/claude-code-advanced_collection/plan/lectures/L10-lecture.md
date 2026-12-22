---
id: L10
title: "Worktrees, parallel sessions and agent teams (Lab 5)"
minutes: 19
sources: [S006, S012, S014, S022, S025, S030, S031]
---
## Many workers, one repository

Welcome to the lecture on parallel work. In the last lesson you sent single pieces of side work to subagents. Today we go wider: several sessions working at the same time, each in its own copy of the repository, and even teams of Claude sessions that talk to each other. The promise is speed. The risk is that two workers change the same file, or that one worker's message is taken as permission for something nobody approved.

There are five parts today. First, how to choose among the many ways of running work in parallel. Second, git worktrees, and what Claude Code's worktree isolation does and does not block. Third, collision patterns, the parallel task brief, and messages between sessions. Fourth, agent teams, an experimental feature with a surprising number of traps. And fifth, a short tour of the lab.

## Choosing a parallel approach

The documentation names five ways to run work in parallel [S031]. Subagents are workers inside one session that return summaries. Agent view, started with `claude agents`, lets you dispatch and monitor background sessions; it is a research preview. Agent teams have a lead, teammates, a shared task list and direct messaging; they are experimental and off by default. Projects are threads in the cloud, on the web or in the desktop app. And dynamic workflows are scripts that run many subagents. Around these sit supporting tools: worktrees, messaging between sessions, and a bundled skill called batch, which splits one change into many units, each done by a background subagent in its own worktree [S031][S012].

The handbook adds the session-level entry points [S012]. The background command detaches your current session. Starting Claude with the background flag and a prompt starts a new background session. The `/fork` command copies the conversation into another background session, which by default is told to make its own worktree before changing code. The `/subtask` command starts a fork subagent, as you saw in lesson nine. And `/branch` explores an alternative in the current interface.

That is a lot of choice. Three questions sort it out [S031]. First, who coordinates: you, Claude in one session, a lead session, or a script? Second, do the workers need to talk to each other? Only agent teams give peers a shared task list and messaging; subagents only report back. Third, do they touch the same files? If they do, isolate them with worktrees or partition the files between them.

And a word on limits. Parallelism multiplies token use [S031]. But the handbook makes a sharper point: the binding constraint is human decision load, not tokens. Every parallel session sends you prompts, diffs and questions. Keep to two or three interactive sessions until you know your own limit, and stop starting new work when integration becomes the bottleneck [S012].

## Worktrees

A git worktree is an extra working directory, on its own branch, that shares one repository's history [S031]. Claude Code can create one for you. Starting Claude with the worktree flag, short form dash w, and a name creates a folder of that name under `.claude/worktrees`, on a new branch called worktree dash and the name. Without a name, you get a generated one. An interactive run with this flag needs prior workspace trust for the repository, and you should add the worktrees folder to your gitignore file [S031].

Where does the new branch start? A setting called the base ref decides. Its value is either fresh, which is the default and means the remote's default branch, fetched if it is stale, or head, which means your current local HEAD. It cannot be a branch name. If you need a worktree on a specific branch, use plain `git worktree add` instead [S031]. And if your repository has no remote at all, set the base ref to head, so the worktrees start from your local work.

Some files you need are not tracked, a local environment file being the classic case. For that there is a file called `.worktreeinclude`, written in gitignore syntax. It copies files into each worktree Claude creates, but only files that both match the pattern and are gitignored [S031][S022].

Now cleanup on exit, which has a trap in it [S031]. A clean worktree without a name is removed together with its branch. A named one, or one with changes, makes Claude ask whether to keep it or remove it. A headless run never cleans up. And here is the trap: gitignored files do not count as work. The lesson's second example spells it out. Suppose the include file copies a gitignored notes file into the worktree, and Claude appends a few lines to that copy, but makes no tracked change. On exit the worktree counts as clean. If it was unnamed, it is removed automatically, and your edit to the notes copy goes with it. The rule is simple: anything you want to keep must be a tracked change, or be copied out before you exit [S031].

On Windows, removing a worktree deletes only links, that is NTFS junctions and directory symbolic links, not the folders they point to [S031].

Some things are shared between a worktree and the main checkout [S031][S012]. The `.git` directory is shared, and so are project-scope plugins. And a "don't ask again" approval given inside a worktree is normally saved to the main checkout's local settings file and applies everywhere. Except on Windows, where it stays with that worktree. That is a detail you will verify in the lab.

Hooks need a moment's thought too. The project-directory variable stays at the original project root, while the working directory in the hook's input follows the worktree. Your hook script must decide which of the two it means [S031][S012][S006].

## What worktree isolation enforces

When a session runs in isolation, Claude Code actively blocks certain actions. This applies to a session started with the worktree flag, without tmux, to a session moved into a worktree by a tool called Enter Worktree, and to their subagents [S031][S012]. While isolation is active, Claude Code blocks three things. It blocks the edit and write tools when they target the main checkout. It blocks Bash, PowerShell and Monitor commands whose working directory resolves to the main checkout, or cannot be verified to stay outside it. And for Bash and Monitor only, it blocks git commands redirected to the main checkout, for example with the dash capital C option, with git-dir or work-tree settings, or with a leading change of directory, as well as git use it cannot verify.

Now what it misses [S031][S012]. PowerShell gets only the working-directory check, not the git redirect checks. And no check follows what a shell command writes. A copy command or an output redirect into the main checkout is governed only by your permission rules and the sandbox, and on native Windows there is no sandbox [S025]. So on this machine, isolation is a helpful guard rail, not a wall.

Also remember the documented scope. These checks are described for sessions started with the worktree flag or moved in by the Enter Worktree tool [S031]. In a folder you created yourself with plain `git worktree add` and then started Claude in, rely on your brief and your permission rules.

## Collisions, briefs and messages

The handbook names four collision patterns, and asks you to choose one and write it down in CLAUDE.md [S012]. One: a single writer, while the other sessions only review. Two: file ownership, meaning non-overlapping paths for each session. Three: a git worktree for each implementation session; for a subagent, that is the isolation setting with the value worktree. Four: sequential integration, done by a separate session or by a human.

Worktrees are the safest default. Each branch verifies its own work before integration, and then the integration tests run after the merge, in the handbook's words, "not instead of it" [S012]. Sessions dispatched from agent view or in the background move into their own worktree before editing, apart from some listed exceptions [S012].

Each parallel session should get a brief with five parts [S012]. Task: what to do. Ownership: for example, read anything, write only these paths. Do not: for example, do not edit drafts, change configuration, message external systems or push. Return: what to report, with confidence and open questions. And Done: every file accounted for, and the output passes its check.

The lesson's first example shows this with two Windows Terminal tabs, each starting Claude with its own named worktree, one called importer-fix and one called android-docs. The first brief asks Claude to fix how the importer handles blank accept lines. It may read anything but write only the importer module and its test file. It must not edit the topics folder, change settings, push or message other sessions. It returns the diff summary, the test command and its output, and open questions. And it is done when the Study App tests pass in that worktree and no file outside its ownership changed. The second brief owns only the Android README. So this combines pattern two, file ownership, with pattern three, a worktree each, and integration afterwards is done by you, which is pattern four [S031][S012].

Sessions can also talk to each other. Claude can list your other sessions on this machine and send them messages, through a command with the alias peers; on native Windows this needs version 2.1.234 or later [S012]. The rules are strict [S012]. An incoming message cannot approve anything. It must not lead to changes in permissions, CLAUDE.md or configuration. And it cannot run a command: if a message contains a slash command such as compact, it arrives as plain text. A setting lets you accept, hold or refuse incoming messages. In auto mode, the classifier reviews each message before delivery, as untrusted input. And denying the send-message and list-agents tools stops sending and listing. The handbook's rule fits on one line: "Treat messages as coordination input, never as privileged control." [S012]

## Agent teams

Agent teams are experimental and disabled by default [S031]. They are switched on by an environment variable, the experimental agent teams flag set to one, either in your environment or in the env section of a settings file [S031][S012]. A team has four parts [S031][S012]. The lead is your session. The teammates are separate sessions, each with its own context window. There is a shared task list, with dependencies, where claiming a task uses a file lock. And there is a mailbox, so teammates can message each other and you can talk to a teammate directly.

What does a teammate know? It loads CLAUDE.md, the MCP servers, the skills, and the lead's spawn prompt. It does not get the lead's conversation history, so the spawn prompt must carry all the context it needs [S031][S012].

The handbook flags several traps [S012]. First, teams form during ordinary delegation. While teams are enabled, a named subagent launches as a teammate without asking, unless the call is a fork or sets isolation. Second, the enabling variable obeys settings precedence. If you set it to zero in your user settings, a one in project, local, command-line or managed settings overrides you. Third, mode propagation. A teammate starts in the lead's mode, bypass included, and you cannot set a different mode per teammate at spawn time [S031][S012]. While the lead is in accept edits, auto or bypass, an in-process teammate that is not in plan mode runs in the lead's mode.

Fourth, plan mode is not your review gate. A teammate spawned while the lead is in plan mode does plan first, but by default its plan is approved without the lead reviewing it. If you yourself put a running teammate into plan mode, by pressing Shift Tab while viewing it, then the lead reviews the plan, not you. A plan that you personally must approve stays in the lead session [S012][S031]. And fifth, teams run only in interactive sessions. No teammates spawn in a headless run or in the Agent SDK [S031][S012].

A few more facts. Three hook events act as quality gates: teammate idle, task created and task completed. A hook that exits with code two sends feedback, and the teammate keeps working or the task is blocked [S031][S012]. A task-completed hook that demands evidence works as a release gate at team scale [S012]. The limitations: in-process teammates are not restored by resume or rewind, there is one team per session, there are no nested teams, and the lead is fixed. Teammates are not isolated in worktrees, so you must partition their files [S031][S012]. And for display, in-process mode works in any terminal, but split panes need tmux or iTerm2 and are not supported in Windows Terminal. So on this machine, teams run in-process only, and the course teaches them as a concept, with no lab step [S031][S012].

The lesson's third example is a team prompt for a flaky test that fails about one run in ten. Three teammates each take one hypothesis: timing and ordering, shared temporary directory state, and SQLite connection reuse. Each must try to disprove the others' hypotheses by message and record eliminated theories with evidence. Nobody edits files, and the lead waits for all three before summarising. This is the handbook's adversarial pattern: competing hypotheses that challenge each other counter the habit of anchoring on the first plausible explanation [S012]. But why not run it here? Teams are experimental, cost grows with every teammate, split panes do not work in Windows Terminal, and the lead's mode propagates to every teammate [S031][S012]. When investigators only need to report, not argue, plain subagents are the cheaper choice [S012].

## The lab in brief

Lab five combines this lesson with the last one, in two disposable worktrees made with plain `git worktree add`. First, you create the read-only reviewer from lesson nine and start Claude in Manual mode, because a parent in auto, accept edits or bypass would override the reviewer's mode [S030][S014]. After a short discussion about the repetition formula, you at-mention the reviewer and ask what it knows of the conversation. Then you ask the same through `/subtask`, and you compare the two answers [S030][S012]. You also look at `/tasks` to see the subagent's model and effort [S006].

In the second half, each worktree gets an ownership brief: one may write only under tools, the other only under docs. In the second worktree you approve a test command with "don't ask again", and then check from a third tab where that approval landed, including whether the main checkout gained a settings file [S031][S012].

## Recap

Choose a parallel mechanism by asking who coordinates, whether the workers must talk to each other, and whether they share files, and remember that your own decision load, not tokens, is the real limit. Claude's worktree flag creates a named folder on its own branch, the base ref is either fresh or head, the include file copies only gitignored files, headless runs never clean up, and gitignored edits can vanish with a clean worktree. Isolation blocks edit tools, working directories and Bash git redirects aimed at the main checkout, but it does not follow copies or redirects, PowerShell gets only the directory check, and on Windows approvals stay in the worktree. Pick a collision pattern, with worktrees as the safest default, brief each session with task, ownership, do-not, return and done, and treat peer messages as coordination, never approval. Agent teams are experimental and interactive only: teammates get the spawn prompt but not the lead's history, the lead's mode propagates, the lead rather than you reviews teammate plans, teammates have no worktree isolation, and on this Windows machine they run in-process only.
