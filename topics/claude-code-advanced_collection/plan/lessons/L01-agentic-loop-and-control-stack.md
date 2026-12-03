---
id: L01
title: "The agentic loop, the harness and the control stack"
subtopics: [ST01, ST02]
minutes: 60
prerequisites: []
---
# The agentic loop, the harness and the control stack

> Checked against: Claude Code 2.1.318 (student install, native Windows) · handbook baseline 2.1.322, 12 Nov 2026 [S001] · official docs read 2026-12-03 [S021, S022, S034]

## Objectives
By the end you can:
1. **Describe** the agentic loop (gather context → act → verify, repeated) and what the harness adds to the model (tools and context management).
2. **Classify** a step of a session by tool category and say what its result feeds into.
3. **Count** the turns in a trace: every tool-calling turn plus one final text turn.
4. **Name** the four layers of the control stack and say which of them are enforced.
5. **List** what occupies the context window before your first prompt and what gets added as the work proceeds.

## Theory

### The loop and the harness
Claude Code works in a loop with three phases: **gather context**, **take action** and **verify results**. The phases blend into one another and repeat until the task is done, and you can interrupt the loop at any point [S021]. Two components do the work: the **model** reasons, the **tools** act. The docs call Claude Code itself the layer in between: "Claude Code is the layer around the model that provides the tools and manages the context the model sees." (how-claude-code-works, *The agentic loop*) [S021]. That layer is the **agentic harness**.

The loop is the same wherever you run it: terminal, IDE extension, desktop app, claude.ai/code in the browser, or CI/CD [S021]. What changes between surfaces is where execution happens (your machine, an Anthropic-managed cloud VM, or your machine driven remotely), not the loop [S021].

The Agent SDK exposes the loop as a stream of typed messages, which is the clearest way to see it [S034]:
1. The SDK yields a `SystemMessage` with subtype `init`.
2. Claude answers with text and/or tool calls (`AssistantMessage`).
3. The tools run and their results come back as a `UserMessage`.
4. Steps 2–3 repeat until a response contains no tool calls.
5. A final `AssistantMessage` is followed by a `ResultMessage` (cost, usage, number of turns, session ID).

A **turn** is one model response plus the execution of the tool calls in it. So the turn count of a run is *every tool-calling turn plus one* for the final text-only reply [S034]. A limit such as the SDK's `max_turns` that is set to "the number of tool steps I expect" forgets that last turn and ends the run with `error_max_turns` [S034]. (We use the SDK names only as a lens on the loop; the SDK itself is L12's topic.)

▶ Check: see L01-Q2

### Tools and what Claude can reach
The built-in tools fall into five categories [S021]:

| Category | Examples | Its result feeds… |
|---|---|---|
| File operations | read, edit, write files | what Claude knows of the code; the change itself |
| Search | find files by pattern, search content | which files to read next |
| Execution | shell commands, git, test runners | evidence: did the test pass? |
| Web | web search, fetch a page | outside facts (untrusted input, see L06) |
| Code intelligence | type errors, go-to-definition (needs a code-intelligence plugin) | precise navigation and diagnostics |

On top of these sit **orchestration** tools: spawning subagents, asking you a question [S021]. Every tool result goes back into the conversation and drives the next decision [S021].

When you run `claude` in a folder it can reach: the project's files (other files with permission), your terminal (any command you could type), the git state, your CLAUDE.md files (or AGENTS.md in their place), auto memory, and whatever extensions are configured (MCP servers, skills, subagents) [S021].

The opened folder is the default working boundary, but it is **a permission prompt, not a wall**. In Manual mode the file tools ask before reading or writing outside it, yet an approved shell command can still write anywhere your Windows account can [S002]. The sandbox that would confine shell commands is not available on native Windows [S002] (more in L05).

▶ Check: see L01-Q1

### The control stack
The handbook organises every control into four layers, with managed policy drawn above them [S002, S001]:

| Layer | What it contains | Nature |
|---|---|---|
| 1 Instruction | CLAUDE.md, rules, skills, your prompt | **advisory**: read as context and usually followed, never guaranteed |
| 2 Permission | deny → ask → allow rules, permission modes | **enforced** by Claude Code |
| 3 Sandbox | per-command filesystem and network limits | **enforced** by the OS (not on native Windows) |
| 4 Isolation | container, VM, dev container | **enforced**; the only layer that contains a failure of layers 2 or 3 |
| (above) Managed policy | settings an organisation deploys | the one tier a user cannot unset |

The decision rule that follows from it: an instruction that **must** hold belongs at layer 2 or below; one that merely **should** hold can live at layer 1 [S002]. Hooks cut across layers 1 and 2: a PreToolUse hook can block a call before the permission rules are evaluated, but no hook decision bypasses a matching deny rule [S002] (details in L06).

The official best-practices page draws the same line in different words [S022]. Some things **Claude decides** (your prompt, CLAUDE.md, auto-invoked skills, the auto-mode classifier, Claude's own summary). Others **Claude Code enforces** (hooks, deny rules, managed settings, a strict sandbox, tests and CI, human merge approval). The default stance is to let Claude decide, and to reach for an enforced control only for real "always" and "never" rules [S022].

The handbook's four propositions frame the whole course. Two of them matter today: instruction, permission, sandbox and isolation are four distinct layers, and only the first is advisory; and the unit of trust is **observed evidence**, not the agent's closing statement [S001].

▶ Check: see L01-Q1

### What fills the context window
Before you type anything, the context window already holds [S021]:
- the system prompt and environment information;
- auto memory (the start of `MEMORY.md`, see L04);
- MCP tool **names** only; full definitions are deferred and loaded through tool search when needed;
- skill **descriptions** (not their bodies);
- your user `~/.claude/CLAUDE.md` and the project CLAUDE.md.

As the work proceeds, more arrives: the contents of files Claude reads, path-scoped rules that load when a matching file is touched, command output and hook output [S021].

Every request sends the **whole conversation** again. A late one-line question in a long session therefore still draws usage for everything before it (mostly at the cached rate) [S002]. That is why context hygiene (L02) is a cost skill as well as a quality skill.

▶ Check: see L01-Q3

### Steering and evidence
You do not have to wait for Claude to finish [S021, S003]:
- **Esc** stops the current response or tool call. Work already completed stays done.
- Typing a message and pressing **Enter** while Claude works **queues** it. Claude reads it once the running tool calls finish, often within the same turn.

Interrupting **does not undo** file changes that were already made, and it cannot recall an external action such as a push or a sent message [S003].

Good steering starts with a good brief. The handbook's four-element brief makes four things explicit [S002, S018]:
- **Outcome**: a finished state someone else could check;
- **Context**: files, constraints, earlier decisions, what is out of scope;
- **Boundaries**: what may change without asking and what needs approval, naming the forbidden operations;
- **Evidence**: how both of you will know it is right.

Leaving out the evidence element is what turns capability into rework [S002]. And when the run ends, remember the handbook's line: "An agent reporting 'done' is a claim, not evidence." (Soldani, p. 4) [S001]. You verify outside the transcript (test output, `git status`, the file itself), because the transcript records what was reported, not what happened [S018].

▶ Check: see L01-Q2 (the final "done" turn is a turn, and a claim)

## Worked examples

### 1. An annotated trace: "fix the failing test in `apps/studyapp/tests`"
A plausible run on this repository, labelled with the loop phase, tool category and turn [S021, S034]:

| Turn | Claude's response | Tool category | Phase | Result feeds… |
|---|---|---|---|---|
| 1 | runs `python -m pytest -q apps/studyapp/tests` | execution | gather context | which test fails and the traceback |
| 2 | reads the failing test and the module it imports (2 calls) | file operations | gather context | the cause |
| 3 | edits the module, then reruns the test file (2 calls) | file ops + execution | act, then verify | pass or fail |
| 4 | text only: "fixed; 1 test was failing, now all pass" | none | report | **you**, who still check the evidence |

There are 3 tool-calling turns plus 1 final text turn, so **4 turns** with **5 tool calls**. A run capped at 3 turns would stop with `error_max_turns` before it could write its report [S034]. Turn 4 is a claim. The evidence is the pytest output from turn 3, which you can rerun yourself [S001].

### 2. Placing four requirements of this repository on the stack
| Requirement | Layer | Why |
|---|---|---|
| "Use `python -m pytest -q` to run tests" | 1: CLAUDE.md | a *should*: a convenience Claude can't guess; nothing breaks if ignored once [S022] |
| "Never read `.env`" | 2: deny rule `Read(./.env)` | a *must*; deny rules hold in every mode [S022] |
| "Never push" | 2: deny `Bash(git push *)` and `PowerShell(git push *)` **plus** a human gate | the last word on publishing belongs to a person [S022, S001] |
| "Contain a runaway process" | 4: isolation (container/VM) | only isolation contains a failure of layers 2–3; no sandbox on native Windows [S002] |

### 3. Counting turns in a trace (runnable)
The program groups consecutive assistant messages into one model response, as the SDK can deliver one `AssistantMessage` per content block [S034]. It counts tool calls and checks the total against the `ResultMessage`. The trace is an abridged sample, not real SDK output.

```python
# Count turns and tool calls in an abridged SDK-style message trace [S034].
# A turn = one model response (+ execution of its tool calls).
trace = [
    {"type": "system", "subtype": "init"},
    {"type": "assistant", "content": [{"type": "tool_use", "name": "Bash"}]},
    {"type": "user", "content": [{"type": "tool_result"}]},
    {"type": "assistant", "content": [{"type": "tool_use", "name": "Read"}]},
    {"type": "assistant", "content": [{"type": "tool_use", "name": "Read"}]},
    {"type": "user", "content": [{"type": "tool_result"}, {"type": "tool_result"}]},
    {"type": "assistant", "content": [{"type": "tool_use", "name": "Edit"},
                                      {"type": "tool_use", "name": "Bash"}]},
    {"type": "user", "content": [{"type": "tool_result"}, {"type": "tool_result"}]},
    {"type": "assistant", "content": [{"type": "text"}]},
    {"type": "result", "subtype": "success", "num_turns": 4},
]


def count(messages):
    turns = 0
    tool_calls = 0
    previous = None
    for msg in messages:
        if msg["type"] == "assistant":
            if previous != "assistant":          # a new model response starts a turn
                turns += 1
            tool_calls += sum(1 for block in msg["content"] if block["type"] == "tool_use")
        previous = msg["type"]
    return turns, tool_calls


turns, tool_calls = count(trace)
reported = trace[-1]["num_turns"]
print(f"turns={turns} tool_calls={tool_calls} matches_result={turns == reported}")
tool_turns = turns - 1
print(f"tool-calling turns={tool_turns} -> a turn limit below {tool_turns + 1} ends in error_max_turns")
```

## Common misconceptions
- **"CLAUDE.md constrains the agent."** It shapes intent. It is layer 1, advisory context that Claude usually follows [S001, S022].
- **"The opened folder is a sandbox; in Manual mode Claude can only write inside it."** File tools ask outside the folder, but an approved shell command can write anywhere your account can [S002].
- **"Esc rolls back what was done."** Esc stops; completed changes and external actions stay [S003].
- **"`max_turns` = the number of tool calls (or tool steps) I expect."** Turns are model responses, and the final text-only turn counts too [S034].
- **"Every MCP tool definition is always loaded into context."** Only tool names load up front; definitions are deferred via tool search (handbook M10) [S001, S021].
- **"The agent's closing summary is evidence."** It is a claim. Verify with artefacts outside the transcript [S001, S002].

## Summary
- Claude Code is the harness around the model: it supplies the tools and manages the context, and runs a gather → act → verify loop that you can interrupt [S021].
- A turn is one model response plus its tool calls; total turns = tool-calling turns + 1 final text turn [S034].
- Five tool categories (file, search, execution, web, code intelligence) plus orchestration; every result feeds the next decision. The opened folder is a prompt boundary, not a wall [S021, S002].
- Control stack: Instruction (advisory) / Permission / Sandbox / Isolation (enforced), managed policy above. "Must hold" goes to layer 2 or below [S002, S022].
- Before your first prompt the window already holds the system prompt, memory, CLAUDE.md files, skill descriptions and MCP tool names. "Done" is a claim; evidence is what you can check [S021, S001].

## Check questions

### L01-Q1
- subtopic: ST01
- type: true-false
- difficulty: 1
- question: You start Claude Code in Manual mode in `d:\proj\SelfTeachingSuite`. Because that folder is the working boundary, nothing outside it can be written during the session, even by commands you approve.
- answer: False
- grading: 1 = False, with the reason: the opened folder is a permission prompt, not a wall. File tools ask before writing outside it, but an approved shell command can write anywhere your account can, and native Windows has no sandbox to confine it [S002]. 0.5 = False without a reason or with a vague one ("it's not secure"). 0 = True.

### L01-Q2
- subtopic: ST01
- type: short
- difficulty: 2
- question: An abridged Agent SDK run on "update the import report" goes like this. Response 1: a Grep call. Response 2: two Read calls. Response 3: an Edit call. Response 4: a Bash call that reruns the importer. Response 5: text only ("done"). A colleague set the turn limit to 4 because "there were four tool steps". How many turns does the run actually need to finish successfully?
- answer: 5. A turn is one model response plus the execution of its tool calls, so the count is 4 tool-calling turns + 1 final text-only turn = 5. With a limit of 4 the run ends with `error_max_turns` before the final reply [S034].
- accept: 5 | five | 5 turns
- hint: Does the last, text-only response count?
- grading: 1 = 5 with the reason (tool-calling turns + final text turn). 0.5 = 5 without a reason. 0 = 4 (forgets the final turn) or 6 (counts the two Read calls as separate turns).

### L01-Q3
- subtopic: ST02
- type: mcq
- difficulty: 1
- question: You open a fresh interactive session in this repository, which has two MCP servers configured and five installed skills. Before you type your first prompt, which of these is already in the context window?
- options: A) The full JSON definition of every tool on both MCP servers and the complete body of every skill B) The system prompt, auto memory, your user and project CLAUDE.md, skill descriptions and MCP tool names C) Only the system prompt; CLAUDE.md is read the first time Claude opens a file D) Nothing: the window starts empty and fills only after your first message
- answer: B
- grading: 1 = B. Before you type, the window holds the system prompt, environment info, auto memory, user and project CLAUDE.md, skill descriptions and MCP tool names; MCP tool definitions are deferred via tool search and skill bodies load only on use [S021]. A is the "every MCP definition always loads" misconception (handbook M10) [S001]. C confuses project CLAUDE.md with subdirectory files, which do load on demand [S021]. 0 = any other option.
