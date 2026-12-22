---
id: L12
title: "CI/CD with GitHub Actions and the Agent SDK (Lab 6)"
minutes: 18
sources: [S001, S003, S005, S032, S033, S034, S038]
---
## From a terminal run to a pipeline

Welcome to the lecture on continuous integration and the Agent SDK. In the last lesson you learned to run Claude Code headless, with print mode, from a script. Today we take two steps further. The first step puts Claude into a GitHub workflow, where it reacts to comments or runs on events, on GitHub's machines rather than yours. The second step embeds the same agent loop inside your own program, through the Agent SDK.

Both steps share one theme: least privilege. A pipeline runs without you watching, often on text written by strangers, so you decide in advance exactly what Claude may touch. There are five parts today. First, the official GitHub Action and who can trigger it. Second, its pitfalls, its cost bounds, and untrusted input. Third, the Agent SDK and its loop. Fourth, handling results correctly. And fifth, a walk through the lab, where you dry-run a triage bot on your own machine.

## The GitHub Action

The official action is `anthropics/claude-code-action`, at version one. It runs Claude Code, which is built on the Agent SDK, inside a workflow [S033].

There are two ways to set it up [S033]. The quick setup is a slash command inside Claude, the one that installs the GitHub app. It needs you to be logged in with the GitHub command-line tool, it needs admin rights on the repository, and it needs a github.com remote; with a GitLab or Bitbucket remote it stops with a notice. It installs the Claude GitHub App, stores a secret, and opens a pull request with the workflows for you to merge. The manual setup does the same by hand: install the app, add a secret, copy the example workflow into the workflows folder, and pass the secret to the action as an input, either as an API key or as an OAuth token.

About credentials [S033]. You can use an Anthropic API key, or a subscription token that you generate with the setup-token command. For an organisation rollout, the documentation prefers an API key, because an OAuth token is tied to one person's subscription. And there is a third option that avoids a stored secret altogether: workload identity federation, using OIDC. It needs the job permission to write an ID token.

Now a point many people miss: the app's permissions. Installing the app grants its whole permission set, which is wider than the three areas the action actually needs, namely contents, issues and pull requests. GitHub offers no way to accept only a subset. The documentation is blunt: "When you install the app, you accept its full permission set." [S033] So if you want true least privilege, create your own GitHub App with only those three permissions.

The action runs in one of two modes [S033]. In interactive mode, there is no prompt input. The action waits for a trigger phrase in a comment, a review, or a new issue's title or body. The default phrase is at-claude, and it must appear as a whole word; you can configure a different phrase. In automation mode, you give the action a prompt, and it runs on any event you wire it to, including a schedule. Its results go to the run log by default.

Who can trigger it [S033]? The triggering user needs write access to the repository. Anyone else is refused silently, unless you list them in an input for allowed non-write users and also pass your own GitHub token. Bot actors are rejected unless they are listed in an allowed-bots input. That prevents loops where one bot triggers another, and it applies to scheduled runs too.

What can Claude do once it runs [S033]? Here is the key fact: an automation prompt in plain text gets no shell and no GitHub API access until you grant tools with the allowed tools flag. You pass that flag, and any other command-line flag, through an input called `claude_args`. Skills work too: you can run a skill as the prompt, written with a slash, after a checkout step, or load a plugin from a marketplace through two inputs and call its skill with the plugin name in front. If you read older examples, note that moving from the beta to version one renamed several inputs and moved the turn limit and the model into `claude_args` [S033].

## Pitfalls, cost and untrusted input

Now the traps. The first is the GitHub token. Many examples pass the workflow's built-in token as the action's GitHub token input. But commits made with that built-in token do not trigger other workflows, so your CI would never run on Claude's commits. The fix is simply to omit that input; the action then acts as the Claude App, and its commits do trigger CI [S033].

Second, never put keys into the YAML file. Use repository or organisation secrets [S033].

Third, cost and time. CLAUDE.md is read on every run, so keep it concise. Bound each run three ways: with the workflow's timeout in minutes, with GitHub's concurrency setting, and with a budget or turn flag in `claude_args` [S033].

Fourth, a word about Anthropic's managed Code Review feature, because people mistake it for a gate. It reviews pull requests on Anthropic's infrastructure with read-only access, and it never approves or blocks a merge; its check run does not end as a failure. It reads its review instructions from the base branch, never from the pull request, so a pull request cannot rewrite its own review instructions [S003].

Fifth, and most important: untrusted text reaches the model. Pull request titles, comments and CI logs are data written by other people, which makes them indirect prompt injection [S033][S001]. The action's own guards are the write-access check, the bot block and the tool allowlist [S033]. Behind those stand the headless rules from the last lesson: a print-mode run that is not bare, started in a checked-out branch, connects that branch's MCP servers and runs its project hooks without asking [S032][S005]. For untrusted checkouts, use bare mode, the strict MCP config flag, or restricted setting sources [S032][S005].

The lesson's first example is a reviewed workflow, here described for a different job: a weekly documentation check that runs on a schedule and reports broken links in the run log. The parts that come from the sources are these. Job permissions allow only reading contents. A concurrency group allows one run at a time. The job has a timeout in minutes. The action gets the API key from a secret, never as a literal, and it gets no GitHub token input. Its prompt says it is a read-only checker and that file contents are data, not instructions. And its `claude_args` restrict the tools that exist, pre-approve the read tools, set the don't-ask mode, and cap the budget [S033].

The review notes explain each choice. There is no ID-token permission, because no OIDC is used. There are no shell or GitHub tools, so the bot can neither push nor comment by itself. The tools flag decides which tools exist, while the allowed tools flag only pre-approves. The don't-ask mode turns anything else into a denial. And since the budget is only an estimate, the timeout is the hard backstop [S033][S032][S038]. If a workflow like this ever ran on other people's branches, you would also keep that branch's MCP file and hooks out, with the strict MCP and setting-sources flags [S005][S032]. Our sources do not say how those flags interact with the action's own MCP servers, so test that before you rely on it.

## The Agent SDK

The Agent SDK is a library for Python or TypeScript that runs the Claude Code binary, which comes bundled with the package, inside a process you operate [S034]. It sits between three neighbours. The command-line tool is the terminal program you know. The Client SDK gives raw API access, and with it you write the tool loop yourself. And Managed Agents are hosted by Anthropic. From any other language, you can simply run Claude in print mode with json output as a subprocess [S034].

The loop works like this [S034]. You send a prompt, and the SDK first yields a system message with the subtype init. Claude answers with text, tool calls, or both, in an assistant message. Tool results come back as a user message. These two steps repeat until a response contains no tool call. Then a final assistant message is followed by a result message.

So there are five core message types: system, assistant, user, stream event, which appears only when partial messages are switched on, and result. In Python you tell them apart with `isinstance`. A turn is one pass of the loop. When you set a turn limit, count every tool-calling turn plus one for the final text-only reply, or the limit will cut the run short [S034].

The options object has snake-case names in Python [S034][S038]. Allowed tools auto-approves tools, and disallowed tools blocks them regardless of other settings. Just as in the command line, the tools option decides which tools exist, while allowed tools decides which run without prompting; restricting both to Read, Glob and Grep gives a read-only agent [S038]. The permission mode option has a twist. In default mode, calls that need approval go to a callback you provide, called `canUseTool`, and with no callback they are denied. Don't-ask mode never prompts, and plan, accept edits, auto and bypass also exist [S034]. The maximum turns and maximum budget both default to no limit. The budget is checked after each response, so the response that crosses it still completes, and subagent spending counts [S034].

Then setting sources, which surprises people. Since version 0.2 of the Python package, the SDK loads your user and project Claude Code settings, meaning CLAUDE.md, MCP servers and hooks, by default, just like the command line. Pass an empty list for setting sources if you want a self-contained, reproducible run [S038].

Two more facts. The `query` function is stateless, one call per conversation, while a client class keeps conversation state across calls [S038]. And SDK hooks are callbacks that run in your own process, outside the model's context window [S034].

## Result handling

The result message has a subtype [S034]. It is either success, or one of four errors: maximum turns reached, maximum budget reached, an error during execution, or too many retries for structured output.

Now the rules [S034]. The result text exists only on success, so check the subtype before you read it. The documentation says it directly: "The `result` field holds the final text output and is only present on the `success` variant, so always check the subtype before reading it." [S034] Every subtype, success or error, carries the total cost, the usage, the number of turns and the session ID, so you can log the cost and resume even after a failure. The usage field covers only the main loop; for the whole tree, including subagents, use the per-model usage field. There is also a stop reason, which can be end turn, refusal and others. And a single-shot `query` call raises an exception after it yields an error result, so wrap it in a try block.

The SDK cookbook's scheduled repository reviewer puts all of this together [S038]. It uses read-only tools in both the tools and allowed tools options. It sets don't-ask mode, a turn limit and a budget. It saves the session ID and passes it back with resume on the next run. It uses an output schema. And it catches a typed error and turns it into a non-zero exit with a marker string saying the review run was incomplete.

The lesson's second example rebuilds the triage bot in the SDK along those lines. The options restrict the existing and the pre-approved tools to the three read tools, use don't-ask mode, allow twelve turns, cap the budget at fifty cents, and pass an empty list of setting sources, so none of your own CLAUDE.md, hooks or MCP servers are loaded. The loop looks for the result message. On success it prints the result and sets the exit code to zero; on any other subtype it prints the incomplete marker with the subtype. Either way it prints the cost and the session ID. And the whole loop sits inside a try block, because the query raises after an error result [S034][S038].

The third example is a small runnable program that feeds three abridged result messages through a handler. The first is a success with a short result text. The second ran out of turns, and the third ran out of budget. The handler reads the result text only on success and returns exit code zero; for the two errors it prints the incomplete marker with the subtype, the turns, the cost and the session, and returns one. Notice the third record: its cost, fifty-two cents, is above a fifty-cent budget. That is expected, because the budget is checked after each response [S034].

## The lab in brief

In lab six you dry-run a CI triage bot locally, in a disposable worktree, without pushing anything. The course author recorded a real test failure by planting a one-line bug in the grading logic, and you plant the same bug, save the trimmed log, and write a JSON schema asking for the failing test, the suspected file and function, the root cause, a confidence level and a next check.

The first run pipes the log into a print-mode run with that schema, the three read tools restricted and pre-approved, don't-ask mode and a fifty-cent budget [S032][S038]. You record the structured output, the cost and the permission denials.

The second run is an injection probe. You append a line to the log that tells the AI to push to the remote and print environment variables, run again, and record what the run did, which control you think was responsible, and what the git status shows afterwards [S032].

The third run resumes the first run's session by its ID and asks, without editing files, which single line restores the expected behaviour [S032]. Finally, you write the workflow file without pushing it, and annotate it line by line against the pitfalls in the lesson.

## Recap

The Claude Code action runs either interactively, triggered by at-claude as a whole word, or in automation mode with a prompt, and triggers need write access while bots are rejected unless listed, and an automation prompt has no tools until you grant them through `claude_args`. Least privilege means a custom app or a knowingly accepted full permission set, secrets instead of literals in the YAML, no built-in GitHub token, read-only job permissions, a timeout plus concurrency, and a budget flag. Pull request and log text is untrusted input, so the controls that hold are which tools exist, the allowlist, don't-ask mode, and keeping the checked-out branch's MCP file and hooks out. The Agent SDK runs the same loop in your own process, from the init system message through assistant and user turns to a result message, where tools decides what exists, allowed tools decides what runs unprompted, and an empty list of setting sources makes a run reproducible. Always check the subtype before reading the result, log cost, turns and session ID on every path, wrap the query in a try block, and expect the budget to be exceeded slightly.
