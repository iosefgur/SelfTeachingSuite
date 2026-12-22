---
id: L05
title: "Permission rules, modes, settings precedence and secrets"
minutes: 21
sources: [S001, S002, S003, S005, S012, S015, S017, S018, S022, S024, S025, S031, S035]
---
## From preference to control

Welcome to lecture five. In lecture four we separated two kinds of control. Advisory context, such as CLAUDE.md, memory and skills, shapes what Claude tries to do. Deterministic controls decide what Claude Code lets through. Today is about the second kind: permission rules, the settings files they live in, the permission modes, and the controls for secrets. On native Windows, which is what we use in this course, these controls have to stand in for a sandbox you do not have. The handbook puts the whole idea in one line: "an instruction is a preference, a permission rule is a control, and a hook is executable enforcement" [S003]. Hooks are next lecture; today is rules.

Five parts. How a rule is evaluated. How rules are written. Which settings file wins. The six permission modes. And finally the sandbox and secrets, including what to do when a secret leaks.

## How rules are evaluated

The first principle: rules decide, not the model. Every tool call Claude proposes is checked by Claude Code against three lists under `permissions`: deny, ask and allow. The model does not enforce them [S024].

The second principle is the order, and it is fixed. Deny first, then ask, then allow. The first match in that order decides, and specificity does not change the order [S024][S003]. People expect the most specific rule to win, the way it does in many firewalls or style sheets. Here it does not. A broad deny on all `aws` commands blocks `aws s3 ls`, even if `aws s3 ls` is explicitly allowed. An ask rule still prompts when a narrower allow also matches [S024]. And a deny rule cannot carry exceptions [S003].

A bare tool name in the deny list removes the tool entirely. If you deny `Bash` without any brackets, Claude no longer has the Bash tool in its context at all. A scoped rule, like a deny on `rm` commands, leaves the tool available and blocks only the matching calls [S003][S024].

Now compound commands. Claude Code splits a command at the double ampersand, the double bar, the semicolon, the pipe, the background ampersand and newlines. For the whole command to run without a prompt, every subcommand must be allowed. But a deny or ask rule fires if it matches any one subcommand, even one hidden inside a command substitution, a subshell or a loop [S024]. So "run the build and then push" is denied if pushing is denied, no matter how harmless the build is. And when you approve a compound command with "don't ask again", Claude Code saves one rule per subcommand [S024].

Wrappers are the next subtlety. Before matching, Claude Code strips wrappers such as `timeout`, `time`, `nice`, `nohup`, `stdbuf`, `command`, and a bare `xargs`. So "timeout sixty npm publish" is matched as "npm publish". But it does not strip `npx`, `docker exec`, `direnv exec` or `devbox run`. That means an allow rule for "devbox run" followed by anything allows whatever follows it [S024].

Leading environment assignments, like `FOO=bar` before a command, are treated asymmetrically, and this is worth remembering. Deny and ask rules look past any leading assignment. Allow rules look past only known-safe ones, such as setting `NODE_ENV` to test [S003]. So a deny on `rm` still catches "FOO equals bar, rm minus r f tmp". The asymmetry always errs on the side of caution.

Here is the most important limitation. Rules are not a boundary around a program. A rule matches the text of a tool call, not the program that ends up running [S024]. A deny on `curl` does not stop someone calling curl by its full path, like `/usr/bin/curl`, or wrapping it in `sh -c`. A deny on "git push" does not stop "git minus capital C dot push", which does exactly the same thing [S024]. Real enforcement around a program takes the sandbox or a PreToolUse hook, and next lecture shows that hooks have string-matching limits of their own [S024].

Where do rules sit in the full decision for one tool call? The handbook gives six steps [S003]. First a PreToolUse hook runs; if it exits with code two or returns deny, the call is blocked before any rule is read. Second, deny rules, managed ones first. Third, ask rules. Fourth, allow rules. Fifth, the permission mode decides whatever no rule decided. And sixth, the sandbox, if it is enabled, enforces filesystem and network limits at the level of the operating system. One more fact: a hook that says allow never overrides a deny or an ask rule [S024][S003].

Let me run one rule set past eight commands, as the lesson does [S024][S003][S005]. The set denies "git push", denies "curl", and denies reading `.env`; it asks before "npm publish"; and it allows "npm run" and "ls". The mode is Manual. "npm run test" is allowed: only the allow rule matches. "npm run build, and then git push origin main" is denied, because the deny matches one subcommand. "lsof" prompts, because the allow for "ls" needs a space after `ls`. Curl called by its full path prompts, because the deny matches the text "curl", not the program. "git minus C dot push" prompts as well, for the same reason. "FOO equals one, git push" is denied, because deny rules look past the assignment. "cat dot env" is denied, because a Read rule also covers shell reads it recognises. And "timeout sixty npm publish" asks, because the wrapper is stripped. Three of the eight fell through to the mode. In the mode called dontAsk, those three would have been denied instead of prompted [S024].

The lesson includes a small Python evaluator you can run. It is a teaching model, not Claude Code's real parser; it ignores quoting, substitutions and wrappers. It splits each command at the separators, checks every part against deny and then ask, and returns the first hit. Only if every part matches an allow rule does it return allow; otherwise it says the mode decides. Running it shows, for example, that "npm run lint and git push" is denied by the push rule, that "lsof" is left to the mode, and that "git diff piped into grep" also falls to the mode, because no rule allows grep. The suggested experiment is to deny "npm run lint" exactly, and watch it be denied even though the broader allow still matches [S024][S003].

## Rule syntax

For Bash rules, the star matches any text, spaces included. Put it after the subcommand: a rule for "git log" followed by a star, not "git" followed by a star [S024]. The space before a trailing star matters. "ls space star" matches `ls` and "ls minus l a", but not `lsof`. "ls star", with no space, also matches `lsof` [S024]. A trailing space-star also matches the bare command, and "Bash star" is the same as plain Bash [S024].

PowerShell rules have the same shape. Aliases are canonicalised, so `gci`, `ls` and `dir` all become `Get-ChildItem`; matching is case-insensitive; and compound commands are split on pipe and semicolon, plus the double ampersand and double bar in PowerShell seven and later [S024]. On this machine, deny both forms, the Bash rule and the PowerShell rule, for something like git push. A Bash deny alone does not reliably switch PowerShell off [S018].

Read and Edit rules use gitignore syntax, with four anchors [S024]. Two slashes at the start mean an absolute path on the filesystem. A tilde means your home directory. A single slash means relative to the settings source: the project root for project or local settings, or the `.claude` folder for user settings. And no prefix, or dot slash, means relative to the current directory. The pitfall: a path that starts with a single slash, like "slash Users slash alice slash secrets", is not absolute. A Read rule also covers some shell reads, such as "cat dot env" [S024]. And a file called `.claudeignore` has no effect at all; use Read deny rules [S024].

For web fetches, a rule names a domain. A domain with a star-dot in front matches subdomains at any depth, but not the bare apex domain itself [S024][S003]. MCP rules use the prefix `mcp`, two underscores, the server name, and then either a star for all its tools or the name of one tool; servers from plugins carry an extra plugin prefix [S024]. And an Agent rule such as `Agent(Explore)` in the deny list blocks the built-in Explore subagent [S024].

## Settings files and precedence

There are four settings files plus managed policy [S024][S015]. The user file lives in the `.claude` folder of your home directory. The shared project file is `.claude/settings.json`, committed to the repository. The project local file, `settings.local.json` in the same folder, is personal and not committed. And managed settings come from a system file, MDM policy, or the server.

Precedence, highest first [S024][S015]: managed; then a settings file or JSON passed on the command line with `--settings`; then project local; then shared project; then user. Environment variables are not a level of their own; each pair of variable and setting is decided individually [S024].

List settings merge across files. The allow and deny lists are both unions [S024]. Scalar settings take the value from the highest-precedence file, with one exception: for a few security keys, a stricter value from a lower scope is honoured; an example is the setting that denies instead of prompting, when it comes from your user settings or from `--settings` [S024].

Now the point that confuses almost everyone. There are two separate precedences. Settings precedence decides which file's value wins. It does not decide permission outcomes. Rule evaluation is still deny, then ask, then allow, over the merged lists. The docs say: "if a tool is denied at any level, no other level can allow it" [S024][S015]. A user deny blocks a project allow, and a managed deny beats even an allowed-tools flag on the command line [S024].

Try this puzzle. User settings allow "make" with anything. The shared project file denies "make clean". The project local file allows "make clean cache". What happens to "make clean cache"? It is denied. The project deny matches, and even though project local outranks the shared project file as a settings file, an allow can never beat a deny. "make test", on the other hand, is allowed by the user rule [S024][S015].

Where does "don't ask again" write? It writes a rule into `settings.local.json` [S022][S024]. From a worktree, that rule normally lands in the main checkout's file, but on Windows it stays with the worktree [S024][S012][S031].

Workspace trust adds one more condition. A project's allow rules and its additional directories take effect only after you accept the trust dialog for that folder. The project's deny and ask rules apply immediately [S024][S022]. Non-interactive `claude -p` runs and the Agent SDK never show the dialog; they skip an untrusted project's allow rules with a warning, but the project's hooks and MCP servers still run, which we take up next lecture [S024].

## The six modes

There are six permission modes [S024][S003]. Manual, whose config value is `default`, with `manual` as an alias, runs reads in working directories and actions that need no approval; it suits sensitive or unfamiliar work. Accept-edits adds file edits and simple filesystem commands in working directories; it suits iterating on bounded local edits. Plan allows reads, and source edits wait for plan approval. Auto runs everything, with a background classifier reviewing actions; it suits long bounded tasks with verification. Don't-ask runs reads and pre-approved tools, and anything that would prompt is denied; it suits locked-down, repeatable runs. And bypass-permissions runs everything, protected paths included; it belongs in isolated containers or virtual machines only.

On the two spellings of Manual: the docs use `default`, and the help text of version 2.1.318 lists `manual`; both are accepted. The handbook adds a careful remark: a help string is evidence that a value is supported, never evidence that an unlisted value is refused [S024][S003][S017].

The Shift plus Tab cycle always has three modes: Manual, accept-edits, plan. Bypass joins the cycle only if the session was started with bypass enabled, and auto joins when it is available. Don't-ask is never in the cycle; you set it at launch [S003].

Which mode does a session start in? Three levels [S024][S003]. First, the permission-mode flag on the command line. Second, a default mode from a settings file; but auto or bypass written in a project's settings files is ignored. A project auto falls to the built-in default, and a project bypass starts the session in Manual [S003]. A repository cannot opt you into a risky mode. So if a teammate commits bypass to the shared settings and you launch with no flag, you start in Manual; and to lock bypass out completely, managed settings can disable it [S024]. Third, the built-in default. Since 2.1.283, an interactive terminal or VS Code session starts in auto where auto is available. Non-interactive runs and SDK runs start in Manual, since 2.1.302, so a call that needs approval is denied rather than asked [S003][S017]. Where auto is unavailable, sessions start in Manual [S024].

What holds in every mode? Deny rules block in every mode, bypass included [S024][S022]. Some actions are never auto-approved in any mode: explicit ask rules, the tool that asks you a question and MCP tools marked as needing user interaction, and critical removals such as deleting your home directory recursively [S024]. Protected paths, such as `.git`, `.vscode`, `.idea`, `.husky` and most of `.claude`, prompt in Manual and accept-edits, go to the classifier in auto, are denied in don't-ask, and are allowed only in bypass; an allow rule for editing everything under `.claude` does not pre-approve them [S024]. On Windows, `Remove-Item` on system paths, such as drive roots, their top-level folders, or your home, or with bare wildcards, is denied in every mode without asking, and recursive removal of the working directory or a parent needs approval [S024].

Finally, bypass also propagates to workflow agents and agent-team teammates, and they cannot decline it [S001][S024]. One more reason it belongs only inside isolation.

## Sandbox and secrets

The sandbox is an OS-enforced boundary around shell commands, meaning Bash, PowerShell and Monitor, and their child processes. It uses Seatbelt on macOS and bubblewrap on Linux and WSL 2 [S025]. On native Windows, Claude Code runs commands unsandboxed; you need WSL 2 or a container to get it [S025][S002].

Even where it exists, some things run outside it [S025][S003]: the built-in Read, Edit, Write and WebFetch tools, which follow permission rules instead; command hooks, local MCP servers and plugin monitors; commands you type yourself with an exclamation mark; commands listed as excluded; and any command Claude retries unsandboxed. Strict mode, which sets "allow unsandboxed commands" to false, removes that retry path [S025].

Sandbox credential controls come in two modes [S003][S017]. Deny leaves the file unreadable or the variable unset. Mask shows a placeholder, and a proxy substitutes the real value for allowed hosts. The handbook stresses that masking is a grant of use, not a redaction.

And `.env` is not a boundary [S005][S001]. If Claude may read it, its contents enter tool output and then the transcript. A secret in Claude Code's own environment is inherited by its shell commands, its hooks and its local MCP servers.

What does each control reach [S005]? A Read deny reaches the file tools, at-file mentions, and shell commands it recognises, such as `cat`, `head`, `sed` and `tee`; it does not reach a script or program that opens the file itself. The sandbox credential controls reach sandboxed shell commands only, and they are unavailable on native Windows. The environment scrub, set with `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` equal to one, reaches the environment of every subprocess, including hooks and stdio MCP servers; but it leaves GitHub tokens, proxy settings and Git config variables in place. And a web-fetch domain rule reaches the fetch tool, not shell commands outside the sandbox.

So on native Windows you build the defence from other parts [S005][S025]: least-privilege, short-lived credentials, which are the main limit on damage after exposure; Read deny rules for both shells' file reads; the environment scrub; output discipline; and Git hygiene. Remember too that local transcripts are stored in plaintext in your home folder for the retention period [S035][S015]. A secret that was printed once is a secret on disk.

If a credential reaches a transcript, a commit, a log or an untrusted service, the incident order has six steps [S005]. Stop the task. Revoke or rotate first. Preserve the evidence under access control. Trace where the value went. Remove it from files, logs and artifacts, following the host's procedure for a commit. And fix the control and add a regression test. Rotation comes before cleanup because the copy you can see is not the only copy; rotation makes every copy worthless.

## Recap

Rules are evaluated deny, then ask, then allow, and the first match wins regardless of how specific a rule is or which file it came from; deny and ask fire on any part of a compound command, allow needs every part [S024][S003]. Rules match command text, not programs, so write both the Bash and the PowerShell form, and do not mistake a rule for a wall [S024][S018]. Settings precedence picks scalar values, lists merge, and a deny at any level cannot be allowed elsewhere; a project can never start you in auto or bypass [S024][S003]. Deny rules hold in every mode, and bypass belongs only inside isolation [S024]. Native Windows has no sandbox, so protect secrets with Read denies, short-lived credentials and the environment scrub, and if a secret leaks, rotate first [S025][S005].
