---
id: S035
title: "Third-party mirrors of LeetCode problem metadata (Zanger67/leetcode-question-data; kaysss/leetcode-problem-set)"
authors: "Zanger67 (GitHub); kaysss (Hugging Face)"
type: web
location: "https://github.com/Zanger67/leetcode-question-data (data/leetcode.json) ; https://huggingface.co/datasets/kaysss/leetcode-problem-set (data.csv)"
published: "snapshot 2026-12-09 (GitHub pushed_at); Hugging Face lastModified 2025-04-13"
accessed: 2026-12-10
reliability: C
subtopics: ["T24 LeetCode problem catalogue"]
---
## Overview
Provenance record for the difficulty / free-status check in S034. leetcode.com itself answered HTTP 403 to automated requests (problem page and /api/problems/algorithms/), so we used these public mirrors instead and did not try to bypass the block. Only facts (number, title, slug, difficulty label, paid-only flag) were read; no statements, editorials or code. Neither mirror's statement text was copied.

## Key concepts
- **Zanger67/leetcode-question-data** — one JSON file (data/leetcode.json, about 4,100 problems at the snapshot) with fields including frontendQuestionId, title, titleSlug, difficulty, paidOnly, acRate, topicTags. GitHub API reports no licence (license: null); description says it is refreshed daily. Used for all 62 problems.
- **kaysss/leetcode-problem-set** — Hugging Face CSV with the same kinds of columns; card licence: MIT; last modified 2025-04-13. Used as a second opinion: all 62 problems were present and agreed on difficulty and free status.
- **Result** — 62 of 62 problems verified by both mirrors; 0 disagreements. Two premium candidates (305, 269) were removed on the basis of the paidOnly flag.
- **What is NOT verified** — constraints, statement wording, current acceptance rate, whether LeetCode has relabelled a problem after 2026-12-09. Re-check manually before publishing constraints.
- **Other candidates seen but not used** — Hugging Face datasets whiskwhite/leetcode-complete and FPEvalRepoPublic/LeetCodeMetaData.

## Definitions
| Term | Definition |
|---|---|
| paidOnly | Flag meaning the problem needs a LeetCode subscription |

## Worked examples
- none

## Common misconceptions / pitfalls
- Mirrors can lag the site; difficulty labels occasionally change.
- A mirror without a licence is not redistributed here; the course should link to leetcode.com, not to the mirror.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
coding-interview S059 labels came from memory; the mirrors are used instead for every problem in S034.

## Usefulness for teaching
Process source only; not for students. Reliability C because third-party.
