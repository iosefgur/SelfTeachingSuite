---
id: L09
title: "Subagents: context, tools, models and permission inheritance"
minutes: 18
sources: [S001, S003, S006, S014, S017, S022, S027, S030]
---
## Delegating work

Welcome to the lecture on subagents. Until now you have worked with one Claude in one conversation. A subagent is a second worker that Claude can hand a piece of side work to. It is a specialised assistant with its own context window, its own system prompt, its own tool access and its own permission mode. It does its job and hands back only a summary [S030][S006].

Today has five parts. First, why you would delegate at all, and what it costs. Second, exactly what a subagent sees when it starts, and how that differs from a fork. Third, how subagents are defined, which definition wins, and which model they run on. Fourth, the permission rules, which hold the biggest surprise of the lesson. And fifth, background work, nesting, and how to write a good delegation brief.

## Why delegate, and what it costs

The documentation lists the benefits of subagents [S030][S022]. They keep noisy output, such as long search results or logs, out of your main conversation. They let work run in parallel. They give a task fresh eyes. They enforce constraints, because you can give a subagent a narrower set of tools. And they can control cost by using a smaller model.

But the price is real. A subagent makes its own requests from the same usage pool as you, so it spends extra tokens [S030][S022]. And two once-popular reasons for delegating are now on the documentation's list of outdated advice: using subagents to protect context, and delegating to get a better answer [S022]. The lesson here is to delegate when separation itself is what you need, not by reflex.

The handbook offers a decision aid in the form of a table, which I will read out as a set of matches [S006]. If you need a procedure applied in the current context, use a skill. If you need an independent judgement from a fresh context, use an ordinary subagent, meaning one that is not a fork. If you need to continue the same reasoning elsewhere without cluttering the main thread, use a fork. If you need several bounded analyses in parallel, use several subagents. If you need a deterministic action on files or commands, do not use a model at all; use a script or a hook. And if you need peers that talk to each other over a shared task list, use an agent team, which is the subject of the next lesson.

For review work, the handbook ranks independence [S006]. Most independent is an ordinary subagent, then a teammate in an agent team, then a workflow agent, and least independent of all is a fork. A fork is the worst reviewer you can pick, because it has read everything the author read.

## What a subagent sees

An ordinary subagent starts fresh [S030][S006]. Let us list what it receives at startup. It gets its own system prompt plus some environment details, but not Claude Code's full system prompt. It gets the delegation message that Claude wrote for it. It gets all levels of CLAUDE.md, unless its definition switches that off. It gets a snapshot of git status. And it gets any skills its definition preloads, along with a roster of the other available agents.

Now what it does not receive. It does not get the conversation history. It does not get skills invoked earlier in your session, files already read, the output style, or the main session's auto memory [S030][S006]. So if there is a critical rule you agreed on earlier in the conversation, restate it in the delegation prompt, because the subagent has never heard it [S030].

There are two exceptions to the idea that CLAUDE.md is always there. The built-in Explore and Plan agents skip CLAUDE.md and git status, for speed [S030][S006]. So a project rule written only in CLAUDE.md does not bind them.

Here is a subtle but important point from the handbook: fresh is not the same as independent [S006]. An ordinary subagent still reads the same project instructions, runs under the same credentials, and by default uses the same model. A fresh context removes the anchoring of your conversation, but it does not give you a second organisation with different assumptions.

A fork is different. A fork inherits the entire conversation, plus the parent's system prompt, tools and model. It also shares the parent's prompt cache, which makes it cheaper. Its own tool calls stay out of the parent's context, and only its final result comes back [S030][S006]. You start one yourself with the `/subtask` command followed by the task [S030].

And fork mode is on by default. In the interactive terminal that has been true since version 2.1.232, and since 2.1.302 also in headless runs, the SDK, Desktop and VS Code [S006]. With fork mode on, Claude may start a fork on its own initiative. Also, a subagent Claude spawns from the main conversation runs in the background, and Claude cannot wait for it [S006][S030]. If you do not want forks, you can deny the fork form of the Agent tool in your permission deny list, or set an environment variable that switches forking off [S030][S006]. One correction from the handbook is worth remembering: fork mode does not turn a named subagent into a fork [S017]. If you ask for a specific agent by name, you get that agent.

You met the three meanings of the word fork in lesson seven, so let me only repeat them briefly [S027][S030][S006]. A skill with the fork context runs in a fresh subagent with no history. A subagent fork carries the parent's whole conversation. And the `/branch` command, or resuming with the fork-session flag, creates a separate new session that copies the conversation.

## Definitions, scopes and models

A subagent is defined in a Markdown file with YAML frontmatter, and the body of the file becomes its system prompt. Only two fields are required: `name` and `description` [S030][S006]. The other field names are written in camelCase: tools, disallowed tools, model, permission mode, max turns, skills, MCP servers, hooks, memory, background, effort, isolation, and the switch that omits CLAUDE.md, among others [S030]. Note the difference from skills: skills use kebab-case field names with hyphens, subagents use camelCase [S030].

When two definitions share a name, which one wins? Identity comes from the `name` field, not from the file name. The order from highest to lowest is [S030][S006]: managed settings; then agents passed as JSON on the command line for this session; then the project's agents folder, where the one closest to the working directory wins; then your user agents folder in your home directory; and lowest, a plugin's agents folder.

The handbook lists four behaviours that are easy to get wrong [S006][S030]. First, a misspelled field is ignored silently. If you write max turns in snake case, with an underscore, or write permission mode in all lower case, it restricts nothing. Since version 2.1.296 the debug log at least names unrecognised fields [S006]. Second, listing specific agent types inside the Agent tool in the `tools` field limits spawning only for an agent that runs as the main thread, which is what you get with `claude --agent`. In an ordinary subagent's own definition, that type list is ignored. To stop a subagent from spawning others, leave the Agent tool out of its tools, or put it in the disallowed list [S006][S017]. Third, plugin subagents ignore the permission mode, hooks and MCP servers fields [S030][S006]. Fourth, the disallowed tools field removes whole tools. If you write Bash with a pattern for git push there, you remove Bash entirely, not just pushes [S030][S006]. And if you leave `tools` out completely, the subagent inherits all the tools it is allowed, built-in and MCP, minus a fixed list [S030].

Which model does a subagent run on? The order is [S030][S006]: first, the model parameter Claude passes for this particular invocation; second, the model named in the definition; third, an environment variable for the subagent model; and last, the main conversation's model. Note what this means: the environment variable does not override a definition's model. Before version 2.1.251 it did, which is why older advice says otherwise. To force one model everywhere you need a separate force variable, available from 2.1.257 [S006].

Two interface facts to close this part. The `/agents` command no longer opens an editor, and has not since version 2.1.198; it tells you to ask Claude to manage agents, or to edit the files yourself. The handbook lists the old belief as misconception thirteen [S001][S006]. And `claude --agent` with a name runs the whole session as that agent, with its prompt replacing the default system prompt [S030].

## Permission inheritance

Now the biggest surprise of the lesson. You might think a subagent's `permissionMode` field decides its mode. It does, but only sometimes. The parent's mode decides first [S030][S006][S017].

If the parent runs in bypass permissions, accept edits, or auto mode, the subagent runs in the parent's mode, and its own permission mode field is ignored. If the parent runs in plan mode, the subagent runs in plan mode, whatever it asks for. If the parent is in Manual mode, which the documentation calls default, or in the mode that never asks, then the subagent's own permission mode applies, except that it cannot escalate to bypass permissions. And in any parent mode, if the subagent does not set a permission mode, it simply inherits the parent's.

Permission rules, that is the allow, ask and deny lists, are always inherited [S030]. In auto mode the classifier uses the parent's rules and also reviews the subagent's final report [S030]. The handbook's correction R7 was precisely to add auto to the list of parent modes that override a subagent's permission mode [S017].

Why does this matter so much? Because since version 2.1.283, auto is the default starting mode of an interactive session [S003][S006]. So in an ordinary session, the override is the normal case, not an edge case. A reviewer whose definition says plan mode, launched from an auto session, runs in auto.

The lesson's second example works through six parent and child pairs, and here are four different ones. Parent in bypass, child asking for plan: effective mode bypass. Parent in auto, child asking for accept edits: auto. Parent in plan, child asking for bypass: plan. And parent in the never-ask mode, child asking for plan: plan, because now the child's mode applies [S030][S006].

The third example is a small Python program that encodes these rules and prints the full matrix: six parent modes down the side, four child settings across the top. When you read the output by rows, the first four rows are constant, because the parent decides. Only the Manual row and the never-ask row let the subagent's own field matter at all.

So what is the strong control? The handbook calls the `tools` allowlist the strong line [S006][S014]. A reviewer whose tools are only Read, Grep and Glob has no write tool in any mode. The permission mode is the weaker layer, a backup.

## A read-only reviewer

The lesson's first example puts all of this together in a reviewer for this repository, adapted from the handbook's evidence reviewer [S006][S014]. Its definition has a name, lab-reviewer, and a description saying it is an independent read-only reviewer, to be used when asked to review a proposed change against the repository's rules and tests. Its tools are Read, Grep and Glob. Its permission mode is plan, its model is inherited, and its max turns is twenty-five, spelled in camelCase.

Its body tells it that it reviews and never edits. Before anything else, it must state in one sentence what it knows about the conversation that led to the request. The expected answer is: nothing except the delegation message. Then, for each claim in the proposal, it quotes the file and line that supports or contradicts it, and classifies the claim as supports, partially supports, contradicts or missing evidence. It returns findings ordered by severity and a one-word verdict, pass or fail.

Why each line? The tools list is the real control: no Edit, no Write, no Bash, and no Agent tool, so the reviewer cannot even hand work to another subagent with more tools [S006][S014]. Plan mode is only a backup, ignored under an auto, accept edits or bypass parent [S030][S006]. Max turns is spelled correctly, because a snake-case spelling would be silently ignored [S030]. And the opening sentence makes independence observable. Because fork mode is on by default, you should at-mention the agent by name, so that this agent actually runs rather than a fork, and then check from its opening line that it knows nothing about your conversation [S006][S014].

## Background work, nesting and the brief

Subagents that Claude spawns from the main conversation run in the background by default. Their permission prompts surface in your main session and name the subagent, and their results arrive later as a completion notification [S030][S006]. Background subagents get a smaller built-in tool set, though MCP tools stay [S030]. Here is a trap: if you answer such a prompt with a grant that lasts beyond one call, that grant applies to the whole session, your main conversation included [S006]. You can press Control B to send a waiting subagent to the background, and the `/tasks` command shows the running subagents with the model and effort they actually use [S030][S006].

Nesting is limited, to a few layers by default, and an environment variable for the spawn depth can turn nesting off entirely by setting it to one. The number of subagents running at the same time is also limited, through another variable [S030][S006]. The exact numbers change between releases, so learn that limits exist and what the variables are called.

Finally, how to brief a subagent well. The handbook says a delegation brief states six things [S006]: the exact question; which files or sources it may use; which tools and actions are allowed; the return format; the success criteria; and when to stop and report uncertainty. And its rule fits in four words: never delegate "fix everything" [S006].

## Recap

An ordinary subagent starts fresh, with its own prompt, the delegation message, CLAUDE.md, a git status snapshot and its preloaded skills, but none of your conversation, while a fork inherits the whole conversation and its cache; since fork mode is on by default, mention a named agent explicitly when independence matters. Only the name and description fields are required, other fields are camelCase and silently ignored when misspelled, and the disallowed tools field removes whole tools. Definitions resolve managed first, then command-line agents, project, user and plugin, and models resolve from the per-call choice, then the definition, then the environment variable, then the parent. A parent in bypass, accept edits or auto imposes its mode, a parent in plan keeps the subagent in plan, and only a Manual or never-ask parent lets the subagent's own mode apply, never escalating to bypass. That is why a tools allowlist without the Agent tool is the strong control for a reviewer, and why every delegation deserves a precise brief.
