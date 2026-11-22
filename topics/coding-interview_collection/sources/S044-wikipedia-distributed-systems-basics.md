---
id: S044
title: "Consistent hashing; CAP theorem; Token bucket"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Consistent_hashing ; https://en.wikipedia.org/wiki/CAP_theorem ; https://en.wikipedia.org/wiki/Token_bucket"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["System design & scalability", "Arrays & strings & hash tables"]
---
## Overview
Three encyclopedia articles that corroborate the system-design concepts in S043 and add precise definitions and history: consistent hashing (for partitioning and caches), the CAP theorem (and PACELC), and the token bucket (the standard rate-limiting algorithm).

## Key concepts
- **Consistent hashing** — with `hash(key) mod N`, changing N remaps almost every key. Instead, hash both keys and servers onto a ring; a key belongs to the next server clockwise. Adding or removing a server moves only the neighbouring keys — on average n/m keys for n keys and m slots. **Virtual nodes** (several ring points per server, the count acting as a weight) even out the load. Introduced by Karger et al. (MIT, 1997) for web caching; used by Akamai, Chord, Amazon Dynamo, Cassandra, Riak. **Rendezvous (HRW) hashing** (1996) is a simpler, more general alternative, increasingly used instead.
- **CAP theorem** — *Consistency* = every read sees the latest write or an error (not the ACID "C"); *Availability* = every request to a non-failing node gets a (possibly stale) answer; *Partition tolerance* = the system keeps working despite lost or delayed messages. Since partitions can't be ruled out, during a partition a system must give up C or A; without a partition it can have both. Conjecture by Brewer (PODC 2000), proved by Gilbert & Lynch (2002). **PACELC** (2010): if there's a Partition, choose A or C; Else, choose Latency or Consistency.
- **Token bucket** — tokens are added at rate r, up to capacity b. A request/packet of size n conforms if at least n tokens are present (then they are removed); otherwise it is non-conforming (drop, queue, or mark it). The long-run rate is ≤ r; bursts are bounded by b. Used for policing and shaping; as a meter it is equivalent to the leaky bucket.

## Definitions
| Term | Definition |
|---|---|
| Virtual node | One of several ring positions owned by a single physical server |
| Partition | Loss or delay of messages between groups of nodes |
| PACELC | An extension of CAP covering the latency/consistency trade-off in normal operation |
| Token bucket | Rate limiter with refill rate r and burst capacity b |

## Worked examples
- Ring: adding a 4th server moves roughly a quarter of the keys (only the arc it takes over), versus nearly all keys with mod-N.
- Token bucket for an API (our application; the article speaks of packets): r = 10 requests/s, b = 20 allows a burst of 20 and then 10/s.

## Common misconceptions / pitfalls
- "Pick any 2 of 3" — Brewer (2012) called this misleading; the trade-off only binds during partitions, and real databases are configurable rather than fixed CP/AP.
- Confusing CAP consistency with ACID consistency, or CAP availability with "high availability".

## Notable quotes (≤ 2, attributed, with page/section)
None recorded.

## Conflicts with other sources
- CTCI S020 (2015) doesn't cover these; no conflict. S043's simplified CAP statement is consistent with the article's partition-time formulation.

## Usefulness for teaching
Definitions source for subtopic 12; consistent hashing also ties back to hash tables (subtopic 3). Exercise: implement a consistent-hash ring in C++20 with `std::map<uint64_t, std::string>` and `lower_bound` (wrap to `begin()`), and a token-bucket class driven by `std::chrono::steady_clock`. Difficulty 2–3.
