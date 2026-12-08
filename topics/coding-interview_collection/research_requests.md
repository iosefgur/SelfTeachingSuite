# Coding Interview — Research Requests

Requests are appended here by `topic-analyst` using the `source-research` skill format
(`## RR-###`, `status`, `requested_by`, `subtopic`, `need`, `resolution`).
`topic-researcher` handles them oldest first and only changes their status — requests are never deleted.

<!-- Requests below are non-blocking (3 research rounds done); the course proceeds and flags these areas. -->

## RR-001
status: open
requested_by: topic-analyst
subtopic: ST17 Object-oriented & system design basics (OOD part)
need: "One source independent of CTCI for object-oriented design interviews: a university OOD/design-patterns course page or similar covering composition vs inheritance, SOLID (at least single responsibility and open/closed), and a worked class-design example. Course proceeds without it: L10 teaches only S016's 4-step approach and the LRU cache; no SOLID questions."
resolution: ""

## RR-002
status: open
requested_by: topic-analyst
subtopic: ST03 Arrays, strings & hash tables
need: "A-rated source for (a) deletion under open addressing (tombstones / backward-shift deletion) and (b) the std::unordered_map bucket interface (bucket_count, load_factor, max_load_factor, rehash) on cppreference. Course proceeds: both are [unsourced] mentions in L02 and are not tested."
resolution: ""

## RR-003
status: open
requested_by: topic-analyst
subtopic: ST15 Threads & locks
need: "cppreference (or equally authoritative) pages for std::shared_mutex / shared_lock (reader-writer locks), a bounded producer-consumer queue with condition_variable, std::counting_semaphore, and false sharing (std::hardware_destructive_interference_size). Course proceeds: L09 covers mutex, scoped_lock, condition_variable handshake and atomics only."
resolution: ""

## RR-004
status: open
requested_by: topic-analyst
subtopic: ST11 Dynamic programming / ST12 Sorting & searching
need: "A source confirming (a) the single-array 0/1 knapsack loop direction (descending capacity) and (b) the O(n log n) LIS by patience sorting with binary search. Course proceeds: L07 shows the 1-D knapsack as 'our derivation, verified by the program' and LIS O(n log n) is mentioned only, never tested."
resolution: ""

## RR-005
status: open
requested_by: topic-researcher
subtopic: DP-3 / DP-8 Backtracking generation, longest common prefix, rolling hash
need: "(a) a second source for generating subsets/permutations and pruning (e.g. a university course page; USACO gen-perm URLs returned 404); (b) a source for longest common prefix (vertical scan vs sort-and-compare vs trie) and for rolling hash / repeated-substring detection (Rabin-Karp); (c) manual heap functions std::make_heap/push_heap/pop_heap on cppreference. Course may proceed: these are marked derived in S052/S054."
resolution: ""

## RR-006
status: open
requested_by: topic-researcher
subtopic: Catalogue verification (S059)
need: "Verify LeetCode difficulty labels, free (non-premium) status and URL slugs of the 108 mapped problems against the live site (researcher could not access LeetCode automatically). The reference repo has no licence: do not copy its code."
resolution: ""

## RR-007
status: open
requested_by: topic-analyst
subtopic: ST23 (L16-Q6, tree diameter)
need: "Source for the two-BFS/DFS tree-diameter property: the vertex farthest from any start vertex is an endpoint of a longest path. Currently marked [unsourced] in L16-Q6; only the program is graded."
resolution: ""
