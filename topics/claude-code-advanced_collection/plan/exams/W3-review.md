# Week 3 review (day 20): CI, Agent SDK, autonomy, cloud, governance and the capstone

## Questions

### W3-Q1
- subtopic: ST16
- type: true-false
- difficulty: 1
- question: When Managed Code Review finds a high-severity problem in a pull request, its check run fails and blocks the merge until the problem is fixed.

### W3-Q2
- subtopic: ST16
- type: mcq
- difficulty: 2
- question: A public repository uses `claude-code-action@v1` in interactive mode with default inputs. A user with **read-only** access comments `@claude please fix the typo in README.md` on an issue. What happens?
- options: A) Claude replies and opens a PR, because any commenter can trigger interactive mode B) Nothing: the triggering user needs write access, and others are refused silently unless listed in `allowed_non_write_users` (which also requires passing your own `github_token`) C) The action asks a maintainer for approval in a comment before it runs D) The run starts but has no tools, because non-write users always get a read-only session

### W3-Q3
- subtopic: ST17
- type: exercise
- difficulty: 2
- language: python
- question: Write a report over embedded, abridged Agent SDK `ResultMessage` dicts (field names from [S034]; in this sample `usage` and `model_usage` are each abridged to one total token count). For each message print `<session_id> <outcome> | tokens main=<usage> tree=<model_usage> subagents=<model_usage - usage>`, then a final line `totals: cost=<sum of total_cost_usd, 2 decimals> main=<sum> tree=<sum> subagents=<sum>`. Outcome rules [S034]:
  1. For `success`: if `stop_reason` is `refusal`, the outcome is `success: REFUSED (do not use result)`; otherwise `success: <result>`.
  2. For an error subtype: `<subtype>: <POLICY[subtype]>`. Never read `result` on an error (it is absent).
  3. `usage` covers only the main loop; `model_usage` covers the whole tree including subagents. Every subtype carries `total_cost_usd`, `usage` and `session_id`.
- starter:
  ```python
  POLICY = {"error_max_budget_usd": "stop", "error_during_execution": "raise", "error_max_turns": "retry"}

  RESULTS = [
      {"subtype": "success", "stop_reason": "end_turn", "result": "2 findings", "total_cost_usd": 0.20,
       "usage": 12000, "model_usage": 30000, "num_turns": 5, "session_id": "a1"},
      {"subtype": "error_max_budget_usd", "total_cost_usd": 0.53,
       "usage": 20000, "model_usage": 41000, "num_turns": 9, "session_id": "a2"},
      {"subtype": "success", "stop_reason": "refusal", "result": "I can't help with that.", "total_cost_usd": 0.02,
       "usage": 900, "model_usage": 900, "num_turns": 1, "session_id": "a3"},
      {"subtype": "error_during_execution", "total_cost_usd": 0.05,
       "usage": 1500, "model_usage": 1500, "num_turns": 2, "session_id": "a4"},
  ]


  def outcome(msg: dict) -> str:
      # your code: rules 1-2
      return "?"


  def main() -> None:
      # your code: one line per message (rule 3), then the totals line
      pass


  main()
  ```

### W3-Q4
- subtopic: ST17
- type: true-false
- difficulty: 1
- question: When a single-shot Agent SDK `query()` yields a `ResultMessage` with an error subtype, it then returns normally, so checking `subtype` inside the loop is all the error handling you need.

### W3-Q5
- subtopic: ST18
- type: mcq
- difficulty: 2
- question: In one session you created a fixed-interval `/loop 15m check the build`, a self-paced `/loop watch the deploy`, and (by asking Claude) a one-shot reminder for tomorrow at 10:07. You exit, and an hour later run `claude --resume` on that session. Assuming nothing has expired, what is restored?
- options: A) All three, and the slots missed during the hour are replayed B) The fixed-interval task and the future one-shot are restored; the self-paced loop is not; missed runs are not replayed C) Nothing: scheduled tasks never survive exiting the session D) Only the self-paced loop, because it schedules its own next wake-up

### W3-Q6
- subtopic: ST18
- type: explain
- difficulty: 2
- question: Two scheduling surprises. (a) You run `/loop 1h /release-notes`, where the `release-notes` skill has `disable-model-invocation: true`. At the first scheduled fire, nothing like the skill runs; Claude just comments on the text "/release-notes". Explain why, and what you would change. (b) A Desktop scheduled task is set for 09:00 each weekday. Your laptop sleeps from 08:00 to 21:00. When does the 09:00 run happen, how many runs are there, and what should the prompt contain because of it? How does this differ from a `/loop` task that missed slots?

### W3-Q7
- subtopic: ST19
- type: true-false
- difficulty: 1
- question: Teleport works in both directions: `claude --teleport` brings a cloud session to your terminal, and you can also teleport your current local terminal session up to a cloud VM to keep it running there.

### W3-Q8
- subtopic: ST19
- type: explain
- difficulty: 2
- question: A colleague is setting up cloud sessions for this repository and says: (1) "GitHub credentials live in the VM, so I'll give it a narrowly scoped token"; (2) "the proxy only lets Claude push to the working branch, so `main` is safe"; (3) "I'll disable the network for the environment, so no code can leave the VM"; (4) "I ran `/web-setup` with my local `gh` token, which is fine because the session only touches one repo". Correct each statement.

### W3-Q9
- subtopic: ST20
- type: exercise
- difficulty: 2
- language: python
- question: Write a **fail-direction classifier** for managed policy documents. For each embedded document print `== <name> (<state>)`, then either one whole-file line or one line per key in sorted order, then (for readable files) `failed open: <comma-joined keys or ->`. Rule table (Table 26 [S013]):
  - state `unreadable` (the OS refuses Claude Code read access): print `FAIL-OPEN: whole file skipped; only /status or claude doctor shows it`.
  - state `unparseable` (present, not valid JSON): print `FAIL-CLOSED: Claude Code refuses to start`.
  - state `ok`, per key: a `valid` key prints `<key>: applied`. An `invalid` key in `DENY_LISTS` prints `<key>: FAIL-OPEN (blocks nothing)`; in `ALLOW_LISTS` prints `<key>: FAIL-CLOSED (read restrictively)`; any other invalid key prints `<key>: not in this table`.
- starter:
  ```python
  DENY_LISTS = {"deniedMcpServers", "deniedModels", "blockedMarketplaces"}
  ALLOW_LISTS = {"allowedMcpServers", "strictKnownMarketplaces", "availableModels"}

  DOCUMENTS = [
      ("hklm-policy", "ok", {"deniedMcpServers": "invalid", "allowedMcpServers": "invalid",
                             "permissions.disableBypassPermissionsMode": "valid", "blockedMarketplaces": "invalid"}),
      ("program-files-policy", "unreadable", {"deniedModels": "valid"}),
      ("drop-in-policy", "unparseable", {}),
      ("team-policy", "ok", {"availableModels": "invalid", "strictKnownMarketplaces": "valid",
                             "cleanupPeriodDays": "invalid"}),
  ]


  def classify(name: str, state: str, keys: dict) -> None:
      # your code
      pass


  for document in DOCUMENTS:
      classify(*document)
  ```

### W3-Q10
- subtopic: ST20
- type: mcq
- difficulty: 1
- question: What does the dollar figure that `/usage` shows for your session represent?
- options: A) The exact amount your organisation will be invoiced for the session B) A list-price estimate computed by Claude Code, unless a managed `modelPricing` table is set C) Only the cost of the main conversation, because subagents are billed separately D) The amount remaining from your `--max-budget-usd` cap

### W3-Q11
- subtopic: ST21
- type: explain
- difficulty: 3
- question: A capstone release record says: "Stage 5: the reviewer agreed with the draft (Claude delegated it automatically; parent session in auto). Stage 6: the Stop hook was added and logs rows; removal not needed because it is harmless. Stage 7: Claude reported that the structure, ledger and secret checks passed. Stage 8: Claude filled in the release checklist and copied the brief into `deliverables/` with a Python one-liner; `/goal` says met." For each stage, diagnose which evidence is missing or invalid and why, and say what would close it. End with the rule that decides when the capstone is complete.

### W3-Q12
- subtopic: ST05
- type: mcq
- difficulty: 2
- question: Managed settings deny `Bash(curl *)`. A CI job runs `claude -p` with `--allowedTools "Bash(npm test *),Bash(curl *)"`, and the project settings allow `Bash(curl https://api.internal/*)`. Claude proposes the single command `npm test && curl https://api.internal/health`. What happens?
- options: A) It runs: `--allowedTools` on the command line outranks settings files B) It runs: the project's narrower allow rule beats the broad managed deny because it is more specific C) It is denied: a deny rule that matches any subcommand of a compound command fires, deny is evaluated before allow, and no level or flag can allow what any level denies D) Only `npm test` runs; Claude Code silently drops the denied half of the compound command

### W3-Q13
- subtopic: ST08
- type: explain
- difficulty: 3
- question: Your team's automation has three entry points for outside text: (1) `claude-code-action@v1` in automation mode summarising every new issue; (2) a cloud scheduled task with an API trigger whose token is held by a partner's system; (3) a Telegram channel with permission relay attached to a developer's open session. For each entry point, name the untrusted text that reaches the model, the product mitigation that exists and why it is only partial, and at least one **enforced** control that limits what an injected instruction can achieve. Finish with the principle that ties the three together.

### W3-Q14
- subtopic: ST14
- type: explain
- difficulty: 3
- question: For the capstone's stage 5, a student proposes: "I'll enable agent teams and have three teammates review the brief in parallel, with the lead in bypassPermissions so nobody is slowed by prompts; I'll set each reviewer teammate to plan mode at spawn so they stay read-only; and a `TaskCompleted` hook will make sure the review is good." Argue against this design: cover independence, mode propagation, spawn-time modes, what the hook can and cannot guarantee, and where teams run. Then state what you would use instead.

## Answer Key

### W3-Q1
- answer: False
- grading: 1 = False, with the reason: Managed Code Review reviews PRs with read-only access and **never approves or blocks a merge**; its check run does not end as a failure. It reads `REVIEW.md` from the base branch [S003]. 0.5 = False without the reason. 0 = True.

### W3-Q2
- answer: B
- grading: 1 = B. The triggering user needs **write access**; others are refused silently unless listed in `allowed_non_write_users`, which also requires passing your own `github_token` [S033]. A ignores the check; C and D invent behaviour. 0 = any other option.

### W3-Q3
- answer: Branch on `subtype` before touching `result`; for a success, still check `stop_reason`, because a refusal is a success with unusable text; take token totals for the whole tree from `model_usage`, since `usage` covers only the main loop [S034]. a2 shows the budget overshoot that is normal because spend is checked after each response, and a large subagent share that `usage` alone would hide [S034].
- grading: 1 = output matches, with the subtype checked before `result`, the refusal check, and the subagent share computed as `model_usage - usage`. 0.5 = output matches but `result` is read on every message before branching, or values are hard-coded per session. 0 = treats `usage` as the whole tree in the totals, crashes, or reads stdin.
- expected:
  ```
  a1 success: 2 findings | tokens main=12000 tree=30000 subagents=18000
  a2 error_max_budget_usd: stop | tokens main=20000 tree=41000 subagents=21000
  a3 success: REFUSED (do not use result) | tokens main=900 tree=900 subagents=0
  a4 error_during_execution: raise | tokens main=1500 tree=1500 subagents=0
  totals: cost=0.80 main=34400 tree=73400 subagents=39000
  ```
- solution:
  ```python
  POLICY = {"error_max_budget_usd": "stop", "error_during_execution": "raise", "error_max_turns": "retry"}

  RESULTS = [
      {"subtype": "success", "stop_reason": "end_turn", "result": "2 findings", "total_cost_usd": 0.20,
       "usage": 12000, "model_usage": 30000, "num_turns": 5, "session_id": "a1"},
      {"subtype": "error_max_budget_usd", "total_cost_usd": 0.53,
       "usage": 20000, "model_usage": 41000, "num_turns": 9, "session_id": "a2"},
      {"subtype": "success", "stop_reason": "refusal", "result": "I can't help with that.", "total_cost_usd": 0.02,
       "usage": 900, "model_usage": 900, "num_turns": 1, "session_id": "a3"},
      {"subtype": "error_during_execution", "total_cost_usd": 0.05,
       "usage": 1500, "model_usage": 1500, "num_turns": 2, "session_id": "a4"},
  ]


  def outcome(msg: dict) -> str:
      if msg["subtype"] == "success":                                   # rule 1
          if msg.get("stop_reason") == "refusal":
              return "success: REFUSED (do not use result)"
          return f"success: {msg['result']}"
      return f"{msg['subtype']}: {POLICY[msg['subtype']]}"             # rule 2: never read result


  def main() -> None:
      cost = main_total = tree_total = 0
      for msg in RESULTS:
          main_t, tree_t = msg["usage"], msg["model_usage"]            # rule 3
          cost += msg["total_cost_usd"]
          main_total += main_t
          tree_total += tree_t
          print(f"{msg['session_id']} {outcome(msg)} | tokens main={main_t} tree={tree_t} subagents={tree_t - main_t}")
      print(f"totals: cost={cost:.2f} main={main_total} tree={tree_total} subagents={tree_total - main_total}")


  main()
  ```

### W3-Q4
- answer: False
- grading: 1 = False, with the reason: a single-shot `query()` **raises** after it yields an error result, so wrap it in `try` and turn the error into a non-zero exit, logging `total_cost_usd` and `session_id` [S034, S038]. 0.5 = False without the reason. 0 = True.

### W3-Q5
- answer: B
- grading: 1 = B. `--resume`/`--continue` restores unexpired recurring tasks and future one-shots created with `CronCreate`, but **not a self-paced loop**, and missed runs are not replayed [S010]. A ignores the no-replay rule; C is wrong because resume restores tasks; D reverses the self-paced exception. 0 = any other option.

### W3-Q6
- answer: (a) On a scheduled fire only what Claude may invoke itself executes; built-in commands, skills marked `disable-model-invocation: true`, skills withheld by overrides or deny rules, and MCP prompts arrive as **plain text** [S010, S036]. Either allow model invocation for that skill (after reviewing its side effects) or schedule a prompt that describes the work instead, keeping side-effecting steps behind a human. (b) Desktop tasks run only while the app is open and the machine is awake; after a sleep there is exactly **one catch-up run**, for the most recent missed slot, so the 09:00 run happens around 21:00, once. The prompt needs a **timing guard** (e.g. "if it is after 12:00, report only and stop") [S010, S036]. A `/loop` task in an open session fires missed slots once when the session is idle again, but it is session-scoped and does not run with the session closed [S036, S010].
- grading: 1 = (a) plain text on a scheduled fire with a fix, (b) one catch-up run at wake plus a timing guard, and the contrast with `/loop`. 0.5 = one part fully right. 0 = claims the skill runs normally or that every missed Desktop slot is replayed.

### W3-Q7
- answer: False
- grading: 1 = False, with the reason: teleport is one-way, cloud → terminal (`claude --teleport [id]`, `/teleport`, `t` in `/tasks`), and you cannot push an existing terminal session to the cloud [S037, S011]. 0.5 = False without the reason. 0 = True.

### W3-Q8
- answer: (1) GitHub credentials **never enter the VM**; a proxy attaches them, and all egress goes through an audit proxy [S011, S037]. (2) The proxy does **not** confine pushes to the working branch; GitHub branch protection decides what reaches `main` [S011]. (3) Even with the network disabled, the VM can still reach the Anthropic API, so data can leave [S011]. (4) `/web-setup` sends your local `gh` token, so "the token's reach is the session's reach": everything that token can touch, the session can touch. Prefer the GitHub App installed only on the repositories that need it [S011]. Bonus: auto-fix may reply on PR threads using your account, which can trigger comment-driven automation [S011].
- grading: 1 = all four corrections. 0.5 = two or three. 0 = agrees that disabling the network keeps all data in the VM.

### W3-Q9
- answer: Classify the whole file first (an unreadable file fails open, an unparseable one fails closed), then each invalid key by its list type: **deny lists fail open, allowlists fail closed** [S013]. In `hklm-policy` the two deny lists silently block nothing, while the invalid allowlist admits nothing. Express must-hold controls as allowlists and check `/status` and `claude doctor` for skipped sources [S013].
- grading: 1 = output matches with the whole-file states handled before keys and the list types applied. 0.5 = output matches but by a shortcut (hard-coded per document) or one wrong line. 0 = treats invalid deny lists as blocking, or an unreadable file as blocking, crashes, or reads stdin.
- expected:
  ```
  == hklm-policy (ok)
  allowedMcpServers: FAIL-CLOSED (read restrictively)
  blockedMarketplaces: FAIL-OPEN (blocks nothing)
  deniedMcpServers: FAIL-OPEN (blocks nothing)
  permissions.disableBypassPermissionsMode: applied
  failed open: blockedMarketplaces, deniedMcpServers
  == program-files-policy (unreadable)
  FAIL-OPEN: whole file skipped; only /status or claude doctor shows it
  == drop-in-policy (unparseable)
  FAIL-CLOSED: Claude Code refuses to start
  == team-policy (ok)
  availableModels: FAIL-CLOSED (read restrictively)
  cleanupPeriodDays: not in this table
  strictKnownMarketplaces: applied
  failed open: -
  ```
- solution:
  ```python
  DENY_LISTS = {"deniedMcpServers", "deniedModels", "blockedMarketplaces"}
  ALLOW_LISTS = {"allowedMcpServers", "strictKnownMarketplaces", "availableModels"}

  DOCUMENTS = [
      ("hklm-policy", "ok", {"deniedMcpServers": "invalid", "allowedMcpServers": "invalid",
                             "permissions.disableBypassPermissionsMode": "valid", "blockedMarketplaces": "invalid"}),
      ("program-files-policy", "unreadable", {"deniedModels": "valid"}),
      ("drop-in-policy", "unparseable", {}),
      ("team-policy", "ok", {"availableModels": "invalid", "strictKnownMarketplaces": "valid",
                             "cleanupPeriodDays": "invalid"}),
  ]


  def classify(name: str, state: str, keys: dict) -> None:
      print(f"== {name} ({state})")
      if state == "unreadable":
          print("FAIL-OPEN: whole file skipped; only /status or claude doctor shows it")
          return
      if state == "unparseable":
          print("FAIL-CLOSED: Claude Code refuses to start")
          return
      failed_open = []
      for key in sorted(keys):
          if keys[key] == "valid":
              print(f"{key}: applied")
          elif key in DENY_LISTS:
              print(f"{key}: FAIL-OPEN (blocks nothing)")
              failed_open.append(key)
          elif key in ALLOW_LISTS:
              print(f"{key}: FAIL-CLOSED (read restrictively)")
          else:
              print(f"{key}: not in this table")
      print("failed open: " + (", ".join(failed_open) if failed_open else "-"))


  for document in DOCUMENTS:
      classify(*document)
  ```

### W3-Q10
- answer: B
- grading: 1 = B. `/usage` shows a list-price estimate, not your bill, unless a managed `modelPricing` table is set [S035, S013]. A is the misconception "`/usage` = my bill"; C and D invent behaviour. 0 = any other option.

### W3-Q11
- answer: Diagnosis [S014, S006, S017, S018, S036]:
  - **Stage 5** is invalid. "Delegated automatically" may have been a fork, which inherits the drafting conversation (fork mode is on by default). A parent in auto also overrides the reviewer's `permissionMode`. To close it: @-mention the defined reviewer from a Manual or plan parent, with a `tools` allowlist without `Agent` and teams unset, and record its opening line plus a severity-ordered report with a verdict. Disagreements stay visible.
  - **Stage 6** is not closed. The stage needs a threat model, a **failure-path** test, a **removal procedure** with proof, and the `/usage` delta. "Harmless" is not evidence, and a logged row proves only that a turn ended.
  - **Stage 7** is invalid. Claude *reporting* that checks passed is a claim. The checks must run as commands whose output appears in the transcript, and you open and read the rendered brief yourself.
  - **Stage 8** is invalid twice over. The release checklist is the human's confirmation and must be filled in by you. Promotion is a human step done outside Claude. A Python one-liner also shows the deny-rule gap: a path rule does not bind a script that opens files itself. A met `/goal` built on assertions proves nothing, because the evaluator sees only the transcript and accepts what it cannot see on assertion.
  Rule: the capstone "is complete when the evidence exists — not when Claude says it is complete"; verify the artefact, not the confidence of the final message [S014].
- grading: 1 = all four stages diagnosed with what closes each, and the completion rule. 0.5 = two or three stages. 0 = accepts any of Claude's reports as evidence.

### W3-Q12
- answer: C
- grading: 1 = C. Rules are evaluated deny → ask → allow and the first match decides; specificity does not change the order. A deny rule fires if it matches **any** subcommand of a compound. "If a tool is denied at any level, no other level can allow it", and a managed deny beats even `--allowedTools` [S024, S003, S015]. A and B are the "flag/narrower allow wins" misconceptions; D invents partial execution. 0 = any other option.

### W3-Q13
- answer: (1) Action: issue titles and bodies (and comments) written by outsiders reach the model as indirect prompt injection. Mitigations: the write-access check and the bot block limit who can **trigger** runs, but in automation mode the issue text is still read [S033]. Enforced: no shell or GitHub tools unless granted in `claude_args` (`--allowedTools`/`--tools`), `dontAsk`, minimal job permissions, no `github_token` misuse, and keeping the checked-out branch's `.mcp.json` and hooks out [S033, S032, S005]. (2) Scheduled task: the fire payload text. It arrives wrapped in `<routine-fire-payload>` and labelled untrusted, but that is an instruction to the model, not an enforced boundary; `ultracode` in it does not count [S036, S010]. Enforced: remove unneeded connectors (all are included by default), least-privilege accounts (the task acts as you), branch protection, and treating the trigger token as a secret to rotate [S010]. (3) Channel: messages from allowlisted senders. The sender allowlist drops others, but with **permission relay** anyone allowed to message can approve tool use, so a compromised account is a compromised gate [S037, S011]. Enforced: deny rules (they hold whatever is approved), no relay for high-impact work, least-privilege credentials, human gates on external writes [S005, S016]. Principle: trust boundaries have moved inward to the content the agent reads, so treat every such text as data, and rely on enforced controls (deny rules, tool existence, credentials, human gates), not on wrappers or the model's judgement [S014, S005].
- grading: 1 = for all three: the text, a partial mitigation with why it is partial, and an enforced control, plus the principle. 0.5 = two entry points fully covered. 0 = calls the payload wrapper or the sender allowlist a security boundary.

### W3-Q14
- answer: **Independence:** for review the handbook ranks subagent > teammate > workflow agent > fork. A teammate is less independent than an @-mentioned subagent, and the capstone requires excluding teammates (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` unset) [S006, S014, S017]. **Mode propagation:** teammates start in the lead's mode, **including bypass**, and cannot decline it (M09). While the lead is in acceptEdits, auto or bypass, a teammate that is not in plan mode runs in the lead's mode [S001, S012, S031]. **Spawn-time modes:** a per-teammate mode cannot be set at spawn, so "plan at spawn" is not available. Plan approval for a teammate is done by the lead, not by you [S012, S031]. **The hook:** a `TaskCompleted` hook that exits 2 can block a task until evidence exists, a useful quality gate, but it checks what its script checks. It cannot make the reviewers independent or read-only [S031, S012]. **Where teams run:** interactive sessions only, never `-p` or the SDK. On native Windows only in-process mode works [S031, S012]. Instead: one defined subagent with `tools: Read, Grep, Glob` (no `Agent`), invoked by @-mention from a Manual or plan parent, with its opening line checked and given only the draft, ledger and sources [S014, S006, S030].
- grading: 1 = covers independence ranking, bypass propagation, no spawn-time mode, the hook's limits and interactive-only, plus the subagent alternative. 0.5 = three of the five points with the alternative. 0 = endorses the team design.
