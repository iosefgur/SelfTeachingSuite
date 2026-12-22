---
id: L01
title: "The agentic loop, the harness and the control stack"
minutes: 18
sources: [S001, S002, S003, S018, S021, S022, S034]
---
## Why we start with the loop

Welcome to the first lecture of the advanced Claude Code course. You have probably used Claude Code already: you type a request, text scrolls by, files change, and at the end Claude tells you it is done. In this course we want to stop treating that as magic. Today we open the box. We look at the loop that drives every session, at the layer around the model that makes the loop work, and at the stack of controls that decide what the agent may and may not do. Almost everything later in the course, from CLAUDE.md files to hooks, subagents and CI, hangs on the picture we build today.

There are five parts. First, the agentic loop and the harness. Second, the tools and what Claude can reach from the folder you open. Third, the control stack, with its four layers. Fourth, what fills the context window before you even type. And fifth, how you steer a running session and how you judge its result.

## The loop and the harness

Claude Code works in a loop with three phases: gather context, take action, and verify results [S021]. The phases are not neat boxes. They blend into one another, and the loop repeats until the task is done. You can also interrupt it at any point [S021].

Two components do the work. The model reasons; the tools act. Between them sits Claude Code itself. The official docs describe it this way: "Claude Code is the layer around the model that provides the tools and manages the context the model sees." [S021]. That layer is called the agentic harness. Keep the word harness in mind. When something surprising happens in a session, the question is often not "what did the model think" but "what did the harness put in front of the model, and what did it let the model do".

The loop is the same wherever you run it [S021]. In the terminal, in an IDE extension, in the desktop app, in the browser on claude.ai/code, or inside a CI pipeline, it is the same gather, act, verify cycle. What changes between those surfaces is where the execution happens: on your own machine, on a cloud virtual machine managed by Anthropic, or on your machine driven remotely [S021]. The loop itself does not change.

The clearest way to see the loop is through the Agent SDK, because the SDK hands it to you as a stream of typed messages [S034]. First comes a system message with the subtype init. Then Claude answers, with text, with tool calls, or both; that arrives as an assistant message. The tools run, and their results come back as a user message. Those two steps, assistant then user, repeat until Claude gives a response that contains no tool calls at all. That last assistant message is followed by a result message, which carries the cost, the token usage, the number of turns and the session ID [S034]. We only borrow the SDK as a lens today. The SDK itself is the subject of lesson twelve.

Now the most important definition of the day: a turn. A turn is one model response plus the execution of the tool calls in that response [S034]. So if Claude makes one response with two file reads in it, that is one turn, not two. And the final reply, the one with only text in it, is a turn too. The total count of a run is therefore every tool-calling turn, plus one for the final text-only reply [S034].

Why does that matter? Because the SDK lets you cap a run with a setting called `max_turns`. People tend to set it to the number of tool steps they expect. Suppose you expect two steps: a read of one file, then an edit. That is two tool-calling turns. Add the final report and you need three turns. A limit of two stops the run with an error called `error_max_turns`, just before Claude could write its answer [S034]. The final "done" message is a turn, and as we will see in a moment, it is also only a claim.

## Tools and what Claude can reach

The built-in tools fall into five categories [S021]. File operations read, edit and write files; their results shape what Claude knows about the code, and they are also the change itself. Search tools find files by pattern or search their content; their result tells Claude which files to read next. Execution means shell commands, git and test runners; the result is evidence, for example whether a test passed. Web tools search the web or fetch a page; they bring in outside facts, and in lesson six we will treat that text as untrusted input. Finally, code intelligence gives type errors and go-to-definition, if a code-intelligence plugin is installed [S021].

On top of those five sit orchestration tools, such as spawning a subagent or asking you a question [S021]. And here is the key point about all of them: every tool result goes back into the conversation and drives the next decision [S021]. That is what makes it a loop rather than a script.

What can Claude reach when you type `claude` in a folder? The project's files, and other files if you give permission. Your terminal, meaning any command you yourself could type. The git state. Your CLAUDE.md files, or AGENTS.md files in their place. Auto memory. And whatever extensions you configured: MCP servers, skills and subagents [S021].

Now a warning that surprises many people. The folder you open is the default working boundary, but it is a permission prompt, not a wall [S002]. In Manual mode, the file tools ask you before they read or write outside the folder. But once you approve a shell command, that command can write anywhere your Windows account can write [S002]. On Linux or macOS a sandbox could confine shell commands, but that sandbox is not available on native Windows [S002]. So if you ever think "Claude can only touch this folder", correct yourself: the file tools ask, the shell does whatever you approved. We return to this in lesson five.

## The control stack

How do we organise all the controls we have over an agent? The handbook we follow in this course arranges them in four layers, with managed policy drawn above them [S002][S001].

Layer one is the instruction layer. It holds CLAUDE.md, rules, skills and your prompt. This layer is advisory. Claude reads it as context and usually follows it, but nothing guarantees that [S002].

Layer two is the permission layer: deny rules, ask rules, allow rules, evaluated in that order, plus the permission modes. This layer is enforced, and it is Claude Code that enforces it [S002].

Layer three is the sandbox: per-command limits on the filesystem and on the network. It is enforced by the operating system. As we just said, it is not available on native Windows [S002].

Layer four is isolation: a container, a virtual machine or a dev container. It is enforced too, and it is the only layer that can contain a failure of layers two or three [S002]. If a permission rule is wrong, or the sandbox has a gap, only isolation keeps the damage inside a box.

Above all four sits managed policy, the settings an organisation deploys. It is the one tier a user cannot unset [S002][S001].

From this picture follows a simple decision rule. An instruction that must hold belongs at layer two or below. An instruction that merely should hold can live at layer one [S002]. Hooks, which we study in lesson six, cut across layers one and two. A PreToolUse hook can block a call before the permission rules are even evaluated, but no hook decision can bypass a matching deny rule [S002].

The official best-practices page draws the same line in different words [S022]. Some things, it says, Claude decides: your prompt, CLAUDE.md, skills that load automatically, the classifier in auto mode, and Claude's own summary of its work. Other things Claude Code enforces: hooks, deny rules, managed settings, a strict sandbox, tests and CI, and a human approving the merge. The default stance is to let Claude decide, and to reach for an enforced control only for real "always" and "never" rules [S022].

Let us place four requirements from our own repository on this stack. First: "use `python -m pytest -q` to run tests". That is a should. It is a convenience Claude cannot guess, and nothing breaks if it is ignored once, so it belongs in CLAUDE.md, layer one [S022]. Second: "never read the `.env` file". That is a must, so it becomes a deny rule at layer two; deny rules hold in every mode [S022]. Third: "never delete anything under `suite/`". That is a deny rule for the file tools plus the shell commands that remove files, written for both the Bash and the PowerShell tool, plus a human gate for anything irreversible, because the last word belongs to a person [S022][S001]. Fourth: "contain a runaway process". Only isolation can do that, layer four, and on native Windows there is no sandbox to help in between [S002].

The handbook frames the whole course with four propositions, and two of them matter today [S001]. The first: instruction, permission, sandbox and isolation are four distinct layers, and only the first one is advisory. The second: the unit of trust is observed evidence, not the agent's closing statement. Hold on to that second one; we come back to it at the end.

## What fills the context window

Here is a question to try in your head. You open a fresh session in a repository with three MCP servers and four skills installed. Before you type a single word, what is already in the context window?

The answer is: quite a lot [S021]. There is the system prompt and information about your environment. There is auto memory, meaning the start of the file `MEMORY.md`, which we meet in lesson four. There are the names of the MCP tools, only the names; their full definitions are deferred and loaded through tool search when they are needed. There are the descriptions of your skills, but not their bodies. And there are your user CLAUDE.md, in your home folder, and the project CLAUDE.md [S021].

A common misconception says every MCP tool definition is always loaded. It is not; only the names load up front [S001][S021]. Another says CLAUDE.md is read only when Claude first opens a file. That mixes up the project file, which loads at the start, with subdirectory files, which do load on demand [S021].

As the work proceeds, more arrives: the contents of files Claude reads, path-scoped rules that load when a matching file is touched, command output and hook output [S021].

And now the cost side. Every request sends the whole conversation again [S002]. So any new message, however short, still draws usage for everything that came before it, mostly at the cheaper cached rate, but still [S002]. That is why the next lesson, on context hygiene, is a cost skill as well as a quality skill.

## Steering and evidence

You do not have to wait for Claude to finish [S021][S003]. Pressing Escape stops the current response or tool call. Work already completed stays done. And if you type a message and press Enter while Claude is working, the message is queued. Claude reads it once the running tool calls finish, often within the same turn [S021][S003].

Be clear about what interrupting does not do. It does not undo file changes that were already made, and it cannot recall an external action, such as a push or a sent message [S003]. Escape stops; it does not roll back.

Good steering starts before the run, with a good brief. The handbook's brief makes four things explicit [S002][S018]. The outcome: a finished state that someone else could check. The context: files, constraints, earlier decisions, and what is out of scope. The boundaries: what may change without asking, what needs approval, and which operations are forbidden, by name. And the evidence: how both of you will know the result is right. The handbook warns that leaving out the evidence element is what turns capability into rework [S002].

Which brings us to the end of the run. The handbook puts it in one sentence: "An agent reporting 'done' is a claim, not evidence." [S001]. You verify outside the transcript: the test output, `git status`, the file itself. The transcript records what was reported, not what happened [S018].

Let us walk through one plausible run on this repository to tie it all together: "fix the failing test in the Study App tests" [S021][S034]. In the first turn Claude runs the test suite with pytest. That is the execution category, the phase is gathering context, and the result tells it which test fails and shows the traceback. In the second turn it reads the failing test and the module that test imports, two file reads in one response; still gathering context, and the result is the cause. In the third turn it edits the module and reruns the test file, an edit plus a command in one response; that is acting and then verifying, and the result is pass or fail. In the fourth turn it writes text only: "fixed, one test was failing, now all pass." No tool, and the result feeds you. Count it up: three tool-calling turns plus one final text turn make four turns, with five tool calls. A run capped at three turns would have stopped before the report [S034]. And turn four is a claim. The evidence is the pytest output from turn three, which you can rerun yourself [S001].

The lesson also contains a short Python program that does this counting mechanically. It walks through an abridged trace of SDK-style messages. Whenever an assistant message follows something that was not an assistant message, it starts a new turn, because the SDK can deliver one model response as several assistant messages. It adds up the tool calls in every assistant message, and at the end it compares its own turn count with the number the result message reports. For the sample trace it finds four turns and five tool calls, matching the result, and it tells you that any turn limit below four would end in `error_max_turns` [S034].

## Recap

Claude Code is the harness around the model: it supplies the tools, manages the context, and runs a gather, act, verify loop that you can interrupt at any time [S021]. A turn is one model response plus its tool calls, so a run needs every tool-calling turn plus one final text turn [S034]. The control stack has four layers, instruction, permission, sandbox and isolation, and only the instruction layer is advisory; anything that must hold belongs at layer two or below [S002][S022]. Before your first prompt the window already holds the system prompt, memory, CLAUDE.md files, skill descriptions and MCP tool names [S021]. And when the agent says done, treat it as a claim, and go and look at the evidence [S001].
