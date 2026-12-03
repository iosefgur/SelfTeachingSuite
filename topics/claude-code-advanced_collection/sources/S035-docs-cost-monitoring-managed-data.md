---
id: S035
title: "Manage costs effectively; Monitoring (OpenTelemetry); Deploy managed settings; Data usage (Claude Code docs)"
authors: "Anthropic"
type: docs
location: "https://code.claude.com/docs/en/costs ; https://code.claude.com/docs/en/monitoring-usage ; https://code.claude.com/docs/en/managed-settings ; https://code.claude.com/docs/en/data-usage"
published: "living docs"
accessed: 2026-12-03
reliability: A
subtopics: ["ST20 Managed policy, data governance, cost & observability", "ST05 Permissions & modes (deny/ask/allow, settings precedence)", "ST06 Sandboxing, secrets & environment", "ST02 Context window & session management (/context, /compact, /clear, /rewind, --resume, plan mode)", "ST14 Agent teams"]
---
## Overview
Four governance pages:
- Cost tracking and reduction (`/usage`, `/insights`, contracted rates, rate-limit sizing,
  token-saving tactics).
- OpenTelemetry export (metrics, logs/events, beta traces) and how managed settings lock it.
- Delivering managed settings (file, MDM/registry, server-managed) and how sources combine.
- Data training, retention, telemetry and cloud data flows.

## Key concepts
### Costs
- **Benchmarks**: about **$13 per developer per active day**, **$150-250 per developer per
  month**, and under $30 per active day for 90% of users (enterprise averages).
- **`/usage`** shows:
  - Session estimated cost and per-model tokens, computed locally at list price unless a
    `modelPricing` table is set. The totals reset on `/clear` since v2.1.211.
  - A `Prompt cache (main)` line (hit %, misses, TTL; main conversation only).
  - On subscription plans, a plan-usage breakdown with recommendations ("Trim CLAUDE.md · 49k
    tokens per request") and heaviest `/loop` tasks. Press `f` to fix (v2.1.305+).
- **`/insights`**: a report on how you work, written to `~/.claude/usage-data/report.html`.
  `/usage-credits` lets you go past plan limits.
- **Org tools**:
  - Console Cost page and workspace spend limits for the API.
  - `modelPricing` (with `multiplier` / `overrides`) to show contracted rates.
  - Per-user TPM/RPM recommendations that fall as team size grows. Example: 200 users × 20k TPM
    = 4M TPM.
  - On Bedrock/Vertex/Foundry, billing is in the cloud console; use OTel or a gateway for
    per-user data.
- **Reduce tokens**:
  - `/clear` between tasks (`/rename` first).
  - Custom compact instructions in CLAUDE.md.
  - Sonnet for most work, Opus for hard reasoning.
  - Disable unused MCP servers; CLI tools (`gh`, `aws`) beat MCP on context.
  - Code-intelligence plugins.
  - Hooks that pre-filter output (e.g. a PreToolUse hook trimming test output to 100 lines).
  - Move CLAUDE.md instructions into skills.
  - Agent teams cost roughly in proportion to team size; shut teammates down.

### Monitoring (OpenTelemetry)
- **Enable**: `CLAUDE_CODE_ENABLE_TELEMETRY=1`.
  - `OTEL_METRICS_EXPORTER` = `otlp` | `prometheus` | `console` | `none`.
  - `OTEL_LOGS_EXPORTER` = `otlp` | `console` | `none`.
  - `OTEL_EXPORTER_OTLP_PROTOCOL` (e.g. `grpc`), `OTEL_EXPORTER_OTLP_ENDPOINT`
    (e.g. `http://localhost:4317`), `OTEL_EXPORTER_OTLP_HEADERS`.
  - Intervals: `OTEL_METRIC_EXPORT_INTERVAL` (default **60000** ms), `OTEL_LOGS_EXPORT_INTERVAL`
    (default **5000** ms).
- **Verify**: look for the `claude_code.session.count` metric. To debug, run
  `claude --debug-file <path>` and look for `[3P telemetry]` errors.
- **Metrics/events named**: `claude_code.session.count`, `claude_code.token.usage`,
  `claude_code.cost.usage`, `claude_code.lines_of_code.count`, `claude_code.commit.count`,
  `claude_code.pull_request.count`. Spans/events include `claude_code.interaction`,
  `claude_code.llm_request`, `claude_code.tool`, `claude_code.tool.execution`,
  `claude_code.tool.blocked_on_user`, `claude_code.hook`.
- **Privacy defaults**: prompt text, tool details and tool content are redacted. Opt in with
  `OTEL_LOG_USER_PROMPTS=1`, `OTEL_LOG_TOOL_DETAILS=1`, `OTEL_LOG_TOOL_CONTENT=1`,
  `OTEL_LOG_ASSISTANT_RESPONSES`. `OTEL_LOG_RAW_API_BODIES` also exists.
- **Traces (beta)** need `CLAUDE_CODE_ENHANCED_TELEMETRY_BETA=1` plus `OTEL_TRACES_EXPORTER`.
  Detailed beta tracing (`ENABLE_BETA_TRACING_DETAILED`, `BETA_TRACING_ENDPOINT`) is for
  debugging only.
- **Admin control**: put the `env` block in managed settings.
  - Claude Code **ignores OTel exporter vars in a repo's `.claude/settings*.json`**.
  - It doesn't pass `OTEL_*` vars to subprocesses (Bash, hooks, MCP).
  - A managed `OTEL_EXPORTER_OTLP_ENDPOINT` / `PROTOCOL` / `HEADERS` removes conflicting
    developer-set per-signal values, which locks the destination.

### Managed settings
- **File locations**:
  - macOS: `/Library/Application Support/ClaudeCode/managed-settings.json`.
  - Linux/WSL: `/etc/claude-code/managed-settings.json`.
  - **Windows: `C:\Program Files\ClaudeCode\managed-settings.json`**.
  - The same folder holds an optional `managed-settings.d/*.json` (merged after the main file,
    alphabetically; use numeric prefixes) and `managed-mcp.json`.
- **Delivery mechanisms**:
  - Server-managed (claude.ai admin console or a Claude apps gateway).
  - MDM/OS policy: macOS domain `com.anthropic.claudecode`; **Windows `HKLM\SOFTWARE\Policies\ClaudeCode`,
    value `Settings` (REG_SZ/REG_EXPAND_SZ) holding the JSON**.
  - File-based: read at startup and reloaded on change.
  - **HKCU** `HKCU\SOFTWARE\Policies\ClaudeCode`: user-writable, so it is **not** an admin
    source; checked every 30 min.
  - Templates for Jamf/Intune/Group Policy are in `anthropics/claude-code/examples/mdm`.
- **Ranking of managed sources**: 1) remote (server-managed/gateway), 2) MDM/HKLM/plist, 3)
  managed files, 4) HKCU.
  - `managedSourcesBehavior`: `"first-wins"` (default) uses the highest source that delivers any
    policy key and ignores the rest. `"merge"` combines them: higher source wins per key, lists
    union, locks take the strictest value.
  - Some keys are read from every admin source anyway, e.g. `allowManagedMcpServersOnly`,
    `sandbox.network.allowManagedDomainsOnly`, and `env`, which is merged per variable.
  - HKCU is never applied beneath an admin document that is present.
- **Where policy applies**: cloud sessions only get server-managed settings, not the device's
  file or MDM. `/status` and `claude doctor` show which source and key are in force.

### Data usage
- **Training**: consumer plans (Free/Pro/Max/Ultra) are trained on only if the user's setting is
  on. Commercial use (Team, Enterprise, API, 3rd-party platforms, Gov) is not trained on unless
  the customer opts in, e.g. through the Development Partner Program.
- **Retention**:
  - Consumer: **5 years** with training on, **30 days** with it off.
  - Commercial: 30 days standard; **ZDR** for qualified Enterprise orgs, enabled per org.
  - **Local transcripts are stored in plaintext under `~/.claude/projects/` for 30 days**
    (`cleanupPeriodDays`).
- **Transport and encryption**: TLS 1.2+ in transit. At rest it depends on the provider (Anthropic
  AES-256, Bedrock KMS, Vertex CMEK).
- **Cloud sessions**: the repo is cloned into an isolated VM. GitHub credentials stay on
  Anthropic servers and are attached by a proxy. All egress goes through an audit proxy.
- **Telemetry and opt-outs**:
  - Usage metrics never include code, prompts or paths; opt out with `DISABLE_TELEMETRY=1`.
  - Error reports are redacted and only on direct-API subscription logins.
  - `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` turns all of these off.
  - `/feedback` (also `/bug`, `/share`) sends the conversation, code included.
  - Surveys: `CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY=1`. The transcript is uploaded only if you
    answer "Yes".
  - With Bedrock/Vertex/Foundry, telemetry, error reporting and bug reporting are off by
    default.

## Definitions
| Term | Definition |
|---|---|
| Managed settings | Admin policy at the top of settings precedence, not overridable by users |
| Server-managed settings | Policy fetched from claude.ai admin console or gateway |
| `managedSourcesBehavior` | `first-wins` vs `merge` across multiple admin sources |
| OTel | OpenTelemetry export of metrics, events/logs and traces |
| ZDR | Zero data retention, an Enterprise per-org arrangement |

## Worked examples
- Minimal policy: `{"permissions": {"deny": ["Read(./.env)", "Read(./secrets/**)"],
  "disableBypassPermissionsMode": "disable"}, "allowManagedPermissionRulesOnly": true}`.
- Managed OTel: `"env": {"CLAUDE_CODE_ENABLE_TELEMETRY": "1", "OTEL_METRICS_EXPORTER": "otlp",
  ... "OTEL_EXPORTER_OTLP_ENDPOINT": "http://collector.example.com:4317"}`.
- Quick local test: `OTEL_METRICS_EXPORTER=console` with `OTEL_METRIC_EXPORT_INTERVAL=10000`.
  PowerShell: `$env:CLAUDE_CODE_ENABLE_TELEMETRY = "1"`.
- `managed-settings.d/10-telemetry.json` plus `20-security.json` for split team ownership.

## Common misconceptions / pitfalls
- Setting OTel vars in a repo's `.claude/settings.json` (they are ignored).
- Treating HKCU policy as tamper-proof.
- Expecting device MDM policy to apply to cloud sessions.
- Believing `/usage` dollar figures equal the bill (list price unless `modelPricing` is set).
- Assuming metrics contain prompts.
- Forgetting that local transcripts are plaintext for 30 days (a secrets concern; see ST06).

## Notable quotes (≤ 2, attributed, with page/section)
- "Metrics never include your code, prompts, or file paths." (data-usage, Telemetry services)

## Conflicts with other sources
- None internal. S023 gives the managed CLAUDE.md path `C:\Program Files\ClaudeCode\CLAUDE.md`,
  the same folder as the managed settings file. The help lists `doctor` and `--debug-file`,
  which matches.

## Usefulness for teaching
Primary for ST20. Windows lab: write a `managed-settings.json` under `C:\Program
Files\ClaudeCode\` (needs admin) that denies `.env` reads and disables bypass, then confirm
with `/status`. A console-exporter OTel run in PowerShell. Cost exercise: read `/usage` and act
on a recommendation.
