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
