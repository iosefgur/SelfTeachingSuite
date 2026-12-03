---
id: S039
title: "anthropics/skills: example Agent Skills, template, spec pointer and plugin marketplace"
authors: "Anthropic (repository contributors)"
type: repo
location: "https://github.com/anthropics/skills"
published: "living repository (main branch as accessed)"
accessed: 2026-12-03
reliability: A
subtopics: ["ST09 Skills & progressive disclosure", "ST11 Plugins & marketplaces", "ST12 Subagents (tools, fork vs fresh context, permission inheritance)", "ST10 MCP servers", "ST15 Headless mode (claude -p, output formats, --json-schema, budget, tool allowlists)"]
---
## Overview
Anthropic's public repository of example skills. Read for this source: the README,
`.claude-plugin/marketplace.json`, `spec/agent-skills-spec.md`, `template/SKILL.md`, and the
structure of `skills/skill-creator/SKILL.md` (485 lines; key sections read). The repository is
also a **Claude Code plugin marketplace**.

## Key concepts
- **Layout**: `skills/` (19 skill folders), `spec/`, `template/`, `.claude-plugin/`, README,
  THIRD_PARTY_NOTICES.
  - The skills are academy-guide, algorithmic-art, brand-guidelines, canvas-design,
    claude-api, discernment-nudge, doc-coauthoring, docx, frontend-design, internal-comms,
    mcp-builder, pdf, pptx, skill-creator, slack-gif-creator, theme-factory,
    web-artifacts-builder, webapp-testing and xlsx.
  - Many are Apache 2.0. The document skills (docx/pdf/pptx/xlsx) power Claude's file
    features and are source-available rather than open source.
  - The README disclaimer: they are for demonstration and education, and Claude's built-in
    behaviour may differ.
- **Spec**: `spec/agent-skills-spec.md` now only points to **agentskills.io/specification**
  (Agent Skills is an open standard).
- **Template**: frontmatter `name: template-skill` and
  `description: Replace with description of the skill and when Claude should use it.`, then
  "# Insert instructions below".
- **README rules**: the frontmatter requires only `name` (lowercase, hyphens) and `description`
  (what it does and when to use it).
- **Marketplace** (`marketplace.json`): name `anthropic-agent-skills`, `owner`, `metadata`.
  - Plugins `document-skills`, `example-skills`, `claude-api`, `academy-guide`, ... Each has
    `"source": "./"`, `"strict": false` and an explicit `skills` array of paths. One repo serves
    several plugins from a shared root.
  - Install: `/plugin marketplace add anthropics/skills`, then
    `/plugin install document-skills@anthropic-agent-skills` (or `example-skills@...`).
- **skill-creator** (current repo version):
  - Workflow: capture intent → interview → write SKILL.md → test prompts in `evals/evals.json`
    → spawn with-skill **and baseline** subagent runs in the same turn → draft assertions →
    record timing (`total_tokens`, `duration_ms`) → grade with `agents/grader.md` to
    `grading.json` → HTML viewer (`eval-viewer/generate_review.py`) → iterate. Blind comparison
    is optional.
  - **Progressive disclosure**: metadata is always in context (~100 words); the body is loaded
    on trigger (**<500 lines ideal**); bundled resources load as needed, and scripts can run
    without being loaded.
  - **Description optimization**: 20 realistic queries (8-10 should-trigger, 8-10
    *near-miss* should-not-trigger), reviewed in `assets/eval_review.html`, then
    `python -m scripts.run_loop --eval-set ... --skill-path ... --model ... --max-iterations 5`.
    It uses a 60/40 train/held-out split and runs each query 3 times.
  - It notes that trivial queries ("read file X") won't trigger skills whatever the
    description says.

## Definitions
| Term | Definition |
|---|---|
| Agent Skills standard | Open spec for skill folders, hosted at agentskills.io |
| `strict: false` | Marketplace entry option used here with an explicit `skills` list (semantics not stated in the files read) |
| Baseline run | Same test prompt run without the skill, for comparison |
| Near-miss negative | Should-not-trigger query sharing keywords with the skill |
| Trigger eval set | JSON list of `{query, should_trigger}` items |

## Worked examples
- Install both bundles in Claude Code: `/plugin marketplace add anthropics/skills` then
  `/plugin install example-skills@anthropic-agent-skills`.
- Minimal skill from the README: `name: my-skill-name` and a description, with sections
  Examples and Guidelines.
- Trigger eval item: `{"query": "the user prompt", "should_trigger": true}`.

## Common misconceptions / pitfalls
- Assuming the demo skills equal Claude's built-in behaviour (the README disclaimer).
- Writing easy negative test queries; near-misses are what test a description.
- Expecting the spec file in the repo to hold the spec (it moved to agentskills.io).
- Running skill-creator's `open /tmp/...` step unchanged on native Windows. It is macOS-style:
  use `start` or `Invoke-Item` on a Windows path.

## Notable quotes (≤ 2, attributed, with page/section)
- "The description field in SKILL.md frontmatter is the primary mechanism that determines
  whether Claude invokes a skill." (skill-creator SKILL.md, Description Optimization)

## Conflicts with other sources
- **S020** (the skills PDF) says skill-creator does not run automated test suites or give
  quantitative results. The current repo version runs baseline comparisons, assertions,
  grading, benchmarks and an automated description-optimization loop. The repo is newer.
- Size guidance differs: S020 says SKILL.md under 5,000 words; skill-creator says under 500
  lines ideal. Docs (S027) cap the listing at 1,536 chars.
- `name` is required per the README and template, while the Claude Code docs (S027) make all
  frontmatter optional in Claude Code (the name defaults to the directory).

## Usefulness for teaching
Primary hands-on material for ST09 (reading real skills: pdf, mcp-builder, webapp-testing)
and a real-world ST11 example of a multi-plugin marketplace from one repo. A lab can run
skill-creator's trigger-eval method on a course skill. On Windows the scripts need Python, and
some steps need tweaks for path and `open` usage.
