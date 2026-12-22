---
id: L07
title: "Skills and progressive disclosure"
minutes: 22
sources: [S001, S005, S006, S017, S018, S020, S021, S027, S030, S039]
---
## Why skills matter

Welcome to the lecture on skills. In the previous lessons you learned how to give Claude Code standing knowledge through CLAUDE.md files, and how to enforce rules through permissions and hooks. Skills fill a different gap. They hold procedures: the step-by-step way your team does a recurring job, written down once so you never have to paste it again.

Today has five parts. First, what a skill is and when it is worth writing one. Second, how a skill is loaded, which explains why one short field decides almost everything. Third, who may invoke a skill and how arguments reach it. Fourth, the three surprises around tools, inline shell commands and forks. And fifth, how to test your own skills and how to review somebody else's before you trust it.

## What a skill is and when to write one

A skill is a folder. Its entry point is a file named exactly `SKILL.md`. That file starts with a block of YAML frontmatter between two lines of three dashes, and after it comes ordinary Markdown with the instructions. The folder may carry more: a `scripts` folder with code Claude can run, a `references` folder with documents Claude reads only when it needs them, and an `assets` folder with templates and other files used in the output [S020][S027]. Claude Code follows an open standard called Agent Skills and adds some fields of its own on top of it [S027][S039].

You may remember custom slash commands, the Markdown files in `.claude/commands`. They have been folded into skills. A command file named `deploy.md` and a skill folder named `deploy` both create the command `/deploy`. Old command files still work, but new work should be a skill folder, because only skills get supporting files and the newer frontmatter fields [S027][S005]. The documentation puts it plainly: "Custom commands have been merged into skills." [S027]

So when should you write one? Two signals. The first is that you keep pasting the same procedure into the chat. The second is that a section of your CLAUDE.md has quietly grown into a step-by-step recipe. That is expensive, because CLAUDE.md costs context in every session, while the body of a skill costs nothing until it is used [S027][S018].

The handbook gives a recipe for building one from real work rather than from imagination [S005]. You do the task by hand once, together with Claude. You note the inputs, the tools, the decisions, the outputs and the ways it failed. You ask Claude to write a minimal skill from what actually happened. You review every file and every tool grant. You test it on a genuinely different example. You correct it by hand. And finally you fold in the general lesson, not the one-off fix for that single run. The point of the recipe is that a skill should describe a procedure that has actually worked, not a wish.

One more distinction before we go on. An MCP server, which is the next lesson's subject, gives Claude capabilities: new tools and data, things Claude can do. A skill gives Claude procedure and knowledge: how it should do something. The two combine well, because a skill can teach Claude how to use an MCP server's tools properly [S020].

## Progressive disclosure

Now the most important idea of the lesson. A skill is loaded in three levels, which the guides call progressive disclosure [S020][S027][S005].

At the first level sits the description from the frontmatter, together with an optional field called `when_to_use`. This is always in context. Claude Code lists it at the start of every session, so Claude can judge whether the skill is relevant. At the second level sits the body of `SKILL.md`. It enters the conversation only when the skill is invoked, either by you or by Claude. At the third level sit the files the body points to, such as a reference document or a script. They are read or run only when Claude decides it needs them.

Think about what this means. Before a skill loads, Claude has seen nothing of its body. So a brilliant body behind a vague description simply never runs [S020][S039]. The documentation for the skill-creator tool calls the description "the primary mechanism that determines whether Claude invokes a skill." [S039] There is a practical rule that follows: put the key use case and the trigger phrases first in the description, because long descriptions are cut short in the listing [S027][S005]. The exact cut-off differs between sources that describe different checks, so do not learn a number; learn the habit of putting the important words at the front [S020][S027].

What happens after a skill is invoked? The rendered body enters the conversation as one message, and it stays there for the following turns. It is not read from disk again [S005][S018]. That has two consequences. First, if you edit `SKILL.md` in the middle of a session, the copy already in the conversation does not change, so you must test an edited skill in a fresh session. Second, because the body stays, a long body is a recurring token cost. Keep it concise and move the detail into reference files, which load only on demand [S027][S020].

There is also a rule for compaction. When the conversation is compacted, the most recently invoked skills are attached again within a budget, and if a body has to be truncated, the start of the file is kept [S027][S021][S020]. So put your critical instructions near the top. If a warning sits at the bottom of a long skill, it is the first thing to be lost.

## Where skills live and who wins

Skills can come from many places [S027][S005]. There are enterprise skills in the managed settings directory. There are personal skills in the `.claude/skills` folder of your home directory. There are project skills in the repository's own `.claude/skills` folder. There are nested skills in a subdirectory's `.claude/skills` folder, which load when Claude works in that part of the tree. There are skills in directories you add with `--add-dir`, skills inside plugins, and skills synced from a claude.ai account.

What if two of them have the same name? The order is enterprise first, then personal, then project [S027][S005]. Notice the surprise in that order. A skill in your home folder silently replaces the skill of the same name that your team committed to the repository. The handbook lists this as one of its corrections to common belief [S017]. If a teammate says the team's review skill behaves oddly on their machine, a personal skill with the same name is a good first suspect.

Plugin skills are different: they are namespaced. You call them as the plugin name, a colon, and the skill name, so they never collide with yours [S027]. And the command name of an ordinary skill is the `name` field in the frontmatter; if there is no such field, it defaults to the folder name [S027]. One last location fact: personal skills are local to your machine. Cloud sessions and Cowork sessions do not read the skills folder in your home directory [S027][S005].

## Who may invoke a skill

Two frontmatter fields decide who may start a skill [S027]. By default, both you and Claude can invoke it, and its description is listed.

The first field is `disable-model-invocation`, set to true. Now only you can start the skill by typing its slash command. Claude cannot invoke it, and, importantly, its description is not even listed in Claude's context. This is the setting for anything with side effects: deploying, committing, sending a message [S005]. Since version 2.1.196 it also stops the skill from being preloaded into subagents, and from running when a scheduled task fires with that skill as its prompt [S005].

The second field is `user-invocable`, set to false. This does the opposite. It hides the skill from your slash menu, but Claude can still invoke it and its description stays listed. Use it for background knowledge that Claude should apply but that you would never type as a command, such as a house writing style [S027][S005]. People often think this field hides the skill from Claude. It does not; it hides it from you.

There is a small detail about typing. If you write `/deploy staging` at the start of a message, the skill runs. If you write the slash command in the middle of a sentence, for instance "go ahead and deploy", with the slash, then you only permit Claude to run it [S027][S005].

## Arguments

Skills can take arguments [S027]. Inside the body, the placeholder `$ARGUMENTS` is replaced by the whole argument string. Single arguments are written as a dollar sign and a number, and the numbering starts at zero. So if you call a skill named migrate-component with the words Dashboard, Flask and FastAPI, then dollar zero is Dashboard, dollar one is Flask and dollar two is FastAPI. There are also named arguments, and there are placeholders for paths and IDs, the most useful being `${CLAUDE_SKILL_DIR}`, the folder of the skill itself. Arguments with spaces use shell-style quoting.

What if the body has no placeholder at all? Then Claude Code appends one line to the rendered body, starting with the word ARGUMENTS and a colon, followed by what you typed. So arguments are never silently lost [S027]. And the skill directory placeholder also works inside the skill's tool grants, which lets a skill pre-approve its own bundled script [S005][S027].

The lesson's second example shows these pieces together. It is a skill called publish-course, with model invocation disabled and an argument hint that asks for a topic slug and a Drive folder. Its body tells Claude to validate the course given as dollar zero, stop on any problem, then publish to the folder given as dollar one, and report the package path. Because model invocation is off, Claude never sees the description and can never decide on its own to publish; only you can start it. There is no `name` field, so the command takes the folder's name, publish-course [S027][S005].

## Three surprises: tools, inline shell and forks

Now three things that regularly catch experienced users.

The first surprise is the `allowed-tools` field. The name suggests a restriction, but in Claude Code it grants rather than restricts. The tools listed there run without a permission prompt during the turn that invokes the skill. The grant clears when you send your next message, and every other tool stays available under your normal permission rules [S027][S005][S017]. If you want to remove tools while a skill is active, the field for that is `disallowed-tools` [S027]. You may read the opposite in the older Agent Skills guide, which describes the field as restricting tool access [S020]. This course follows the Claude Code documentation, and the handbook agrees with it [S005][S017].

Two consequences follow. A deny rule or an ask rule in your settings still beats the grant [S005]. And the grant applies even in a headless run in a folder you have not marked as trusted, because workspace trust does not gate it. So review the skills in a foreign repository before you run Claude headless there [S027][S005].

Look at the lesson's first example to see a grant used well. It is a project skill that runs the Study App's Python tests. Its description begins with the trigger phrases and ends with a negative clause naming the near-misses: not the Android tests, and not general explanations of pytest. Its tool grant matches exactly the pytest command the body tells Claude to run, in both the Bash and the PowerShell form, because this machine has both. The grant covers the invoking turn only; if Claude later proposes an edit, that still asks in Manual mode [S027][S005].

The second surprise is dynamic context injection. A line in the body that starts with an exclamation mark followed by a command in backticks, for example one that runs `git diff`, is executed before Claude sees the skill, and the line is replaced by the command's output [S027]. Here is what you must know about these commands. They never prompt. Each one is checked against your permission rules, and outside auto mode a command that is not already allowed makes the whole invocation abort. But a skill can pre-approve its own command through its tool grant, and then that command runs on your machine before Claude has read anything [S005][S027]. These commands are also invisible to your `PreToolUse` hooks; there is a separate hook event, `PreSkillShellCommand`, for guarding them [S027]. On Windows, they run through Bash or PowerShell according to the skill's `shell` field, and a skill that asks for bash fails on a machine without Git Bash [S027]. A setting called `disableSkillShellExecution` switches them off, and they are never run for skills synced from claude.ai, which are treated as foreign content [S005].

A related point: hooks declared in a skill's frontmatter are registered when the skill runs and then stay active for the rest of the session, unless they are marked to run only once [S005]. The handbook warns that a guard written as a skill hook "is therefore not a guard until /hooks lists it." [S005]

The third surprise is the word fork. Three different mechanisms carry it [S027][S030][S006][S021]. A skill with `context: fork` starts a fresh subagent of the type you name. That subagent does not see your conversation; the skill's text is its whole task. It returns a result, and by default runs in the background. A subagent fork, by contrast, starts a worker that inherits the entire parent conversation, with its system prompt, tools and model, and shares the prompt cache. And the `/branch` command, or resuming with the fork-session flag, creates a new session with a copy of the history under a new session ID; you keep working in it while the original stays intact. So use `context: fork` only for skills that carry an explicit, self-contained task, because the subagent knows nothing you did not write into the skill [S027]. And note that a background fork's edits to files fall outside your checkpoints [S005][S027].

## Testing a skill

Because the description is the trigger, you test the description. You need two kinds of queries [S039][S020]. Should-trigger queries are requests that ought to start the skill, including the paraphrases real users type. Should-not-trigger queries are the other half, and the useful ones are near-misses: they share keywords with the skill but ask for something else. An easy negative, like a question about the weather, proves nothing [S039]. Also compare against a baseline, the same prompt without the skill, to see whether the skill actually helps. And do not worry if a trivial request such as reading one file never triggers anything; it will not, whatever the description says [S039].

The lesson's third example is a small evaluation set for the test-runner skill. It has three should-trigger queries, such as asking whether the importer tests still pass after a change. And it has three near-misses: explaining what a pytest fixture is, running the Android npm tests, and writing a new test for the grade command. Each near-miss shares a word like test or pytest but wants something else. Run each query in a fresh session, clearing in between, because once a skill's body is in the conversation it stays there and biases the next query [S027][S018].

When the results disappoint you, the guide offers three signals [S020]. If the skill under-triggers, add the words users actually say, and the file types, to the description. If it over-triggers, narrow the scope and add a negative clause, or turn model invocation off altogether [S027]. If it triggers but executes badly, make the steps more specific, with exact commands and expected output, and add error handling. For a check that must never be skipped, bundle a script, since code is deterministic and the interpretation of prose is not [S020].

The lesson's last example is a tiny Python linter that applies the invocation rules to four sample skills and prints who can invoke each one. Three behave as the table predicts. The fourth, called summarize, is the trap: its file starts with one blank line before the dashes. Frontmatter is read only if the dashes are on the very first line, so the whole header is ignored, including the line that disabled model invocation. The guard is gone, and Claude may run it on its own [S027][S005]. Misspelled field names are ignored just as silently.

## Reviewing a third-party skill

Finally, trust. A skill can run inline shell commands, grant tools and register hooks that last for the whole session, so installing one is a security decision. The handbook gives an eight-point checklist [S005]. In short: read `SKILL.md` and every file it references. Check the tool grants, the tool removals and the hooks. Check every inline shell line and any grant that pre-approves it. Be wary of an over-broad description, because it loads the skill and its grants into tasks you never reviewed. Look for package installs and network calls, for the paths it writes, and for any access to credentials. And treat any instruction that discourages review or suppresses output as a red flag.

Stars, download counts and an official-sounding name are not a security review. Pin the version you reviewed, and review it again after updates [S001][S005].

There are also controls in settings [S005][S027]. A deny rule on the `Skill` tool blocks all skills, and you can name one skill, or a prefix, inside the rule. A setting called `skillOverrides` changes a skill's visibility without editing its file. The inline-shell switch we met earlier replaces shell lines in user, project, plugin and added-directory skills, though not in bundled or managed ones. And another setting turns off the bundled skills entirely.

## Recap

A skill is a folder with a `SKILL.md` file whose description is always listed, whose body loads only on use and then stays in the conversation, and whose bundled files load on demand, so the description, with its trigger phrases first, decides whether the skill ever runs. Same-name skills resolve enterprise over personal over project, plugin skills are namespaced, and the command name defaults to the folder name. Disabling model invocation means only you can start a skill, while making it not user-invocable means only Claude can, and arguments are substituted or else appended on an ARGUMENTS line. The tool grant pre-approves for one turn and restricts nothing, inline shell lines run before Claude reads the skill and never prompt, and a skill's fork context is a fresh subagent, not a copy of your conversation. Test descriptions with should-trigger and near-miss queries in fresh sessions, and review every file, grant, hook and shell line of a third-party skill before you enable it.
