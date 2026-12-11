---
id: S065
title: "Rolling hash / Rabin-Karp (cp-algorithms; Wikipedia x2) and longest common prefix approaches (search-result summary only)"
authors: "cp-algorithms contributors; Wikipedia contributors; various tutorial sites"
type: web
location: "https://cp-algorithms.com/string/rabin-karp.html ; https://en.wikipedia.org/wiki/Rabin%E2%80%93Karp_algorithm ; https://en.wikipedia.org/wiki/Rolling_hash ; LCP: LeetCode article https://leetcode.com/articles/longest-common-prefix/ (HTTP 403, not read; only a web-search summary of tutorial sites)"
published: "unknown"
accessed: 2026-12-11
reliability: B
subtopics: ["DP-8 Hash map or trie for common substrings/prefixes", "Arrays, strings & hash tables"]
---
## Overview
RR-005(b). Rolling hash parts are read from fetched pages (B). The longest-common-prefix (LCP) part rests only on a search engine's summary of tutorial sites and is rated C: corroborate before testing.

## Key concepts
- **Rolling hash** — a window hash updatable in O(1) when the window slides: remove outgoing char, add incoming (Wikipedia, Rolling hash).
- **Polynomial hash** — characters are coefficients of a polynomial in base a, arithmetic mod a prime; H = c1*a^(k-1)+...+ck; update: subtract outgoing term, multiply by a, add incoming. Base and modulus strongly affect quality.
- **cp-algorithms form** — prefix hashes with p = 31, m = 10^9+9; window hash compared with pattern hash scaled by p^i; O(|s|+|t|). That page does not discuss collision probability and does not verify matches.
- **Rabin-Karp** — expected O(n) for one pattern, worst case O(mn) with many collisions; verify each hash hit by direct comparison (false positives); k patterns of equal length: hash set of pattern hashes, expected O(n + km).
- **Repeated-substring use** — cp-algorithms only lists "Longest Duplicate Substring" among practice problems without explaining it. The standard recipe (binary search on length + rolling hash + hash set of windows) is derived/`[unsourced]`; the binary-search part connects to S051.
- **LCP of an array of strings (C-rated, unverified)** — horizontal scan (fold LCP pairwise), vertical scan (column by column, stop at first mismatch), divide and conquer, binary search on prefix length, trie walk (follow while a node has one child and is not a word end). Sources agree that scans are simplest for one query and a trie helps repeated queries; quoted complexities vary between sites. Sort-and-compare (compare only the lexicographically smallest and largest strings) was NOT found in any fetched source: `[unsourced]`.

## Definitions
| Term | Definition |
|---|---|
| Rolling hash | hash of a sliding window updated in O(1) |
| False positive | equal hashes, different strings |

## Worked examples
Wikipedia Rabin-Karp: base 256, prime 101 worked example; additive toy variant hash(s[i+1..i+m]) = hash(s[i..i+m-1]) - s[i] + s[i+m] (weak, illustrates the idea only).

## Common misconceptions / pitfalls
Trusting a hash match without verification (cp-algorithms version does); small modulus; negative values after modular subtraction (ours).

## Notable quotes
None.

## Conflicts with other sources
cp-algorithms reports matches on hash equality alone; Wikipedia says verify each hit. Teach verification (or state the collision risk).

## Usefulness for teaching
Subtopic 25 (DP-8): rolling hash is now sourced (B). LCP stays partly `[unsourced]`; RR-005 not fully closed.
