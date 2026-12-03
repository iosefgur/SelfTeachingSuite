---
id: L03
title: "The CLAUDE.md hierarchy, imports and rules"
subtopics: [ST03]
minutes: 60
prerequisites: [L02]
---
# The CLAUDE.md hierarchy, imports and rules

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S022, S023]

## Objectives
By the end you can:
1. **List** the CLAUDE.md locations (managed, including the Windows path; user; project; local; subdirectory) and the order in which they load.
2. **Predict** which instruction files load at launch and which load on demand.
3. **Write** `@` imports correctly: relative to the importing file, limited depth, literal inside code spans, external imports approved once.
4. **Write** path-scoped rules, knowing that `paths` is the only field and that frontmatter that fails to parse makes a rule unconditional.
5. **Decide** what belongs in CLAUDE.md, rules, skills or reference files, and **audit** the result with `/context all` and `/doctor prompt-audit`.

## Theory

### Where instruction files live
Instruction files load from broad to specific [S023, S004]:

| Scope | Location | Shared with |
|---|---|---|
| Managed policy | Windows `C:\Program Files\ClaudeCode\CLAUDE.md` (macOS `/Library/Application Support/ClaudeCode/CLAUDE.md`, Linux/WSL `/etc/claude-code/CLAUDE.md`), or the `claudeMd` key in managed settings | everyone on the machine or in the org |
| User | `~/.claude/CLAUDE.md` (on your PC: `C:\Users\<you>\.claude\CLAUDE.md`) | you, in every project |
| Project | `./CLAUDE.md` or `./.claude/CLAUDE.md` | the team, via git |
| Local | `./CLAUDE.local.md` (keep it out of git) | only you, in this checkout |
| Subdirectory | `some/dir/CLAUDE.md` | loaded **on demand** |

How they combine [S023, S004]:
- **Concatenation, not override.** CLAUDE.md and CLAUDE.local.md in the working directory *and every directory above it* load at launch. They are ordered from the filesystem root down to the working directory, so the closest instructions come last. Within one directory, CLAUDE.local.md is appended after CLAUDE.md.
- **Subdirectory files load lazily.** A CLAUDE.md below the working directory loads when Claude reads, writes or edits a file there. A Bash `cat` of a file there also counts [S023].
- **Delivery.** CLAUDE.md content arrives as a **user message after the system prompt**, not inside the system prompt. For text that must sit at system-prompt level, use `--append-system-prompt` [S023, S004].
- Block-level HTML comments (`<!-- … -->`) are stripped before injection, so maintainer notes cost no context. Comments inside code blocks are kept [S023].

One consequence of concatenation: when a parent and a child file disagree, both are in context and Claude may follow either. Don't write contradictions and hope the closer file "wins" [S023].

▶ Check: see L03-Q1

### Imports
Anywhere in a CLAUDE.md, `@path/to/file` pulls another file in [S023, S004]:
- A relative path resolves **relative to the importing file**, not to your working directory. Absolute and `~` paths are allowed.
- Imports can nest up to four hops deep [S023]. (You don't need to memorise the number; just keep chains short.)
- `@` inside backticks or a code block is **literal**: `` `@README.md` `` is not imported. A quoted path is not imported either. A path with spaces needs a backslash (`@Design\ Docs/api.md`) [S023].
- **Imports do not reduce context.** The imported file loads at launch together with its importer. Imports organise text; they don't save tokens [S004].
- An import that resolves **outside the working directory** (for example `@~/.claude/my-notes.md`) is *external*. The first time, a dialog lists the files and asks for approval. If you decline, the import stays disabled permanently. This is a supply-chain control: a cloned repo cannot silently pull in files from elsewhere on your disk [S023, S004].
- **Windows tip:** to share one file between tools, put `@AGENTS.md` in CLAUDE.md rather than symlinking. Symlinks need Admin or Developer Mode on Windows, and git may check them out as plain text files [S023].

▶ Check: see L03-Q3

### .claude/rules and path scoping
`.claude/rules/` holds one topic per `.md` file, discovered recursively [S023, S004]:
- A rule **without** `paths` loads at launch, with the same priority as `.claude/CLAUDE.md`.
- A rule **with** `paths:` frontmatter (a YAML list or a comma-separated string of globs) loads only when Claude reads, writes or edits a matching file, or views one with a single-file shell read such as `cat` or `head` [S023, S004].
- **`paths` is the only field a rule reads.** Any other key (`description`, `priority`, a misspelt `path`) is ignored silently [S023, S004].
- If the frontmatter **doesn't parse** as YAML, the rule loads as if it were unscoped, at launch [S023, S004]. `claude --debug` shows the parse problem [S023].
- User rules in `~/.claude/rules/` load before project rules. Neither overrides the other; on a conflict Claude may follow either [S023, S004, S017 N7].

Two related controls:
- **`claudeMdExcludes`** (globs on absolute paths, set in settings) skips other teams' CLAUDE.md files or rules in a monorepo. It cannot exclude the managed CLAUDE.md [S023, S004].
- Directories added with `--add-dir` do **not** contribute their CLAUDE.md files unless `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1` is set [S023].

▶ Check: see L03-Q3

### AGENTS.md
Other coding agents use `AGENTS.md`. Claude Code reads it by default (from 2.1.277), but **only when no `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` exists in the working directory or above**. User and managed CLAUDE.md files don't count for this test [S023, S004, S017 N7]. Consequences:
- Adding a private `CLAUDE.local.md` to a repo that relied on AGENTS.md **silently stops AGENTS.md from being read** [S023, S004].
- `AGENTS.local.md`, `AGENTS.override.md` and anything under `.agents/` are never read [S023, S004].
- An AGENTS.md read this way does not fire `InstructionsLoaded` hooks [S004].

`/config` → *Project instructions* changes the policy: `claude-md-or-agents-md` (the default), `claude-md-and-agents-md` (both), `claude-md` (only CLAUDE.md) or `managed-only` [S023, S004]. The robust pattern needs no setting at all: put `@AGENTS.md` on the first line of CLAUDE.md, and the file never loads twice [S004].

▶ Check: see L03-Q2

### Writing and auditing
**What belongs in CLAUDE.md** is only what Claude can't work out for itself [S022]:
- exact test, lint and single-test commands;
- misleading areas of the code;
- decisions that are not recorded in the repo;
- anything you have had to correct twice.

The docs' test is two questions: could Claude find this by reading the code, and would it actually look? If both answers are yes, leave it out [S022]. Keep each file short (the docs suggest under about 200 lines) with headers and bullets, concrete wording and no contradictions [S023, S022].

Where other knowledge goes [S004, S018]:
- **one area or file type** → a path-scoped rule;
- **a multi-step procedure** → a skill (L07);
- **a long, stable document** (style guide, schema) → a reference file that CLAUDE.md *points to*.

That makes CLAUDE.md an **index**: a layout, a few rules, and "where to look" pointers [S018].

Generate, then cut. `/init` drafts a CLAUDE.md, or suggests improvements to an existing one [S023, S004]. Then edit it hard: delete generic descriptions and anything transient, and keep the commands, conventions and pitfalls [S004].

Audit what actually loaded [S004, S023, S022]:
- **`/context all`** → *Memory files* is the evidence of what loaded at launch. A subdirectory file appears there only after Claude works in that directory, together with a *Loaded* line.
- **`/memory`** is the **editor, not the evidence**: it lists instruction-file locations, including ones that don't exist yet [S004].
- **`/doctor prompt-audit`** (from 2.1.283) reports instruction files that are stale, reference missing files or commands, or contradict each other, and proposes edits without applying them [S004, S022].
- An **`InstructionsLoaded` hook** logs which files loaded, when and why. It is the best tool for a path rule that misbehaves [S023, S004].

Finally, a reminder from L02: an edit to an already-loaded CLAUDE.md takes effect only after `/clear`, `/compact` or a restart [S002, S017 App. G].

▶ Check: see L03-Q1

## Worked examples

### 1. What loads when you start in `apps/studyapp/`
This repository has a root `CLAUDE.md`. Suppose you add a hypothetical `apps/studyapp/tests/CLAUDE.md` and launch `claude` from `d:\proj\SelfTeachingSuite\apps\studyapp` [S023]:

```text
At launch (concatenated, root first):
  1. C:\Program Files\ClaudeCode\CLAUDE.md      (only if your org deployed one)
  2. C:\Users\<you>\.claude\CLAUDE.md            (if it exists)
  3. d:\proj\SelfTeachingSuite\CLAUDE.md         (above the cwd: loads)
     (d:\proj\SelfTeachingSuite\apps\studyapp has no CLAUDE.md: nothing added)
On demand:
  4. apps\studyapp\tests\CLAUDE.md               (when Claude reads/edits a file in tests\)
```

`/context all` at turn zero lists items 1–3 that exist. Item 4 appears only after Claude touches, for example, `tests\conftest.py` [S023, S004].

### 2. A path rule and its mistyped twin
A correct rule, `.claude/rules/tests.md`:

```text
---
paths: ["apps/studyapp/tests/**/*.py"]
---
Run tests with `python -m pytest -q apps/studyapp/tests`; never delete a fixture file.
```

It loads only when Claude reads or edits a matching test file (or `cat`s one) [S023, S004].

The mistyped twin:

```text
---
path: "apps/studyapp/tests/**/*.py"
priority: high
---
Run tests with `python -m pytest -q apps/studyapp/tests`; never delete a fixture file.
```

`path` and `priority` are not fields a rule reads; both are ignored silently. With no `paths`, the rule is unscoped and loads **at launch, in every session**, which is the opposite of what the author wanted [S023, S004]. `/context all` exposes it: the rule appears in Memory files at turn zero.

### 3. An import chain
`CLAUDE.md` at the root:

```text
@AGENTS.md
See `@README.md` for the user guide.
@docs/conventions.md
@~/.claude/sts-personal.md
```

- `@AGENTS.md` and `@docs/conventions.md` resolve relative to the root CLAUDE.md and load at launch, adding their full size to the context [S023, S004].
- `` `@README.md` `` is inside a code span, so it stays literal text and nothing is imported [S023].
- If `docs/conventions.md` contains `@style.md`, that resolves to `docs/style.md`, relative to the importing file, not to the cwd [S023].
- `@~/.claude/sts-personal.md` lies outside the working directory. The first session shows an approval dialog; decline it and the import stays off for this project [S023, S004].

## Common misconceptions
- **"A child CLAUDE.md overrides its parent."** Both are concatenated, root first; the closer one is read later but does not replace the other [S023].
- **"Imports save context."** Imported files load at launch with the importer [S004].
- **"Subdirectory CLAUDE.md files show in `/context` at launch."** They load lazily, when Claude works in that directory [S023].
- **"`/memory` proves what loaded."** It is an editor that also lists files that don't exist; `/context all` is the evidence [S004].
- **"AGENTS.md is always read."** By default only when no CLAUDE.md, `.claude/CLAUDE.md` or CLAUDE.local.md exists in the cwd or above [S004, S017 N7].
- **"Rules accept `description` or `priority` fields."** `paths` is the only field; others are ignored [S023].
- **"A CLAUDE.md edit applies immediately."** It applies after `/clear`, `/compact` or a restart [S002, S017 App. G].

## Summary
- Managed → user → project → local load at launch, concatenated from the root down to the cwd (local after project); subdirectory files load on demand [S023, S004].
- CLAUDE.md is a user message after the system prompt, i.e. context, not configuration [S023].
- `@` imports resolve relative to the importer, are literal in code spans, don't save context, and external ones need a one-time approval [S023, S004].
- Rules: `paths` is the only field; no `paths` or unparsable frontmatter → loaded at launch; AGENTS.md is read only when no CLAUDE.md file exists [S023, S004].
- Keep CLAUDE.md a short index; prove what loaded with `/context all`, not `/memory`; audit with `/doctor prompt-audit` [S022, S004].

## Check questions

### L03-Q1
- subtopic: ST03
- type: true-false
- difficulty: 1
- question: You start Claude in `d:\proj\SelfTeachingSuite\apps\studyapp`, and a CLAUDE.md exists both at the repository root and in `apps\studyapp`. Where the two files disagree, the one in `apps\studyapp` replaces the root file's instruction, so only the closer instruction is in context.
- answer: False
- grading: 1 = False, with the reason: CLAUDE.md files are concatenated, not overridden, ordered from the root down to the cwd. Both instructions are in context (the closer one is read later), and on a conflict Claude may follow either, so contradictions should be removed [S023, S004]. 0.5 = False without the reason, or with "the root file wins". 0 = True.

### L03-Q2
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: A repository has only an `AGENTS.md` at its root (no CLAUDE.md anywhere in it), and you have not changed the *Project instructions* setting in `/config`. You add a personal `CLAUDE.local.md` at the root containing one line: "Answer in British English." What does your next session in that repository load from the root?
- options: A) Both AGENTS.md and CLAUDE.local.md, with CLAUDE.local.md appended after AGENTS.md B) Only CLAUDE.local.md: AGENTS.md is no longer read C) Only AGENTS.md, because local files are ignored when AGENTS.md exists D) AGENTS.md plus an AGENTS.local.md generated from your local file
- answer: B
- grading: 1 = B. With the default policy, AGENTS.md is read only when no CLAUDE.md, `.claude/CLAUDE.md` or CLAUDE.local.md exists in the working directory or above. Adding a CLAUDE.local.md silently stops AGENTS.md from being read [S023, S004, S017 N7]. The fix is `@AGENTS.md` in a CLAUDE.md file, or the `claude-md-and-agents-md` setting [S023, S004]. A is the intuitive but wrong answer; D is impossible because AGENTS.local.md is never read [S023]. 0 = any other option.

### L03-Q3
- subtopic: ST03
- type: explain
- difficulty: 2
- question: A teammate commits `.claude/rules/fixtures.md` and says it "only applies to test fixtures". Its frontmatter is `path: "apps/studyapp/tests/fixtures/**"` followed by `description: fixture rules`. The root CLAUDE.md also contains the line `` Our conventions live in `@docs/conventions.md`. ``. Predict (a) when the rule loads, (b) whether `docs/conventions.md` is imported, and (c) how you would prove both in a fresh session. Give the fixes.
- answer: (a) At launch, in every session. `paths` is the only frontmatter field a rule reads, so `path` and `description` are ignored silently. With no `paths` the rule is unscoped and loads at launch like `.claude/CLAUDE.md` [S023, S004]. Fix: rename the key to `paths:` (a YAML list or comma-separated globs). (b) No. `@` inside backticks is literal, so nothing is imported [S023, S004]. Fix: write `@docs/conventions.md` outside the code span (it then resolves relative to the root CLAUDE.md, loads at launch and costs context) [S023, S004]. (c) Run `/context all` at turn zero and read the *Memory files* list: the rule appears there (wrongly) and `docs/conventions.md` does not. After the fix, the rule appears only once Claude reads a file under `fixtures/`, with a *Loaded* line. `/memory` is not evidence. An `InstructionsLoaded` hook can log why each file loaded [S004, S023].
- grading: 1 = all three parts correct with the mechanisms (`paths` only field / missing paths → unscoped; code span literal; `/context all` as evidence) and both fixes. 0.5 = two of three parts correct, or "the rule never loads" for (a) with the correct import analysis. 0 = says the rule loads only for fixtures, or proposes `/memory` as the only proof.
