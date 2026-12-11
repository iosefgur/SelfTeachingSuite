---
id: S061
title: "OpenDSA (Shaffer, Virginia Tech): Deletion in open addressing; cppreference: std::unordered_map bucket_count, max_load_factor, rehash"
authors: "Clifford Shaffer (OpenDSA hashing chapter); cppreference.com contributors"
type: docs
location: "https://opendsa-server.cs.vt.edu/ODSA/RST/en/Hashing/HashDel.rst ; https://en.cppreference.com/w/cpp/container/unordered_map/bucket_count ; .../max_load_factor ; .../rehash"
published: "unknown (wiki/open textbook)"
accessed: 2026-12-11
reliability: A
subtopics: ["Arrays, strings & hash tables"]
---
## Overview
Answers RR-002. (a) Why deletion in open addressing needs a marker and how tombstones behave; (b) the standard `unordered_map` bucket interface. The OpenDSA page is a textbook source (B/A); cppreference is A. The OpenDSA text was read through a fetch summary of the .rst source.

## Key concepts
- **Naive delete breaks lookups** — searches follow a probe sequence until a key or an empty slot; marking a deleted slot empty makes later keys on that sequence unreachable.
- **Tombstone** — deletion leaves a special marker. Search treats it as occupied and continues; stops only at a truly empty slot or a matching key. Insert may reuse the first tombstone seen, but must keep probing to an empty slot first to rule out a duplicate key.
- **Cost** — tombstones accumulate and lengthen probes (book example: average distance rose from about 1.2 to 1.6, levelling off as inserts reuse them). Remedies: shift records at delete time (policy-dependent) or periodically rehash, which clears tombstones.
- **Backward-shift deletion** — only seen as a one-line mention in a search-result summary of Stanford CS106B slides (Robin Hood hashing); NOT fetched or verified. Keep `[unsourced]` beyond "an alternative that avoids tombstones".
- **`bucket_count()`** — number of buckets, O(1). Related `bucket_size(n)`, `max_bucket_count()`.
- **`load_factor()`** = size()/bucket_count() (defined by the standard; the cppreference sub-page only cross-references it).
- **`max_load_factor()` / `max_load_factor(ml)`** — get/set the threshold; container grows its bucket count automatically when load factor would exceed it. Lower: fewer collisions, more memory; higher: the opposite. The page does not state the default; implementations use 1.0 (do not test the default as a sourced fact).
- **`rehash(count)`** — sets bucket count n with n >= count and n >= size()/max_load_factor(); `count` is only a lower bound; average linear in size(), worst case quadratic; `rehash(0)` forces a rehash (used after temporarily raising max_load_factor). `reserve(n)` is the element-count version.

## Worked examples
cppreference: raise `max_load_factor(10.0f)`, insert 1000 elements with no automatic rehash, set it back to 1.0f and `rehash(0)` once. Probe example for tombstones: keys A,B collide into slots 3,4; delete A; if slot 3 became empty, find(B) wrongly fails; with a tombstone it succeeds (ours, from the explanation).

## Common misconceptions / pitfalls
- "Mark deleted slot empty" is a bug. Tombstones never disappear until rehash. rehash(n) does not mean exactly n buckets.

## Notable quotes
None.

## Conflicts with other sources
None. Supplements S039 (Wikipedia Hash table), where tombstone details were [unsourced].

## Usefulness for teaching
ST03 / L02: replaces the two [unsourced] mentions; tombstone question is testable (difficulty 2). Bucket-interface facts testable except the default max_load_factor.
