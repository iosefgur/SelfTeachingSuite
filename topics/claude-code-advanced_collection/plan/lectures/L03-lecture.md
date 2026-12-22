---
id: L03
title: "The CLAUDE.md hierarchy, imports and rules"
minutes: 18
sources: [S002, S004, S017, S018, S022, S023]
---
## Context, not configuration

Welcome to lecture three. In lecture one we placed CLAUDE.md at the top of the control stack, in the instruction layer, the one that is advisory. Today we look at that layer closely. Where do instruction files live, in which order do they load, how do imports and rules work, and how do you prove what actually loaded? These questions sound like trivia, but they decide whether Claude sees the instruction you wrote, sees two instructions that contradict each other, or sees nothing at all.

We have five parts today. The places instruction files live. Imports. The rules folder and path scoping. AGENTS.md, the file other coding agents use. And finally, how to write and audit the whole thing.

Before we begin, one fact that frames everything. CLAUDE.md content arrives as a user message placed after the system prompt; it is not part of the system prompt [S023][S004]. It is context, not configuration. If you need text to sit at the level of the system prompt, there is a launch flag for that, `--append-system-prompt` [S023][S004].

## Where instruction files live

Instruction files load from broad to specific, and there are five scopes [S023][S004].

The broadest is managed policy, a file an organisation deploys for everyone on the machine. On Windows it lives in the Program Files folder, in a subfolder called ClaudeCode, as a file named CLAUDE.md. On macOS it lives under Library, Application Support, and on Linux and WSL under `/etc/claude-code`. An organisation can also deliver it through a key called `claudeMd` in managed settings [S023][S004].

Next is the user file, in the `.claude` folder in your home directory. It applies to you, in every project. Then the project file, either `CLAUDE.md` at the root of the repository or `CLAUDE.md` inside the project's `.claude` folder; this one is shared with the team through git. Then the local file, `CLAUDE.local.md`, which is only for you in this checkout and should stay out of git. And finally subdirectory files: a CLAUDE.md somewhere deeper in the tree, which loads on demand [S023][S004].

Now, how do they combine? The key phrase is concatenation, not override [S023][S004]. At launch, Claude Code loads the CLAUDE.md and CLAUDE.local.md files in the working directory and in every directory above it. They are ordered from the filesystem root down to the working directory, so the closest instructions come last. Within one directory, the local file is appended after the project file.

Files below the working directory load lazily. A CLAUDE.md in a subdirectory loads when Claude reads, writes or edits a file there, and even a shell `cat` of a file there counts [S023].

Let me walk you through a concrete case in this repository [S023][S004]. Suppose you add a hypothetical CLAUDE.md inside a `docs/api` folder, and you launch Claude from the `docs` folder. At launch, root first, you get the managed file if your organisation deployed one, then your user file if it exists, then the repository's root CLAUDE.md, because it sits above the working directory. The `docs` folder itself has no CLAUDE.md, so nothing is added there. The `docs/api` file is not loaded yet. It loads only when Claude touches a file in that folder. If you run `/context all` at turn zero, you see the first three, whichever exist, and the `docs/api` file appears only later.

One consequence of concatenation is easy to miss. When a parent file and a child file disagree, both are in context, and Claude may follow either one [S023]. The closer file is read later, but it does not replace the other. So do not write contradictions and hope that the closer file wins. Remove the contradiction.

A small practical gift: block-level HTML comments are stripped before the file is injected, so notes you leave for maintainers cost no context. Comments inside code blocks, however, are kept [S023].

## Imports

Anywhere in a CLAUDE.md, an at sign followed by a path pulls another file in [S023][S004]. There are five things to know about imports.

First, a relative path resolves relative to the importing file, not to your working directory [S023]. So if your conventions file in the docs folder imports a file called `style.md`, that means the `style.md` in the docs folder, wherever you launched Claude from. Absolute paths and paths starting with a tilde for your home folder are also allowed.

Second, imports can nest, up to four hops deep [S023]. You do not need to memorise the number; just keep chains short.

Third, an at-path inside backticks or inside a code block is literal text [S023]. So if you write a sentence that mentions the README with the at sign inside a code span, nothing is imported. A quoted path is not imported either. And a path containing spaces needs a backslash before each space.

Fourth, and this is the most common misunderstanding: imports do not reduce context [S004]. The imported file loads at launch together with the file that imports it. Imports organise text; they do not save tokens.

Fifth, an import that resolves outside the working directory, for example a personal notes file in your home folder, is called external. The first time, a dialog lists the files and asks for your approval. If you decline, the import stays disabled permanently for that project [S023][S004]. Think of this as a supply-chain control. A repository you clone cannot silently pull in files from elsewhere on your disk.

And a Windows tip. If you want one instruction file shared between Claude and other tools, put an import of `AGENTS.md` in CLAUDE.md, rather than creating a symbolic link. Symbolic links need administrator rights or Developer Mode on Windows, and git may check them out as plain text files [S023].

Let us read an example root CLAUDE.md with three lines [S023][S004]. Line one imports a glossary file in the docs folder. Line two says that release steps are described in the changelog, with the at-path of the changelog inside a code span. Line three imports a notes file from your home folder. What happens? The glossary resolves relative to the root CLAUDE.md and loads at launch, with its full size added to the context. If the glossary itself imports a file called `terms.md`, that is the `terms.md` in the docs folder, not one in your working directory. The changelog mention is inside a code span, so it stays text and nothing is imported. And the notes file lies outside the working directory, so the first session shows an approval dialog; decline it, and that import stays off.

## Rules and path scoping

The `.claude/rules` folder holds one topic per markdown file, and it is searched recursively [S023][S004]. A rule file comes in two flavours.

A rule without a `paths` field loads at launch, with the same priority as the CLAUDE.md in the `.claude` folder. A rule with `paths` frontmatter, which is a YAML list or a comma-separated string of glob patterns, loads only when Claude reads, writes or edits a matching file, or views one with a single-file shell read such as `cat` or `head` [S023][S004].

Now two traps that look small and cause real confusion. The first trap: `paths` is the only field a rule reads. Any other key, such as `description`, `priority`, or a misspelt singular `path`, is ignored silently [S023][S004]. The second trap: if the frontmatter does not parse as YAML, the rule loads as if it had no scope at all, at launch [S023][S004]. Running `claude --debug` shows the parse problem [S023].

Picture a rule that a teammate meant only for the test files. A correct version has a `paths` list with a glob for Python files under the Study App's tests folder, and a body that says how to run tests and never to delete a fixture file. It loads only when Claude touches a matching test file. Now the mistyped twin: same body, but the frontmatter says `applyTo` instead of `paths` and adds a `tags` line. Neither key is read. With no `paths` field, the rule is unscoped, and it loads at launch in every session, which is exactly the opposite of what its author wanted [S023][S004]. How would you catch it? Run `/context all` at turn zero; the rule shows up in the memory files list, where it should not be.

User rules, in the rules folder of your home `.claude` directory, load before project rules. Neither overrides the other, and on a conflict Claude may follow either [S023][S004][S017].

Two related controls are worth knowing. A setting called `claudeMdExcludes` takes glob patterns on absolute paths and skips other teams' CLAUDE.md files or rules in a large monorepo; it cannot exclude the managed CLAUDE.md [S023][S004]. And directories you add with `--add-dir` do not contribute their CLAUDE.md files, unless an environment variable, `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD`, is set to one [S023].

## AGENTS.md

Other coding agents use a file called AGENTS.md. Claude Code reads it by default, since version 2.1.277, but with an important condition: only when no CLAUDE.md, no `.claude/CLAUDE.md` and no CLAUDE.local.md exists in the working directory or above [S023][S004][S017]. Your user file and the managed file do not count for this test.

Here is the consequence that surprises people. Imagine a repository that has only an AGENTS.md. You add a `.claude/CLAUDE.md` with one line, a command for building the docs. What does your next session load from the root? Only the new file. AGENTS.md is no longer read, silently [S023][S004]. Adding one small file switched off the team's instructions.

Three smaller facts. Files named `AGENTS.local.md` or `AGENTS.override.md`, and anything inside a `.agents` folder, are never read [S023][S004]. And an AGENTS.md read this way does not fire the `InstructionsLoaded` hooks [S004].

You can change the policy in `/config`, under Project instructions [S023][S004]. The default reads CLAUDE.md or AGENTS.md; other choices read both, only CLAUDE.md, or only managed files. But the robust pattern needs no setting at all: put an import of AGENTS.md on the first line of CLAUDE.md. Then the file is always read, and it never loads twice [S004].

## Writing and auditing

What belongs in CLAUDE.md? Only what Claude cannot work out for itself [S022]. Exact test, lint and single-test commands. Misleading areas of the code. Decisions that are not written down in the repository. And anything you have had to correct twice.

The docs offer a two-question test [S022]. Could Claude find this by reading the code? And would it actually look? If both answers are yes, leave it out. Keep each file short; the docs suggest under about two hundred lines, with headers and bullets, concrete wording and no contradictions [S023][S022].

Where does everything else go [S004][S018]? Knowledge about one area or one file type becomes a path-scoped rule. A multi-step procedure becomes a skill, which is lesson seven. A long, stable document, such as a style guide or a schema, becomes a reference file that CLAUDE.md points to. That turns CLAUDE.md into an index: a layout, a few rules, and pointers that say where to look [S018].

A practical workflow is: generate, then cut. The `/init` command drafts a CLAUDE.md, or suggests improvements to an existing one [S023][S004]. Then edit it hard. Delete generic descriptions and anything transient, and keep the commands, conventions and pitfalls [S004].

Finally, auditing, which means proving what loaded [S004][S023][S022]. The evidence is `/context all`, in its memory files list. That list shows what loaded at launch, and a subdirectory file appears there only after Claude works in that directory, with a line saying it was loaded. By contrast, `/memory` is the editor, not the evidence. It lists the places instruction files can live, including files that do not exist yet [S004]. The command `/doctor prompt-audit`, available since 2.1.283, reports instruction files that are stale, that reference missing files or commands, or that contradict each other, and it proposes edits without applying them [S004][S022]. And an `InstructionsLoaded` hook can log which files loaded, when and why; it is the best tool when a path rule misbehaves [S023][S004].

One reminder from last lecture: an edit to a CLAUDE.md that is already loaded takes effect only after `/clear`, `/compact` or a restart [S002][S017].

## Putting it together: one audit

Let us finish with a case that combines almost everything from today, the kind of puzzle you will meet in the quiz. A teammate commits a rule file called `snapshots.md` into the rules folder and tells you it "only applies to snapshot files". Its frontmatter has two keys: `globs`, with a pattern for a snapshots folder, and `alwaysApply`, set to false. At the same time, the root CLAUDE.md contains a sentence saying that release notes are described in a file in the docs folder, and the at-path is written inside double quotes.

Three questions. When does the rule load? Is the release-notes file imported? And how would you prove both?

First, the rule. `paths` is the only field a rule reads, so `globs` and `alwaysApply` are both ignored, silently. With no `paths`, the rule is unscoped, and it loads at launch, in every session [S023][S004]. The opposite of what your teammate believes. The fix is to use the key the loader actually reads, `paths`, with a YAML list or a comma-separated string of globs.

Second, the import. A quoted path is not imported [S023][S004]. The fix is to write the at-path as plain text. But be aware of what that fix costs: the file then resolves relative to the root CLAUDE.md, loads at launch, and adds its full size to the context. If the notes are long, a pointer that tells Claude where to look may be the better choice.

Third, the proof. Start a fresh session and run `/context all` at turn zero, and read the memory files list. Before the fix, look for the rule and for the notes file in that list. After the fix, check again, and then have Claude touch a file in the snapshots folder and look again. Do not offer `/memory` as your proof; it is the editor, and it happily lists files that do not exist [S004][S023].

Notice the pattern in this audit. In each case the author's belief was reasonable, and in each case the evidence would have shown the problem in a few seconds. That is the habit this course keeps returning to: do not trust what a file is supposed to do; look at what actually loaded.

## Recap

Instruction files load from managed, to user, to project, to local, concatenated from the root down to your working directory, and subdirectory files load only when Claude works there [S023][S004]. They are concatenated, never overridden, so contradictions stay in context and must be removed [S023]. Imports resolve relative to the importing file, are literal inside code spans, do not save context, and need a one-time approval when they reach outside the project [S023][S004]. A rule reads only the `paths` field, and a rule without valid `paths` loads at launch; AGENTS.md is read only when no CLAUDE.md file exists [S023][S004]. Keep CLAUDE.md a short index, and prove what loaded with `/context all`, not with `/memory` [S022][S004].
