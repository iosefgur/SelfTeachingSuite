---
id: S043
title: "The System Design Primer"
authors: "Donne Martin and contributors (GitHub repository donnemartin/system-design-primer)"
type: web
location: "https://github.com/donnemartin/system-design-primer (README)"
published: "© 2017 Donne Martin, continuously updated; CC BY 4.0"
accessed: 2026-11-21
reliability: B
subtopics: ["System design & scalability", "Problem-solving method", "Arrays & strings & hash tables", "Interview process, preparation & behavioral"]
---
## Overview
A very widely used open study guide for system-design interviews. The README was read in full (in two parts). It updates CTCI ch. 9 (S020, 2015) with the vocabulary interviewers now expect: CAP, consistency and availability patterns, CDNs, load balancers, replication/sharding, caching strategies, queues and back pressure, plus the latency and powers-of-two tables. It is a community resource (B), so the core definitions are corroborated by S044.

## Key concepts
- **Interview approach (4 steps)** — (1) use cases, constraints, assumptions (users, data volume, requests/s, read:write ratio); (2) high-level design; (3) core components in detail; (4) scale: find bottlenecks, then apply load balancing, horizontal scaling, caching, sharding — and discuss the trade-offs. (Matches S020's recipe.)
- **Performance vs scalability** — slow for one user = a performance problem; fast for one but slow under load = a scalability problem. **Latency vs throughput** — aim for maximum throughput at acceptable latency.
- **CAP** — under a network partition, choose CP (may time out) or AP (may return stale data).
- **Consistency patterns** — weak (memcached, VoIP), eventual (DNS, email; async replication), strong (RDBMS; sync replication).
- **Availability patterns** — fail-over (active-passive with heartbeats, active-active) and replication (master-slave, master-master). Availability "nines": 99.9% ≈ 8 h 45 min downtime per year, 99.99% ≈ 52 min. Components in series multiply availabilities (lower); in parallel raise them.
- **Building blocks** — DNS (TTL caching, weighted/latency/geo routing); CDN (push vs pull); load balancer (L4 vs L7; stateless servers, sessions stored centrally); reverse proxy.
- **Databases** — replication, federation (split by function), sharding (harder joins and rebalancing), denormalization (faster reads, costlier writes), SQL tuning; NoSQL families (key-value, document, wide-column, graph; BASE, usually eventual consistency); when to choose SQL vs NoSQL.
- **Caching** — layers (client, CDN, web server, DB, application: Redis/Memcached). Strategies: **cache-aside** (load on a miss; TTL), **write-through** (synchronous, fresh, slower writes), **write-behind** (asynchronous, risk of loss), **refresh-ahead**. Invalidation is the hard part.
- **Asynchronism** — message queues (RabbitMQ, SQS, Redis), task queues; **back pressure**: cap the queue length, reply HTTP 503, clients retry with exponential backoff.
- **Numbers** — L1 reference 0.5 ns; main memory 100 ns; 4 KB random SSD read 150 µs; datacenter round trip 500 µs; HDD seek 10 ms; California↔Netherlands round trip 150 ms. Sequential reads: HDD ~30 MB/s, SSD ~1 GB/s, memory ~4 GB/s. Powers of two: 2^10 ≈ 1 thousand (KB), 2^20 ≈ 1 million (MB), 2^30 ≈ 1 billion (GB), 2^32 = 4 GB, 2^40 ≈ 1 trillion (TB).

## Definitions
| Term | Definition |
|---|---|
| Sharding | Splitting data across databases by key |
| Federation | Splitting databases by function |
| Cache-aside | The application checks the cache, loads from the DB on a miss and fills the cache |
| Back pressure | Rejecting or limiting work when a queue is full so the system isn't overloaded |

## Worked examples
The README links worked designs (Pastebin, Twitter timeline, web crawler, etc.); these were not read.

## Common misconceptions / pitfalls
- Jumping to components before establishing constraints (step 1).
- Treating "eventual" as "no guarantees".
- Forgetting that series dependencies reduce overall availability.

## Notable quotes (≤ 2, attributed, with page/section)
None recorded.

## Conflicts with other sources
- The CAP framing "pick 2 of 3" in its simplest form is criticised as misleading (Brewer 2012, via S044); the primer's own wording (choose C or A *during a partition*) is the accurate one.
- The latency numbers are approximate and dated; use them for orders of magnitude only.

## Usefulness for teaching
The main modern source for subtopic 12; use with S020 (CTCI's step-by-step recipe) and S044 (definitions). Exercise: design a URL shortener using the 4 steps, with an estimate from the powers-of-two and latency tables. Difficulty 2–3.
