---
id: S033
title: "Claude Code GitHub Actions (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/github-actions"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST16 CI/CD & GitHub Actions", "ST15 Headless mode (claude -p, output formats, --json-schema, budget, tool allowlists)", "ST06 Sandboxing, secrets & environment", "ST08 Prompt-injection threat model", "ST11 Plugins & marketplaces", "ST20 Managed policy, data governance, cost & observability"]
---
## Overview
This page covers `anthropics/claude-code-action@v1`: a GitHub Action that runs Claude Code
(built on the Agent SDK) in workflows. It answers `@claude` mentions or runs a fixed `prompt`.
Topics:
- Quick vs manual setup.
- Org rollout and OIDC federation.
- App permissions and who can trigger runs.
- Example workflows: mentions, running a plugin skill for review, cron reports.
- Cost controls, cloud providers, troubleshooting, the input table and the beta → v1 migration.

## Key concepts
- **Quick setup**: run `/install-github-app` in `claude`. It needs `gh auth login`, repo admin
  rights and a **github.com** remote; GitLab/Bitbucket remotes exit with a notice.
  - It installs the Claude GitHub App and offers two workflows (mentions and PR review).
  - It stores a secret: `ANTHROPIC_API_KEY` (API key) or `CLAUDE_CODE_OAUTH_TOKEN` (subscription
    token from `claude setup-token`).
  - It then opens a PR that you merge.
  - Esc stops setup partway through.
- **Manual setup**:
  1. Install the app. The action needs Contents, Issues and Pull requests read/write.
  2. Add a secret.
  3. Copy `examples/claude.yml` into `.github/workflows/`.
  4. Pass the secret as input `anthropic_api_key` or `claude_code_oauth_token`.
- **Org rollout**:
  - Install the app at org level and use an org-level secret.
  - Use a reusable workflow.
  - Prefer an API key over OAuth, because an OAuth token is tied to one person's subscription.
  - **Workload identity federation** (no stored secret) uses inputs
    `anthropic_federation_rule_id` (`fdrl_...`), `anthropic_organization_id`, and optional
    `anthropic_service_account_id` (`svac_...`) and `anthropic_workspace_id` (`wrkspc_...`). It
    needs the job permission `id-token: write`.
- **App permissions**: installing grants the app's whole set (15 entries, including Actions,
  Workflows and Repository hooks read/write); GitHub has no subset acceptance. For least
  privilege, create a custom GitHub App with only Contents/Issues/PRs.
- **Modes**:
  - **Interactive**: no `prompt` input. The action waits for the trigger phrase (`@claude`,
    configurable with `trigger_phrase`) in comments, reviews or new issue title/body.
  - **Automation**: a `prompt` is given. It runs on any event, including `schedule`. Results go
    to the run log by default.
- **Who can trigger** (an injection-relevant guardrail):
  - The triggering user needs **write access**. Exceptions require `allowed_non_write_users`
    plus your own `github_token`.
  - **Bot actors are rejected** unless listed in `allowed_bots`, which prevents loops. This also
    applies to scheduled runs.
- **Tools in automation**: a plain-text prompt gets no shell or GitHub API access until you
  grant tools with `--allowedTools` in `claude_args`. Example: `mcp__github__list_commits`.
- **Skills and plugins**:
  - `prompt: "/skill-name"` (needs a prior `actions/checkout`).
  - Or `plugin_marketplaces` + `plugins` with `/plugin:skill`.
  - In the review example, `--allowedTools "mcp__github_inline_comment__create_inline_comment"`
    must appear in `claude_args`: the action starts that MCP server only when `claude_args`
    names it, even though the skill's `allowed-tools` lists it.
  - `--comment` makes the skill post on the PR.
- **Inputs** (main ones): `prompt`, `claude_args` (any CLI flags), `anthropic_api_key`,
  `claude_code_oauth_token`, `github_token` (if omitted, it acts as the Claude App),
  `plugin_marketplaces`, `plugins`, `settings` (JSON or path), `trigger_phrase`,
  `use_bedrock` / `use_vertex` / `use_foundry` (OIDC to the cloud providers).
- **Costs**: GitHub Actions minutes plus API tokens. Levers:
  - Specific requests and issue templates.
  - A concise CLAUDE.md, since it is read every run.
  - `--max-turns` in `claude_args`.
  - Workflow `timeout-minutes` and GitHub `concurrency`.
- **Beta → v1**:
  - `@beta` → `@v1`.
  - Drop `mode`.
  - `direct_prompt` → `prompt`.
  - `max_turns` / `model` move into `claude_args`.
  - `custom_instructions` → `--append-system-prompt`.

## Definitions
| Term | Definition |
|---|---|
| claude-code-action | Official GitHub Action running Claude Code in workflows |
| Trigger phrase | Mention text (`@claude` default) that wakes interactive mode |
| Automation mode | Run with a fixed `prompt`, no mention required |
| `claude_args` | String of Claude Code CLI flags passed by the action |
| Workload identity federation | OIDC exchange giving API access without a stored key |

## Worked examples
- Mentions workflow:
  - Triggers: `issue_comment` / `pull_request_review_comment` `created`.
  - `if: contains(github.event.comment.body, '@claude')`.
  - Permissions: `contents: write`, `pull-requests: write`, `issues: write`,
    `id-token: write`, `actions: read`.
  - Steps: `actions/checkout@v6` (fetch-depth 1), then `anthropics/claude-code-action@v1` with
    `anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}`.
- Code-review workflow on `pull_request` (opened, synchronize, ready_for_review, reopened):
  - `plugins: "code-review@claude-plugins-official"`.
  - `prompt: "/code-review:code-review --comment ${{ github.repository }}/pull/${{ github.event.pull_request.number }}"`.
- Daily report: `cron: "0 9 * * *"` (UTC) with `claude_args` naming `--model` and two GitHub MCP
  tools.
- `claude_args: "--max-turns 5 --model claude-sonnet-5 --mcp-config /path/to/config.json"`.

## Common misconceptions / pitfalls
- Passing `github_token: ${{ secrets.GITHUB_TOKEN }}`. Commits made with `GITHUB_TOKEN` don't
  trigger other workflows, so CI won't run on Claude's commits; omit it to act as the App.
- `@claude-bot` or `/claude` don't trigger. It must be `@claude` as a whole word.
- Commenters without write access are silently refused.
- Committing keys in YAML instead of Secrets.
- Assuming the app's permissions are only the three the action needs.
- A plain-text automation prompt with no `--allowedTools` can't use shell or GitHub.

## Notable quotes (≤ 2, attributed, with page/section)
- "When you install the app, you accept its full permission set." (GitHub App permissions)

## Conflicts with other sources
- `--max-turns` is recommended here and in the CLI reference (S032) but missing from
  `claude --help` v2.1.318. Verify on the course's version.
- Example model IDs (`claude-opus-5-5`, `claude-sonnet-5`) date from the time of access and
  will change.

## Usefulness for teaching
Primary for ST16. Lab: a fork/sandbox repo with the mentions workflow and a scheduled
`prompt` workflow, then compare least-privilege `claude_args`. ST08 discussion: a PR/issue text
is untrusted input; guardrails are the write-access check, the bot block and tool allowlists.
The Windows student only needs `gh` and a browser, since the runners are Linux.
