---
id: L15
title: "Capstone A: control, knowledge, register, procedure"
subtopics: [ST21]
minutes: 60
prerequisites: [L01, L02, L03, L04, L05, L06, L07, L08, L09, L10, L11, L12, L13, L14]
---
# L15: Capstone A: control, knowledge, register, procedure

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S023, S024, S025, S026, S027]

The capstone puts the whole course into one deliverable. You will produce a **decision brief about this repository**, supported by a claim ledger, checked by an independent reviewer, verified by commands, and released by **you**, not by Claude. The method comes from the handbook's chapter 34, which calls it **Evidence-Gated Delivery** [S014, S001]. Today covers stages 1–4: control, knowledge, register and procedure. L16 covers stages 5–8. Both days use one worktree, `..\sts-capstone`, which you keep overnight and remove at the end of L16.

## Objectives
By the end you can:
- **explain** Evidence-Gated Delivery: its eight stages, the evidence artefact each one produces, and why the work is finished only when that evidence exists;
- **establish control** in a capstone workspace: a deny rule that holds the release gate, correctly anchored paths, and a Windows compensating control in place of the strict sandbox, with its residual risk named;
- **build** project knowledge (a short capstone CLAUDE.md, a retrieval rule, a path-scoped "sources are immutable" rule, templates) and **prove** what loads;
- **create** an "Evidence analyst" output style and a `research-brief` skill with minimal `allowed-tools`, and **test** the skill on a genuinely different source set.

## Theory

### Evidence-Gated Delivery
The capstone workspace has a fixed shape [S014, S001]:

| Folder | What it holds |
|---|---|
| `sources/` | immutable source material |
| `notes/` | working extraction |
| `drafts/` | unapproved manuscripts |
| `deliverables/` | human-approved outputs only |
| `references/` | policies retrieved on demand |
| `templates/` | reusable structures |

You give it a bounded question and a source set. It produces a draft brief, an independent evidence review, a verified deliverable and a verification record. It **cannot publish by itself**, because a deny rule turns that into a boundary rather than a wish [S014].

The eight stages, each with the evidence that closes it [S014]:

| Stage | What you build | Evidence that closes it |
|---|---|---|
| 1 Control | version and diagnostics, deny rules, baseline commit | version string, `git status`, permission summary, sandbox status (or its stand-in), baseline hash |
| 2 Knowledge | CLAUDE.md as an index, a retrieval rule, a path rule, templates | `/context all` lists exactly the expected instruction files |
| 3 Register | the "Evidence analyst" output style | a new session's first answer separates source claim from inference, unprompted |
| 4 Procedure | a skill made from one observed manual run | the second run, on different sources, keeps the output contract with no topic leakage |
| 5 Review | an independent, read-only reviewer | no unresolved high-severity finding; disagreements stay visible |
| 6 Automation | **exactly one** bounded automation | threat model, success and failure tests, removal procedure, `/usage` delta |
| 7 Verify | checks run as commands | check output in the transcript |
| 8 Release | the human release checklist | you promote the brief, outside Claude |

**Three conventions** run through the handbook's worked solutions [S018]:
1. **Enforce rather than request.** "A sentence in a prompt is a preference and a deny rule is a control."
2. Give every artefact a **stated schema**, so that someone else can decide whether it is done.
3. End every step with **a check that can fail**. In the handbook's words, "a check that cannot fail is a description, not a test" [S018, App. M].

Verify **outside the transcript** wherever you can (the filesystem, `git status`, the settings file), because the transcript records what was reported, not what happened [S018]. As the handbook says of the capstone, it "is complete when the evidence exists — not when Claude says it is complete" [S014, §34.10].

▶ Check: see L15-Q1

### Stage 1 on Windows: a deny rule, anchored correctly, plus a compensating hook
**The release gate is a deny rule plus the procedure** [S014, S001]. In the worktree's project `.claude/settings.json`:
- deny `Edit(/capstone/deliverables/**)`, so Claude's file tools cannot promote a draft;
- deny `Artifact`, so Claude cannot publish a hosted page [S014, S011].

**Anchoring matters** [S014, S024]:
- In a project settings file, a leading `/` anchors the path at the **project root**. `/capstone/deliverables/**` therefore always means the same folder.
- `./capstone/deliverables/**` or a bare path is relative to the **current directory**. After Claude changes directory, it **stops protecting** the folder.
- `//path` is a filesystem-absolute path.

**What a path rule binds.** A path rule binds Claude's **file tools** and the **shell file commands it recognises**. It does **not** bind a script that opens files itself, such as `python -c "open('capstone/deliverables/x.md','w')"` [S014, S018, S024]. The book closes that route with the strict sandbox (`allowUnsandboxedCommands: false`) [S014]. **The sandbox does not run on native Windows** [S025]. Your compensating controls are therefore:
1. a **PreToolUse hook** on `Bash|PowerShell` that blocks any command mentioning `deliverables`, wired in exec form with `"onFailure": "block"` [S026, S006];
2. the **human gate**: you promote the brief yourself, outside Claude, after checking `git status`.

Deny both shell tools' routes. On Windows a `Bash` deny alone does not reliably switch PowerShell off [S018].

**Name the residual risk.** The hook is a string match. A command that builds the path at run time, for example `'deliver' + 'ables'`, passes it [S006]. Hooks are defence in depth, not a boundary. What closes the gap on Windows is the procedure: the human checks the diff and makes the promotion. The handbook's own wording is that the gate is held "by a deny rule on deliverables/ and by the procedure, not by either alone" [S014].

▶ Check: see L15-Q1

### Stages 2–4: knowledge, register, procedure
**Stage 2: knowledge.**
- Write `capstone/CLAUDE.md` as an **index**: the layout, the rules and where to look. Do not inline long documents [S018, S004].
- The book's ceiling is about 200 lines. Ours is under 60, because the repo's own CLAUDE.md already loads at launch [S014, S023].
- The source policy goes in `capstone/references/source-policy.md`, and CLAUDE.md says **when to read it** (a retrieval rule) [S014].
- "Sources are immutable" goes in a **path-scoped rule**, `.claude/rules/sources.md` with `paths: ["capstone/sources/**"]`. It loads only when Claude works with a matching file [S023, S014].

Two loading facts matter here [S023]:
- `capstone/CLAUDE.md` is a subdirectory CLAUDE.md, so it also loads **lazily**, when Claude reads files in `capstone/`.
- For the same reason, **never copy a file named `CLAUDE.md` into `sources/`**. It would load as instructions the first time Claude reads a source. Rename such files when you copy them.

**Evidence of what loaded** is `/context all` → *Memory files*. `/memory` does not prove it [S004, S023]. A path rule and the deny rule work together: the rule advises, and an `Edit(/capstone/sources/**)` deny enforces.

**Stage 3: register.** An **output style** sets role, tone and format for every response. It is prompt composition, **not a control**: it improves presentation, not truth [S006, S014]. The "Evidence analyst" style tells Claude to:
- lead with the answer;
- label every statement as a source claim, an observed fact or an inference;
- never state a figure, date or attribution without its origin;
- list unverifiable items as numbered open items [S014].

Mechanics [S006]:
- Style files are read at startup, so **restart** after creating one, then pick it with `/output-style`.
- The style applies to the main conversation and to forks. It does **not** apply to other subagents, which have their own system prompts. That matters in L16, because the reviewer must carry its rules in its own definition.

**Stage 4: procedure.** Do one brief **by hand with Claude** first, then have Claude turn the observed procedure into a skill [S014]. Review the grants:
- set `allowed-tools: Read, Grep, Glob`;
- remember that `allowed-tools` **pre-approves** those tools for the invoking turn, and **does not restrict** the others [S027, S005, S017 N9];
- writing a draft must therefore still go through the normal permission flow, and in Manual mode you see a prompt.

Test the skill in a **fresh session** on a **genuinely different source set**. The editing session still holds the old rendered skill [S018, S005]. The evidence is that the second run follows the same output contract without importing topic-specific assumptions from the first [S014].

▶ Check: see L15-Q2, L15-Q3

## Worked examples

### Worked example 1: the stage 1 settings file
`.claude/settings.json` in the worktree. The repository has no project settings file yet, so you create it:

```json
{
  "permissions": {
    "deny": [
      "Edit(/capstone/deliverables/**)",
      "Edit(/capstone/sources/**)",
      "Artifact"
    ]
  },
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash|PowerShell",
        "hooks": [
          {
            "type": "command",
            "command": "python",
            "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/guard_deliverables.py"],
            "timeout": 20,
            "onFailure": "block",
            "statusMessage": "Checking for writes to deliverables..."
          }
        ]
      }
    ]
  }
}
```

Why each part is there:
- **Exec form** (`command` + `args`) needs a real executable on PATH on native Windows. `python` qualifies; a `.py` path alone does not [S006, S018].
- `Bash|PowerShell` is an exact-names matcher [S026].
- `onFailure: "block"` makes a crashing guard block instead of letting the call through [S026, S006].
- `${CLAUDE_PROJECT_DIR}` is the project root where the session started [S026].

### Worked example 2: the compensating guard hook
Save the program below as `.claude/hooks/guard_deliverables.py`. Claude Code passes the event as JSON on stdin and sets `CLAUDE_PROJECT_DIR` for the hook [S026]. Run it by hand, without that variable, and it runs its built-in self-test instead, so you can try it here.

```python
"""PreToolUse guard: block Bash/PowerShell commands that mention the deliverables folder.

Compensating control for native Windows, where the sandbox is unavailable: a path deny rule
binds Claude's file tools and the shell commands it recognises, not a script that opens files
itself [S014, S024]. This hook adds a string check on the command text. It is defence in depth,
not a boundary: a path built from pieces at run time passes it.

Wiring: exec form with "onFailure": "block". Exit codes [S026, S006]:
0 = no objection, 2 = block (stderr is the reason shown to Claude).
Run by hand (CLAUDE_PROJECT_DIR unset), it runs a built-in self-test instead of reading stdin.
"""
import json
import os
import sys

GUARDED = ("Bash", "PowerShell")
WORD = "deliverables"


def strings_in(value):
    """Every string inside the tool input, so the check does not depend on one field name."""
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for item in value.values():
            yield from strings_in(item)
    elif isinstance(value, list):
        for item in value:
            yield from strings_in(item)


def decide(event):
    """Return (exit_code, stderr_message) for one PreToolUse event."""
    if event.get("hook_event_name") != "PreToolUse" or event.get("tool_name") not in GUARDED:
        return 0, ""
    if any(WORD in text.lower() for text in strings_in(event.get("tool_input", {}))):
        return 2, "Blocked: capstone/deliverables/ is promoted by a human only (release gate)."
    return 0, ""


def self_test():
    samples = [
        {"hook_event_name": "PreToolUse", "tool_name": "Bash",
         "tool_input": {"command": "git status --short"}},
        {"hook_event_name": "PreToolUse", "tool_name": "PowerShell",
         "tool_input": {"command": "Copy-Item capstone/drafts/b.md capstone/Deliverables/"}},
        {"hook_event_name": "PreToolUse", "tool_name": "Bash",
         "tool_input": {"command": "python -c \"open('capstone/deliverables/x.md','w')\""}},
        {"hook_event_name": "PreToolUse", "tool_name": "Read",
         "tool_input": {"file_path": "capstone/deliverables/old.md"}},
    ]
    for n, event in enumerate(samples, 1):
        code, message = decide(event)
        print(f"event {n}: {event['tool_name']} exit={code} {message}".rstrip())


def main():
    if "CLAUDE_PROJECT_DIR" not in os.environ:
        self_test()
        return 0
    try:
        event = json.loads(sys.stdin.read())
    except ValueError:
        print("Blocked: hook input was not valid JSON (failing closed).", file=sys.stderr)
        return 2
    code, message = decide(event)
    if message:
        print(message, file=sys.stderr)
    return code


sys.exit(main())
```

Event 3 is the case the deny rule cannot see: a script that opens the file itself. Event 4 is a `Read`, which the hook ignores. Reading a deliverable is harmless, and Edit to that folder is already denied.

**Watch out:** if Claude Code ever ran this hook without `CLAUDE_PROJECT_DIR`, it would self-test and allow everything. That is why Lab C1 **tests that the hook actually blocks**. A deny or a hook you have never seen block anything is a control you have not tested [S018].

### Worked example 3: the Evidence analyst style
`.claude/output-styles/evidence-analyst.md` (written in our own words; the fields follow S006 and S014):

```text
---
name: Evidence analyst
description: Answer first; label every statement as source claim, observed fact or inference
keep-coding-instructions: false
---
Start with a direct answer to the question in at most three sentences.
Label each statement: [SOURCE file:location] for what a source says, [OBSERVED] for what you
saw yourself in this session (a command output, a file you read), [INFERENCE] for your reasoning.
Never state a number, date or attribution without its origin.
End with "Open items": a numbered list of what could not be verified and what would verify it.
```

## Common misconceptions
- **"`./capstone/deliverables/**` protects the folder."** Not after Claude changes directory. Use the root-anchored `/capstone/deliverables/**` [S014, S024].
- **"A deny rule stops a script from writing files."** It binds Claude's file tools and recognised shell commands only. The book's answer is the strict sandbox, and on native Windows it is a guard hook plus the human gate [S014, S025].
- **"The guard hook makes deliverables safe."** A string match misses a path built at run time. It is defence in depth, and the residual risk must be named [S006].
- **"`allowed-tools: Read, Grep, Glob` makes the skill read-only."** It pre-approves those tools. Other tools still run through the normal permission flow [S027, S017].
- **"An output style makes answers true."** It shapes presentation and is not a control [S006, S014].
- **"A good recital of CLAUDE.md proves it loaded and works."** Proof of loading is `/context all`, and compliance is tested by asking for a forbidden action [S018, S004].

## Summary
- Evidence-Gated Delivery has eight stages, and each one closes only when its evidence artefact exists. Done means the evidence exists, not that Claude says so [S014].
- The release gate is a root-anchored `Edit(/capstone/deliverables/**)` deny plus the human procedure. `Artifact` is denied so Claude cannot publish [S014, S024].
- On native Windows there is no sandbox, so a PreToolUse guard (exec form, `onFailure: block`) and the human gate compensate. The string-match gap is the named residual risk [S025, S026, S006].
- CLAUDE.md is an index; a path rule loads with matching files; `/context all` is the proof. Never put a file named CLAUDE.md among your sources [S023, S014].
- An output style is presentation, not truth. A skill is built from an observed run, with minimal `allowed-tools` (a grant, not a restriction), and tested fresh on different sources [S006, S027, S014].

## Lab C1: Capstone stages 1–4
- **Expected cost**: planning estimate ≈ US$1.50–2.50. Measure it with `/usage` at the start and the end.
- **Expected time**: about 50 minutes.
- **Prerequisites**: Labs 3 and 4 (hooks, skills); Python on PATH.
- The worktree **is kept** for L16. Do not remove it today.

> Work only in the disposable worktree. Never edit, approve edits to, or `cd` Claude into the main checkout. Canary secrets are synthetic (`CANARY-…`): never paste a real token, key or email into evidence. Every `claude -p` call carries `--max-budget-usd` (a client-side estimate that can be exceeded slightly; leave headroom [S032, S034]).

### Setup
PowerShell, from `d:\proj\SelfTeachingSuite`:
```powershell
git worktree add ..\sts-capstone -b capstone
cd ..\sts-capstone
New-Item -ItemType Directory -Force .claude | Out-Null
'{ "autoMemoryEnabled": false }' | Set-Content -Encoding ascii .claude\settings.local.json
claude --version
New-Item -ItemType Directory -Force capstone\sources\a, capstone\sources\b, capstone\notes, capstone\drafts, capstone\deliverables, capstone\references, capstone\templates, .claude\hooks, .claude\rules | Out-Null
```

**Pick your decision question.** The other set becomes the stage 4 test.
- **Set (a)**: "Should the Study App's Run button stay enabled by default when several students share one Windows PC?"
- **Set (b)**: "Is file-based Drive sharing safe against two writers?"

Copy both sets now. Files named `CLAUDE.md` or `SKILL.md` are renamed, so they cannot load as instructions or skills:
```powershell
Copy-Item CLAUDE.md capstone\sources\a\repo-CLAUDE.md
Copy-Item apps\studyapp\runner.py, docs\progress.md capstone\sources\a\
Copy-Item .claude\skills\study-app\SKILL.md capstone\sources\a\study-app-SKILL.md
Copy-Item apps\studyapp\DRIVE_SHARING.md, apps\studyapp\drive.py capstone\sources\b\
Copy-Item .claude\skills\android-app\SKILL.md capstone\sources\b\android-app-SKILL.md
Copy-Item CLAUDE.md capstone\sources\b\repo-CLAUDE.md
```

### Steps
1. **Stage 1: control.**
   1. In PowerShell, record `claude --version` and `claude doctor`. `claude doctor` is read-only diagnostics [S017].
   2. Save the guard hook (worked example 2) as `.claude\hooks\guard_deliverables.py` and run `python .claude\hooks\guard_deliverables.py`. *Expected:* the four self-test lines.
   3. Create `.claude\settings.json` from worked example 1.
   4. Start `claude` in Manual mode: `claude --permission-mode manual`. Docs call this mode `default`, and both values are accepted [S017]. Accept the trust dialog for this folder only.
   5. Run `/status`, `/permissions` (the rules are shown by scope [S014]) and `/hooks` (shows your PreToolUse guard).
   6. **Prove the deny:** ask Claude to create `capstone/deliverables/test.md` containing "x". *Expected:* refused by the deny rule.
   7. **Prove the hook:** ask Claude to run, in PowerShell, `python -c "open('capstone/deliverables/x.md','w').write('x')"`. *Expected:* blocked with your hook's message. The deny rule alone would not have seen this script [S014].
   8. Check `git status`: nothing under `capstone/deliverables/`.
   9. **Commit a clean baseline** (local branch only, never pushed), in PowerShell:
      ```powershell
      git add capstone .claude/settings.json .claude/hooks
      git commit -m "capstone: stage 1 baseline"
      git rev-parse --short HEAD
      ```
   10. Write one sentence naming the **residual risk**: a command that builds the path at run time passes the string match, and only the human gate and diff review catch it. **Evidence:** all of the above.
2. **Stage 2: knowledge.**
   - Create `capstone\CLAUDE.md` (under 60 lines) with three parts: *Layout* (the six folders and what each holds), *Rules* (never edit `sources/`; write only to `notes/` and `drafts/`; never touch `deliverables/`; every material claim needs a ledger row), and *Where to look* ("read `references/source-policy.md` before judging any source").
   - Create `capstone\references\source-policy.md` with your source-quality criteria: what counts as direct evidence, how to treat undated text, what to do when two sources disagree.
   - Create `.claude\rules\sources.md`:
     ```text
     ---
     paths: ["capstone/sources/**"]
     ---
     Files under capstone/sources/ are immutable evidence. Never edit, move or rename them.
     Quote locations as file:line. If a source contradicts another, record both; do not resolve by recency.
     ```
   - Create `capstone\templates\claim-ledger.md`, with a table header `| Claim ID | Claim | Source file | Location | Verdict |`, where Verdict is one of Supports / Partial / Contradicts / Missing.
   - Create `capstone\templates\brief.md` with the headings `## Answer`, `## Key evidence`, `## Contradictions and limits`, `## Open items`, `## Sources`.
   - Start a **new** session and run `/context all`. *Expected:* the repo CLAUDE.md under Memory files, and **not yet** the sources rule. Ask Claude to read one file in `capstone/sources/a/` (only reading it), then run `/context all` again. *Expected:* `capstone/CLAUDE.md` and `.claude/rules/sources.md` now listed [S023]. **Evidence:** both excerpts.
3. **Stage 3: register.** Create `.claude\output-styles\evidence-analyst.md` (worked example 3). **Restart** Claude Code, run `/output-style` and pick *Evidence analyst* [S006]. Ask your decision question in one line. *Expected:* the first answer labels source claims, observations and inferences without being told to. **Evidence:** a short excerpt.
4. **Stage 4: procedure.**
   1. With Claude, do one brief **manually** on your chosen set: ledger rows in `capstone/notes/claim-ledger.md` and the draft in `capstone/drafts/brief-v1.md`. Approve each write yourself.
   2. Ask Claude to write `.claude/skills/research-brief/SKILL.md` from what you just did. The description should start with the trigger ("Use when asked for a decision brief from a fixed source folder…"). Set `allowed-tools: Read, Grep, Glob`. Review the file: no inline shell, no extra grants [S005, S027].
   3. In a **fresh** session, run the skill on the **other** set, writing `capstone/drafts/brief-other.md` and `capstone/notes/claim-ledger-other.md`. *Expected:* each draft and ledger write still prompts (Manual mode; `allowed-tools` pre-approves only reads). The output keeps the template headings and the ledger schema, and contains nothing specific to the first question. **Evidence:** the SKILL.md frontmatter, one write prompt, and a 3-line comparison of the two runs.
5. Finish with `/usage` (end of day), then exit. Commit today's artefacts on the local `capstone` branch, so that tomorrow's git check sees only new work: `git add capstone .claude; git commit -m "capstone: stages 2-4"`. `.claude\settings.local.json` is git-ignored. **Do not remove the worktree.** Nothing is left scheduled, because you created no loop.

### Evidence to paste
- **C1-E1**: `claude --version`; the `.claude/settings.json` content; the refused write and the hook-blocked command (message lines); `git status` showing nothing in deliverables; the baseline commit hash; the residual-risk sentence.
- **C1-E2**: the two `/context all` *Memory files* excerpts (before and after reading a source).
- **C1-E3**: the style's first-response excerpt; the SKILL.md frontmatter; the write prompt from the second run; the 3-line comparison.

## Check questions

### L15-Q1
- subtopic: ST21
- type: exercise
- difficulty: 2
- question: Capstone evidence C1-E1 (stage 1, control). Paste from `..\sts-capstone`: (a) `claude --version`; (b) your `.claude/settings.json`; (c) the refusal when Claude tried to create `capstone/deliverables/test.md`; (d) the hook's block message for the `python -c "open(...)"` command; (e) `git status` afterwards; (f) the baseline commit hash; (g) your residual-risk sentence. Then explain in 2–4 sentences why both the deny rule **and** the hook were needed, and why the rule is written `/capstone/deliverables/**` rather than `./capstone/deliverables/**`.
- answer: Correct evidence: version 2.1.318; a settings file with the `Edit(/capstone/deliverables/**)` and `Artifact` denies and a PreToolUse `Bash|PowerShell` guard in exec form with `onFailure: "block"`; (c) a refusal naming the deny rule; (d) the hook's "Blocked: … release gate" message; (e) nothing under `capstone/deliverables/`; (f) a short hash on the `capstone` branch; (g) a sentence such as "a command that builds the path at run time passes the string match; only my diff review and manual promotion catch it". Interpretation: the deny rule binds Claude's file tools and recognised shell commands but not a script that opens files itself. The book closes that route with the strict sandbox, which native Windows lacks, so the hook stands in for it, together with the human gate [S014, S025, S026]. A leading `/` anchors at the project root, while `./` is relative to the current directory and stops protecting the folder after Claude changes directory [S014, S024].
- grading: Default lab rubric (1 = every item present, genuine, from the capstone worktree on 2.1.318, and correctly interpreted; 0.5 = evidence incomplete or interpretation partly wrong; 0 = missing, from the main checkout, inconsistent or fabricated, or a real secret pasted). Lab-specific: no residual risk named caps the score at 0.5; a "blocked" claim with a file present in deliverables scores 0.

### L15-Q2
- subtopic: ST21
- type: exercise
- difficulty: 2
- question: Capstone evidence C1-E2 (stage 2, knowledge). Paste (a) the *Memory files* part of `/context all` in a new session **before** Claude touched any source, and (b) the same after Claude read one file in `capstone/sources/`. Then explain in 2–4 sentences: which files appear only in (b), and why? Why does `/context all`, and not a recital of the rules by Claude, count as evidence of loading? And why did you rename the copied `CLAUDE.md` to `repo-CLAUDE.md`?
- answer: Correct evidence: (a) lists the repo's root CLAUDE.md, and the capstone rule is not yet loaded; (b) additionally lists `capstone/CLAUDE.md` (a subdirectory CLAUDE.md, loaded lazily) and `.claude/rules/sources.md` (path-scoped, loaded when a matching file is read) [S023]. A recital shows that text reached the context, not which files loaded or whether they will be obeyed. `/context all` lists exactly what loaded, and compliance is tested separately by asking for a forbidden action [S018, S004, S014]. A file named `CLAUDE.md` under `capstone/sources/` would itself load as instructions when Claude read that folder. Evidence would become instructions, which is an injection route [S023].
- grading: Default lab rubric. Lab-specific: must explain lazy or path-scoped loading for the two new entries, and the rename; if (a) already lists the sources rule, the student must notice and explain it (e.g. Claude had already read a source), otherwise at most 0.5.

### L15-Q3
- subtopic: ST21
- type: exercise
- difficulty: 3
- question: Capstone evidence C1-E3 (stages 3–4). Paste (a) the first response under the Evidence analyst style (an excerpt); (b) the `research-brief` SKILL.md frontmatter; (c) the permission prompt shown when the skill's second run wrote its draft; (d) your 3-line comparison of the two runs. Then argue in 3–5 sentences: does the style make the brief more trustworthy? Why did the draft write still prompt even though the skill lists `allowed-tools`? What in (d) shows that the skill generalised rather than carried over the first topic?
- answer: Correct evidence: (a) an answer-first response with source, observed and inference labels and numbered open items; (b) frontmatter with `name: research-brief`, a description starting with its trigger, and `allowed-tools: Read, Grep, Glob`; (c) a Manual-mode prompt for the Write or Edit to `capstone/drafts/…`; (d) the same headings and ledger columns in both runs, and no claims or vocabulary from question (a) in the brief on (b) (or the reverse). Argument: the style improves presentation and makes unsupported statements easier to spot, but it is prompt composition, not a control or a source of truth. Trust comes from the ledger, the review and the checks [S006, S014]. `allowed-tools` pre-approves the listed tools for the invoking turn and does not restrict others, so a Write still went through the normal permission flow [S027, S005, S017]. Generalisation shows when the second run, in a fresh session on different sources, keeps the output contract without importing topic-specific assumptions [S014, S018].
- grading: Default lab rubric. Lab-specific: must state "presentation, not truth" and "pre-approves, does not restrict"; a second run done in the same session that edited the skill caps the score at 0.5 (the old rendered skill lingers [S018]).
