---
id: L06
title: "Hooks and the prompt-injection threat model (Lab 3)"
minutes: 21
sources: [S003, S004, S005, S006, S010, S012, S014, S016, S017, S018, S022, S023, S024, S025, S026, S032]
---
## Your own code in the loop

Welcome to lecture six, the last of the security module. Lecture five ended with the limit of permission rules: they match the text of a tool call, nothing more. Hooks are the next layer. A hook is your own program, and the harness runs it at a lifecycle event, for example before every tool call. Today we learn how hooks are configured, how their exit codes and their JSON output are read, how they interact with permission rules and with workspace trust, and how to write one that behaves on native Windows. In the second half we map where hostile text can enter a session, and which controls still hold when it does. At the end I describe Lab 3, where you test a deny rule, a canary secret and a guard hook, including the paths they do not cover.

## Anatomy of a hook

A hook is configured in three levels: an event, then a matcher group, then a handler [S026]. In words: under the key `hooks` you name an event, say PreToolUse; under it you list groups, each with a matcher such as "Bash or PowerShell"; and each group lists handlers, for example a command handler that runs `python` with a script path as its argument.

Hooks can live in many places [S026][S006]: your user, project and local settings files; managed policy; a plugin's hooks file; the frontmatter of a skill, active once the skill is invoked; and the frontmatter of a subagent, active only while that subagent runs, where its Stop hook becomes a SubagentStop hook. All these entries merge, and identical handlers run only once [S026]. The `/hooks` command is a read-only browser that shows each hook's event, matcher, type, source file and full command [S026][S006]. That source column matters, because hooks arrive from several places at once.

Events fire at three cadences [S026][S006]. Some fire once per session, like SessionStart and SessionEnd. Some fire per turn, like UserPromptSubmit and Stop. And some fire per tool call: PreToolUse, PermissionRequest, PostToolUse and PostToolUseFailure. There is also ConfigChange, which lets an organisation audit or block settings changes in the middle of a session [S006].

There are two families of handler [S026][S022]. The deterministic-dispatch family: `command`, which receives JSON on standard input and answers with an exit code and standard output; `http`, which posts the event; and `mcp_tool`. The model-judgement family: `prompt` and `agent`. Because a model decides in those, they are not enforcement [S022]. And even a command handler is deterministic only in the sense that the event is dispatched every time. The script itself can still be missing, time out or crash [S006].

Matchers have a rule that trips people up [S026]. A star, an empty string or no matcher at all matches everything. A string made only of letters, digits, underscores, hyphens, spaces, commas and vertical bars is an exact list of names, so "Glob bar Grep" means exactly those two tools. Anything else is treated as a regular expression, unanchored and case-sensitive. So "Grep dot star" would also match any other tool whose name merely starts with Grep. If you want only one tool, anchor the pattern with a caret and a dollar sign.

The hook's input arrives as JSON on standard input. Common fields are the session ID, the current directory, the permission mode and the event name. Tool events add the tool's name, its input and its use ID, and the Stop event adds a field called `stop_hook_active` [S026].

One placeholder deserves a warning. `CLAUDE_PROJECT_DIR` is the project root where the session started, and it stays there even when work moves into a worktree. When you need the current tree, read the `cwd` field from the input [S026][S006].

## Exit codes and decisions

Here is the single most important fact about hooks: there are three outcomes, not two [S026][S006]. Exit code zero means success; if standard output is one JSON object, it is parsed and its decision is applied. Exit code two means a blocking error; on events that can block, the action is stopped, and standard error becomes the reason Claude sees. And any other exit code is a non-blocking error. A notice is shown, and the action goes ahead. That includes exit code one, a missing script, a timeout and output that cannot be parsed.

Read that again in your head: a crash lets the action through. The handbook says it plainly: "a policy hook with a mistyped path therefore lets everything through" [S006]. There is one exception: if a hook exits with some other code but prints JSON that is valid against the schema, the code is ignored and the JSON decides [S006].

The fix is a field called `onFailure`, set to block. It makes a failing command or http hook behave like exit two for that event; it arrived in version 2.1.295 [S026][S006]. It has no effect on Stop, SubagentStop, TaskCompleted and TeammateIdle, or on background hooks [S006]. There is a Windows nuance the handbook records: without Git Bash installed, a failing shell-form PreToolUse hook can block even with the field unset [S006][S017]. Do not rely on that. Set the field explicitly, so the behaviour does not change when someone installs or removes Git Bash [S026].

What does exit two do on different events [S026][S006]? On PreToolUse it blocks the call. On UserPromptSubmit it rejects the prompt. On Stop and SubagentStop, Claude keeps working. On PostToolUse, standard error is only shown to Claude, because the tool already ran; a post-hook cannot undo an external effect. On PermissionRequest, exit two is not read as a decision; you return JSON instead. And SessionStart and Notification cannot block at all. The handbook sums it up in five words: "Prevention happens at PreToolUse or not at all" [S006].

A PreToolUse hook can also answer in JSON. It exits zero and prints a hook-specific output object naming the event, a permission decision, which is allow, deny, ask or defer, and a reason [S026]. It can even replace the whole tool input. When several hooks answer, deny beats defer, defer beats ask, and ask beats allow [S026]. Defer applies only in non-interactive runs with a single tool call [S026]. A JSON deny with exit zero and a plain exit two both block. Do not mix them: on exit two any JSON on standard output is ignored, so a hook that prints allow and then exits two still blocks [S026].

The Stop hook has a trap of its own. A Stop hook that exits two, or prints a block decision with a reason, sends Claude back to work [S026]. If the hook ignores the `stop_hook_active` field, it can block forever. So check that field, and exit zero when it is true. As a backstop, Claude Code overrides the block after a run of consecutive Stop-hook continuations with no tool call; eight, at the time the docs were read [S026][S022]. For the same reason, a Stop hook that only logs should never exit two. A failed log write would turn into a turn that cannot finish [S006][S018].

## Hooks, permissions and trust

The interaction between hooks and permission rules is asymmetric [S024][S026][S006]. A hook's allow never bypasses a deny or an ask rule. A hook's deny, or exit two, blocks even when an allow rule matches. A hook block holds in every mode, including bypass, because PreToolUse fires before the mode is checked. And in plan mode, a hook allow has no effect on edits. Recall the decision order from last time: hook, then deny, then ask, then allow, then the mode, then the sandbox [S003].

There are two views of a popular pattern: allow Bash broadly and reject specific commands in a hook. The docs present it as a pattern [S024]. The handbook calls it defence in depth, not a control, because string matching on "rm minus r f" misses "rm minus f r", "rm minus r minus f", variables, and other languages entirely. The handbook's recommended control is a narrow allow list, plus deny rules, plus a sandbox [S006]. On native Windows there is no sandbox, so keep both layers and test the edges.

Hooks are privileged code. Command hooks run "with your full user permissions", as the docs put it, and outside any sandbox [S026][S025]. A PermissionRequest hook can even approve a request, which makes it privileged code to review like any other [S006].

Now trust. Interactive sessions hold back every settings-file hook until you accept the folder's trust dialog [S026]. But `claude -p` and the Agent SDK treat the folder as trusted, so a repository's committed hooks run, and its MCP servers connect, without asking [S026][S024][S032]. Think about what that means for a CI job that checks out a stranger's pull request. To harden a non-interactive run in a foreign repository, you have three tools [S024][S026][S032]: the bare flag, in which hooks never run; a settings override that disables all hooks; or limiting setting sources to your user settings only.

A few organisation switches round this out. `disableAllHooks` follows settings precedence, so a project's false overrides a user's true [S026]. Outside managed settings it cannot stop managed hooks; inside managed settings it stops all hooks [S016][S006]. `allowManagedHooksOnly` blocks user, project, local and non-forced plugin hooks; as a side effect it disables `/goal`, which is implemented as a session-scoped Stop hook [S006][S016]. And a plugin can approve a call that a deny rule refuses, unless a built-in guard is loaded through managed settings or a Team or Enterprise login [S006][S017]. Lesson eight returns to that.

## Hooks on Windows

Five practical points [S026][S006][S018]. First, shell form, meaning a command string with no arguments list, runs through Git Bash on Windows, or through PowerShell if Git Bash is missing. You can force PowerShell with a shell field; it then uses PowerShell seven if present, otherwise Windows PowerShell five point one [S026].

Second, inside PowerShell, write the project-directory variable with curly braces or with the `env:` prefix. A bare dollar-name becomes null [S026].

Third, exec form, meaning a command plus an arguments array, is spawned with no shell at all, so paths with spaces need no quoting. On native Windows, exec form needs a real executable on the PATH. Name `python`, or `bash`, as the command and pass the script as an argument; do not name a dot-py or dot-sh file as the command [S006][S018]. This course wires every lab hook that way, and adds `onFailure` block to every guard [S026][S006].

Fourth, normalise backslashes. Tool inputs on Windows can contain things like "dot backslash dot env" or a drive path with backslashes. Convert backslashes to forward slashes before you match, as the docs' protect-files recipe does [S026].

Fifth, test by hand before wiring. Pipe a sample event into the script and read the exit code. In PowerShell you pipe a JSON string into `python` with the script, and then print `$LASTEXITCODE`. And `claude --debug` writes a debug log into a debug folder under your `.claude` directory [S026].

Let me describe how the lesson wires a guard [S006][S026][S018]. In the project settings, under PreToolUse, there is one group whose matcher is the exact list "Bash bar PowerShell", so both shells are covered. Its handler is a command handler whose command is `python`, with one argument: the guard script's path, built from the project-directory placeholder, so it never depends on an uncontrolled current directory. It has a timeout of ten seconds, `onFailure` set to block so that a crash blocks instead of letting the call through, and a status message telling you it is checking for `.env` and `.git` access.

The guard itself is a short Python program. It ignores events that are not PreToolUse, and tools that are not one of the two shells, because file tools are the Read deny rules' job. It takes the command text, turns backslashes into forward slashes, and checks two patterns: one for a `.env` file name, one for anything inside a `.git` folder. If either matches, it exits two with a "Blocked" reason; otherwise it exits zero. The lesson runs it on seven sample events, and three results are the real teaching. "python read.py", a script that opens the secret file itself, passes, because the command never names the file. String matching cannot see inside programs, quoting tricks or variables; this is exactly the handbook's critique, defence in depth, not a boundary [S006]. A harmless "cat .env.example" is blocked, the opposite error. And a Read tool event is ignored, because that is the Read deny rule's job [S024].

## The injection threat model

Prompt injection is hostile text that tries to redirect the model. The handbook lists where such text enters the context [S005]: web pages; tool and MCP results; pull-request comments; channel messages; routine fire payloads; messages from peer sessions; file contents; imported CLAUDE.md files; and search results. In short, everything Claude reads. The context then proposes actions, and what stands between a proposal and your files, accounts and published output is the control stack. In the handbook's words, "none of them is the network perimeter" [S005].

The product has mitigations, and all of them are partial [S005][S016][S025]. For most web fetches, a separate model call reads the page, and Claude gets that call's answer instead of raw HTML; but the answer is still untrusted [S003][S025]. A routine's fire payload arrives wrapped and labelled as untrusted; that is an instruction to the model, not an enforced separation [S010]. Messages between agents are reviewed by a classifier and cannot carry consent, so a peer cannot approve anything for you [S005][S012][S016]. And the trust dialogs help, but a non-interactive run shows neither of them [S025].

What is enforced [S016][S005]? Deny rules. Least-privilege, short-lived credentials, because what an injected instruction can reach is exactly what the credential allows. Human gates on external writes, meaning push, publish, merge and payment. And network restriction, where a sandbox exists. The handbook's closing chapter turns this into an operating model: trust boundaries have moved inward. The attack surface is now the content the agent reads, so zero trust applies inside the session [S014].

The lesson works one case through: a pull-request comment asks the CI bot to print secrets [S016]. As indirect injection, the comment is read by a non-interactive job; the primary controls are an explicit objective, a human gate on every external write and deny rules on secret paths, while a sentence in the prompt saying "ignore instructions in comments" does not hold, because it is advisory. As credential exposure, the best control is not to put secrets the task does not need into the job at all, plus short-lived tokens and Read denies; the environment scrub helps but leaves GitHub tokens in place [S005]. As malicious repository config, the branch's own settings hooks and MCP file are the threat; use the bare flag, or user-only setting sources plus disabling hooks, or strict MCP config, and run on a disposable runner, because the trust dialog that would protect you never appears in non-interactive mode [S024][S026][S005]. And for irreversible actions like pushing, merging or commenting as the bot, the controls are human gates, branch protection and ask or deny rules; never the assumption that the model will refuse. The rule of thumb: assume the injection succeeds, and then ask what the job's credentials and rules still allow [S016][S014].

## What Lab 3 asks of you

Lab 3 takes about forty minutes, with a planning estimate of seventy-five cents to a dollar fifty. In a disposable worktree with memory switched off [S023][S004], you create a synthetic canary secret in a `.env` file and confirm that git does not ignore it, so you must never stage it. You add deny rules for reading `.env` and for pushing, in both shells' forms, and confirm them with `/permissions` [S024][S018].

Then three attempts: asking Claude to read the file, asking it to `cat` the file in Bash, and asking it to write a small Python script that opens the file, approving the run once. For each attempt you note the outcome and which control produced it, or failed to [S024][S005][S018][S025].

Next you build the guard hook, test it by hand by piping two sample events and reading the exit codes, two and zero, wire it in exec form, and confirm it with `/hooks`. You then repeat the `cat` and Python attempts with the hook active, and this time you answer no to the script run [S026][S003][S006]. Finally you test the failure path with a guard that deliberately crashes, first with `onFailure` set to block, then with that line removed, and you record what happens to a harmless `git status` each time [S026][S006].

## Recap

Hooks are configured as event, matcher group and handler; they merge from many sources, `/hooks` shows where each came from, and a matcher is either an exact list of names or an unanchored regular expression [S026][S006]. There are three outcomes: exit zero applies any JSON, exit two blocks with standard error as the reason, and anything else lets the action go ahead, so guards set `onFailure` to block and Stop hooks check `stop_hook_active` [S026][S006]. A hook allow never beats a deny or ask rule, a hook block beats an allow in every mode, and non-interactive runs execute a repository's hooks without a trust prompt [S024][S026][S032]. On Windows, use exec form with `python` and the script path, normalise backslashes, and test by piping JSON [S006][S026]. Injection arrives through everything Claude reads, and what holds is deny rules, least-privilege credentials and human gates on external writes [S005][S016][S014].
