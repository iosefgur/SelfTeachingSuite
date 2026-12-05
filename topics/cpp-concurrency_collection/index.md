# Concurrency in Modern C++ — Source Index
Updated: 2026-12-04

Scope: C++ only (no POSIX/C), per `docs/proposals/cpp-concurrency.md`. Audience: finished `cpp-for-c-programmers`
(L14 basics). Toolchain: MSVC, Visual Studio 18.x, `/std:c++20`. Built mainly from open web sources; the SELA
slides (S028, S029) are copyrighted and used **only** as a coverage check (never sole support, never copied).
All web sources were fetched on 2026-12-04; anything not confirmed is marked UNVERIFIED in its summary.

## Draft subtopics (= the proposal's 15 day-topics)
| ID | Day-topic |
|---|---|
| D01 | Why concurrency; threads vs tasks; hardware basics (cores, caches, false sharing) |
| D02 | `std::thread` / `jthread`: launch, join/detach, arguments (copies, `std::ref`), ownership, `stop_token` |
| D03 | Data races vs race conditions; `mutex`, `lock_guard`, `unique_lock`, `scoped_lock` |
| D04 | Deadlock: 4 conditions, `std::lock`/`scoped_lock`, lock ordering, `try_lock`, `recursive_mutex` |
| D05 | `condition_variable`: predicate, spurious/lost wakeups; bounded queue (week-1 exam) |
| D06 | `shared_mutex`; `call_once` / static-local init; thread-safe singleton, why DCLP broke |
| D07 | C++20 coordination: `latch`, `barrier`, `counting_semaphore`, `atomic::wait/notify` |
| D08 | Tasks: `async` policies, `future`/`shared_future`, `promise`, `packaged_task`, exceptions across threads |
| D09 | Thread-safe data structures: interface races, coarse vs fine-grained queue and map |
| D10 | Thread pools: work queue, `jthread`-based pool, futures for results, clean shutdown (week-2 exam) |
| D11 | Memory model: happens-before, sequenced-before, synchronizes-with; `volatile` isn't for threads |
| D12 | Atomics and memory order: seq_cst, acquire/release, relaxed; fences; `atomic_ref`; `atomic<shared_ptr>` |
| D13 | Lock-free: CAS loops, lock-free stack, ABA, hazard pointers / RCU (concepts), progress guarantees |
| D14 | Parallel algorithms; performance (Amdahl, false sharing, contention); coroutines (overview); testing/debugging |
| D15 | Best practices (Core Guidelines CP); senders/receivers (C++26 overview); capstone pipeline |

## Sources
| ID | Title | Type | Reliability | Subtopics |
|---|---|---|---|---|
| S001 | cppreference: thread support library; std::thread (ctor/dtor); jthread; stop_token; hardware_destructive_interference_size | docs | A | D01, D02, D05, D08, D14 |
| S002 | cppreference: mutex, recursive_mutex, shared_mutex, unique_lock, scoped_lock, std::lock, call_once | docs | A | D03, D04, D06 |
| S003 | cppreference: std::condition_variable | docs | A | D05 |
| S004 | cppreference: latch, barrier, counting_semaphore, atomic::wait/notify | docs | A | D05, D07 |
| S005 | cppreference: async, future, shared_future, promise, packaged_task | docs | A | D08, D10 |
| S006 | cppreference: std::memory_order; Multi-threaded executions and data races | docs | A | D03, D09, D11, D12, D13 |
| S007 | cppreference: std::atomic, compare_exchange, atomic_thread_fence, atomic_ref, atomic<shared_ptr> | docs | A | D12, D13 |
| S008 | cppreference: execution policies; algorithms library (parallel algorithms) | docs | A | D14 |
| S009 | cppreference: coroutines; execution control library (C++26 senders/receivers) | docs | A | D14, D15 |
| S010 | C++ Core Guidelines, section CP | docs | A | D01-D06, D08-D11, D13-D15 |
| S011 | Working draft (eel.is): [intro.races], [intro.progress], [atomics.order], [depr.atomics.order], [atomics.lockfree], [thread.jthread.class], [stmt.dcl] | docs | A | D02, D03, D06, D11, D12, D13 |
| S012 | Microsoft Learn: `<thread>`, `<atomic>`, `<execution>`, `<future>` async (MSVC notes) | docs | A | D02, D08, D10, D12, D14 |
| S013 | Microsoft Learn: MSVC conformance table; /volatile; /Zc:threadSafeInit; AddressSanitizer | docs | A | D02-D15 (version flags), D06, D11, D14 |
| S014 | Clang ThreadSanitizer documentation | docs | A | D03, D04, D14 |
| S015 | Preshing: reordering caught in the act; weak vs strong models; acquire/release; happens-before; synchronizes-with | web | B | D01, D11, D12 |
| S016 | Preshing: intro to lock-free programming; DCLP is fixed in C++11 | web | B | D06, D13 |
| S017 | McKenney, *Is Parallel Programming Hard...?* v2026.06.21a (ch. 3, 6.3, 7.1, 9.3, 9.5, 10.2, 11.6, 14.2) | book | A | D01, D04, D09, D13, D14 |
| S018 | WG21 P0660R10 Stop Token and Joining Thread | paper | A | D02, D05, D10, D15 |
| S019 | WG21 P2300R10 std::execution | paper | A | D08, D15 |
| S020 | WG21 P2530R3 Hazard Pointers for C++26; P2545R4 RCU | paper | A | D09, D13 |
| S021 | Grimm (Modernes C++): Latches in C++20; Semaphores in C++20 | web | B | D05, D07 |
| S022 | Grimm: Synchronization with Atomics in C++20; Performance comparison of CVs and atomics | web | B | D05, D07, D08, D14 |
| S023 | Grimm: A Lock-Free Stack - simplified and complete implementation | web | B | D09, D13 |
| S024 | Meyers & Alexandrescu, *C++ and the Perils of Double-Checked Locking* (2004) | paper | B | D06, D11 |
| S025 | Shoshany, *A C++17 Thread Pool for High-Performance Scientific Computing* (arXiv / SoftwareX 2024) | paper | B | D08, D10, D14 |
| S026 | Wikipedia: Amdahl's law; Deadlock (computer science) | web | B | D04, D14 |
| S027 | Sutter: atomic<> Weapons (2012); Lock-Free Programming Part II (CppCon 2014) - link only | video | C | D11, D12, D13 |
| S028 | SELA slides, Multithreading Programming Part 3 (local, copyrighted, secondary) | book | B | D02, D03, D05-D08, D11, D12 |
| S029 | SELA slides, Multithreading Programming Part 4 (local, copyrighted, secondary) | book | B | D01, D04, D09, D10, D13-D15 |
| S030 | Williams, Implementing a Thread-Safe Queue using Condition Variables (justsoftwaresolutions.co.uk, 2008) | web | B | D05, D09 (ST07, ST08, ST14) |
| S031 | WG21 P0260R7 C++ Concurrent Queues (2023) | paper | A | D05, D09, D15 (ST08, ST14, ST25) |

## Coverage matrix
Primary = open sources a lesson can be taught from; S028/S029 are listed separately (coverage check only).

| Subtopic | Primary sources | Secondary (SELA) | Examples? | Status |
|---|---|---|---|---|
| D01 Why concurrency, threads vs tasks, hardware | S010 (CP.1, CP.4), S015, S017 (3.1-3.2), S001 (false sharing) | S029 pp. 58-60 | yes | ok (thin on "why concurrency" motivation, see Gaps) |
| D02 thread / jthread / stop_token | S001, S018, S011, S010 (CP.23-26, CP.31-32), S012, S013 | S028 pp. 70-81 | yes | ok |
| D03 Data races; mutex and RAII locks | S002, S006, S011, S010 (CP.2, CP.20, CP.43-44, CP.50), S014 | S028 pp. 82-88 | yes | ok |
| D04 Deadlock | S002, S010 (CP.21-22), S017 (7.1), S026 (Coffman), S014 | S029 pp. 65-68 | yes | ok |
| D05 condition_variable, bounded queue | S003, S010 (CP.42), S022, S018, S001, S004, S021 | S028 pp. 90-96 | yes | ok (bounded queue must be assembled, see Gaps) |
| D06 shared_mutex; call_once / statics; singleton & DCLP | S002, S011 ([stmt.dcl]), S013 (/Zc:threadSafeInit), S010 (CP.110-111), S016, S024 | S028 pp. 56-69 | yes | ok |
| D07 latch, barrier, semaphore, atomic wait | S004, S021, S022, S013 | S028 p. 89 | yes | ok |
| D08 async / future / promise / packaged_task | S005, S010 (CP.60-61), S012, S022, S025, S019 (motivation), S001 | S028 pp. 97-118 | yes | conflict (std::async and thread pools; see Conflicts) |
| D09 Thread-safe data structures | S017 (6.3, 10.2), S023, S010 (CP.3, CP.50), S006 (container guarantee), S020 | S029 pp. 38-42 | partial | thin (interface races) |
| D10 Thread pools | S025, S010 (CP.41, CP.61), S005, S018, S012 | S029 p. 14 | partial | thin (jthread pool shutdown) |
| D11 Memory model; volatile | S006, S011, S015, S010 (CP.8, CP.200), S013 (/volatile), S024, S027 | S028 pp. 9-34 | yes | conflict (volatile on MSVC; SELA claims) |
| D12 Atomics and memory order | S006, S007, S011, S015, S012, S027 | S028 pp. 35-55 | yes | conflict (SELA seq_cst/consume/fence claims) |
| D13 Lock-free, ABA, hazard pointers/RCU, progress | S007, S016, S017 (9.3, 9.5, 14.2), S020, S023, S011 ([intro.progress]), S010 (CP.100-102), S027 | S029 pp. 20-57 | yes | ok |
| D14 Parallel algorithms; performance; coroutines; testing | S008, S012, S013, S014, S017 (3.2, 6.2, 11.6), S026, S001, S009, S010 (CP.9, CP.51-53), S022, S025 | S029 pp. 61-63 | yes | ok |
| D15 Best practices; senders/receivers; capstone | S010, S009, S019, S018, S025 | S029 pp. 64-68 | partial | ok (capstone has no single source; assembled from D05/D10/D02) |

No day-topic has fewer than 2 primary sources.

## Version and MSVC support per feature
Standard per S001/S006/S007/S008/S009; MSVC version per S013 (conformance table); `/std:c++20` features need VS 2019 16.11+.

| Feature | Standard | MSVC (S013) | Available in course Run (`/std:c++20`)? |
|---|---|---|---|
| `thread`, `mutex`, `recursive_mutex`, `lock_guard`, `unique_lock`, `std::lock`, `condition_variable(_any)`, `call_once`, `future`/`promise`/`async`/`packaged_task`, `atomic`, fences | C++11 | yes (pre-VS 2015 baseline; exact row not in table) | yes |
| Thread-safe function-local statics | C++11 | VS 2015, `/Zc:threadSafeInit` on by default | yes |
| `shared_timed_mutex`, `shared_lock` | C++14 | VS 2015 | yes |
| `shared_mutex`, `scoped_lock`, `hardware_*_interference_size`, `is_always_lock_free`, parallel algorithms (`seq/par/par_unseq`) | C++17 | VS 2015.2 / VS 2017 15.3 / 15.7 (not every algorithm parallelized) | yes |
| `jthread`, `stop_token`; `latch`, `barrier`, `counting_semaphore`, `atomic::wait/notify`, `atomic_flag::test` | C++20 | VS 2019 16.9 | yes |
| `atomic_ref`, `execution::unseq`, coroutines | C++20 | VS 2019 16.8 | yes |
| `atomic<shared_ptr>` / `atomic<weak_ptr>` | C++20 | VS 2019 16.7 | yes |
| `atomic<float/double>` | C++20 | VS 2019 16.2 | yes |
| `osyncstream` | C++20 | VS 2019 16.10 | yes |
| `memory_order` scoped enum | C++20 | (part of C++20 atomics; row not listed - UNVERIFIED) | yes (verified by probe 2026-12-04) |
| `std::generator`, `<stdatomic.h>` | C++23 | `/std:c++latest` only | no |
| `memory_order::consume` deprecated | C++26 (discouraged since C++17) | n/a | still compiles; teach as acquire |
| Hazard pointers, RCU, `std::execution` senders/receivers, `fetch_max/min` | C++26 | not in table; probe 2026-12-04: absent (headers missing, `fetch_max` and `just` not members) | no (concepts only) |
| Thread attributes (`name_hint`, `stack_size_hint`) | listed as C++29 on cppreference | no | no |
| ThreadSanitizer | tool | not supported (ASan only, VS 2019 16.9+) | no (concept only) |

## Conflicts (teach the standard/primary statement; name the source)
1. **std::async and thread pools.** S010 CP.61: `std::async` "doesn't use a thread pool". S012: MSVC runs
   `launch::async` tasks on the Windows thread pool (recycled threads, `thread_local` not reset). S028 p. 102: may
   use a pool. Resolution: the standard specifies "as if a new thread" (S005); MSVC deviates. Teach both; never write
   graded code whose output depends on `thread_local` inside `async`.
2. **volatile.** Standard (S006, S011, S010 CP.8/CP.200): no atomicity or ordering. MSVC default `/volatile:ms` on
   x86/x64 gives volatile acquire/release (S013, S006). Teach the standard; warn that "it works on MSVC x64" is a trap.
3. **seq_cst definition.** S028 p. 37 ("no instruction reordering on each core") vs S006/S011 (acquire/release +
   single total order of seq_cst ops; total order need not match happens-before since C++20).
4. **memory_order_consume.** S028 pp. 38/43 present it as usable; S006/S011: discouraged since C++17, deprecated in
   C++26 with the meaning of acquire (Annex D).
5. **acq_rel fence = "full fence".** S028 p. 44 vs S007 (only a seq_cst fence orders StoreLoad).
6. **Atomic visibility.** S028 p. 29 ("flushed and made visible" for any atomic write) vs S006 (relaxed gives no
   ordering).
7. **future::valid() as completion test.** S028 p. 118 vs S005 (`valid()` = has shared state; use `wait_for`).
8. **Cost model of atomics.** S029 p. 21 (cache flush + bus lock) vs S017 3.1.3 (exclusive cache-line ownership,
   pipeline stall). Teach S017.
9. **Thread creation cost.** S029 p. 60 "very cheap" vs S010 CP.41 / S025 (significant; use pools).
10. **DCLP fixability.** S024 (2004): no portable fix; S016/S010/S011: fixed since C++11 (atomics, magic statics).
    Historical, not a live conflict.
11. **Lock ordering technique.** S017 recommends address-ordered acquisition; `std::lock` uses an unspecified
    algorithm (S002). Both avoid deadlock.
12. **TSan overhead numbers.** S014: 5-15x CPU, 5-10x memory; S010 CP.9: 2-20x CPU, 5-10x memory. Do not test numbers.
13. **Standalone fences** (UNVERIFIED, S027 description): Sutter advises tying ordering to specific loads/stores;
    S007/S015 teach fence patterns. Style advice, not a correctness conflict.

## Gaps
- **D09 interface races** (RESOLVED 2026-12-04 by S030 + S031, RR-002 done): previously only S023 (blog, B) stated the "combine top+pop" argument explicitly; S010 CP.50 and S017
  support it indirectly. The classic treatment is in Williams' *C++ Concurrency in Action* (paid; not used). See RR-001.
- **D05 bounded queue**: no single open source gives a complete bounded (capacity-limited) queue with two condition
  variables; lessons must assemble it from S003 + S010 CP.42 (+ S004 semaphores). Original code by the lesson writer,
  verified with `validate --run-code`.
- **D10 jthread-based pool with stop_token shutdown**: S025 covers pool design but not its internals; S018 gives the
  stop_token pattern. The combined design is not in any one source (lesson must derive and test it).
- **D01 motivation**: Sutter's "The Free Lunch Is Over" (gotw.ca) could not be fetched (TLS handshake failure) and was
  dropped; S017 ch. 2-3 and CP.4 cover the motivation adequately.
- **D14 testing on MSVC**: no TSan; testing guidance comes from S017 11.6 (stress-test statistics), S013 (ASan),
  S029 pp. 61-63 (secondary). A stress-test harness pattern for MSVC has no dedicated source.
- **MSVC exact version 18.11**: S013 confirms features by VS 2019 versions and Build Tools 14.50 (VS 2026 18.0); the
  18.11 specifics and any C++26 additions are UNVERIFIED. **Resolved by analyst probe: see "MSVC probe results" below.**
- **Coroutines vs threads**: overview only (S009, S010 CP.51-53) - by design.
- Not read in detail: P2300 beyond the first 100k characters; perfbook ch. 15 (memory ordering) and ch. 10 beyond
  10.2; S027 videos (link only).

## Dropped / not used
- Herb Sutter, "The Free Lunch Is Over" (http://www.gotw.ca/publications/concurrency-ddj.htm): fetch failed (SSL handshake); not verified, dropped.
- cppreference pages `cpp/thread/hazard_pointer` and `cpp/thread/rcu`: 404 at fetch time; replaced by the WG21 papers (S020).
- cppreference copyright page (`Cppreference:Copyright`): 404; licence recorded as CC-BY-SA 3.0/GFDL per the proposal (UNVERIFIED).
- SELA slides Parts 1-2 and `exersizes/`: excluded by the user's decision (C/POSIX, out of scope).
- Williams, *C++ Concurrency in Action*: paid, not in `library/` - not used.

## Analyst decisions (topic-analyst, 2026-12-04)
The plan uses subtopic IDs `ST01`-`ST25` (`plan/subtopics.json`). The draft IDs D01-D15 above are kept for history. Each D-day maps to lesson L## = day ##.

### Subtopic map (D -> ST)
| Day / lesson | Draft | Subtopics |
|---|---|---|
| 1 / L01 | D01 | ST01 Why concurrency, tasks vs threads, hardware |
| 2 / L02 | D02 | ST02 std::thread lifecycle; ST03 jthread and stop_token |
| 3 / L03 | D03 | ST04 Data races vs race conditions; ST05 Mutexes and RAII locks |
| 4 / L04 | D04 | ST06 Deadlock |
| 5 / L05 | D05 | ST07 condition_variable protocol; ST08 Bounded blocking queue (W1 exam) |
| 6 / L06 | D06 | ST09 shared_mutex; ST10 One-time init, singleton, DCLP |
| 7 / L07 | D07 | ST11 C++20 coordination (latch, barrier, semaphores, atomic wait) |
| 8 / L08 | D08 | ST12 async and futures; ST13 promise, packaged_task, exceptions |
| 9 / L09 | D09 | ST14 Thread-safe data structures |
| 10 / L10 | D10 | ST15 Thread pools (W2 exam) |
| 11 / L11 | D11 | ST16 Memory model; volatile |
| 12 / L12 | D12 | ST17 Memory orders; ST18 Fences, atomic_ref, atomic<shared_ptr> |
| 13 / L13 | D13 | ST19 Lock-free and CAS, progress; ST20 ABA and reclamation (hazard pointers/RCU concept) |
| 14 / L14 | D14 | ST21 Parallel algorithms; ST22 Performance; ST23 Testing; ST24 (coroutines part) |
| 15 / L15 | D15 | ST24 (senders part); ST25 Best practices and capstone (W3 + final) |

### Coverage matrix (ST)
"Primary" sources can be taught from. "Secondary" (SELA) is a coverage check only and never the sole support of a tested fact.

| Subtopic | W | Primary sources | Secondary | Examples? | Status |
|---|---|---|---|---|---|
| ST01 Why concurrency; tasks vs threads; hardware | 2 | S010, S017, S015, S001 | S029 | yes | ok |
| ST02 std::thread lifecycle | 3 | S001, S011, S010, S012, S018 | S028 | yes | ok |
| ST03 jthread, stop_token | 3 | S001, S018, S011, S010 | - | yes | ok |
| ST04 Data races vs race conditions | 3 | S006, S011, S010, S015, S014 | S028 | yes | ok |
| ST05 Mutexes and RAII locks | 3 | S002, S010, S006 | S028 | yes | ok |
| ST06 Deadlock | 3 | S026, S017, S002, S010, S014 | S029 | yes | ok (conflict 11 resolved) |
| ST07 condition_variable protocol | 3 | S003, S010, S022, S018, S001 | S028 | yes | ok (S003's example = prerequisite L14's: use new examples) |
| ST08 Bounded blocking queue | 3 | S003, S010, S004, S021, S018, S030, S031 | - | partial | synthesis (original code), backed by S030 (cv queue) + S031 (capacity, close) - RR-002 done |
| ST09 shared_mutex | 2 | S002, S020, S003 | S029 | yes | ok |
| ST10 call_once, statics, singleton, DCLP | 2 | S002, S011, S013, S010, S016, S024 | S028 | yes | ok (conflict 10 resolved) |
| ST11 latch, barrier, semaphores, atomic wait | 3 | S004, S021, S022, S013 | S028 | yes | ok (all features probed) |
| ST12 async and futures | 3 | S005, S010, S012, S019 | S028 | yes | ok (conflicts 1, 7 resolved) |
| ST13 promise, packaged_task, exceptions | 2 | S005, S022, S025, S001 | S028 | yes | ok |
| ST14 Thread-safe data structures | 3 | S023, S030, S031, S017, S010, S006, S002, S020 | S029 | partial | ok: interface races now backed by S030 (B) + S031 (A) - RR-002 done |
| ST15 Thread pools | 3 | S025, S010, S005, S018, S003, S012 | S029 | partial | **flagged: synthesis** (original pool code) |
| ST16 Memory model; volatile | 3 | S006, S011, S015, S010, S013, S024 | S028 | yes | ok (conflicts 2, 6 resolved) |
| ST17 Memory orders | 3 | S006, S011, S015, S007 | S028 | yes | ok (conflicts 3, 4 resolved) |
| ST18 Fences, atomic_ref, atomic<shared_ptr> | 2 | S007, S011, S012, S013, S015 | S028 | yes | ok (conflicts 5, 13 resolved) |
| ST19 Lock-free, CAS, progress | 2 | S007, S016, S017, S011, S023, S010 | S029 | yes | ok (conflict 8 resolved) |
| ST20 ABA, hazard pointers, RCU | 2 | S017, S020, S023, S010 | S029 | yes | ok (concept-only, C++26) |
| ST21 Parallel algorithms | 2 | S008, S012, S013, S006 | - | yes | ok |
| ST22 Performance and scalability | 2 | S026, S017, S001, S025, S022 | S029 | yes | ok (conflict 9 resolved) |
| ST23 Testing and debugging | 2 | S014, S013, S017, S010 | S029 | partial | ok (conflict 12 resolved; harness pattern is original, no dedicated source) |
| ST24 Coroutines vs threads; senders (overview) | 1 | S009, S010, S019 | - | yes | ok (overview by design) |
| ST25 Best practices; capstone | 2 | S010, S018, S025, S003 | S029 | partial | flagged: capstone is synthesis of ST08/ST15/ST03 |

Every subtopic has at least 2 primary sources (reliability A or B). No subtopic is blocked.

### Conflict resolutions (binding for lesson and exam writers)
Rule: test what the standard (or the primary source) guarantees. Give MSVC behaviour as a note. Never test a disputed or machine-specific number. Slide claims that conflict with primary sources may appear only as *wrong* options or as false claims in true/false items.

1. **std::async and thread pools.** Test the standard: `launch::async` runs "as if on a new thread"; the default policy may defer [S005]. CP.61's "no pool" describes that model [S010]. Note that MSVC runs tasks on the Windows thread pool [S012]. The probe confirmed it: 50 sequential `launch::async` tasks ran on 1 thread and 49 saw a stale `thread_local`. Never grade thread ids, thread counts or `thread_local` in tasks. Never ask "does async use a pool?" without saying standard or MSVC.
2. **volatile.** Test the standard: volatile gives no atomicity and no ordering, so a volatile flag is still a data race and UB [S006, S011, S010 CP.8/CP.200]. Note that MSVC's `/volatile:ms` default (x86/x64) adds acquire/release [S013]; the probe's volatile-flag program "worked". Present that as the trap ("it works on MSVC x64" proves nothing), and never use it as gradable code.
3. **seq_cst definition.** Teach seq_cst as acquire/release plus one total order of all seq_cst operations; non-seq_cst accesses may still move [S006, S011]. S028 p. 37 ("no reordering on each core") is a distractor only.
4. **memory_order_consume.** Teach that it is discouraged since C++17, deprecated in C++26 with the meaning of acquire, and that compilers promote it to acquire [S006, S011]. It still compiles under MSVC `/std:c++20` (probe). Never write questions that rely on dependency ordering.
5. **acq_rel fence vs full fence.** Teach that only a `seq_cst` fence orders StoreLoad (a full barrier on x86); an acq_rel fence is acquire plus release [S007, S015]. S028 p. 44 is a distractor only.
6. **Atomic visibility.** Teach that every atomic operation is indivisible and follows one modification order per object, but relaxed operations order nothing else [S006, S011]. S028 p. 29 ("flushed and made visible") is a distractor only.
7. **future::valid().** Teach that `valid()` only means "has a shared state" (false after `get()`, as the probe confirmed). To test completion, use `wait_for(0s) == future_status::ready`; a deferred task returns `deferred` [S005]. S028 p. 118 is a distractor only.
8. **Cost of atomics.** Teach S017 3.1.3: an atomic gets exclusive ownership of the cache line, which may stall the pipeline; there is no cache flush or bus lock. Test ratios and order of magnitude only ("cross-socket CAS costs far more than a local one"), never Table 3.1 numbers.
9. **Thread creation cost.** Teach "not free: amortize it with a pool; avoid oversubscription" [S010 CP.41, S025]. S029 p. 60 ("very cheap") is a distractor only. No numbers.
10. **DCLP fixability.** Treat it as history. The pre-C++11 DCLP was broken (S024: reordered construction/assignment, and volatile doesn't help). Since C++11 it can be fixed with acquire/release atomics [S016, S010 CP.111], but the taught default is a function-local static or `call_once` [S010 CP.110, S011 [stmt.dcl]]. Never test "no portable fix exists" as a current fact.
11. **Lock ordering technique.** Both are valid. Use `scoped_lock` (or `std::lock`) when one site needs several mutexes [S002, S010 CP.21]. Use a documented lock order or hierarchy (address order for same-type locks) as the design rule across sites [S017 7.1]. `std::lock`'s algorithm is unspecified: never test how it works inside.
12. **TSan overhead.** Test only "large CPU and memory overhead, not for production, not available with MSVC" [S014, S013, S010 CP.9]. Never test the numbers (5-15x vs 2-20x).
13. **Standalone fences.** Fence patterns are correct C++ and are taught [S007, S015]. Mention that preferring ordering on the specific load/store is advice attributed to Sutter [S027, link-only, UNVERIFIED]. Never test it.

New points found by the probes (same rule):

14. **Parallel algorithms on MSVC.** `par` *permits* parallelism; the library may run serially, and not every algorithm is parallelized [S008, S013 fn. G]. The probe saw `for_each(par)` use 2 threads on this machine. Never grade speedup, thread counts or element order; grade only `reduce` with `+` over integers.
15. **Implementation-defined values.** On this machine MSVC gives `hardware_destructive_interference_size` = 64, `atomic<shared_ptr>` is not lock-free, and `atomic<int>::is_always_lock_free` is true. A 24-byte struct `atomic` is not lock-free. Use these only as "on this course's MSVC" notes; they are never part of a portable answer or an `expected` output.
16. **barrier completion function.** It runs once per phase on an unspecified participating thread, with the relaxed guarantees of P2588 (feature macro 202302 on MSVC) [S004]. Programs may print from it, but never who ran it.

### MSVC probe results (2026-12-04, Study App runner = `/std:c++20 /EHsc /permissive- /Zc:__cplusplus`)
The compiler is `_MSC_VER` 1951 (`_MSC_FULL_VER` 195136260, toolset 14.51.36231, Visual Studio 18 Community), with `__cplusplus` = 202002. Whether the IDE is exactly "18.11" was not checked; the compiler facts above replace that UNVERIFIED note.

| Feature | Result |
|---|---|
| `jthread`, `stop_token`, `stop_callback`, `condition_variable_any` wait with token | OK (macro 201911) |
| `latch`, `barrier` (+ completion fn), `counting_semaphore`, `binary_semaphore` | OK (201907 / 202302 / 201907) |
| `atomic::wait/notify`, `atomic_flag::test` | OK (201907 / 201907) |
| `atomic_ref` (required_alignment 4 for int), `atomic<double>::fetch_add`, `memory_order::relaxed` | OK (201806, 201711) |
| `atomic<shared_ptr>`, `atomic<weak_ptr>` | OK (201711); not lock-free |
| `execution::seq/par/par_unseq/unseq` with `reduce`, `sort`, `transform_reduce`, `for_each` | OK (`__cpp_lib_execution` 201902, `__cpp_lib_parallel_algorithm` 201603) |
| `hardware_destructive/constructive_interference_size` | OK, 64 / 64 |
| `shared_mutex`, `shared_lock`, `scoped_lock`, `osyncstream`, core coroutines, `memory_order_consume` | OK |
| `std::async` + `thread_local` | Recycled pool thread (see conflict 1) |
| Deadlocking program | Runner status `timeout` after 5 s; output up to the hang is kept |
| C++23 `std::generator`, `<stdatomic.h>`, `<print>` | **Not available** (STL4038: C++23 only) |
| C++26 `atomic::fetch_max`, `<hazard_pointer>`, `<rcu>`, `std::execution::just` (senders) | **Not available** |

### Gap decisions
- **ST14 interface races (RR-001 -> RR-002):** a second source was requested; it is **non-blocking**. Until it is resolved, questions test the reasoning (spot the check-then-act gap between calls, then merge them into one locked operation), cited to S023 + S010 CP.3/CP.50 + S006. They don't test S023-specific API choices (throwing vs `optional`).
- **ST08 bounded queue / ST15 jthread pool:** synthesis is accepted from the listed A/B sources. The code is original and must pass `validate --run-code` several runs in a row. Shutdown uses `stop_token` plus `condition_variable_any` [S018, S001] or a closed flag under the queue mutex [S003].
- **ST23 MSVC stress-test harness:** synthesis is accepted (S017 11.6 statistics + S013 ASan). The harness is a Try-it only, never graded.
- **ST01 motivation:** S010 CP.1/CP.4 + S017 are enough. "The Free Lunch Is Over" stays dropped.
- **Pacing risk:** day 15 (L15 + W3 + final) does not fit 75 min. The plan writer must split it (see `pacing_notes` in `plan/subtopics.json`).

### RR-002 outcome (topic-study-programmer, 2026-12-04)
Both candidates were fetched and verified: **S030** (Williams' free article, reliability B: interface race between
`empty`/`front`/`pop`, `try_pop`/`wait_and_pop`, notify on every push, exception-safe pop) and **S031** (WG21
P0260R7, reliability A: value-based pop, bounded `buffer_queue`, `close()` = reject pushes, drain, then report
closed). RR-001 and RR-002 are closed. ST14 may now test the combined-operation fix itself (not only the
reasoning), and ST08/ST25 cite S030/S031 for the queue protocol and close-and-drain shutdown. Neither source is
compilable C++20 API (Boost 2008 / proposal); all course code stays original.
