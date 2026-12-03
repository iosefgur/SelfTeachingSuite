---
id: S020
title: "The Complete Guide to Building Skills for Claude"
authors: "Anthropic"
type: book
location: "library/ClaudeCode/The-Complete-Guide-to-Building-Skill-for-Claude-1.pdf (33 pp.; chapters 1-6 + References A-C)"
published: "2026 (states 'Current distribution model (January 2026)'; exact date unknown)"
accessed: 2026-12-03
reliability: A
subtopics: ["ST09 Skills & progressive disclosure", "ST10 MCP servers", "ST04 Auto memory; advisory vs deterministic control", "ST11 Plugins & marketplaces"]
---
## Overview
Anthropic's practitioner guide to authoring Agent Skills: what a skill folder contains, the
three-level progressive-disclosure model, frontmatter rules, how to write trigger-worthy
descriptions, how to test (triggering / functional / baseline comparison), distribution, five
reusable workflow patterns and a troubleshooting chapter. Audience: developers and power users;
partly aimed at MCP-server vendors ("Skills + MCP"). Not Claude Code specific: it says skills
work across Claude.ai, Claude Code and the API. Copyrighted: all text below is paraphrase.

## Key concepts
- **Skill = folder** with a required `SKILL.md` (Markdown + YAML frontmatter) and optional
  `scripts/` (executable code, e.g. Python/Bash), `references/` (docs loaded on demand) and
  `assets/` (templates, fonts, icons used in output). (p. 5, p. 10)
- **Progressive disclosure, three levels** (p. 5):
  1. YAML frontmatter (name + description) is always in the system prompt, just enough for
     Claude to decide relevance;
  2. the SKILL.md body is loaded when Claude judges the skill relevant;
  3. linked/bundled files are read only if Claude navigates to them.
  Purpose: minimal token use while keeping specialized expertise available.
- **Composability**: several skills can be loaded at once; a skill must not assume it is the
  only capability. **Portability**: same skill works on Claude.ai, Claude Code and API if the
  environment has the dependencies. (p. 5)
- **Skills vs MCP ("kitchen analogy")**: MCP = connectivity/tools ("what Claude can do"),
  skills = knowledge/recipes ("how Claude should do it"). (pp. 5-6)
- **Three use-case categories** observed at Anthropic (pp. 8-9): (1) document & asset creation
  (e.g. frontend-design, docx/pptx/xlsx skills; no external tools), (2) workflow automation
  (e.g. skill-creator; step-by-step with validation gates), (3) MCP enhancement (e.g. Sentry's
  sentry-code-review skill).
- **Success criteria** (p. 9), explicitly "aspirational": skill triggers on ~90% of relevant
  queries (measure with 10-20 test queries); fewer tool calls/tokens than without the skill;
  0 failed API calls; qualitative: no redirection needed, consistent output over 3-5 runs, a new
  user succeeds first try.
- **File/folder naming rules** (p. 10): file must be exactly `SKILL.md` (case-sensitive; not
  `skill.md`/`SKILL.MD`); folder in kebab-case (no spaces, underscores, capitals); **no
  README.md inside the skill folder** (docs go in SKILL.md or references/; a repo-level README
  for humans is fine).
- **Frontmatter fields** (pp. 10-11, Reference B p. 31):
  | Field | Req. | Rules |
  |---|---|---|
  | `name` | yes | kebab-case, no spaces/capitals, should match folder name |
  | `description` | yes | must state WHAT it does and WHEN to use it; < 1024 chars; no `<`/`>`; include phrases users say, file types |
  | `license` | no | e.g. MIT, Apache-2.0 |
  | `compatibility` | no | 1-500 chars; environment needs (product, system packages, network) |
  | `allowed-tools` | no | restricts tool access, example value `"Bash(python:*) Bash(npm:*) WebFetch"` |
  | `metadata` | no | free key-value pairs; suggested `author`, `version`, `mcp-server` (also category, tags, documentation, support) |
- **Security restrictions** (p. 11, p. 31): no XML angle brackets in frontmatter (it is
  injected into the system prompt, so content could inject instructions); names containing
  "claude" or "anthropic" are reserved; YAML is parsed safely (no code execution).
- **Description formula** (p. 11): [what it does] + [when to use it] + [key capabilities].
  Bad: vague ("Helps with projects"), missing triggers, too technical with no user phrasing.
- **Body structure** (p. 12): title, Instructions with numbered steps (exact commands, expected
  output), Examples (user says / actions / result), Troubleshooting (error / cause / solution).
- **Instruction best practices** (p. 13, p. 26): be specific (give the exact script command,
  not "validate the data"); include error handling; point to bundled references explicitly;
  keep SKILL.md focused and move detail to `references/`; put critical instructions at the
  top under "Important/Critical" headers; avoid ambiguous wording.
- **Deterministic beats advisory** (p. 26): for critical validations, bundle a script that
  checks programmatically instead of relying on prose, because code is deterministic and
  language interpretation is not. (Useful bridge to ST04/ST07.)
- **Size limits of thumb** (p. 27): keep SKILL.md under 5,000 words; be wary of having more than
  20-50 skills enabled simultaneously (context degradation); consider skill "packs".
- **Testing levels** (p. 15): manual in Claude.ai; scripted in Claude Code; programmatic via the
  skills API. Pro tip: iterate on one hard task until Claude succeeds, then extract the
  approach into a skill.
- **Three test areas** (pp. 15-16): triggering tests (obvious, paraphrased, and negative
  queries), functional tests (Given/When/Then outputs, API success, edge cases), performance
  comparison vs. baseline (messages, failed calls, tokens).
- **Iteration signals** (p. 17): under-triggering → add detail/keywords to description;
  over-triggering → add negative triggers ("Do NOT use for ..."), narrow scope; execution
  issues → improve instructions, add error handling.
- **skill-creator** skill (pp. 16-17, 29): generates and reviews skills, flags vague
  descriptions / trigger risks, suggests tests; it does NOT run automated test suites or give
  quantitative results.
- **Distribution** (pp. 19-20): individuals upload a zipped folder in Claude.ai (Settings >
  Capabilities > Skills) or place it in the Claude Code skills directory; org admins can deploy
  workspace-wide (guide says shipped Dec 18, 2025). Agent Skills published as an **open
  standard**. API: `/v1/skills` endpoint, `container.skills` parameter on Messages API requests,
  requires the Code Execution Tool beta; works with the Agent SDK.
- **Five patterns** (pp. 22-24): (1) sequential workflow orchestration (explicit ordering,
  dependencies, rollback), (2) multi-MCP coordination (phases, data passing), (3) iterative
  refinement (draft → validation script → loop → finalize; know when to stop), (4)
  context-aware tool selection (decision tree, fallbacks, explain choice), (5) domain-specific
  intelligence (e.g. compliance check before action, audit trail). Framing: problem-first vs.
  tool-first.

## Definitions
| Term | Definition |
|---|---|
| Skill | A folder of instructions (SKILL.md + optional scripts/references/assets) that teaches Claude a repeatable task |
| Progressive disclosure | Loading skill content in three stages (metadata → body → linked files) only as needed |
| Triggering | Claude automatically loading a skill because its description matches the request |
| Negative trigger | Text in the description saying when NOT to use the skill |
| skill-creator | Anthropic skill that drafts and reviews other skills |

## Worked examples
- **Minimal valid skill**: folder `my-skill/` containing `SKILL.md` whose frontmatter is just
  `name: my-skill` and a description containing both what and when, between `---` lines.
- **Fixing over-triggering** (p. 25, paraphrased): a CSV-analysis skill's description adds
  "Do NOT use for simple data exploration (use data-viz skill instead)".
- **Debugging non-triggering** (p. 25): ask Claude "When would you use the X skill?"; it quotes
  the description back, revealing what is missing.
- **Trigger test suite** (p. 15): 3 should-trigger phrasings (including paraphrases) + 3
  should-not-trigger unrelated prompts.

## Common misconceptions / pitfalls
- Naming the file `skill.md` or leaving out `---` delimiters / unclosed quotes → upload errors
  ("Could not find SKILL.md", "Invalid frontmatter", "Invalid skill name"). (p. 25)
- Thinking the body drives triggering: only the description (level 1) is visible before
  loading.
- Adding a README.md inside the skill folder.
- Putting everything in SKILL.md instead of `references/` (slow, degraded responses).
- "Model laziness" fixes ("take your time", "do not skip validation") are noted to work better in
  the user prompt than in SKILL.md. (p. 26)
- Skill loads but MCP calls fail: test the MCP tool directly without the skill; tool names are
  case-sensitive. (p. 26)

## Notable quotes (≤ 2, attributed, with page/section)
- "Code is deterministic; language interpretation isn't." (p. 26, Troubleshooting)

## Conflicts with other sources
- The guide lists `allowed-tools` as a frontmatter field for restricting tool access; Claude
  Code docs (S027) describe it as pre-approving listed tools while the skill is active (not
  restricting others). Check S027 before teaching.
- Field set differs from Claude Code's SKILL.md extensions (e.g. `disable-model-invocation`,
  `user-invocable`, `context: fork`, `agent`, `argument-hint`), which this guide does not
  mention. See S027.
- Name rule "no 'claude'/'anthropic' prefix" (p. 31) vs. "in name" (p. 11): the guide itself is
  slightly inconsistent.

## Usefulness for teaching
Best single source for ST09 design/writing/testing (descriptions, triggering tests, patterns,
troubleshooting). Good exercise material: rewrite bad descriptions, design trigger test suites,
choose a pattern. Light on Claude Code mechanics (paths, slash invocation, forked context):
pair with S027.
