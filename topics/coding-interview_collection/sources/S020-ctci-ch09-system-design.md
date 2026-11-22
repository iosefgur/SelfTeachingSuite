---
id: S020
title: "Cracking the Coding Interview, 6th ed. — Chapter 9: System Design and Scalability"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 9"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["System design & scalability", "Problem-solving method", "Trees, heaps, tries & graphs", "Arrays & strings & hash tables", "Interview process, preparation & behavioral"]
---
## Overview
The chapter argues that scalability questions test how you would behave as an engineer at work, not hidden knowledge: scope the problem, talk, draw, find bottlenecks, iterate. It gives two step-by-step recipes (whole-system design, and "algorithm that scales"), a short glossary of building blocks (scaling, load balancing, denormalization/NoSQL, sharding, caching, queues, network metrics, MapReduce), design considerations, one worked example (document search over millions of documents), and 8 open-ended questions with long discussion-style solutions. Aimed at candidates with little distributed-systems experience. Extract lines ~6850–7265 (concepts), 21150–22246 (solutions).

## Key concepts
- **Interview behaviour for design questions** — communicate constantly, go broad before deep, use the whiteboard early, take interviewer concerns seriously and adjust, state assumptions out loud, estimate where data is missing, and stay "in the driver's seat". The process is graded more than the final design. (Ch. 9, "Handling the Questions")
- **System design in 5 steps** — (1) scope the problem: list features/use cases and ask clarifying questions; (2) make reasonable assumptions (e.g. how many new items per day; how stale data may be); (3) draw the major components and walk one request end-to-end, ignoring scale at first; (4) identify the key issues/bottlenecks (e.g. a sudden traffic spike on one item); (5) redesign for those issues and be open about remaining limits. (Ch. 9, "Design: Step-By-Step")
- **Scalable algorithm in 4 steps** — ask questions; "make believe" everything fits on one machine and solve that; "get real": how many machines, how to split data, how a machine finds data held elsewhere; solve those new problems, iterating as each fix introduces new problems. (Ch. 9, "Algorithms that Scale")
- **Vertical vs horizontal scaling** — bigger node (easy, capped) vs more nodes (harder, scales further).
- **Load balancer** — spreads requests across cloned front-end servers that share code and data access, so one overloaded server does not take the system down.
- **Denormalization & NoSQL** — joins get slow at scale; store redundant copies of data to speed up reads, or use a store without joins designed to scale out.
- **Sharding schemes** — *vertical* (by feature: profiles vs messages); *key/hash-based* (`hash(key) mod N`; simple but adding servers forces a reshuffle of almost all data); *directory-based* (a lookup table says where each item lives; flexible, but the table is a single point of failure and a hot spot). Real systems mix schemes.
- **Caching** — an in-memory key/value layer between the application and the data store; can cache query results or rendered objects; cache misses fall through to the store.
- **Asynchronous processing & queues** — move slow work off the request path: precompute (e.g. re-render a "popular posts" page from a job queue, tolerating slight staleness) or tell the user "we'll notify you when done".
- **Networking metrics** — bandwidth (max data per unit time), throughput (actual data per unit time), latency (one-way delay). Conveyor-belt analogy: a wider belt raises bandwidth/throughput but not latency; a shorter belt cuts latency only; a faster belt improves all three. Compression can help throughput; latency is often hard to improve.
- **MapReduce** — the programmer writes Map (emit key/value pairs) and Reduce (combine all values for a key); the framework parallelises.
- **Considerations** — failures everywhere, availability (fraction of time up) vs reliability (probability of staying up for a period), read-heavy (cache) vs write-heavy (queue/batch writes, mind durability), security.
- **No perfect system** — two quite different designs can both be excellent under different assumptions.

## Definitions
| Term | Definition |
|---|---|
| Vertical scaling | Adding resources (RAM, disk, CPU) to an existing node. |
| Horizontal scaling | Adding more nodes. |
| Denormalization | Deliberately storing redundant data to avoid joins and speed reads. |
| Sharding | Splitting data over machines plus a rule/directory telling where each piece is. |
| Bandwidth / throughput / latency | Max transfer rate / actual transfer rate / one-way delay. |
| Availability vs reliability | % of time operational vs probability of being operational over a time interval. |
| Bidirectional BFS | Two breadth-first searches from source and target that stop when they meet. |
| External sort | (used in S021) sort chunks that fit in memory, then merge them. |

## Worked examples
1. **Document search (chapter example)** — goal: find all documents containing every word of a query, called many times, so pre-processing is acceptable. Small case: build an inverted index (word → list of documents) and intersect the lists of the query words. At scale: the index will not fit on one machine; decide whether to partition by word or by document, how results move between machines, and how a machine knows who holds what. One answer: assign alphabetical ranges of words to machines (lookup table is tiny and can be replicated; cost: rebalancing when vocabulary grows); sort the query words, send each machine the words it owns, each machine intersects locally, the caller intersects the partial results.
2. **9.2 Social network shortest path** — model people as graph nodes; use BFS (DFS finds *a* path, not the shortest, and may wander far). Bidirectional BFS explores about 2·k^(q/2) nodes instead of k^q for branching factor k and path length q — e.g. 20,000 vs 100 million for k = 100, q = 4. At scale, friend lists hold IDs, and a lookup maps user ID → machine; batch lookups per machine, shard by geography to reduce cross-machine hops, keep the "visited" mark in a per-search hash table (not in the shared node data, since many searches run at once).
3. **9.4 Duplicate URLs (10 billion)** — estimate ~4 TB; split by `hash(url) mod 4000` into 1 GB files (or 4000 machines) so duplicates land in the same chunk, then dedupe each chunk with an in-memory hash set. Trade-off: one machine (slow, simple) vs many (parallel, but must handle failures).
4. **9.5 Query cache** — single machine: LRU = hash map (query → list node) + doubly linked list (recency order) for O(1) get/put/evict. Many machines: per-machine cache (no network, low hit rate), full replica on all (high hit rate, N× memory and update fan-out), or partition by `hash(query) mod N` (each query cached once; one extra hop). Invalidation: map URL → cached queries, periodic purges, and a global time-out so no entry lives forever; per-topic time-outs as a refinement.
5. **9.6 Sales rank** — scope "rank" (assume last 7 days), accept staleness (hourly for top items, daily for the long tail); keep per-product counters with one column per weekday as a circular buffer plus a total; batch writes through an in-memory buffer + log; avoid per-category joins by storing (product, category) rows and sorting by category then sales; or use log files + MapReduce and an N-way merge of per-category top lists.
6. **Other questions (techniques only)** — 9.1 stock data feed: compare plain files, direct SQL access, XML/JSON over a web service; argue trade-offs (query flexibility, security, client cost). 9.3 web crawler loops: the web is a graph with cycles; mark visited pages, but "same page" is fuzzy, so use content+URL signatures and de-prioritise near-duplicates. 9.7 personal finance manager: write-heavy, asynchronous bank sync via queues, categorisation, budgets, email alerts. 9.8 Pastebin: random URL keys, store documents in files/DB, track analytics separately.

## Problem catalogue
| # | Short name | Technique(s) | Complexity notes | Difficulty (1–3) |
|---|---|---|---|---|
| 9.1 | Stock price feed | API/format trade-offs (files vs SQL vs XML/JSON service) | n/a (design) | 1 |
| 9.2 | Social graph shortest path | BFS, bidirectional BFS, sharding by user ID, batching lookups | O(k^(q/2)) nodes visited | 3 |
| 9.3 | Crawler loop avoidance | Visited set, page signatures, priority queue of URLs | n/a | 2 |
| 9.4 | 10 B duplicate URLs | Back-of-envelope sizing, hash partitioning, per-chunk hash set | O(n) total, 2 passes over disk | 2 |
| 9.5 | Search-result cache | LRU (hash + DLL), cache partitioning, TTL invalidation | O(1) per op | 3 |
| 9.6 | Sales rank by category | Circular-buffer counters, write batching, denormalised table, MapReduce, N-way merge | n/a | 3 |
| 9.7 | Personal finance manager | Async queues, write-heavy design, categorisation pipeline | n/a | 2 |
| 9.8 | Pastebin | Random key generation, storage choice, analytics | n/a | 2 |

## Common misconceptions / pitfalls
- Believing there is a single "correct" or secret answer — the book insists there is not.
- Diving into one algorithm before sketching the whole system.
- Unstated or unreasonable assumptions (100 users/day; infinite memory).
- Mod-N hashing makes adding machines cheap — in fact nearly all keys move (the book does not name consistent hashing; see Gaps).
- Marking "visited" inside shared graph data in a multi-user system.
- Ignoring failures, staleness tolerance, and read/write mix.

## Notable quotes (≤ 2, attributed, with page/section)
- "There are good solutions and bad solutions. There is no perfect solution." — McDowell, Ch. 9 intro.

## Conflicts with other sources
None found within this collection yet. Note: the chapter is from 2015 and uses XML/SOAP examples; modern answers would usually mention JSON/REST, consistent hashing, replication and CAP — corroborate with a newer web source before teaching those terms.

## Usefulness for teaching
Best for subtopic 12 (System design): the 5-step and 4-step recipes are directly teachable as checklists, and 9.2/9.4/9.5 make good guided exercises (graph BFS, hashing/partitioning, LRU which also appears as 16.25 in S025). Difficulty: conceptual, low code. **Gaps:** no consistent hashing, replication/leader election, CAP/consistency models, rate limiting, CDNs, or numbers-everyone-should-know latency table; for a C++ developer, LRU implementation maps to `std::list` + `std::unordered_map<Key, std::list<...>::iterator>` with `splice` for O(1) move-to-front (our mapping).
