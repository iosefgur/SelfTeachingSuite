---
id: S034
title: "LeetCode problem catalogue for the 5-step procedure (62 free problems)"
authors: "Compiled by topic-researcher. Problems by LeetCode; difficulty/free status checked against third-party mirrors S035"
type: web
location: "https://leetcode.com/problems/<slug>/ (links per row); metadata mirrors in S035; regrouped from coding-interview S059"
published: "unknown"
accessed: 2026-12-10
reliability: B
subtopics: ["T24 LeetCode problem catalogue","T01 Complexity limits by N","T02 Sorting, binary search, lower_bound/upper_bound","T03 Two pointers","T04 Frequency vector","T05 bitset","T06 Array as its own hash table","T07 Hash and ordered containers","T08 Heap and multiset","T09 Monotonic stack","T10 Prefix sums and XOR","T11 Sliding window and its monotone precondition","T12 BFS and DFS","T13 DSU","T14 Topological sort and DFS colours","T15 Dijkstra","T16 DP 1-D and 2-D","T17 Greedy vs DP","T18 Backtracking","T19 Bitmask enumeration","T20 Binary search on the answer","T21 Fast power, gcd, primality","T22 Signed overflow and integer promotion","T23 Pass by const reference"]
---
## Overview
62 distinct problems that are free (not premium) per the mirrors in S035, regrouped from coding-interview S059 (which sorted 108 problems by the old 10 principles) by the deciding step of the 5-step procedure. Mix: 8 easy / 34 medium / 20 hard = 13% / 55% / 32% (target 10/60/30). Every method has at least 2 problems (matrix below). Task descriptions are our own paraphrases; follow the links for the official statements. Do not copy LeetCode statements, editorials, or code from the unlicensed keineahnung2345 repository (link only).

## Verification status (read this)
- leetcode.com refused automated access (HTTP 403 for the problem page and for its public problem-list API, 2026-12-10). We did not work around this.
- Difficulty, title, slug and free/premium status were taken from two public mirrors (S035): Zanger67/leetcode-question-data (snapshot 2026-12-09) for all 62, cross-checked with kaysss/leetcode-problem-set (Hugging Face, MIT, snapshot 2025-04) where the problem exists there.
- Counts: 62 verified by 2 mirrors, 0 by 1 mirror, 0 unverified. Disagreements between mirrors: 0.
- Not verified at all (any problem): problem constraints, exact statement wording, current acceptance. Constraint remarks in the rows are from the researcher's memory and marked 'check the page'. LeetCode may relabel difficulty over time.
- Problems 305 (Number of Islands II) and 269 (Alien Dictionary) were considered and dropped because the mirrors list them as premium.
- Column 'S059' = the problem also appears in coding-interview S059 (so existing material may be reused).

## Key concepts
- **How to use** — for each lesson give the signal, let the student run Steps 1-5, then compare with 'approach'. 'Trap' rows are where the obvious rule fails (the lesson's required trap).
- **Methods are tagged** with short codes: limits, sort, bsearch, twoptr, freq, bitset, arrayhash, hashmap, orderedmap, heap, multiset, monostack, prefix, xor, window, bfs, dfs, dsu, kahn, colours, dijkstra, dp1, dp2, greedy, backtrack, bitmask, bsanswer, fastpow, gcd, primes, overflow, constref.
- **Step = the step that decides the method** (1 scale, 2 input resources, 3 contradiction/mediator, 4 structure, 5 pre-coding check). Many problems also need a Step 5 check; the trap column says which.

## Definitions
| Term | Definition |
|---|---|
| Signal | Phrase or constraint in the statement that points to a method |
| Trap | A case where the first-choice rule fails or an implementation detail bites |

## Catalogue (sorted by deciding step, then difficulty)


### Step 1 - scale filter

| # | Title | Diff. | Verified | S059 | Method tags | Signal | Approach (our words) | Trap |
|---|---|---|---|---|---|---|---|---|
| [69](https://leetcode.com/problems/sqrtx/) | Sqrt(x) | Easy | verified (2 mirrors) | no | bsanswer,limits,overflow | Integer square root; a monotone yes/no (is mid*mid <= x?) | Binary search the largest integer whose square does not exceed x; or Newton's method. | mid*mid overflows int; compare mid <= x/mid or use long long. |
| [50](https://leetcode.com/problems/powx-n/) | Pow(x, n) | Medium | verified (2 mirrors) | no | fastpow,overflow,limits | x^n with n up to about 2^31; a loop of n steps is too slow | Binary exponentiation in O(log n); for negative n invert x. | n = INT_MIN: -n overflows int, so widen n to long long first. |
| [204](https://leetcode.com/problems/count-primes/) | Count Primes | Medium | verified (2 mirrors) | no | primes,bitset,freq | Count primes below n; trial division per number is O(n sqrt n) | Sieve of Eratosthenes with a bool/bitset array, start crossing at i*i, stop at sqrt(n). | i*i overflows int near the limit; counting primes below n, not up to n. |
| [1442](https://leetcode.com/problems/count-triplets-that-can-form-two-arrays-of-equal-xor/) | Count Triplets That Can Form Two Arrays of Equal XOR | Medium | verified (2 mirrors) | no | xor,prefix,hashmap | Count index triples whose two adjacent parts have equal XOR; limit is small | Equal XOR of the two parts means the whole range XORs to zero; any split point inside works, so a zero-XOR range of length L contributes L-1 triples (check the page for exact indices). O(N^2) fits the limit; a hash map gives O(N). | Step 1 allows quadratic here; do not over-engineer. Index bookkeeping is the usual bug. |
| [1922](https://leetcode.com/problems/count-good-numbers/) | Count Good Numbers | Medium | verified (2 mirrors) | no | fastpow,overflow,limits | Count digit strings of length up to about 10^15 with fixed rules per parity of position; answer modulo 10^9+7 | Each even position has 5 choices and each odd position 4, so the answer is 5^ceil(n/2) * 4^floor(n/2) mod p; use binary exponentiation. | n is a 64-bit value (long long); every multiplication must be reduced modulo p in a 64-bit type; a loop over n cannot finish (Step 1). |
| [2523](https://leetcode.com/problems/closest-prime-numbers-in-range/) | Closest Prime Numbers in Range | Medium | verified (2 mirrors) | no | primes,bitset,freq,limits | Closest pair of consecutive primes inside a range whose upper end is about 10^6 | Sieve up to the right end, then scan primes in [left, right] keeping the smallest gap between neighbours. | 1 is not prime; fewer than two primes means no answer; the closest pair is always two neighbouring primes, so no pair loop is needed. |
| [878](https://leetcode.com/problems/nth-magical-number/) | Nth Magical Number | Hard | verified (2 mirrors) | no | bsanswer,gcd,overflow,limits | N-th number divisible by a or b with huge limits | Binary search x; count = x/a + x/b - x/lcm(a,b); lcm via gcd. | lcm and x overflow int; take the modulus only on the final answer. |

### Step 2 - input resources

| # | Title | Diff. | Verified | S059 | Method tags | Signal | Approach (our words) | Trap |
|---|---|---|---|---|---|---|---|---|
| [35](https://leetcode.com/problems/search-insert-position/) | Search Insert Position | Easy | verified (2 mirrors) | yes | bsearch | Sorted array; position where the target is or would be inserted | This is lower_bound: first index with value >= target (may be n). | Hand-written loop with hi = n-1 misses the answer n; use half-open [lo, hi). |
| [242](https://leetcode.com/problems/valid-anagram/) | Valid Anagram | Easy | verified (2 mirrors) | yes | freq | Two words of lowercase letters; compare multisets of characters | Count letters of one word up, the other down, check all 26 are zero; or sort both. | Assumes a-z; a Unicode follow-up needs a map instead of vector<int>(26). |
| [448](https://leetcode.com/problems/find-all-numbers-disappeared-in-an-array/) | Find All Numbers Disappeared in an Array | Easy | verified (2 mirrors) | no | arrayhash | n values each in 1..n, some repeat; list the absent ones; O(1) extra space | Mark index v-1 by negating (read with abs), then report indices still positive. | Forgetting abs() when reading a value already negated; the list returned is output, not extra space. |
| [1979](https://leetcode.com/problems/find-greatest-common-divisor-of-array/) | Find Greatest Common Divisor of Array | Easy | verified (2 mirrors) | no | gcd | Greatest common divisor of the smallest and largest numbers of an array | Scan for min and max, then call std::gcd (or Euclid). | Computing gcd of every pair is wasted; gcd(0, b) = b. |
| [15](https://leetcode.com/problems/3sum/) | 3Sum | Medium | verified (2 mirrors) | yes | sort,twoptr | Triples summing to zero without repeated triples | Sort; fix the first value; run two pointers on the rest; skip equal neighbours at each level. | Duplicates: skip after finding a hit and for the fixed element; hashing every pair makes de-duplication painful. |
| [34](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/) | Find First and Last Position of Element in Sorted Array | Medium | verified (2 mirrors) | yes | bsearch,sort | Sorted array with duplicates; first and last position of a value | lower_bound for the start, upper_bound - 1 for the end (or equal_range); handle absent value. | Target absent: lower_bound points elsewhere, so verify the element before reporting. |
| [36](https://leetcode.com/problems/valid-sudoku/) | Valid Sudoku | Medium | verified (2 mirrors) | no | bitset,bitmask | 9x9 board partially filled; no repeat in a row, column or box | One 9-bit set per row, column and box; test then set for each filled cell. | Box index is (r/3)*3 + c/3; empty cells ('.') are skipped; validity is not solvability. |
| [167](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) | Two Sum II - Input Array Is Sorted | Medium | verified (2 mirrors) | yes | twoptr | Sorted array, pair with a given sum | Pointers at both ends; sum too small move left pointer, too big move right one. O(N), O(1) space. | Statement uses 1-based indices; the array must be sorted (here it is). |
| [287](https://leetcode.com/problems/find-the-duplicate-number/) | Find the Duplicate Number | Medium | verified (2 mirrors) | yes | arrayhash,constref | n+1 values in 1..n with one duplicate; array must not be modified; O(1) space | Obvious rule: sign marking. It is forbidden here; use Floyd's cycle detection on i -> a[i], or binary search on the value by counting. | Sign marking violates the statement; sorting modifies it too. |
| [438](https://leetcode.com/problems/find-all-anagrams-in-a-string/) | Find All Anagrams in a String | Medium | verified (2 mirrors) | yes | freq,window | Find all start positions where a window is an anagram of a pattern (letters only) | Fixed-size window with two 26-element counts; slide and update one in, one out; or track a mismatch counter. | Comparing 26 counts every step is fine (26·N); resetting counts instead of sliding gives O(N·len). |
| [442](https://leetcode.com/problems/find-all-duplicates-in-an-array/) | Find All Duplicates in an Array | Medium | verified (2 mirrors) | no | arrayhash | Values in 1..n, each appears once or twice; output the repeated values; O(1) extra space | Negate the slot abs(v)-1; if it is already negative, v is a repeat. | Reading with abs(); this modifies the input (allowed here). |
| [4](https://leetcode.com/problems/median-of-two-sorted-arrays/) | Median of Two Sorted Arrays | Hard | verified (2 mirrors) | no | bsearch | Median of two sorted arrays in O(log(min(m,n))) | Binary search the cut position in the shorter array so that left parts are not greater than right parts. | Use sentinels for empty sides; searching the longer array breaks the bound. |
| [37](https://leetcode.com/problems/sudoku-solver/) | Sudoku Solver | Hard | verified (2 mirrors) | no | backtrack,bitmask,bitset,constref | Fill a 9x9 Sudoku | Bitmask per row, column and box; always branch on the empty cell with fewest options; undo on failure. | Plain cell-by-cell search can be slow; pass the board by reference and mutate deliberately. |
| [41](https://leetcode.com/problems/first-missing-positive/) | First Missing Positive | Hard | verified (2 mirrors) | no | arrayhash | Smallest missing positive integer in O(n) time and O(1) space | Answer is within 1..n+1; place each value v in slot v-1 by swapping, or neutralise out-of-range values and mark with signs. | Duplicate values cause infinite swap loops; negatives and zeros corrupt sign marks unless removed first. |
| [42](https://leetcode.com/problems/trapping-rain-water/) | Trapping Rain Water | Hard | verified (2 mirrors) | no | twoptr,monostack,prefix | How much water is trapped between bars | Two pointers: move the side with the lower running maximum and add max - height; alternatives: prefix/suffix maxima, monotonic stack. | Moving the wrong pointer; heights may be zero; sums can be large (use long long if in doubt). |

### Step 3 - contradiction / mediator

| # | Title | Diff. | Verified | S059 | Method tags | Signal | Approach (our words) | Trap |
|---|---|---|---|---|---|---|---|---|
| [1](https://leetcode.com/problems/two-sum/) | Two Sum | Easy | verified (2 mirrors) | yes | hashmap | Find two indices with a given sum; unsorted; indices needed | One pass: look for target-x in an unordered_map from value to index, then insert x. | Inserting before looking up lets one element pair with itself; sorting loses the indices. |
| [303](https://leetcode.com/problems/range-sum-query-immutable/) | Range Sum Query - Immutable | Easy | verified (2 mirrors) | no | prefix | Many sum queries over a fixed array, no updates | Build prefix[n+1]; answer = prefix[r+1] - prefix[l]. | Off-by-one between 0- and 1-based prefix; naive loop is O(N·Q). |
| [496](https://leetcode.com/problems/next-greater-element-i/) | Next Greater Element I | Easy | verified (2 mirrors) | no | monostack,hashmap | Next greater value to the right for each element of a subset array | Run a decreasing stack over the larger array once, store answer per value in a hash map, then look up the query values. | Mapping by index instead of by value: the queries are values, so key the hash map by value. |
| [215](https://leetcode.com/problems/kth-largest-element-in-an-array/) | Kth Largest Element in an Array | Medium | verified (2 mirrors) | yes | heap,sort | K-th largest of an unsorted array | Min-heap of size K (top is the answer), or nth_element for expected O(N). | Heap orientation: K largest -> MIN-heap; sort is simpler but O(N log N). |
| [560](https://leetcode.com/problems/subarray-sum-equals-k/) | Subarray Sum Equals K | Medium | verified (2 mirrors) | yes | prefix,hashmap,window | Count subarrays with sum exactly K; negative numbers allowed | Running prefix sum; count earlier prefixes equal to prefix - K in a hash map seeded with {0:1}. | Sliding window fails with negatives (sum is not monotone in the window). |
| [729](https://leetcode.com/problems/my-calendar-i/) | My Calendar I | Medium | verified (2 mirrors) | no | orderedmap | Insert half-open intervals while rejecting overlaps | Keep a std::map start -> end; lower_bound gives the neighbours; check only the next and previous interval. | Half-open boundaries (end == start is allowed); unordered_map cannot find neighbours. |
| [739](https://leetcode.com/problems/daily-temperatures/) | Daily Temperatures | Medium | verified (2 mirrors) | no | monostack | For each day, wait for a warmer day | Scan keeping a stack of indices with decreasing temperatures; on a warmer day pop and fill the gaps. | Store indices, not values; days never resolved stay 0. |
| [1310](https://leetcode.com/problems/xor-queries-of-a-subarray/) | XOR Queries of a Subarray | Medium | verified (2 mirrors) | no | xor,prefix | Many range-XOR queries on a fixed array | Prefix XOR of size n+1; answer = prefix[r+1] ^ prefix[l]. | XOR is its own inverse; there is no min/max analogue (prefix does not work for range min). |
| [84](https://leetcode.com/problems/largest-rectangle-in-histogram/) | Largest Rectangle in Histogram | Hard | verified (2 mirrors) | no | monostack | Largest rectangle in a histogram | Increasing stack of indices; on a smaller bar pop and compute width from the new stack top. | A sentinel bar of height 0 flushes the stack; width formula after pop; check the area range against int. |
| [220](https://leetcode.com/problems/contains-duplicate-iii/) | Contains Duplicate III | Hard | verified (2 mirrors) | no | multiset,orderedmap,overflow,window | Two values within index distance k and value distance t | Window of the last k values in a std::set; lower_bound(x - t) and check it is <= x + t. | x - t and x + t overflow int (use long long); a set drops duplicates, but a duplicate already answers the question. |
| [239](https://leetcode.com/problems/sliding-window-maximum/) | Sliding Window Maximum | Hard | verified (2 mirrors) | no | monostack,window,heap | Maximum of every window of size k | Monotonic deque of indices in decreasing value; front is the max; drop the front when it leaves the window. | A priority_queue with lazy deletion also works but is O(N log N); store indices not values. |
| [295](https://leetcode.com/problems/find-median-from-data-stream/) | Find Median from Data Stream | Hard | verified (2 mirrors) | yes | heap,multiset | Running median of a stream | Two heaps (max-heap lower half, min-heap upper half) kept within one element; a multiset with a middle iterator is the alternative. | Rebalance after every insert; even count averages two tops, use double. |
| [480](https://leetcode.com/problems/sliding-window-median/) | Sliding Window Median | Hard | verified (2 mirrors) | no | multiset,window | Median of every window of size k | multiset plus an iterator at the median, adjusted on each insert and erase. | Erase by iterator (erase(find(x))), never erase(value): it removes all equal elements; mid iterator needs care with duplicates; sums overflow int. |
| [862](https://leetcode.com/problems/shortest-subarray-with-sum-at-least-k/) | Shortest Subarray with Sum at Least K | Hard | verified (2 mirrors) | no | prefix,monostack,window,overflow | Shortest nonempty subarray with sum at least K; values may be negative | Prefix sums plus a monotonic deque of indices (increasing prefix values). | The positive-only sliding window fails here; prefix sums must be long long. |

### Step 4 - structure

| # | Title | Diff. | Verified | S059 | Method tags | Signal | Approach (our words) | Trap |
|---|---|---|---|---|---|---|---|---|
| [3](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Longest Substring Without Repeating Characters | Medium | verified (2 mirrors) | yes | window,freq | Longest substring without a repeated character | Window with a last-seen position per character (array of 128/256); move left to max(left, last+1). | Moving left backwards when the old occurrence is outside the window. |
| [46](https://leetcode.com/problems/permutations/) | Permutations | Medium | verified (2 mirrors) | yes | backtrack | All orderings of distinct numbers | Place one value per position with a used[] flag; undo on return; or sort and next_permutation. | Forgetting to unmark; copying the current path at the leaf only. |
| [55](https://leetcode.com/problems/jump-game/) | Jump Game | Medium | verified (2 mirrors) | yes | greedy,dp1 | Can you reach the last index with given maximal jump lengths | Track the farthest reachable index; fail if the scan reaches an index beyond it. | A DP over every jump is O(N^2); the greedy reach bound is O(N) and needs no table. |
| [77](https://leetcode.com/problems/combinations/) | Combinations | Medium | verified (2 mirrors) | yes | backtrack | All k-subsets of 1..n | Recurse with a start index so each subset is built in increasing order; stop early when too few numbers remain. | Without the start index you generate permutations and duplicates. |
| [78](https://leetcode.com/problems/subsets/) | Subsets | Medium | verified (2 mirrors) | yes | backtrack,bitmask | All subsets of distinct numbers | Recurse include/skip, or loop masks 0..2^n-1 and read bits. | 1 << n with n >= 31 needs 1LL; the output itself has 2^n entries so N must be small. |
| [131](https://leetcode.com/problems/palindrome-partitioning/) | Palindrome Partitioning | Medium | verified (2 mirrors) | yes | backtrack,constref | Every way to cut a string into palindromes | At each position try each palindromic prefix, recurse on the rest; precompute palindrome flags with a 2-D table. | Passing the string by value in the recursion copies it each call; use const std::string&. |
| [198](https://leetcode.com/problems/house-robber/) | House Robber | Medium | verified (2 mirrors) | yes | dp1,greedy | Maximum sum with no two adjacent picks | dp[i] = max(dp[i-1], dp[i-2] + a[i]); keep two variables. | Picking the larger of each neighbouring pair greedily is wrong. |
| [200](https://leetcode.com/problems/number-of-islands/) | Number of Islands | Medium | verified (2 mirrors) | yes | bfs,dfs | Count connected groups of land in a grid | Flood fill (DFS or BFS) from each unvisited land cell, mark visited. | Deep recursion on a big grid; BFS or an explicit stack avoids it. Marking after pushing, not after popping, avoids duplicates in BFS. |
| [207](https://leetcode.com/problems/course-schedule/) | Course Schedule | Medium | verified (2 mirrors) | yes | kahn,colours,dfs | Prerequisite pairs; can all courses be finished | Kahn: process in-degree-0 courses; finished iff all n are output. Or DFS with three colours. | The question is acyclicity, not the order; isolated courses must be counted. |
| [209](https://leetcode.com/problems/minimum-size-subarray-sum/) | Minimum Size Subarray Sum | Medium | verified (2 mirrors) | no | window | Shortest subarray with sum at least a target; all numbers positive | Grow right, shrink left while the sum stays valid, record the length. | Works only because all numbers are positive; return 0 if no window exists. |
| [322](https://leetcode.com/problems/coin-change/) | Coin Change | Medium | verified (2 mirrors) | yes | dp1,greedy,overflow | Fewest coins for an amount; unlimited coins | dp[a] = 1 + min dp[a-c]; unreachable amounts stay at 'infinity'. | Greedy largest-coin-first fails for some coin sets; INT_MAX + 1 overflows. |
| [435](https://leetcode.com/problems/non-overlapping-intervals/) | Non-overlapping Intervals | Medium | verified (2 mirrors) | yes | greedy,sort | Minimum number of intervals to remove so the rest do not overlap | Sort by end; keep an interval if it starts at or after the last kept end; count the rest as removed. | Sort by end, not start; touching intervals do not overlap. |
| [684](https://leetcode.com/problems/redundant-connection/) | Redundant Connection | Medium | verified (2 mirrors) | no | dsu | An undirected graph that was a tree plus one extra edge; find the edge to remove | Union endpoints edge by edge; the edge whose endpoints are already connected closes the cycle. | DSU detects cycles in UNDIRECTED graphs only; return the last such edge if several qualify (check the page). |
| [743](https://leetcode.com/problems/network-delay-time/) | Network Delay Time | Medium | verified (2 mirrors) | no | dijkstra,heap,overflow | Signal travel times along directed weighted edges; time until all nodes reached | Dijkstra with priority_queue of (dist, node) and lazy deletion; answer is the maximum distance, or -1. | BFS is wrong for weights; INT_MAX + w overflows; unreachable nodes give -1. |
| [802](https://leetcode.com/problems/find-eventual-safe-states/) | Find Eventual Safe States | Medium | verified (2 mirrors) | no | colours,dfs,kahn | Nodes from which every walk ends in a terminal node (directed graph) | DFS with colours: a node on a cycle or reaching one is unsafe; gray hit means unsafe. Or Kahn on the reversed graph. | Memoise results; a gray (in progress) node found again is a cycle; DSU cannot answer this. |
| [875](https://leetcode.com/problems/koko-eating-bananas/) | Koko Eating Bananas | Medium | verified (2 mirrors) | no | bsanswer | Smallest eating speed that finishes all piles within H hours | Binary search the speed; feasibility = sum of ceil(pile/speed) <= H. | Ceiling division; upper bound = max pile; sum may need long long. |
| [1143](https://leetcode.com/problems/longest-common-subsequence/) | Longest Common Subsequence | Medium | verified (2 mirrors) | yes | dp2,constref | Longest common subsequence of two strings | dp[i][j] over prefixes; equal characters extend the diagonal, otherwise the better of two neighbours; rolling rows reduce space. | Subsequence is not substring; pass strings to helpers by const reference. |
| [10](https://leetcode.com/problems/regular-expression-matching/) | Regular Expression Matching | Hard | verified (2 mirrors) | no | dp2 | Does a pattern with '.' and '*' match a whole string | dp[i][j] over prefixes; '*' means zero or more of the PRECEDING element. | Base cases like a*b*; star may remove its preceding element entirely. |
| [51](https://leetcode.com/problems/n-queens/) | N-Queens | Hard | verified (2 mirrors) | yes | backtrack,bitmask,constref | Place n queens so none attack each other | Row by row; keep bitmasks (or sets) for columns and both diagonals; undo on return. | Diagonal indices r-c and r+c; copying the board per call is slow. |
| [76](https://leetcode.com/problems/minimum-window-substring/) | Minimum Window Substring | Hard | verified (2 mirrors) | no | window,freq | Shortest substring containing all required characters with multiplicity | Window with need counts and a 'missing' counter; shrink from the left while still valid. | Validity is monotone (supersets stay valid), which is why the window works; track multiplicity not just presence. |
| [127](https://leetcode.com/problems/word-ladder/) | Word Ladder | Hard | verified (2 mirrors) | yes | bfs | Shortest transformation sequence between words, one letter per step | BFS over words as vertices, neighbours by changing one letter and checking a dictionary set; bidirectional BFS halves the search. | Result counts words, not edges; neighbour generation cost 26·L per word. |
| [312](https://leetcode.com/problems/burst-balloons/) | Burst Balloons | Hard | verified (2 mirrors) | no | dp2 | Burst balloons for maximum coins; neighbours change after each burst | Interval DP: dp[l][r] = best when balloon k is the LAST burst in (l, r); pad with 1 at both ends. O(N^3). | Thinking about the first burst breaks the substructure; N is small so O(N^3) is the target (Step 1). |
| [410](https://leetcode.com/problems/split-array-largest-sum/) | Split Array Largest Sum | Hard | verified (2 mirrors) | yes | bsanswer,dp2,greedy | Split an array into m parts to minimise the largest part sum | Binary search the largest allowed sum with a greedy count of parts; DP also works but is slower. | Lower bound is the maximum element, upper bound the total; long long sums. |
| [778](https://leetcode.com/problems/swim-in-rising-water/) | Swim in Rising Water | Hard | verified (2 mirrors) | no | dijkstra,bsanswer,dsu,heap | Path across a grid minimising the maximum cell value met | Dijkstra with cost = max along the path; or binary search on the answer with BFS; or DSU adding cells in increasing value. | Path cost is a maximum, not a sum; three valid methods, pick by simplicity. |
| [847](https://leetcode.com/problems/shortest-path-visiting-all-nodes/) | Shortest Path Visiting All Nodes | Hard | verified (2 mirrors) | no | bfs,bitmask | Shortest walk that visits every node of a small graph | BFS over states (node, visited mask) from all start nodes at once. | Nodes may be revisited; the state must include the mask; N is tiny so 2^N·N states fit. |
| [992](https://leetcode.com/problems/subarrays-with-k-different-integers/) | Subarrays with K Different Integers | Hard | verified (2 mirrors) | no | window | Count subarrays with exactly K distinct values | atMost(K) - atMost(K-1), each by a sliding window. | 'Exactly K' is not monotone but 'at most K' is; count windows ending at each right end. |

### Step 5 - pre-coding check

| # | Title | Diff. | Verified | S059 | Method tags | Signal | Approach (our words) | Trap |
|---|---|---|---|---|---|---|---|---|

## Method coverage (problem numbers per method tag)

| Method | Count | Problems |
|---|---|---|
| arrayhash | 4 | 41, 287, 442, 448 |
| backtrack | 6 | 37, 46, 51, 77, 78, 131 |
| bfs | 3 | 127, 200, 847 |
| bitmask | 5 | 36, 37, 51, 78, 847 |
| bitset | 4 | 36, 37, 204, 2523 |
| bsanswer | 5 | 69, 410, 778, 875, 878 |
| bsearch | 3 | 4, 34, 35 |
| colours | 2 | 207, 802 |
| constref | 5 | 37, 51, 131, 287, 1143 |
| dfs | 3 | 200, 207, 802 |
| dijkstra | 2 | 743, 778 |
| dp1 | 3 | 55, 198, 322 |
| dp2 | 4 | 10, 312, 410, 1143 |
| dsu | 2 | 684, 778 |
| fastpow | 2 | 50, 1922 |
| freq | 6 | 3, 76, 204, 242, 438, 2523 |
| gcd | 2 | 878, 1979 |
| greedy | 5 | 55, 198, 322, 410, 435 |
| hashmap | 4 | 1, 496, 560, 1442 |
| heap | 5 | 215, 239, 295, 743, 778 |
| kahn | 2 | 207, 802 |
| limits | 5 | 50, 69, 878, 1922, 2523 |
| monostack | 6 | 42, 84, 239, 496, 739, 862 |
| multiset | 3 | 220, 295, 480 |
| orderedmap | 2 | 220, 729 |
| overflow | 8 | 50, 69, 220, 322, 743, 862, 878, 1922 |
| prefix | 6 | 42, 303, 560, 862, 1310, 1442 |
| primes | 2 | 204, 2523 |
| sort | 4 | 15, 34, 215, 435 |
| twoptr | 3 | 15, 42, 167 |
| window | 10 | 3, 76, 209, 220, 239, 438, 480, 560, 862, 992 |
| xor | 2 | 1310, 1442 |

## Common misconceptions / pitfalls
- Every 'Trap' cell is a teachable counter-example: 287 (sign marking forbidden), 560 and 862 (sliding window fails with negatives), 322 (greedy fails), 480 (erase by value removes all equal elements), 684 (DSU is undirected only), 743 (BFS on weights), 1922/50/69/220/878 (overflow), 131 (copy instead of const reference), 778 (cost is a maximum, three methods apply).
- Difficulty labels are the site's and may drift; the course mix should be recomputed from S035 data if lessons swap problems.

## Notable quotes (≤ 2, attributed, with page/section)
- none.

## Conflicts with other sources
- coding-interview S059 labelled several of these from memory; where S059 and the mirrors disagree, the mirrors win (checked for the problems above only). S056/S001 and the plan table differ slightly on the N^2 limit (7500 vs ~5000).

## Usefulness for teaching
Backbone for all 11 lessons and both reviews. Gaps: no constraint values were verified; const-reference has no problem of its own (it is an implementation habit shown in rows tagged constref); recommend that the analyst re-open the pages manually (links above) before fixing constraints in questions.
