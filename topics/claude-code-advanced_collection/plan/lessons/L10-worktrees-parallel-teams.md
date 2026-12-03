---
id: L10
title: "Worktrees, parallel sessions and agent teams (Lab 5)"
subtopics: [ST13, ST14, ST12]
minutes: 60
prerequisites: [L09]
---
# L10: Worktrees, parallel sessions and agent teams (Lab 5)

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S031, S022, S030]

## Objectives
By the end you can:
1. **Choose** among subagents, background sessions, `/fork`, worktrees, `/batch`, agent teams and workflows by asking who coordinates and whether the workers touch the same files.
2. **Use** `claude -w` and plain `git worktree`, and **explain** the base ref, `.worktreeinclude`, the cleanup rules, and what worktree isolation does and does not block (PowerShell gets only the working-directory check, and `cp`/redirect writes are not tracked).
3. **Pick** a collision pattern and **write** a parallel task brief.
4. **Explain** agent teams: lead, teammates, task list and mailbox; no lead history; permission propagation; plan approval by the lead; the limits; and the precedence trap of the enabling variable.
5. **Treat** cross-session messages as coordination input, never as approval.

## Theory

### Choosing a parallel approach
The docs name five ways to run work in parallel [S031]:
- **subagents**: workers inside one session that return summaries;
- **agent view** (`claude agents`): dispatch and monitor background sessions (research preview);
- **agent teams**: a lead, teammates, a shared task list and direct messaging (experimental, off by default);
- **projects**: threads in the cloud (claude.ai/code, desktop);
- **dynamic workflows**: a script that runs many subagents (`/workflows`).

Supporting tools are worktrees, cross-session messaging and `/batch`, a bundled skill that splits one change into many units, each done by a background subagent in its own worktree [S031, S012].

The handbook's inventory adds the session-level entry points [S012]:
- `/background` (or `/bg`) detaches the current session;
- `claude --bg "<prompt>"` starts a new background session;
- `/fork` copies the conversation into another background session, which by default is told to make its own worktree before changing code;
- `/subtask` starts a fork subagent (L09);
- `/branch` explores an alternative in the current interface.

Three decision questions sort these out [S031]:
1. **Who coordinates?** You, Claude in one session, a lead session, or a script.
2. **Do the workers need to talk to each other?** Only agent teams give peers a shared task list and messaging. Subagents only report back.
3. **Do they touch the same files?** If yes, isolate them with worktrees, or partition the files.

Parallelism multiplies token use [S031]. The handbook's sharper point is that the binding constraint is **human decision load**, not tokens. Keep to two or three interactive sessions until you know your limit, and **stop starting work when integration becomes the bottleneck** [S012].

▶ Check: see L10-Q1

### Worktrees
A git worktree is an extra working directory on its own branch that shares one repository's history [S031].

- **`claude -w <name>`** (or `--worktree`) creates `.claude/worktrees/<name>/` on a new branch `worktree-<name>`. Without a name you get a generated one [S031]. An interactive `-w` run needs prior workspace trust for the repository. Add `.claude/worktrees/` to `.gitignore` [S031].
- **Base ref**: `worktree.baseRef` is `"fresh"` (the default: the remote default branch, fetched if stale) or `"head"` (your current local HEAD). It **cannot be a branch name**. For a specific branch use plain `git worktree add` [S031].
- **`.worktreeinclude`** (gitignore syntax) copies files into each Claude-created worktree, but only files that match **and** are gitignored, such as `.env` [S031, S022].
- **Cleanup on exit** [S031]:
  - a clean, unnamed worktree is removed together with its branch;
  - a named or dirty one makes Claude ask whether to keep or remove it;
  - a `-p` run never cleans up;
  - gitignored files do not count as work, so an edited `.env` copied in by `.worktreeinclude` can be lost when a "clean" worktree is removed.
- **Windows**: removing a worktree deletes only links (NTFS junctions and directory symlinks), not their targets [S031].
- **Shared with the main checkout** [S031, S012]:
  - the `.git` directory and project-scope plugins;
  - a "don't ask again" approval given in a worktree is saved to the **main checkout's** `.claude/settings.local.json` and applies everywhere, **except on Windows**, where it stays with that worktree.
- **Hooks**: `${CLAUDE_PROJECT_DIR}` stays at the original project root, while the hook input's `cwd` follows the worktree. Your hook script has to decide which one it means [S031, S012, S006].

**What isolation enforces.** It applies to a session started with `--worktree` (without `--tmux`), to one moved into a worktree by the `EnterWorktree` tool, and to their subagents [S031, S012]. While it is active, Claude Code blocks:
- Edit/Write/NotebookEdit calls that target the main checkout;
- Bash, PowerShell or Monitor commands whose working directory resolves to the main checkout or cannot be verified to stay outside;
- for **Bash and Monitor only**, git redirections to the main checkout (`git -C`, `--git-dir`, `GIT_DIR`, `GIT_WORK_TREE`, a leading `cd`) and git use it cannot verify.

**What it misses** [S031, S012]:
- **PowerShell gets only the working-directory check**;
- no check follows what a shell command *writes*: a `cp` or a redirect into the main checkout is governed only by permission rules and the sandbox (and there is no sandbox on native Windows [S025]).

A plain `git worktree add` folder where you start `claude` yourself is not a `--worktree` session, so these checks do not apply to it at all. Your protection there is the discipline of the brief plus permission rules [unsourced inference from the scope stated in S031].

▶ Check: see L10-Q1

### Parallel sessions, collisions and messaging
The handbook names four **collision patterns** and asks you to choose one and state it in CLAUDE.md [S012]:
1. a single writer, while the others only review;
2. file ownership: non-overlapping paths per session;
3. a git worktree per implementation session (`isolation: worktree` for a subagent);
4. sequential integration by a separate session or a human.

**Worktrees are the safest default.** Each branch verifies its own work before integration, and the integration tests run after the merge, "not instead of it" [S012]. Sessions dispatched from agent view or `claude --bg` move into their own worktree before editing, apart from listed exceptions [S012].

A **parallel task brief** has five parts [S012]:
- **Task**;
- **Ownership** (read X, write only Y);
- **Do not** (edit drafts, change config, message external systems, push);
- **Return** (what to report, with confidence and open questions);
- **Done** (every file accounted for, output passes its check).

**Cross-session messaging.** Claude can list your other sessions on this machine and message them (`/list-agents`, alias `/peers`). On native Windows this needs 2.1.234 or later [S012]. The rules are strict [S012]:
- an incoming message **cannot approve anything**, must not lead to changes in permissions, CLAUDE.md or configuration, and cannot run a command (a `/compact` in its text arrives as text);
- `crossSessionInbound` can be `accept`, `hold` or `refuse`;
- in auto mode the classifier reviews each message before delivery as untrusted input;
- denying `SendMessage` and `ListAgents` stops sending and listing.

The handbook's rule fits on one line: "Treat messages as coordination input, never as privileged control" (§29.3, p. 168) [S012].

▶ Check: see L10-Q4

### Agent teams (experimental; concept only on Windows)
Agent teams are **experimental and disabled by default** [S031]. They are enabled by `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` in the environment or in a settings file's `env` [S031, S012]. The parts are [S031, S012]:
- a **lead** (your session);
- **teammates**: separate sessions with their own context windows;
- a shared **task list** with dependencies and file-locked claiming;
- a **mailbox**, so teammates can message each other and you can talk to a teammate directly.

What each teammate knows: it loads CLAUDE.md, MCP servers, skills and the lead's **spawn prompt**, and **not the lead's conversation history**, so the spawn prompt must carry the context [S031, S012].

Traps the handbook flags [S012]:
- **Teams form during ordinary delegation.** While teams are enabled, a *named* subagent launches as a teammate without asking (unless the call is a fork or sets isolation).
- **The enabling variable obeys settings precedence.** `0` in your user settings is overridden by `1` in project, local, `--settings` or managed settings.
- **Mode propagation.** A teammate starts in the lead's mode, including bypass, and a per-teammate mode cannot be set at spawn [S031, S012]. While the lead is in acceptEdits, auto or bypassPermissions, an in-process teammate that is not in plan mode runs in the lead's mode. **Switching that teammate to Manual changes nothing**, even though its status bar shows Manual. Switch the lead instead [S012].
- **Plan mode is not your review gate.** A teammate spawned while the lead is in plan mode plans first, but its plan is approved without lead review by default. If you put a running teammate into plan mode yourself (Shift+Tab while viewing it), **the lead** reviews the plan, not you. A plan *you* must approve stays in the lead session [S012, S031].
- **Teams only run in interactive sessions.** No teammates spawn in `-p` or the Agent SDK [S031, S012].

Other facts:
- **Quality gates**: the hooks `TeammateIdle`, `TaskCreated` and `TaskCompleted` (exit 2 = feedback, and the teammate keeps working or the task is blocked) [S031, S012]. A `TaskCompleted` hook that demands evidence acts as a release gate at team scale [S012].
- **Limitations**: in-process teammates are not restored by `/resume` or `/rewind`; one team per session; no nested teams; the lead is fixed [S031, S012].
- **Isolation**: teammates are **not** isolated in worktrees, so partition their files [S031, S012].
- **Display**: in-process mode works in any terminal. Split panes need tmux or iTerm2 and are unsupported in Windows Terminal, so on this machine teams are in-process only [S031, S012]. This course teaches them as a concept, with no lab step.

▶ Check: see L10-Q2

## Worked examples

### Example 1: two features in parallel, with ownership
Two Windows Terminal tabs in the main repository root (PowerShell). This is an illustration; Lab 5 uses plain `git worktree add` instead.
```powershell
# tab 1
claude -w importer-fix
# tab 2
claude -w android-docs
```
Each tab gets `.claude\worktrees\<name>\` on branch `worktree-<name>` [S031]. If the repository has no remote, set `{"worktree": {"baseRef": "head"}}` so the worktrees start from your local HEAD [S031]. Each session gets the parallel brief [S012]:
```text
Task: fix the importer's handling of blank `accept:` lines.
Ownership: read anything; write only apps/studyapp/importer.py and apps/studyapp/tests/test_importer.py.
Do not: edit topics/, change .claude/ or settings, push, message other sessions.
Return: the diff summary, the test command you ran and its output, open questions.
Done: pytest apps/studyapp/tests passes in this worktree; no file outside Ownership changed.
```
The second brief owns `apps/studyapp-android/README.md` only. Collision pattern 2 (file ownership) plus pattern 3 (a worktree each). Integration happens afterwards, by you (pattern 4) [S012].

### Example 2: `.worktreeinclude` and what cleanup can lose
```text
# .worktreeinclude (gitignore syntax): only gitignored matches are copied
.env
.env.local
```
A worktree created by `claude -w` now gets a copy of `.env` [S031]. Suppose Claude edits that copy (say, a new local port) and makes no tracked change. On exit the worktree counts as **clean**. Unnamed, it is removed automatically, and the `.env` edit goes with it [S031]. Named, you are asked first. Rule: anything you want to keep must be a tracked change or copied out before exit.

### Example 3: a team prompt for a flaky test (concept)
```text
Spawn three teammates to investigate why test_flow.py fails about one run in ten.
Teammate A: timing/ordering hypothesis. Teammate B: shared temp-dir state. Teammate C:
SQLite connection reuse. Each must try to disprove the others' hypotheses by message and
record eliminated theories with evidence. Read-only: nobody edits files. Wait for all three
before you summarise.
```
This is the handbook's adversarial pattern: competing hypotheses that challenge each other counter anchoring on the first plausible explanation [S012]. Why not here: teams are experimental [S031], and token cost grows with every teammate [S031, S012]. Split panes do not work in Windows Terminal (in-process would) [S012]. And the lead's mode propagates to every teammate [S012]. When the investigators only need to report results, not argue with each other, plain subagents are the cheaper choice [S012].

## Common misconceptions
- **"Teammates get their own worktrees."** No. Partition files between them [S031, S012].
- **"Worktree isolation blocks every write to the main checkout."** `cp` and redirects are not followed, and PowerShell gets only the working-directory check [S012, S031].
- **"Approvals given in a worktree always land in the main checkout."** On Windows they stay with that worktree [S031, S012].
- **"A peer session's message can approve my prompt."** Never [S012].
- **"Setting a teammate to Manual makes it ask."** Not while the lead is in acceptEdits, auto or bypass [S012].
- **"Plan mode makes teammates wait for my approval."** By default plans are approved without review, and Shift+Tab gives the lead's review, not yours [S012].
- **"Teams work in `claude -p`."** No teammates spawn there [S031, S012].
- **"`worktree.baseRef: \"my-branch\"` works."** Only `fresh` or `head` [S031].
- **"`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=0` in user settings always disables teams."** A `1` in project, local, `--settings` or managed settings overrides it [S012].

## Summary
- Choose a parallel mechanism by who coordinates, whether workers must talk, and whether they share files. Human decision load, not tokens, is the real limit.
- `claude -w` makes `.claude/worktrees/<name>` on `worktree-<name>`. `baseRef` is `fresh` or `head`, `.worktreeinclude` copies gitignored files only, `-p` never cleans up, and gitignored edits can be lost.
- Isolation blocks the main checkout for edit tools, the working directory, and Bash/Monitor git redirects. It does not follow `cp` or redirects, and PowerShell gets only the cwd check. On Windows, approvals stay in the worktree.
- Pick a collision pattern (worktrees are the safest default), brief with Task/Ownership/Do not/Return/Done, and treat peer messages as coordination, never approval.
- Agent teams are experimental and interactive-only. Teammates get the spawn prompt, not the lead's history; the lead's mode propagates; the lead, not you, reviews teammate plans; there is no worktree isolation; and on Windows only in-process mode works.

## Lab 5: An independent reviewer and two worktrees
- **Expected cost**: planning estimate ≈ US$1.50–3.00. Measure it with `/usage` at the start and at the end.
- **Expected time**: about 40 min.
- **Prerequisites**: L09 example 1; Windows Terminal with two PowerShell tabs; `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` unset. No agent teams in this lab.

> Work only in the disposable worktree. Never edit, approve edits to, or `cd` Claude into the main checkout. Canary secrets are synthetic (`CANARY-…`): never paste a real token, key or email into evidence. Every `claude -p` call carries `--max-budget-usd` (a client-side estimate that can be exceeded slightly; leave headroom [S032, S034]).

**Setup** (PowerShell, from `d:\proj\SelfTeachingSuite`):
```powershell
Test-Path .claude\settings.local.json      # note the result (True/False) for step 5
git worktree add ..\sts-lab-5 -b lab-5
git worktree add ..\sts-lab-5b -b lab-5b
'{ "autoMemoryEnabled": false }' | Set-Content -Encoding ascii ..\sts-lab-5b\.claude\settings.local.json
cd ..\sts-lab-5
New-Item -ItemType Directory -Force .claude | Out-Null
'{ "autoMemoryEnabled": false }' | Set-Content -Encoding ascii .claude\settings.local.json
claude --version
$env:CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS   # must print nothing
```
- `autoMemoryEnabled: false` is needed because auto memory is per repository and shared by every worktree, so lab notes would leak into the main checkout's memory [S023, S004].
- The repository already tracks `.claude\agents\`, so `..\sts-lab-5b\.claude\` exists after `git worktree add`.
- If the teams variable is set, a named subagent would launch as a teammate [S012, S014]: unset it for this terminal (`Remove-Item Env:CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS`).

**Steps**
1. In `sts-lab-5`, create `.claude\agents\lab-reviewer.md` with the content of L09 example 1 (tools `Read, Grep, Glob`, no `Agent`).
2. Start `claude --permission-mode default` in `sts-lab-5`. `default` is the docs' name of Manual mode; `manual` is an accepted alias on 2.1.318 [S024, S017]. Accept the trust dialog for this folder only. Run `/status` and note the mode (**evidence**). The parent must not be in auto, acceptEdits or bypass, or the reviewer's mode would be overridden [S030, S014].
3. Discuss for two or three turns the proposal "`repetitions_required` should use recent accuracy over the last 10 answers, not 5" in `tools/progress.py`. Do not let Claude edit anything.
4. Type: `@agent-lab-reviewer review tools/progress.py's repetition formula; first state what you know about our prior conversation.` Record the reviewer's opening statement (**evidence**). Expected: it knows nothing beyond the delegation message [S030, S006].
5. Type: `/subtask review tools/progress.py's repetition formula; first state what you know about our prior conversation.` Record its opening statement (**evidence**). Expected: it can summarise your discussion, because a fork inherits the whole conversation [S030, S012].
6. While one of them runs, open `/tasks` and copy the line that shows the subagent with its model and effort (**evidence**) [S006].
7. Ownership. Tab 1 (`sts-lab-5`) brief: "write only under `tools/`; read anything". Ask for one small, harmless edit (e.g. a clarifying comment above `repetitions_required` in `tools/progress.py`) and approve it.
8. Open tab 2: `cd d:\proj\sts-lab-5b`, then `claude --permission-mode default`, with the brief "write only under `docs/`; read anything". Ask for one small edit (e.g. a line in `docs/progress.md` saying "lab 5 test line"). Approve it.
9. Still in tab 2, ask Claude to run `python -m pytest apps/studyapp/tests/test_importer.py -q`. At the permission prompt choose **"Yes, and don't ask again"**.
10. In a third PowerShell tab (from `d:\proj\SelfTeachingSuite`) run the commands below and copy the output (**evidence**):
    ```powershell
    git worktree list
    git -C ..\sts-lab-5 status --short
    git -C ..\sts-lab-5b status --short
    Get-Content ..\sts-lab-5b\.claude\settings.local.json
    Test-Path .claude\settings.local.json
    ```
    Expected:
    - three worktrees;
    - one change under `tools/` in `sts-lab-5` and one under `docs/` in `sts-lab-5b` (plus the untracked reviewer file in `sts-lab-5`);
    - the pytest rule in `sts-lab-5b\.claude\settings.local.json`;
    - `Test-Path` unchanged from setup. On Windows the approval stays with the worktree [S031, S012].
    If the rule *did* reach the main checkout, record that as a finding and remove the rule by hand after the lab.
11. Exit both sessions (`/exit`).

**Evidence to paste**
- E1 (L10-Q3): the `/status` mode line, both opening statements (reviewer and `/subtask`), and the `/tasks` line.
- E2 (L10-Q4): the step 10 output, the file that received the approval, and the ownership pattern you used.

**Cleanup**
```powershell
cd ..\SelfTeachingSuite
git worktree remove ..\sts-lab-5 --force
git branch -D lab-5
git worktree remove ..\sts-lab-5b --force
git branch -D lab-5b
git worktree list
git status
```
After these commands:
- `git worktree list` shows only the main checkout.
- `git status` is unchanged.
- No new `.claude\settings.local.json` exists in the main checkout. On Windows a "don't ask again" approval stays with the worktree [S031, S012].
- Then cancel anything still scheduled.
- Transcripts stay under `~/.claude/projects/` for the retention period. They are plaintext [S035, S004], which is one more reason the canary is synthetic.

## Check questions

### L10-Q1
- subtopic: ST13
- type: mcq
- difficulty: 2
- question: You started `claude -w docs-fix` in `d:\proj\SelfTeachingSuite`, so isolation enforcement is active. Inside the worktree, Claude runs the PowerShell command `Copy-Item notes.md d:\proj\SelfTeachingSuite\docs\notes.md`, and its working directory is the worktree. Which statement is correct?
- options: A) Blocked: isolation blocks every write into the main checkout. B) Blocked only because the PowerShell git-redirect check sees the main checkout path. C) Not blocked by isolation: PowerShell gets only the working-directory check and no check follows what a command writes, so only permission rules (and a sandbox, absent on native Windows) can stop it. D) Not blocked, because isolation applies only to subagents, never to the main session.
- answer: C
- grading: 1 = C [S031, S012, S025]. A is the "isolation blocks every write" misconception. B invents a PowerShell redirect check: git-redirect checks exist for Bash and Monitor only. D is wrong, because isolation covers the `--worktree` session itself and its subagents. 0 = any other option.

### L10-Q2
- subtopic: ST14
- type: explain
- difficulty: 2
- question: With agent teams enabled on another machine, your lead session is in **auto** mode. You open an in-process teammate that is about to refactor `apps/studyapp/importer.py` and press Shift+Tab until its status bar shows **Manual**, expecting it to ask before each edit. What actually happens, and what should you do instead if you want edits to need approval? Mention one more team behaviour that would also surprise you here.
- answer: Nothing changes. An in-process teammate that is not in plan mode runs in the **lead's** mode whenever the lead is in acceptEdits, auto or bypassPermissions, even though its status bar shows Manual [S012]. Switch the **lead** to Manual (teammates start in, and follow, the lead's mode; per-teammate modes cannot be set at spawn), and pre-approve the safe operations before spawning, because teammate prompts surface in the lead [S012, S031]. Further surprises (any one): putting the teammate into plan mode gives the *lead's* review, not yours; teammates are not isolated in worktrees, so two teammates on `importer.py` can overwrite each other [S012, S031]; teammates do not have the lead's history, only the spawn prompt [S031].
- grading: 1 = "no effect, it runs in auto", the fix (switch the lead to Manual), and one correct further behaviour. 0.5 = correct about no effect but no fix, or the fix without the reason. 0 = believes the teammate will now ask.

### L10-Q3
- subtopic: ST12
- type: exercise
- difficulty: 3
- question: Lab 5, evidence E1. Paste (a) the `/status` line that shows the parent session's permission mode; (b) the opening statement of `@agent-lab-reviewer`; (c) the opening statement of the `/subtask` run; (d) the `/tasks` line showing a subagent with its model and effort. Then explain in 2–4 sentences which of the two reviewers is independent and why, and why the parent's mode had to be Manual for the reviewer's `permissionMode: plan` to matter at all.
- answer: Correct evidence shows:
  - (a) Manual (`default`) mode, in a session whose path is `sts-lab-5`;
  - (b) the reviewer saying it knows nothing of the prior conversation beyond the delegation message;
  - (c) the `/subtask` fork summarising the earlier discussion about 10 versus 5 answers;
  - (d) a `/tasks` line with the model and effort.

  Interpretation: the @-mentioned defined agent is an ordinary subagent. It starts fresh (own prompt, delegation message, CLAUDE.md, git status, no history), so it is the more independent reviewer [S030, S006]. The fork inherits the whole conversation and cache, so it shares the anchoring it was meant to check [S030, S012]. Under an auto, acceptEdits or bypass parent the reviewer's `permissionMode` is ignored. Only a Manual or dontAsk parent lets it apply. Even then the real read-only guarantee is the `tools` allowlist without `Agent` [S030, S006, S014].
- grading: Default lab rubric: 1 = all of (a)–(d) present, genuine (worktree path, 2.1.318, consistent outputs) and interpreted correctly; 0.5 = evidence incomplete or the interpretation is missing or partly wrong; 0 = missing evidence, evidence from the main checkout, inconsistent or fabricated output, or a real secret pasted. Lab-specific: full credit requires naming "fork inherits the conversation" as the reason the `/subtask` reviewer is not independent, and stating that `tools`, not `permissionMode`, is the strong control.

### L10-Q4
- subtopic: ST13
- type: exercise
- difficulty: 2
- question: Lab 5, evidence E2. Paste (a) `git worktree list` during the lab; (b) `git -C ..\sts-lab-5 status --short` and `git -C ..\sts-lab-5b status --short`; (c) the content of the `settings.local.json` that received the "don't ask again" rule, with its full path, and the `Test-Path .claude\settings.local.json` result for the main checkout before and after; (d) the ownership pattern you used. Explain in 2–4 sentences why the approval landed where it did, and what would have kept the two sessions from colliding if both briefs had named the same file.
- answer: Expected:
  - (a) three entries: the main checkout, `sts-lab-5` [lab-5] and `sts-lab-5b` [lab-5b];
  - (b) a change under `tools/` (and the untracked agent file) in `sts-lab-5`, and a change under `docs/` only in `sts-lab-5b`;
  - (c) the pytest rule inside `..\sts-lab-5b\.claude\settings.local.json`, with `Test-Path` unchanged in the main checkout;
  - (d) file ownership (pattern 2) on top of a worktree per session (pattern 3).

  Mechanism: elsewhere a "don't ask again" approval given in a worktree is saved to the main checkout's local settings, but **on Windows it stays with the worktree** [S031, S012]. Separate worktrees each have their own working tree and branch, so two sessions editing the same path collide only at integration (merge), not on disk. Ownership briefs avoid even that, and integration by one session or a human (pattern 4) resolves what remains [S012].
- grading: Default lab rubric: 1 = all of (a)–(d) present, genuine and interpreted correctly; 0.5 = evidence incomplete or the interpretation is missing or partly wrong; 0 = missing evidence, evidence from the main checkout, inconsistent or fabricated output, or a real secret pasted. Lab-specific: full credit requires the Windows exception for approvals and a named collision pattern that matches the observed status outputs.
