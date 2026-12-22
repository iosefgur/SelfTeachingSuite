# Saving tokens — rules and settings for any Claude Code project

A checklist to copy into a new project: the settings for the experimental environment,
and the working rules that keep context small. Put the rules you adopt into the
project's `CLAUDE.md` (a short *Token economy* section) so every session and
subagent follows them.

## 1. Experimental environment (user settings)

File: `~/.claude/settings.json` (Windows: `%USERPROFILE%\.claude\settings.json`).
It applies to every project. Merge this `env` block in; keep the other keys:

```json
{
  "env": {
    "CLAUDE_CODE_EXPERIMENTAL_CODE_MODE": "1",
    "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1"
  }
}
```

| Variable | What it gives |
|---|---|
| `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` | Code Mode: one JavaScript REPL runs many shell commands, file reads and searches in a single tool call. The model reads the conversation once per batch instead of once per command. |
| `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` | Agent teams: the main session orchestrates subagents that work in parallel and hand off through files. |

Restart Claude Code after changing the file. Check: the tools offered are `REPL`
and `Poll` when Code Mode is on.

## 2. Pick a model per subagent

Set `model:` in each agent's frontmatter (`.claude/agents/<name>.md`):

```markdown
---
name: <agent-name>
description: ...
tools: Read, Write, Edit, Glob, Grep, Bash
model: sonnet
---
```

| Kind of work | Model |
|---|---|
| High-volume reading, summarizing, searching | `sonnet` (or `haiku` for simple lookups) |
| Well-specified code work guarded by tests | `sonnet` |
| Design, planning, decisions everything downstream depends on | `opus` |
| An agent that runs as the main session and talks to the user | leave unset — keeps the user's choice |

## 3. Keep subagent reports short

Append to every subagent's final-report section (N = 10–12 lines):

```markdown
### Report size
Return at most N lines: file paths created/changed, counts, pass/fail, open problems.
Never paste file contents, JSON, SQL, generated text or full test output into the
report — the orchestrator reads files on disk when it needs detail.
```

List per agent what the report must still include (e.g. counts, failures, open items),
so short does not mean incomplete.

## 4. Working rules (put these in `CLAUDE.md`)

```markdown
## Token economy
1. **No whole documents in context.** Find the relevant part first (an index, grep,
   a table of contents), then Read page/line ranges (PDF ≤ 20 pages per Read).
   Never Read a whole book or a whole long web page.
2. **Hand off through files.** Agents cooperate through files on disk; subagents return
   paths + counts; the orchestrator opens files only when it needs the detail.
3. **Batch work in one script.** Combine independent searches, file scans, validation
   and test runs into a single script/command instead of many sequential tool calls.
4. **Quiet commands.** Run tests and builds quietly (`pytest -q`, tail of build logs);
   show full output only for failures.
```

## 5. More habits that save tokens

- **Index large reference material.** For books or big docs, build a small index of
  headings, page ranges and keywords (no body text) and search it instead of reading.
  Keep it in a git-ignored cache folder.
- **Web research in batches.** Fetch candidate pages together, judge them by title,
  headings and length, and read in full only pages you will actually use.
- **Parallel workers on a written spec.** Have one strong-model step write a spec file,
  then let several cheaper parallel agents produce the parts from it; validate at the end.
- **Cap feedback loops.** Limit rounds between agents (e.g. at most 3 research rounds)
  and pass problems back as files (reports, request lists), not chat.
- **Validate narrowly.** Check only the changed files during work; run the full,
  slow validation once at the end.
- **Status in a file.** Keep a `docs/progress.md` with state, decisions and open bugs,
  so a new session reads one short file instead of rediscovering the project.
