---
id: S057
title: "Wikipedia — Greedy algorithm; Dynamic programming (properties and limits)"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Greedy_algorithm ; https://en.wikipedia.org/wiki/Dynamic_programming"
published: "unknown (living pages)"
accessed: 2026-12-08
reliability: B
subtopics: ["Recursion & dynamic programming", "Problem-solving method", "Decision principle 7: DP for optimisation, and its limits"]
---
## Overview
Two encyclopedia articles used for the *limits* of "maximise/minimise ⇒ DP": when greedy is enough, when DP is required, and when neither applies. The DP article was read in its first 100k of 107k characters. Both read through a summarising fetch tool. S017, S036 and S035 hold the worked DP/greedy examples.

## Key concepts
- **DP requires two properties** — optimal substructure (an optimal answer is built from optimal answers to subproblems) and overlapping subproblems (the same subproblems recur, so caching pays; the subproblem space must be small). Without overlap the technique is divide and conquer (mergesort, quicksort). (Wikipedia DP)
- **Top-down vs bottom-up** — memoisation caches a recursion; tabulation fills a table from the smallest subproblem. Fibonacci: exponential naive, O(n) time with memo, O(1) space bottom-up. (Wikipedia DP)
- **Greedy** — take the locally best choice and never revisit it. Per Wikipedia it can be seen as a special case of DP that keeps a single partial solution, and it needs more structure than DP.
- **When greedy is provably right** — matroid / greedoid structure (Edmonds; Korte–Lovász); examples: Kruskal, Prim, Dijkstra, fractional knapsack. No complete characterisation exists.
- **Exchange argument** — assume an optimal solution differs from greedy at the first position, swap in the greedy choice without making it worse, induct.
- **When greedy fails** — Frobenius-type coin problems, TSP (only an approximation), hill climbing stuck at local maxima, 0/1 knapsack (fractional greedy gives ≥ half of optimum).
- **Decision test (ours, combining the above)**: (1) Is a locally best choice provably safe (sorted by end time, smallest first...)? Then greedy. (2) Else do choices interact, with repeated subproblems? Then DP. (3) Else if you must list all solutions, backtracking (S052). "Maximise/minimise" alone does not imply DP: shortest paths with positive weights use Dijkstra (S031), unweighted shortest paths use BFS, intervals use sort+greedy (S035), top-K uses a heap (S050).

## Definitions
| Term | Definition |
|---|---|
| Optimal substructure | Optimal solution contains optimal solutions of subproblems |
| Overlapping subproblems | A naive recursion re-solves the same subproblem many times |
| Matroid | Structure for which the greedy algorithm is optimal on weighted selection problems |

## Worked examples
- Coin change (ours; S036 and the catalogue S059 #322): with denominations {1, 3, 4} and amount 6, greedy takes 4+1+1 (3 coins) while DP finds 3+3 (2 coins). Page-independent arithmetic, verifiable by hand.
- Interval scheduling: greedy by earliest end time is optimal (S035); the weighted version needs DP (our note, unsourced).

## Common misconceptions / pitfalls
- "Optimisation ⇒ DP": check for a greedy or a graph algorithm first.
- Memoising impure functions is invalid. (Wikipedia DP)
- DP table size is the cost: the number of states times the transition cost (ours).
- Wikipedia's greedy article does not cover non-canonical coin systems as a counterexample (checked); use the arithmetic above or S036.

## Notable quotes (≤ 2, attributed, with page/section)
- Feige, quoted in Wikipedia's Greedy algorithm article: greedy is "the ultimate form of dynamic programming, in which only one partial solution is maintained." (paraphrase of the page's quotation as summarised; check wording before reusing)

## Conflicts with other sources
S017 frames DP as "recursion plus caching"; consistent. The proposal's rule 7 ("DP for any maximisation/minimisation") is a heuristic; this source records its limits.

## Usefulness for teaching
Principle 7 limits; difficulty 2–3.
