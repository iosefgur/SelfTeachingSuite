---
id: S033
title: "C++ Core Guidelines — F.16: pass 'in' parameters by value if cheap, else by reference to const"
authors: "Bjarne Stroustrup, Herb Sutter (editors)"
type: docs
location: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Rf-in"
published: "living document"
accessed: 2026-12-10
reliability: A
subtopics: ["T23 Pass by const reference"]
---
## Overview
Official guideline for passing input parameters. Only the rule summary and the Enforcement thresholds were read; the 'Reason' paragraph and first half of the example were not visible in the fetched excerpts (the page is very large). Second-hand confirmation of the rule via a web search (InformIT, Modern C++ blog, Abseil tip 234).

## Key concepts
- **Rule F.16** — in-parameters that are cheap to copy go by value; others go by reference to const. F.17: in-out parameters by non-const reference.
- **Enforcement thresholds (from the page)** — a by-value parameter larger than 4*sizeof(void*) should be a const reference; a const reference no larger than 2*sizeof(void*) should be passed by value. Other sources quote 'about 2-3 words'; treat as a rule of thumb, not a law.
- **Example from the page** — string by value is potentially expensive; int by value is fine; const int& adds access overhead.
- **In this course (ours)** — vector, string, map and similar containers are passed as const T& in our own helper functions; the LeetCode entry-point signature is fixed by the judge (plan section 3, rule 11).
- **Aliasing note (ours)** — a const reference binds to temporaries but the referred object may change if another path modifies it during the call.

## Definitions
| Term | Definition |
|---|---|
| Cheaply copied | Roughly a few machine words, no heap allocation |

## Worked examples
- void dfs(int u, const std::vector<std::vector<int>>& g, std::vector<char>& seen): graph read-only, seen modified (ours).

## Common misconceptions / pitfalls
- Passing vector<int> by value into a recursive helper: an O(N) copy per call turns O(N) into O(N^2).
- const int& for ints (slower access, no gain).

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
Thresholds differ between sources (4/2 times sizeof(void*) here; 3 times elsewhere); reported as is.

## Usefulness for teaching
Days 1 and 12 (Step 5). Difficulty 1.
