# Coding Interview — Research Requests

Requests are appended here by `topic-analyst` using the `source-research` skill format
(`## RR-###`, `status`, `requested_by`, `subtopic`, `need`, `resolution`).
`topic-researcher` handles them oldest first and only changes their status — requests are never deleted.

<!-- Requests below are non-blocking (3 research rounds done); the course proceeds and flags these areas. -->

## RR-001
status: done
requested_by: topic-analyst
subtopic: ST17 Object-oriented & system design basics (OOD part)
need: "One source independent of CTCI for object-oriented design interviews: a university OOD/design-patterns course page or similar covering composition vs inheritance, SOLID (at least single responsibility and open/closed), and a worked class-design example. Course proceeds without it: L10 teaches only S016's 4-step approach and the LRU cache; no SOLID questions."
resolution: "S060 (JHU-hosted OOSE lecture: SRP, open/closed, Liskov, composition, library-checkout refactor; plus Wikipedia composition over inheritance). Not covered: interface segregation, dependency inversion. Lesson may now test SRP/OCP/composition."

## RR-002
status: done
requested_by: topic-analyst
subtopic: ST03 Arrays, strings & hash tables
need: "A-rated source for (a) deletion under open addressing (tombstones / backward-shift deletion) and (b) the std::unordered_map bucket interface (bucket_count, load_factor, max_load_factor, rehash) on cppreference. Course proceeds: both are [unsourced] mentions in L02 and are not tested."
resolution: "S061: tombstone deletion from OpenDSA (B) and bucket_count/max_load_factor/rehash from cppreference (A). Backward-shift deletion NOT verified (search-snippet mention only); default max_load_factor not stated by cppreference."

## RR-003
status: done
requested_by: topic-analyst
subtopic: ST15 Threads & locks
need: "cppreference (or equally authoritative) pages for std::shared_mutex / shared_lock (reader-writer locks), a bounded producer-consumer queue with condition_variable, std::counting_semaphore, and false sharing (std::hardware_destructive_interference_size). Course proceeds: L09 covers mutex, scoped_lock, condition_variable handshake and atomics only."
resolution: "S062 (shared_mutex/shared_lock, counting_semaphore, false sharing, condition_variable wait with predicate). Bounded queue: cpp-concurrency/S031 (WG21 P0260: fixed capacity, push waits when full, try_push reports full). The condition_variable implementation of it stays our own code."

## RR-004
status: done
requested_by: topic-analyst
subtopic: ST11 Dynamic programming / ST12 Sorting & searching
need: "A source confirming (a) the single-array 0/1 knapsack loop direction (descending capacity) and (b) the O(n log n) LIS by patience sorting with binary search. Course proceeds: L07 shows the 1-D knapsack as 'our derivation, verified by the program' and LIS O(n log n) is mentioned only, never tested."
resolution: "S063: descending capacity loop for 1-D 0/1 knapsack (cp-algorithms) and O(n log n) LIS with binary search + patience sorting (Wikipedia). Rated B, read via fetch summaries."

## RR-005
status: open
requested_by: topic-researcher
subtopic: DP-3 / DP-8 Backtracking generation, longest common prefix, rolling hash
need: "(a) a second source for generating subsets/permutations and pruning (e.g. a university course page; USACO gen-perm URLs returned 404); (b) a source for longest common prefix (vertical scan vs sort-and-compare vs trie) and for rolling hash / repeated-substring detection (Rabin-Karp); (c) manual heap functions std::make_heap/push_heap/pop_heap on cppreference. Course may proceed: these are marked derived in S052/S054."
resolution: "PARTIAL: (a) done - S064 Skiena lecture (subsets, permutations, pruning); (c) done - S066 cppreference make_heap/push_heap/pop_heap; (b) rolling hash / Rabin-Karp sourced in S065 (B) but longest common prefix only from a search-result summary of tutorial sites (C; LeetCode article returned 403) and sort-and-compare LCP and the repeated-substring recipe stay [unsourced]."

## RR-006
status: open
requested_by: topic-researcher
subtopic: Catalogue verification (S059)
need: "Verify LeetCode difficulty labels, free (non-premium) status and URL slugs of the 108 mapped problems against the live site (researcher could not access LeetCode automatically). The reference repo has no licence: do not copy its code."
resolution: ""

## RR-007
status: done
requested_by: topic-analyst
subtopic: ST23 (L16-Q6, tree diameter)
need: "Source for the two-BFS/DFS tree-diameter property: the vertex farthest from any start vertex is an endpoint of a longest path. Currently marked [unsourced] in L16-Q6; only the program is graded."
resolution: "S067: Wu and Chao, Lemma 2 (farthest vertex from any vertex is an endpoint of a diameter; positive-weight trees), with proof. L16-Q6 may cite [S067]."
