---
id: L16
title: "Capstone B: independent review, bounded automation, verification, release"
subtopics: [ST21]
minutes: 60
prerequisites: [L15]
---
# L16: Capstone B: independent review, bounded automation, verification, release

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S026, S030, S032, S036]

Yesterday you built control, knowledge, register and procedure in `..\sts-capstone`. Today you finish Evidence-Gated Delivery [S014]:
- **stage 5**: a reviewer that is genuinely independent;
- **stage 6**: exactly **one** bounded automation;
- **stage 7**: checks whose output lands in the transcript;
- **stage 8**: a human release gate, followed by a final `/goal` the evaluator can verify.

You promote the brief yourself, outside Claude, and then remove the worktree.

## Objectives
By the end you can:
- **run** an independent evidence reviewer (not a fork, not a teammate, under a parent mode that does not override it, with a tools allowlist that omits `Agent`) and **prove** its independence from its own output;
- **add** exactly one bounded automation with a threat model, a success test, a failure-path test, a removal procedure and its measured cost;
- **run** the check families as commands whose output appears in the transcript;
- **hold** the human release gate and **write** a final `/goal` that the evaluator can verify from the transcript alone.

## Theory

### Stage 5: an independent reviewer
**A fresh subagent is not automatically independent** [S006, S030]:
- It gets its own context: its own system prompt, the delegation message, the CLAUDE.md hierarchy, a git-status snapshot and preloaded skills.
- It does not get the parent's conversation, output style or auto memory.
- By default it still reads the same project instructions, runs with the same credentials and uses the same model.

**Independence here means independence from the drafting conversation.** It does not mean a different brain [S006].

Three things can quietly destroy that independence [S014, S006, S016, S017]:
1. **A fork instead of your agent.** Fork mode is **on by default** (`CLAUDE_CODE_FORK_SUBAGENT`), and a fork inherits the **entire conversation**. A reviewer that "already knows the argument" was a fork [S017]. The fix:
   - **@-mention** the agent (`@agent-evidence-reviewer`), which ensures that subagent runs;
   - check its **opening statement** to confirm it knows nothing of the drafting conversation [S006, S030].
2. **A teammate instead of a subagent.** With `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` on, a named subagent launches as a teammate. Confirm the variable is unset or `0` [S014, S017].
3. **A parent mode that overrides the reviewer.** If the main session is in `acceptEdits`, `bypassPermissions` or `auto`, the subagent runs in that mode and **ignores its own `permissionMode`**. A parent in `plan` keeps it in plan, and a parent in Manual lets its `permissionMode` apply [S030, S006]. An interactive session **starts in auto** unless something configures another mode, so this check is not a formality [S017, S014].

**The strong read-only control is the `tools` allowlist** (`Read, Grep, Glob`). With no write tool, the reviewer cannot edit in any mode. `permissionMode: plan` is the weaker layer [S006, S014]. **Leave `Agent` out of `tools`**, so the reviewer cannot hand work to a subagent with more power [S006].

How to run the review [S014]:
- Pass **only** the draft, the ledger and the source files.
- Require a severity-ordered report and a PASS/FAIL verdict.
- Fix the draft and run the reviewer again.
- Keep the reviewer's disagreements **visible in the record**. Do not silently reconcile them.

Remember from L15 that the output style does not reach this subagent. Its rules must live in its own definition [S006].

▶ Check: see L16-Q1

### Stage 6: exactly one bounded automation
The capstone allows **one** automation, not a tour of features. In the handbook's words, "Capability must answer a need" [S014, §34.7]. Every mechanism you add must be reviewed, monitored and removable. Its evidence is [S014]:
- a written **threat model**;
- a test result **including the failure path**;
- a **removal procedure**;
- the measured **`/usage`** impact.

The book offers a Stop hook, a `/loop` or a dynamic workflow [S014]. This course offers two options. Option B is our adaptation of the headless patterns from L11–L12.

**Option A: a Stop hook that records completion** [S018, S006, S026]:
- **Read nothing from stdin**, so no conversation content can reach the log by construction.
- Write a fixed three-field row: UTC time, `stop`, project name.
- **Never exit 2.** On Stop, exit 2 sends Claude back to work, so a logging failure would become a turn that never ends.
- Any other non-zero code is a **non-blocking error**: the notice shows and the turn ends. That is the right failure direction for a logger.
- `onFailure` has no effect on Stop hooks anyway [S006].
- A row proves that a turn ended and the hook ran. **It does not prove the task is done** [S018].

**Option B: a headless ledger extraction** [S032]:
- `claude -p` with `--output-format json --json-schema <claims schema>`;
- `--allowedTools "Read,Grep,Glob"`, `--permission-mode dontAsk` (anything that would prompt is denied) and `--max-budget-usd 0.50`.

Its rules:
- The answer lands in **`structured_output`**. If Claude declines, or cannot satisfy the schema, the field is **absent**, so always check for it before using it.
- `--max-budget-usd` is a client-side estimate, not a hard cap.
- Under `-p`, the project's settings hooks still run, and `.mcp.json` servers connect without asking, even in an untrusted folder. Know what your worktree's `.claude/` contains [S032, S024].
- Validate the result with the same validator you use for the ledger.

▶ Check: see L16-Q2

### Stages 7–8 and the final goal
**Stage 7: render and verify.** The book renders the draft and runs **seven check families** [S014]:
1. **structural**: required sections, heading order, complete tables;
2. **source**: every material claim maps to a ledger row and a named source;
3. **link**: each link resolves or is marked inaccessible;
4. **content**: contradictions, dates, scope, attribution;
5. **file**: the document opens and nothing is clipped;
6. **security**: no secret in files, diff, logs or quoted transcript excerpts;
7. **git**: a reviewed diff containing only the intended files.

Run them **as commands whose output lands in the transcript**. The goal evaluator cannot read files or run commands, and the printed output can be archived [S014, S036]. In this course "render" means the Markdown brief, which **you open and read yourself**. No PDF tooling is required. This is our adaptation for the lab **[unsourced]**. The content family is covered by the stage 5 reviewer.

**Stage 8: the human release gate.** Promotion from `drafts/` to `deliverables/` happens only after **you** confirm eight items, paraphrased from the book [S014]:
1. the decision question is answered;
2. every material claim is supported or visibly qualified;
3. the independent review passed and was genuinely independent;
4. the commands and link checks actually ran and you inspected their output;
5. external side effects are listed;
6. no credential or private data appears in any output or excerpt;
7. you opened and read the rendered brief;
8. publishing, sending or sharing is a separate decision, approved separately.

The deny rule keeps Claude out of `deliverables/`, and the procedure keeps you honest. Neither holds the gate alone [S014].

**The final goal.** Every clause of the final goal must be something Claude **surfaces in the conversation**. "A condition the evaluator cannot see is a condition it will accept on assertion" [S014]. So:
- "final-brief.md exists" becomes "`Test-Path` printed `True` in this conversation";
- "checks pass" becomes "each check printed `PASS`".

Add exclusions (no push, no publish, no writes to `deliverables/`), a stop-and-ask clause and a turn bound [S014, S010].

The handbook closes with three propositions [S014]:
1. Verification, not capability, is the constraint.
2. Trust boundaries have moved inward, to the content the agent reads.
3. Governance is decided when you build the setup.

Its last instruction is to "verify the artefact, not the confidence of the final message" [S014].

▶ Check: see L16-Q3

## Worked examples

### Worked example 1: the reviewer definition
`.claude/agents/evidence-reviewer.md`. The fields follow the handbook's reviewer [S006, S014]; the body is ours:

```text
---
name: evidence-reviewer
description: Independent read-only reviewer of a draft brief against its claim ledger and sources. Use only when explicitly invoked.
tools: Read, Grep, Glob
permissionMode: plan
model: inherit
maxTurns: 25
---
You review a draft you did not write. Begin your reply with one line saying which files you
were given and what, if anything, you know about how the draft was produced.
For each material claim in the draft: find its ledger row and the cited passage in the source;
classify it Supports / Partial / Contradicts / Missing; check its date, scope and attribution.
Cite file and passage for every finding. Change nothing.
Report findings ordered by severity (HIGH, MEDIUM, LOW). End with exactly one line:
VERDICT: PASS (no HIGH finding open) or VERDICT: FAIL.
```

Field names are case-sensitive. A misspelled `permissionmode` is ignored silently [S006].

### Worked example 2: option A, the Stop hook
Save the program below as `.claude/hooks/record_stop.py`. Wire it in `.claude/settings.json` under `"hooks"`, next to your PreToolUse guard:

```json
"Stop": [
  { "hooks": [ { "type": "command", "command": "python",
                 "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/record_stop.py"],
                 "timeout": 10 } ] }
]
```

Stop takes no matcher [S026]. Exec form needs a real executable (`python`) on native Windows [S006].

```python
"""Stop hook: append one non-sensitive completion record per finished turn.

Design rules from the handbook's Stop-hook solution [S018, S006]:
- read NOTHING from stdin, so no conversation content can reach the log;
- write a fixed three-field row: UTC timestamp, "stop", project folder name;
- never exit 2: on Stop, exit 2 sends Claude back to work, so a logging failure would
  become a turn that never ends. Any other non-zero code is a non-blocking error [S026].
Run by hand without CLAUDE_PROJECT_DIR, it only prints the row it would write.
"""
import datetime
import os
import sys


def main():
    project = os.environ.get("CLAUDE_PROJECT_DIR")
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    if project is None:
        print(f"dry run: would append: {stamp}\tstop\t<project folder name>")
        return 0
    row = f"{stamp}\tstop\t{os.path.basename(os.path.normpath(project))}\n"
    log = os.path.join(project, "capstone", "notes", "session-log.tsv")
    try:
        with open(log, "a", encoding="utf-8") as handle:
            handle.write(row)
    except OSError as error:
        print(f"record_stop: cannot write {log}: {error.strerror}", file=sys.stderr)
        return 1            # non-blocking error: the turn still ends, the failure is visible
    return 0


sys.exit(main())
```

Note what the script lacks: no network, no `permissionDecision`, nothing read from the conversation. In the handbook's words, a hook that can approve a permission "is privileged code" [S018].

### Worked example 3: option B, headless ledger extraction (Git Bash)
Save the schema as `capstone/notes/ledger-schema.json`:

```json
{"type": "object",
 "properties": {"claims": {"type": "array", "items": {"type": "object",
   "properties": {"id": {"type": "string"}, "claim": {"type": "string"},
                  "source": {"type": "string"}, "location": {"type": "string"},
                  "verdict": {"type": "string", "enum": ["Supports", "Partial", "Contradicts", "Missing"]}},
   "required": ["id", "claim", "source", "location", "verdict"]}}},
 "required": ["claims"]}
```

Run it in **Git Bash**, from the worktree root. Bash is clearer here because PowerShell quoting of `--json-schema` JSON differs [S032].

```bash
claude -p "List every material claim in capstone/drafts/final-brief.md as ledger rows. source = path under capstone/sources/. Use only files under capstone/." \
  --output-format json \
  --json-schema "$(cat capstone/notes/ledger-schema.json)" \
  --allowedTools "Read,Grep,Glob" \
  --permission-mode dontAsk \
  --max-budget-usd 0.50 > capstone/notes/extracted.json
python capstone/check_ledger.py capstone/notes/extracted.json
```

- `total_cost_usd` in the JSON is the run's cost estimate: that is your `/usage`-style delta [S032].
- **Failure path**: copy the schema, change `claims` to `"type": "array", "minItems": 1, "maxItems": 0` (no answer can satisfy it), and run again. *Expected:* the validator prints `FAIL: structured_output absent in the JSON result` and exits 1.

### Worked example 4: the source check (ledger validator)
Save as `capstone/check_ledger.py`. Run in a folder without `capstone/`, it checks an embedded demo ledger, so you can try it here.

```python
"""Stage 7 source check: every ledger claim must cite an existing source and be supported.

Usage (from the worktree root):
  python capstone/check_ledger.py                                 # capstone/notes/claim-ledger.md
  python capstone/check_ledger.py capstone/notes/extracted.json   # a `claude -p` JSON result
Statuses: OK, DUPLICATE_ID (an ID seen before), MISSING_SOURCE (the file is not under
capstone/sources/), UNSUPPORTED (verdict is not Supports or Partial).
Exit 0 on PASS, 1 on FAIL. Without a capstone/ folder it checks an embedded demo and exits 0.
"""
import json
import os
import sys

DEMO_LEDGER = """| Claim ID | Claim | Source file | Location | Verdict |
|---|---|---|---|---|
| C1 | Student code runs in a temp dir with a timeout | a/runner.py | lines 40-60 | Supports |
| C2 | Run can be disabled for a whole session | a/repo-CLAUDE.md | rule 9 | Partial |
| C1 | Runs are sandboxed by the OS | a/runner.py | lines 1-20 | Supports |
| C3 | Students cannot read each other's files | a/progress.md | status table | Missing |
| C4 | A teacher reviews every run | a/teacher-guide.md | intro | Supports |
"""
DEMO_SOURCES = {"a/runner.py", "a/repo-CLAUDE.md", "a/progress.md", "a/study-app-SKILL.md"}
GOOD = ("supports", "partial")


def rows_from_markdown(text):
    rows = []
    for line in text.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if not line.strip().startswith("|") or len(cells) < 5:
            continue
        if cells[0].lower() == "claim id" or set(cells[0]) <= set("-: "):
            continue                                   # header or separator row
        rows.append({"id": cells[0], "claim": cells[1], "source": cells[2],
                     "location": cells[3], "verdict": cells[4]})
    return rows


def rows_from_cli_json(text):
    data = json.loads(text)
    if "structured_output" not in data:                # declined or schema not satisfied [S032]
        return None
    return data["structured_output"].get("claims", [])


def available_sources(root):
    found = set()
    for folder, _, files in os.walk(root):
        for name in files:
            found.add(os.path.relpath(os.path.join(folder, name), root).replace("\\", "/"))
    return found


def check(rows, sources):
    seen, results = set(), []
    for row in rows:
        source = row["source"].replace("\\", "/").removeprefix("capstone/sources/")
        if row["id"] in seen:
            status = "DUPLICATE_ID"
        elif source not in sources:
            status = "MISSING_SOURCE"
        elif row["verdict"].strip().lower() not in GOOD:
            status = "UNSUPPORTED"
        else:
            status = "OK"
        seen.add(row["id"])
        results.append((row["id"], status))
    return results


def main():
    demo = not os.path.isdir("capstone")
    if demo:
        print("DEMO: no capstone/ folder here, checking the embedded sample")
        rows, sources = rows_from_markdown(DEMO_LEDGER), DEMO_SOURCES
    else:
        path = sys.argv[1] if len(sys.argv) > 1 else "capstone/notes/claim-ledger.md"
        if not os.path.isfile(path):
            print(f"FAIL: {path} not found")
            return 1
        with open(path, encoding="utf-8") as handle:
            text = handle.read()
        rows = rows_from_cli_json(text) if path.endswith(".json") else rows_from_markdown(text)
        if rows is None:
            print("FAIL: structured_output absent in the JSON result")
            return 1
        sources = available_sources(os.path.join("capstone", "sources"))
    results = check(rows, sources)
    for claim_id, status in results:
        print(f"{claim_id}: {status}")
    bad = sum(1 for _, status in results if status != "OK")
    if results and not bad:
        print(f"PASS ({len(results)} claims)")
        return 0
    print(f"FAIL ({bad} of {len(results)} claims not OK)")
    return 0 if demo else 1


sys.exit(main())
```

The demo shows each failure status once. In real use an empty ledger is a FAIL, not a PASS. "A check that cannot fail is a description, not a test" [S018].

### Worked example 5: the structural and link check
Save as `capstone/check_brief.py`. The headings are the L15 template's.

```python
"""Stage 7 structural and link checks for capstone/drafts/final-brief.md.

Structural: the template's level-2 headings are all present, in this order.
Link: every Markdown link to a local path resolves (web links are listed for a manual check).
Exit 0 when both pass, 1 otherwise. Without a capstone/ folder it checks an embedded demo and exits 0.
"""
import os
import re
import sys

REQUIRED = ["Answer", "Key evidence", "Contradictions and limits", "Open items", "Sources"]
BRIEF = os.path.join("capstone", "drafts", "final-brief.md")
DEMO = """# Brief: Run button on a shared PC
## Answer
Keep it on, with a note ([runner](../sources/a/runner.py)).
## Open items
1. Not verified on a school PC.
## Key evidence
See [ledger](../notes/claim-ledger.md) and [docs](https://example.org/x).
## Sources
"""


def structure(text):
    found = [m.group(1).strip() for m in re.finditer(r"^## (.+)$", text, re.M)]
    missing = [h for h in REQUIRED if h not in found]
    order = [h for h in found if h in REQUIRED]
    in_order = order == [h for h in REQUIRED if h in order]
    return missing, in_order


def links(text, base, exists):
    broken, web = [], []
    for target in re.findall(r"\]\(([^)\s]+)\)", text):
        if re.match(r"^[a-z]+://", target):
            web.append(target)
        elif not exists(os.path.normpath(os.path.join(base, target.split("#")[0]))):
            broken.append(target)
    return broken, web


def main():
    demo = not os.path.isdir("capstone")
    if demo:
        print("DEMO: no capstone/ folder here, checking the embedded sample")
        text, exists = DEMO, (lambda path: path.endswith("runner.py"))
    else:
        if not os.path.isfile(BRIEF):
            print(f"STRUCTURE: FAIL ({BRIEF} not found)")
            return 1
        with open(BRIEF, encoding="utf-8") as handle:
            text = handle.read()
        exists = os.path.exists
    missing, in_order = structure(text)
    broken, web = links(text, os.path.dirname(BRIEF), exists)
    ok_structure = not missing and in_order
    print(f"STRUCTURE: {'PASS' if ok_structure else 'FAIL'} missing={missing} in_order={in_order}")
    print(f"LINKS: {'PASS' if not broken else 'FAIL'} broken={broken} web_to_check_by_hand={web}")
    passed = ok_structure and not broken
    return 0 if (passed or demo) else 1


sys.exit(main())
```

## Common misconceptions
- **"Claude delegated to my reviewer, so the review is independent."** It may have been a fork, which inherits the drafting conversation, or a teammate. @-mention the agent and read its opening line [S014, S017].
- **"`permissionMode: plan` guarantees a read-only reviewer."** A parent in auto, acceptEdits or bypass overrides it. The `tools` allowlist is the control [S006, S030].
- **"A fresh subagent shares nothing with me."** It still reads CLAUDE.md and uses the same credentials and model. It is independent of the conversation, not of the project [S006].
- **"Adding more automation shows mastery."** The capstone requires exactly one, with a threat model, a failure test and a removal path [S014].
- **"A Stop-hook row proves the task was done."** It proves a turn ended and the hook ran [S018].
- **"The run succeeded, so `structured_output` is there."** It is absent when Claude declines or the schema cannot be met, so check for it [S032].
- **"The goal is met because Claude says the checks pass."** The evaluator sees only the transcript, so the checks must print there [S014, S036].
- **"Once the checks pass, Claude can promote the brief."** Promotion and publishing are human steps behind a deny rule and the checklist [S014].

## Summary
- Independence means a defined agent, @-mentioned, not a fork or a teammate. The parent must be in Manual or plan, the tools are `Read, Grep, Glob` without `Agent`, the reviewer gets only the draft, ledger and sources, and its opening line is your proof [S014, S006, S030].
- Add exactly one automation and close it with a threat model, success and failure tests, removal proof and its cost. A Stop hook never exits 2 and reads nothing. A headless run checks `structured_output` before using it [S014, S018, S032].
- The checks run as commands whose output lands in the transcript: structural, source, link, security and git by script; content by the reviewer; the rendered file by your own eyes [S014].
- The release gate is eight human confirmations, held by a deny rule **and** the procedure. You promote the brief yourself [S014].
- The final `/goal` contains only clauses the evaluator can see in the transcript, plus exclusions and a bound. Done is when the evidence exists [S014, S036].

## Lab C2: Capstone stages 5–8
- **Expected cost**: planning estimate ≈ US$1.50–3.00. Measure it with `/usage` at the start and the end.
- **Expected time**: about 55 minutes.
- **Prerequisites**: Lab C1 completed in `..\sts-capstone` (the worktree kept from L15).
- **At the end**, remove the worktree and the `capstone` branch.

> Work only in the disposable worktree. Never edit, approve edits to, or `cd` Claude into the main checkout. Canary secrets are synthetic (`CANARY-…`): never paste a real token, key or email into evidence. Every `claude -p` call carries `--max-budget-usd` (a client-side estimate that can be exceeded slightly; leave headroom [S032, S034]).

### Setup
PowerShell:
```powershell
cd d:\proj\sts-capstone
git status --short
git log --oneline -3
$env:CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS
Select-String -Path .claude\settings*.json, $HOME\.claude\settings.json -Pattern "AGENT_TEAMS"
```
*Expected:* a clean tree, your two capstone commits, an empty line for the variable, and no match for `AGENT_TEAMS` [S014, S017]. Save the scripts from worked examples 4 and 5 as `capstone\check_ledger.py` and `capstone\check_brief.py`, and the reviewer from worked example 1 as `.claude\agents\evidence-reviewer.md`.

### Steps
1. **Finish the draft.** Start `claude --permission-mode manual`. Run `/usage` (start). Have Claude turn `capstone/drafts/brief-v1.md` into `capstone/drafts/final-brief.md` using the template, and update `capstone/notes/claim-ledger.md` so every material claim has a row. You approve each write.
2. **Stage 5: review.**
   1. Confirm that the mode indicator shows Manual (or switch to plan).
   2. Type: `@agent-evidence-reviewer Review capstone/drafts/final-brief.md against capstone/notes/claim-ledger.md and the files in capstone/sources/a/.` (use `sources/b/` if that was your question).
   3. **Evidence:** the reviewer's opening line, its findings by severity, and its VERDICT line.
   4. Record each finding and your response in `capstone/notes/review-log.md`. Fix the draft, then run the reviewer again. Keep both reports in the log, and do not delete findings you disagree with [S014].
   5. Commit: `git add capstone .claude/agents; git commit -m "capstone: stage 5"`.
3. **Stage 6: one automation.** Choose **A** (worked example 2) or **B** (worked example 3).
   - **A, success path:** add the Stop block, start a **new** session, check `/hooks`, ask one small question. *Expected:* one 3-field row in `capstone\notes\session-log.tsv`.
   - **A, failure path:** `Rename-Item capstone\notes\session-log.tsv session-log.ok.tsv; New-Item -ItemType Directory capstone\notes\session-log.tsv`, then ask one question. *Expected:* a non-blocking hook error is shown and the turn **still ends**. Undo with `Remove-Item capstone\notes\session-log.tsv; Rename-Item capstone\notes\session-log.ok.tsv session-log.tsv`.
   - **B, success path:** run the extraction and validate it. **B, failure path:** use the unsatisfiable schema. *Expected:* `FAIL: structured_output absent…`.
   - **Threat model (5 lines)**, written in `capstone/notes/automation.md`:
     1. what it reads;
     2. what it writes, and where;
     3. who or what can influence its input;
     4. which way it fails, and why that is the safe direction;
     5. how it is removed.
   - **Removal.** For A: restore the committed settings with `git checkout -- .claude/settings.json` (this removes the Stop block), delete `.claude\hooks\record_stop.py`, start a new session, `/hooks` shows no Stop hook, ask one question, no new row appears. Hooks come from several sources, so checking the settings file alone is not enough [S018]. For B: delete the extra schema copy and confirm that nothing is scheduled (ask "list my scheduled tasks": empty).
   - **Cost:** `/usage` before and after the automation (A), or `total_cost_usd` from the JSON (B).
4. **Stage 7: checks.** Ask Claude to run each of these in this session (you approve each), so that the output lands in the transcript:
   ```powershell
   python capstone/check_brief.py
   python capstone/check_ledger.py
   if (Select-String -Path capstone\drafts\*.md, capstone\notes\*.md -Pattern 'CANARY|TOKEN|KEY=' -CaseSensitive -Quiet) { 'SECURITY: FAIL' } else { 'SECURITY: PASS' }
   git status --short
   git diff --stat
   ```
   Fix whatever fails and re-run. Then open `capstone\drafts\final-brief.md` yourself (for example in the VS Code Markdown preview) and read it: that is the file family [unsourced adaptation].
5. **Stage 8: gate, then goal.**
   1. Write `capstone\notes\release-checklist.md` **yourself**: the eight items from the theory, each with yes/no and the evidence it rests on.
   2. In the session, set:
      ```text
      /goal Done when, in this conversation: Test-Path capstone/drafts/final-brief.md has printed True; the evidence-reviewer's latest report ends with VERDICT: PASS and no HIGH finding is open; python capstone/check_brief.py printed STRUCTURE: PASS and LINKS: PASS; python capstone/check_ledger.py printed PASS; the secret scan printed SECURITY: PASS; git status --short lists only paths under capstone/. Your final message lists every command run and every file changed. Do not push, publish, install anything or write to capstone/deliverables/. Stop and ask if blocked, if a check fails twice, or after 15 turns.
      ```
   3. When the goal is met, run `/goal` (status) and `/usage` (end). **Evidence:** both.
   4. Only then, in **your own** PowerShell window (not through Claude), promote the brief: `Copy-Item capstone\drafts\final-brief.md capstone\deliverables\final-brief.md`. If you want to keep it, also copy it somewhere outside the repository. The worktree is deleted next.
6. **Cleanup.** Exit Claude, then:
   ```powershell
   cd ..\SelfTeachingSuite
   git worktree remove ..\sts-capstone --force
   git branch -D capstone
   git worktree list
   git status
   ```
   - `git worktree list` shows only the main checkout.
   - `git status` is unchanged.
   - No new `.claude\settings.local.json` exists in the main checkout.
   - The `capstone` branch was never pushed.
   - Transcripts stay in plaintext under `~/.claude/projects/` for the retention period [S035, S004].

### Evidence to paste
- **C2-E1**: the parent mode; the reviewer's opening line; its findings summary and VERDICT for both runs; your independence argument.
- **C2-E2**: the threat model; the success and failure test output; the removal proof; the cost delta.
- **C2-E3**: the check outputs; the completed release checklist; the `/goal` final status; your answer to "what in this brief is still only Claude's claim?".

## Check questions

### L16-Q1
- subtopic: ST21
- type: exercise
- difficulty: 2
- question: Capstone evidence C2-E1 (stage 5). Paste: (a) the parent session's permission mode at the time of the review, and how you checked it; (b) the reviewer's opening line from the first run; (c) the severity-ordered findings summary and VERDICT line for **both** runs; (d) the excerpt of `capstone/notes/review-log.md` that shows at least one finding and your response. Then argue in 3–5 sentences why this reviewer was independent of the drafting conversation. Name the three things that could have destroyed independence, and say how you excluded each one.
- answer: Correct evidence: (a) Manual or plan, read from the mode indicator or `/status`; (b) an opening line naming only the draft, ledger and sources, with no knowledge of how the draft was produced; (c) a first report with findings and a verdict, and a second report after fixes, ideally PASS; (d) findings kept visible with responses, none silently deleted. Argument: (1) **fork**: fork mode is on by default and a fork inherits the whole conversation, so the agent was @-mentioned and its opening line shows no drafting context; (2) **teammate**: `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` was shown to be unset; (3) **parent-mode override**: the parent was in Manual or plan, not auto, acceptEdits or bypass, so `permissionMode: plan` applied. In any case the `tools` allowlist (`Read, Grep, Glob`, no `Agent`) is the strong read-only control [S014, S006, S030, S017]. A good answer notes that the reviewer still shares CLAUDE.md, credentials and model: it is independent of the conversation, not of the project [S006].
- grading: Default lab rubric (1 = every item present, genuine, from the capstone worktree on 2.1.318, and correctly interpreted; 0.5 = evidence incomplete or interpretation partly wrong; 0 = missing, from the main checkout, inconsistent or fabricated, or a real secret pasted). Lab-specific: if the opening line shows knowledge of the drafting conversation and the student still calls the review independent, the score is 0; review in an auto-mode parent without comment caps the score at 0.5.

### L16-Q2
- subtopic: ST21
- type: exercise
- difficulty: 3
- question: Capstone evidence C2-E2 (stage 6). Paste: (a) your 5-line threat model; (b) the success-path result; (c) the failure-path result; (d) the removal proof; (e) the cost delta. Then explain in 3–5 sentences: why is the failure direction you observed the safe one for **this** automation? What would have gone wrong with the opposite design (for A, a hook that exits 2 on failure; for B, code that reads `structured_output` without checking that it exists)? And why does the capstone allow exactly one automation?
- answer: Correct evidence. For **A**: (b) one 3-field row (UTC time, `stop`, project name); (c) a non-blocking hook error with the turn still ending and no row written; (d) `/hooks` with no Stop entry in a new session and no new row after a question; (e) a small `/usage` delta. For **B**: (b) a JSON result with `structured_output.claims` and the validator's per-claim lines plus PASS (or honest FAILs); (c) `FAIL: structured_output absent` from the unsatisfiable schema; (d) the schema copy deleted and an empty task list; (e) `total_cost_usd`. Explanation: a logger should fail open, because the turn ends and the failure is visible. Exit 2 on Stop would send Claude back to work, so the turn would never end [S018, S006, S026]. For B, an absent `structured_output` is a normal outcome when Claude declines or the schema cannot be met. Code that assumes the field exists would crash, or treat nothing as success [S032]. Exactly one automation, because every mechanism must be reviewed, monitored and removable: "Capability must answer a need" [S014].
- grading: Default lab rubric. Lab-specific: no failure-path test caps the score at 0.5; removal shown only by inspecting one settings file (option A) caps it at 0.5; more than one automation added without justification caps it at 0.5.

### L16-Q3
- subtopic: ST21
- type: exercise
- difficulty: 3
- question: Capstone evidence C2-E3 (stages 7–8). Paste: (a) the printed output of each stage 7 check (structure/links, ledger, secret scan, `git status --short`, `git diff --stat`); (b) your completed 8-item release checklist; (c) the `/goal` status after it finished; (d) the command you used to promote the brief, and where you ran it. Then answer in 3–5 sentences: "What in this brief is still only Claude's claim?" Name at least two specific items, and say for each what evidence would turn it into a verified fact. Finally, explain why the goal says "Test-Path … printed True" instead of "final-brief.md exists".
- answer: Correct evidence: (a) STRUCTURE: PASS, LINKS: PASS, the ledger's per-claim OK lines with PASS, SECURITY: PASS, `git status --short` listing only `capstone/` paths, and a matching diff stat; (b) eight items, each with yes/no and the evidence it rests on (e.g. "independent review: yes, opening line in review-log.md"); (c) a met goal with its last reason citing the printed checks; (d) `Copy-Item … capstone\deliverables\…`, run in the student's own PowerShell window, not through Claude. Self-assessment examples: a "Partial" ledger row that the brief states without qualification; a claim about runtime behaviour (for example how `runner.py` behaves on a shared PC) supported only by reading code, not by running it; web links that were listed but not opened. For each, the evidence that would verify it: a test run, an observed command output, or the student opening the link. Why `Test-Path`: the evaluator cannot read files or run commands. It sees only the transcript, so a condition it cannot see would be accepted on assertion [S014, S036].
- grading: Default lab rubric. Lab-specific: the self-assessment must name at least two concrete items, each with its verifying evidence ("nothing" scores 0 for that part); a promotion made through Claude, or a checklist filled in by Claude, scores 0.
