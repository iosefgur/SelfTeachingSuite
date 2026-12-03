---
id: L13
title: "Goals, dynamic workflows, /loop and scheduled tasks"
subtopics: [ST18, ST08]
minutes: 60
prerequisites: [L06, L09, L11]
---
# L13: Goals, dynamic workflows, /loop and scheduled tasks

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S036]

So far every turn has started because you typed something. This lesson covers the five ways Claude Code keeps working without a prompt for each step: a **goal** (keep going until a condition holds), a **loop** (re-run a prompt on a timer inside an open session), a **dynamic workflow** (a script that runs many subagents), **Desktop scheduled tasks**, and **cloud scheduled tasks**, formerly called *routines*. All five share one theme from the handbook. Autonomy multiplies whatever permissions, context and connectors already exist, and "succeeded" does not mean "correct" [S010].

## Objectives
By the end you can:
- **write** a `/goal` condition that the evaluator can actually check, with a stated check whose output lands in the transcript, exclusions, a human gate and a bound, and **explain** what `/goal` is and what it does not change;
- **predict** how `/loop` behaves: fixed, self-paced and bare forms, what stops each one, firing only between turns, no catch-up, specified jitter, session scope and expiry;
- **explain** what a dynamic workflow is, how its launch is approved, which permission mode its agents get, and when it earns its cost;
- **choose** among `/loop`, a Desktop scheduled task, a cloud scheduled task, a channel, the Monitor tool and an OS scheduler for a given need;
- **identify** the risks of cloud scheduled tasks (all connectors by default, acting as you, auto mode, "succeeded" ≠ done, the untrusted fire payload).

## Theory

### /goal: keep going until a condition holds
`/goal <condition>` sets a completion condition and starts a turn at once. After every turn a separate, small and fast **evaluator model** judges the condition. If it is not met, Claude starts another turn, using the evaluator's reason as guidance [S036, S010]. There are three verdicts:
- **not yet met**: Claude continues;
- **met**: the goal is cleared and an "achieved" entry is recorded;
- **impossible**: the goal is cleared and a "failed" entry is recorded with the reason [S010].

Commands [S036, S010]:
- `/goal` alone shows status: the condition, duration, turns evaluated, token spend and the last reason.
- `/goal clear` removes the goal. `stop`, `off`, `reset`, `none` and `cancel` are aliases, and `/clear` also removes it.
- A session has **one goal**. Setting a second one replaces the first.
- A goal survives resume. The turn count, timer and token baseline restart, and achieved or cleared goals are not restored.

**What the evaluator can see.** The evaluator does **not run commands or read files**. It judges only what Claude has surfaced in the conversation [S036, S010]. "All tests in `apps/studyapp/tests` pass" works because the test output appears in the transcript. "Finish the refactor" does not work, because Claude can satisfy it simply by saying so. The capstone states the rule this way: "A condition the evaluator cannot see is a condition it will accept on assertion" [S014]. So every check in a goal must be a command whose **output is printed in the conversation**.

**What a goal is, and what it does not change.** `/goal` is a session-scoped, prompt-based **Stop hook** [S036, S006]. Two things follow from that:
- `/goal` is unavailable when `disableAllHooks` is in force or when managed settings set `allowManagedHooksOnly` [S010, S006].
- A goal **does not change the permission mode**. In Manual mode Claude still asks before each risky step. For unattended turns you have to choose auto mode deliberately, because the goal does not switch to it for you [S036, S010].

Other behaviour to know [S010]:
- Background work (a subagent or a background shell) defers evaluation until a turn ends with nothing running.
- Several evaluator rounds in which Claude answers without using any tool stop the loop, but the goal stays set.
- Unrecoverable errors **clear** the goal: failed authentication, exhausted credit, a context overflow that compaction could not clear, an unavailable model.
- Rate and usage limits **pause** the goal.

**Anatomy of a safe goal** [S010]:
1. a concrete deliverable;
2. the checks that must pass, stated as commands;
3. the evidence Claude must report (commands run, files changed);
4. explicit exclusions (no push, no publish, no installs);
5. human gates;
6. a bound on turns, time or resources;
7. a "stop and ask when blocked" clause.

As the handbook puts it, a goal "cannot repair missing inputs, and it cannot make an unsafe access safe" [S010, §21.4].

**Headless use.** `claude -p "/goal <condition>"` runs to completion in one invocation. With the default text output nothing prints until the end, so add `--output-format stream-json --verbose` to watch progress [S036, S010].

▶ Check: see L13-Q3

### /loop and session-scoped scheduled tasks
`/loop` is a **bundled skill** (alias `/proactive`). It re-runs a prompt while the session stays open, and it is **not cron** [S010]. It has three forms [S036, S010]:

| You type | What happens |
|---|---|
| `/loop 5m check the build` | **Fixed interval**: a cron schedule. Units `s`/`m`/`h`/`d`; seconds round up to a minute; odd intervals such as `7m` are rounded and reported |
| `/loop check the build` | **Self-paced**: Claude picks each delay itself, between 1 minute and 1 hour, and prints the delay and its reason |
| `/loop` (nothing else) | The **built-in maintenance prompt**: continue unfinished work, tend the branch's PR, then cleanup passes. If a `loop.md` exists, it runs that prompt instead |

A bare `/loop` does **not** list your tasks (misconception M01). It starts an autonomous loop. To list tasks, ask Claude in plain language ("list my scheduled tasks"), which uses the `CronList` tool [S001, S010]. A project `.claude/loop.md` takes precedence over `~/.claude/loop.md`. It is used only by a bare `/loop`, and edits apply on the next iteration [S036, S010].

**Stopping** [S036, S010]:
- A **self-paced** loop stops when you press Esc while it waits ("Pending wakeup cancelled"), or Ctrl+C while idle. Claude can also end it itself through `ScheduleWakeup` with `stop: true`.
- A **fixed-interval** loop is **not** stopped by Esc or Ctrl+C. The same is true of any task you created by asking Claude. You must **ask Claude to cancel it**, which uses `CronDelete`. Otherwise it keeps running until it expires.
- **Exiting** the session stops tasks firing. **Backgrounding** the session does not: the tasks move into the background session (M02) [S001].

**When a task fires** [S036, S010]:
- Claude Code must be running and **idle**. Tasks fire only **between turns**, never in the middle of one.
- There is **no catch-up**. A slot missed while Claude was busy fires **once** when the session is idle again. It does not fire once per missed slot.
- **Jitter is specified, not random** (M05). A recurring task starts late by up to half its interval, with a ceiling, and the delay is the same each time for an evenly spaced task. One-shot reminders at `:00` or `:30` can fire slightly early, which is why the docs suggest scheduling them off those minutes [S036, S001].
- Times use the local timezone. The cron syntax is standard five-field cron, without `L`, `W`, `?` or names [S036].

**Scope and lifetime** [S036, S010, S001]:
- Tasks belong to the session. There is a per-session cap on the number of tasks.
- Recurring tasks **expire**. On your 2.1.318 the handbook's **7-day** rule applies. The docs now say 30 days, a change made in 2.1.330 [S010, S036]. Know that expiry exists. The number is version-dependent and this course does not test it.
- `claude --resume` / `--continue` restores unexpired recurring tasks and future one-shots created with `CronCreate`, but **not a self-paced loop**. Background shells and monitors are never restored, and missed runs are not replayed [S010].
- `CLAUDE_CODE_DISABLE_CRON=1` turns the scheduler and `/loop` off [S036, S010].
- Some points are **UNVERIFIED** in the handbook, so we name them without testing them: whether `/clear` removes session-scoped tasks, and what a self-paced loop does when an iteration neither reschedules nor stops [S010, S017].

**On a scheduled fire, only what Claude may invoke itself executes.** Built-in commands, skills marked `disable-model-invocation: true`, skills withheld by overrides or deny rules, and MCP prompts reach Claude as **plain text** [S010, S036]. `/loop 20m /review-pr 1234` therefore works only if `review-pr` is a skill Claude is allowed to invoke.

**The Monitor tool.** For "watch this log or build", a Monitor runs a background script and streams each output line back into the session. This is more responsive and uses fewer tokens than polling with `/loop` [S010].

Good uses of `/loop` are watching a long build, re-running a read-only check, and reminders during attended work. It is the wrong tool for SLAs, security or safety monitoring, payments, exact timing or catch-up, and unattended destructive repair. The handbook's default instruction for a loop is "report only" [S010].

▶ Check: see L13-Q1, L13-Q2

### Dynamic workflows
A **dynamic workflow** is a JavaScript script that Claude writes and a runtime executes in the background. The script orchestrates subagents through `agent()` (one agent), `pipeline()` (one agent per list item) and `parallel()` (a set at once) [S036, S010]. The key difference from ordinary delegation is **who holds the plan** [S010]:
- With subagents, skills or agent teams, Claude decides turn by turn, and every result lands in its context.
- With a workflow, the **script** holds the loop, the branching and the intermediate results. Claude's context receives only the final answer.

**Deterministic replay.** Inside the runtime, `Date.now()`, `Math.random()` and a no-argument `new Date()` **throw** an error. A relaunch therefore repeats the same calls, so completed agents can return their saved results instead of running again [S010].

**Starting and managing workflows** [S036, S010]:
- `/deep-research <question>` is a bundled workflow: it fans out searches, cross-checks the results, votes on each claim and writes a cited report.
- You can ask "use a workflow", or type the keyword `ultracode` in your prompt.
- `/workflows` is the progress view. Its keys are `p` pause, `x` stop, `r` restart and `s` save.
- Saved workflows live in `.claude/workflows/` (project) or `~/.claude/workflows/` (personal). They run as `/<name>`. **A project workflow beats a personal one with the same name**, so review a cloned repo's `.claude/workflows/` as you would any script it brings [S010].

**Launch approval** depends on the mode [S010]:
- In auto mode you are asked only at the first launch.
- In Manual and acceptEdits you are asked every run, unless you chose "don't ask again" for a saved or bundled workflow.
- In bypassPermissions the workflow starts at once.
- In `claude -p` and the SDK there is no prompt. A launch needs an allow rule (`Workflow` or `Workflow(<name>)`), auto mode, bypass, an allowing PreToolUse hook or approval by the host [S036, S010].

The approval prompt can show the raw script, and **Ctrl+G** opens it in your editor. Read it before you approve [S010].

**Permission mode of workflow agents.** They use your permission rules and take their mode **by the ordinary subagent rules** from L09 [S010, S001 M15]:
- if the session is in bypassPermissions, acceptEdits or auto, the agents run in that mode;
- if the session is in plan, they stay in plan;
- if the session is in Manual or dontAsk, the agent type's own `permissionMode` applies.

An older correction in the handbook said workflow agents "always run in acceptEdits". Chapter 22 (November) withdraws that claim [S010, S017].

**Injection hardening** [S036, S010]:
- The `ultracode` keyword counts only when **a human typed it**: in an interactive prompt, the IDE panel, a Remote Control client, or an SDK message stamped as human. It does not count when it comes from `-p`, a scheduled-task prompt, a webhook or a PR comment. Text that an attacker plants therefore cannot launch a workflow by naming the keyword.
- In auto mode, the prompt a script passes to `agent()` **does not count as a request from you** when the classifier reviews it. In the handbook's words, "a script cannot launder an instruction into your authority" [S010].

**When a workflow earns its cost.** A workflow can multiply token spend [S036]. It pays off for **genuinely independent lanes**: separate source families, independent reviewers, non-overlapping file ownership [S010]. It is wasted on simple questions. It is actively misleading when identical agents answer the same question from the same evidence. The handbook calls that "manufactured corroboration": agreement that looks like confirmation but adds none [S010].

Practical rules [S010, S018]:
- **Commit a clean baseline before a run.** Under auto mode, workflow agents' edits go through without asking.
- Set `workflowSizeGuideline` (for example `small`) before the run. It is **advice, not a cap**.
- Run a small slice first, and read per-agent token use in `/workflows` and `/usage`.

▶ Self-check (not graded): a PR comment on your repo contains the word `ultracode` and is relayed into a session. Does it launch a workflow? Under `claude -p`, what does a workflow launch need? (No; the keyword counts only when a human typed it. Under `-p` it needs an allow rule `Workflow`, auto mode, bypass, an allowing hook or host approval [S010].)

### Cloud scheduled tasks (routines), Desktop tasks and the decision tree
A **cloud scheduled task**, formerly a *routine*, is a saved configuration run as a **full cloud session**: a prompt, one or more repos, connectors, a cloud environment and a model [S036, S010]. It is a research preview that belongs to your **individual account**. The old name survives in `/routines`, the `/fire` API endpoint and the `<routine-fire-payload>` tag [S010].

It is more than a scheduled session (M19). There are three trigger types, and one task can combine them [S010, S001]:
- **schedule**: hourly at most, or a single future time;
- **API**: an HTTP POST to the task's `/fire` endpoint with a bearer token;
- **GitHub events**: for example a pull request being opened, with filters.

Create and manage them with `/schedule` (`list`, `update`, `run`) or on the web [S036].

**Four consequences to design for** [S010, S036]:
1. **All your connected connectors are included by default**, write access included. Remove every connector the task does not need.
2. **It acts as you**: your GitHub user, your Slack account, your tickets.
3. Pushes go to `claude/`-prefixed branches unless the prompt says otherwise. The real control is a **branch protection rule** on GitHub.
4. Environment variables and setup scripts are visible to anyone using the environment. Store API keys as **network secrets**.

**Permissions in a run.** You do not choose the mode: a new cloud session **starts in auto mode** where it is available. A run still **stops on an ask rule**, or when auto mode reaches its repeated-block threshold, and then it waits silently until someone opens it [S010]. The saved prompt cannot give approval or consent [S010].

**The fire payload is untrusted input (ST08).** Text sent with an API fire or with "Run now" arrives wrapped in a `<routine-fire-payload>` block labelled untrusted. Claude does not act on instructions inside it unless the saved prompt explicitly opts in [S036, S010]. This wrapper is **an instruction to the model, not an enforced boundary**. Anyone holding a leaked trigger token can still put text in front of the model, so the token matters [S010].

**"Succeeded" is not "done"** (M20). A green run means only that the session ended without Claude Code reporting a failure. Blocked requests, missing connector tools and failed tasks show up **only in the transcript** [S001, S010]. Open and read the first several runs. The handbook gives eight steps before you activate a task [S010]:
1. remove connectors the task does not need;
2. use least-privilege accounts;
3. name the repo and branch explicitly;
4. forbid production pushes and external publishing in the prompt;
5. define a safe failure state;
6. configure notifications;
7. run the task interactively on test data first;
8. inspect the first several runs.

**Desktop scheduled tasks** run on your machine through the Desktop app [S010, S036]:
- they see local files and tools, and permissions are set per task;
- they run only while the app is open and the machine is awake;
- after a sleep there is exactly **one catch-up run**, for the most recent missed slot, so a 9 am task may run late at night unless the prompt has a timing guard;
- by default they work on the folder as it is, including uncommitted changes, or you can choose a fresh worktree per run.

**An OS scheduler plus `claude -p`** (Windows Task Scheduler, cron) is a legitimate design. You must secure the account, directory, permissions, logging, retries and cost yourself, and remember that `-p` skips workspace-trust verification. In the handbook's words, "it is a system you are building" [S010].

**Figure 7 as a decision walk** [S010]:
1. Does the job need exact timing, catch-up, retries or an SLA? Then none of these fit: use a purpose-built scheduler that calls Claude Code.
2. Must it run with your machine off? If it needs local files or desktop software, use an always-on host with headless Claude Code, or CI. If it does not, use a **cloud scheduled task**.
3. The machine is on: must it survive a closed terminal? Use a **Desktop scheduled task**.
4. Inside an open session: a time trigger means `/loop`, an external event means a **channel** (L14), and a stream of output means the **Monitor tool**.

▶ Self-check (not graded): a routine's run shows "Succeeded", but the PR it should have labelled has no label. Where do you look, and what are two likely causes? (In the run's transcript. Likely causes: the GitHub connector tool was missing, or a request was blocked; such failures appear only in the transcript, and "succeeded" only means no failure was reported [S001, S010, S017].)

## Worked examples

### Worked example 1: a goal the evaluator can check
A vague goal: *"finish the importer refactor"*. The evaluator cannot see "finished", so Claude could satisfy it by saying so. A rewrite for this repository, following the anatomy above [S036, S010]:

```text
/goal The importer refactor is complete when: `python -m pytest apps/studyapp/tests -q`
has been run in this conversation, exited 0, and its summary line is shown; `git diff --stat`
has been run and lists only files under apps/studyapp/. Your final message lists the exact
commands you ran and every file you changed. Do not push, commit, install packages or edit
anything outside apps/studyapp/. Stop and ask me if a test needs a change in behaviour,
if you are blocked, or after 15 turns.
```

Why each clause is there:
- "has been run in this conversation … shown": the evaluator reads only the transcript [S036].
- `git diff --stat`: scope evidence the evaluator can see.
- The exclusions and "stop and ask" are the human gates.
- "after 15 turns" is the bound [S010].

The goal does not change the mode [S036]. In Manual mode you will still approve the pytest and git calls, which is fine for a first run.

### Worked example 2: Figure 7 for three needs
| Need | Walk | Choice |
|---|---|---|
| A nightly summary of `docs/progress.md` changes, laptop off | Machine off → no local software needed (fresh clone of the pushed repo) | Cloud scheduled task, with unneeded connectors removed and pushes limited to `claude/` branches plus branch protection [S010] |
| Watch the Study App test build for 20 minutes while you work | Machine on, session open, a stream of output | **Monitor tool** on the build output. `/loop 2m` is the fallback; avoid exact-timing expectations [S010] |
| React to a CI-failure webhook while you work in the session | Machine on, session open, an external event | A **channel** (L14) that pushes the event into the session; `/loop` would only poll [S010, S037] |

### Worked example 3: when does a fixed loop fire?
A teaching model of the documented firing rules: fires only between turns, one late fire for missed slots, no catch-up [S036, S010]. Jitter is deliberately left out. Change `NOT_IDLE` and predict the output before you run it.

```python
"""When does a fixed-interval /loop task fire? A teaching model of the documented rules.

Rules modelled [S036, S010]: a task fires only while the session is idle between turns;
a slot that passes while Claude is busy fires once, as soon as the session is idle again;
several missed slots collapse into that single fire (no catch-up).
Not modelled: jitter (real fires run a little late, by a specified amount) and the time
the fired prompt itself takes.
"""

INTERVAL = 10                  # minutes, as in "/loop 10m ..."
HORIZON = 90                   # simulate 90 minutes after the task was created
CREATED = 9 * 60               # task created at 09:00 (minutes since midnight)
# (start, end, reason) in minutes after creation: the session is NOT idle in [start, end)
NOT_IDLE = [(12, 17, "turn"), (28, 34, "turn"), (45, 72, "long refactor turn")]


def clock(offset):
    hours, minutes = divmod(CREATED + offset, 60)
    return f"{hours:02d}:{minutes:02d}"


def blocker(t):
    """The not-idle period that contains minute t, or None when the session is idle."""
    for start, end, reason in NOT_IDLE:
        if start <= t < end:
            return start, end, reason
    return None


def simulate():
    fires = []                 # (fire_minute, [slots served], note)
    slot = INTERVAL
    while slot <= HORIZON:
        period = blocker(slot)
        if period is None:
            fires.append((slot, [slot], "on time"))
            slot += INTERVAL
            continue
        _, end, reason = period
        missed = []
        while slot <= end:     # every slot up to the first idle moment is served by one fire
            missed.append(slot)
            slot += INTERVAL
        if end <= HORIZON:
            fires.append((end, missed, f"late ({reason})"))
    return fires


def main():
    print(f"/loop {INTERVAL}m created at {clock(0)}; jitter not modelled")
    fires = simulate()
    slots = 0
    for minute, served, note in fires:
        slots += len(served)
        names = ", ".join(clock(s) for s in served)
        print(f"{clock(minute)} fire  slots [{names}]  {note}")
    print(f"slots due: {slots}, fires: {len(fires)}, collapsed: {slots - len(fires)}")


main()
```

Output: the 09:30 slot fires at 09:34. The 09:50, 10:00 and 10:10 slots collapse into **one** fire at 10:12, and the schedule then resumes at 10:20. A cron daemon would have run all three missed jobs or skipped them by its own policy. `/loop` does neither, which is one reason it is not cron (M17) [S001, S010].

## Common misconceptions
- **"A bare `/loop` lists my tasks."** It starts the autonomous maintenance loop (or your `loop.md`). List tasks by asking Claude, which uses CronList (M01) [S001, S010].
- **"Closing or backgrounding the session stops a loop."** Exiting stops tasks firing. Backgrounding carries them into a background session (M02) [S001].
- **"Scheduling jitter is unpredictable."** It is specified: up to half the interval with a ceiling, and the same delay each time for evenly spaced tasks (M05) [S001].
- **"`/loop` is cron."** It is session-scoped, fires only when idle, is jittered, capped per session and expiring, and has no catch-up (M17) [S001].
- **"Esc stops any loop."** Esc stops only a waiting self-paced loop. A fixed-interval loop must be cancelled by asking Claude [S036, S010].
- **"The goal evaluator runs my tests."** It reads only the transcript, so the checks must print there [S036, S010].
- **"`/goal` switches to auto mode."** A goal never changes the permission mode [S036].
- **"Workflow agents always run in acceptEdits."** They take their mode by the ordinary subagent rules; the older correction was withdrawn (M15) [S010, S001].
- **"Five identical agents agreeing is corroboration."** Agreement from the same evidence is manufactured corroboration, not confirmation [S010].
- **"Routines are just scheduled sessions."** They also fire on API calls and GitHub events, include all connectors, act as you and start in auto mode (M19) [S001].
- **"A green run means the task succeeded."** "Succeeded" means only that the session did not report a failure. Read the transcript (M20) [S001, S010].
- **"The fire-payload wrapper is a security boundary."** It is an instruction to the model, not enforced separation [S010].

## Summary
- `/goal` is a session-scoped prompt Stop hook. Its evaluator sees only the transcript, so state checks as commands whose output is shown, and add exclusions, gates and a bound. It never changes the permission mode [S036, S010].
- `/loop` has three forms (fixed, self-paced, bare = maintenance). Esc stops only a waiting self-paced loop. Tasks fire only between turns, without catch-up, with specified jitter. They are session-scoped and expire (7 days on 2.1.318) [S036, S010].
- Dynamic workflows keep the plan in a script and only the answer in context. Launch needs approval (an allow rule `Workflow` under `-p`), the agents take their mode by the subagent rules, and they are worth their cost only for independent lanes [S010, S036].
- Cloud scheduled tasks are cloud sessions that act as you, with all your connectors, in auto mode. They stall on ask rules, their fire payload is untrusted text, and "succeeded" ≠ done [S010, S036].
- Choose with Figure 7: machine off → cloud task (or headless on an always-on host); survive a closed terminal → Desktop task; inside a session → `/loop`, a channel or a Monitor; hard timing guarantees → a real scheduler [S010].

## Check questions

### L13-Q1
- subtopic: ST18
- type: mcq
- difficulty: 1
- question: You open a session in this repository and type `/loop` with **no arguments**. No `loop.md` file exists anywhere. What happens?
- options: A) Claude lists the scheduled tasks of this session, like CronList. B) Claude starts the built-in maintenance loop: it continues unfinished work, tends the branch's PR and runs cleanup passes, repeating on its own schedule. C) Nothing runs; `/loop` prints its usage text because an interval and a prompt are required. D) Every scheduled task in the session is cancelled.
- answer: B. A bare `/loop` runs the built-in maintenance prompt, or `loop.md` when one exists. It does not list tasks, a widespread misconception (M01). To list tasks, ask Claude in plain language, which uses CronList [S001, S010, S036].
- hint: Misconception M01 is exactly about this command.
- grading: 1 = B; 0 = anything else.

### L13-Q2
- subtopic: ST18
- type: explain
- difficulty: 2
- question: At 14:00 you type `/loop 10m run git status --short and report only`. From 14:07 to 14:36 Claude is busy in a single long turn (a refactor you asked for). At 14:37, while the session is idle, you press **Esc**. Ignore jitter. (a) When does the loop fire between 14:00 and 14:50, and how many times in total? (b) Is it still scheduled after your Esc? (c) Name the mechanism behind each answer, and say how you would actually stop it.
- answer: (a) The slots at 14:10, 14:20 and 14:30 all fall inside the busy turn. Tasks fire only between turns, so those three slots produce **one** fire as soon as the turn ends, at about 14:36. Then it fires on schedule at 14:40 and 14:50. That is three fires in total, not five, because there is no catch-up for missed slots [S036, S010]. (b) Yes, it is still scheduled. Esc stops only a **self-paced** loop that is waiting for its wake-up. A fixed-interval loop is a cron task, and neither Esc nor Ctrl+C cancels it [S036, S010]. (c) The mechanisms are: idle-only firing, no catch-up, and fixed-interval loops being cron tasks rather than a wait. To stop it, ask Claude to cancel the task (CronDelete), then ask it to list tasks (CronList) and confirm the list is empty. Otherwise it runs until the session ends or the task expires [S010].
- grading: 1 = (a) one collapsed fire at the end of the turn plus 14:40 and 14:50 (three in total), (b) still scheduled, (c) idle-only/no catch-up and "ask Claude to cancel", with verification by listing; 0.5 = (b) and (c) right but (a) counts one fire per missed slot, or (a) and (b) right with no stopping method; 0 = believes Esc stops it, or that missed slots are all replayed and no mechanism is named.

### L13-Q3
- subtopic: ST18
- type: exercise
- difficulty: 3
- question: A teammate set this goal in a Manual-mode session: `/goal make the Drive sync robust and tell me when it's done`. Rewrite it as a goal the evaluator can verify for this repository (the sync code is `apps/studyapp/drive.py`, the tests are under `apps/studyapp/tests`). Your goal must contain: (a) a measurable end state with at least one check stated as a command whose output must appear in the conversation; (b) the evidence the final message must list; (c) at least two explicit exclusions; (d) a stop-and-ask clause and a turn bound. Then (e) explain in 2–3 sentences why the original goal could be "met" without any change to the code, and (f) say whether setting your goal makes the session run without permission prompts.
- answer: Model answer:
  `/goal The Drive sync work is done when: python -m pytest apps/studyapp/tests -q has been run in this conversation, exited 0 and its summary line is shown; git diff --stat has been run and lists only apps/studyapp/drive.py and files under apps/studyapp/tests/; the final message lists every command run and every file changed. Do not push, commit, install packages, touch the shared Drive folder or edit files outside apps/studyapp/. Stop and ask if a fix would change the event schema or if you are blocked, and stop after 15 turns.`
  (e) The evaluator does not run commands or read files. It judges only the transcript, so "robust" and "done" are satisfied as soon as Claude asserts them. A condition the evaluator cannot see is accepted on assertion [S036, S010, S014]. (f) No. A goal never changes the permission mode, so Manual mode keeps prompting. Unattended turns need auto mode, chosen deliberately [S036, S010].
- grading: 1 = all of (a)–(d) present and checkable (command output shown in the transcript, concrete scope), plus (e) names transcript-only evaluation and (f) says the mode is unchanged; 0.5 = a reasonable goal missing one of (a)–(d), or (e)/(f) missing or wrong; 0 = the rewrite is still unverifiable ("make it robust", "until done") or claims the evaluator runs the tests.
