---
id: S007
title: "std::atomic; compare_exchange_weak/strong; std::atomic_thread_fence; std::atomic_ref; std::atomic<std::shared_ptr> (cppreference.com)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/atomic/atomic ; .../atomic/atomic/compare_exchange ; .../atomic/atomic_thread_fence ; .../atomic/atomic_ref ; https://en.cppreference.com/w/cpp/memory/shared_ptr/atomic2"
published: "living wiki"
accessed: 2026-12-04
reliability: A
license: "CC-BY-SA 3.0 / GFDL (see S001 note)."
subtopics: ["D12 Atomics and memory order: fences, atomic_ref, atomic<shared_ptr>", "D13 Lock-free: CAS loops, lock-free stack push"]
---
## Overview
API reference for `<atomic>`: what types may be atomic, the operation kinds, CAS semantics and
the weak/strong choice, the three fence synchronization patterns, atomic views of plain objects,
and the C++20 atomic shared pointer.

## Key concepts
- **std::atomic<T>** (C++11): T must be trivially copyable, copy/move constructible and assignable, not
  cv-qualified. Not copyable or movable itself. Specializations: integral (`fetch_add/sub/and/or/xor`), pointer
  (`fetch_add/sub`), floating point (C++20), `shared_ptr`/`weak_ptr` (C++20), `fetch_max/min` (C++26).
  Operation kinds: load, store, read-modify-write (RMW always reads the latest value in modification order).
  `is_lock_free()`; `is_always_lock_free` (C++17); `wait`/`notify_*` (C++20). Example: 10 threads x 10000
  increments - atomic counter 100000, plain `int` unpredictable (data race, UB).
- Not stated on the atomic page (from the standard / S012): operations default to `seq_cst`; `atomic_flag`
  is the type guaranteed lock-free (S012 confirms "always lock-free").
- **compare_exchange**: atomically compares the value representation (bitwise, like `memcmp`) with `expected`;
  if equal stores `desired` (RMW), else loads the current value into `expected`. Returns true on success.
  Two orders: `success` (RMW) and `failure` (load); failure must not be stronger than success. **weak** may fail
  spuriously (LL/SC hardware), use it in loops; **strong** when not looping, or when T has padding or several
  representations of one value.
- **atomic_thread_fence**: release/acquire/acq_rel/seq_cst fences give fence-atomic, atomic-fence and
  fence-fence synchronization (each needs an atomic object read/written in between, any order). A release fence
  is stronger than a release store: it keeps all prior accesses before **all** later stores. On x86-64 fences
  emit no instructions except `seq_cst`.
- **std::atomic_ref<T>** (C++20, `__cpp_lib_atomic_ref` 201806L): applies atomic operations to a non-atomic
  object. While any `atomic_ref` to an object exists, access it only through `atomic_ref`s; the object must
  outlive them; alignment must meet `required_alignment` (may exceed `alignof(T)`). Copyable; assignment stores
  a value, does not rebind.
- **atomic<shared_ptr<T>>** (C++20, `__cpp_lib_atomic_shared_ptr` 201711L): makes the pointer and its ownership
  atomic, **not** the pointee. Replaces the free `std::atomic_load/store(shared_ptr*)` functions, deprecated in
  C++20. Whether it is lock-free is implementation-specific (often not; UNVERIFIED for MSVC).

## Definitions
| Term | Definition |
|---|---|
| RMW | Read-modify-write: one indivisible read and write (exchange, fetch_add, CAS) |
| spurious failure | `compare_exchange_weak` returning false although the values were equal |
| fence | Ordering point not tied to one atomic object |

## Worked examples
- Lock-free stack `push`: `new_node->next = head.load(relaxed)`, then
  `while (!head.compare_exchange_weak(new_node->next, new_node, release, relaxed));` - on failure
  `new_node->next` is refreshed automatically (compare_exchange page). The page notes older compilers
  (MSVC before 2014-03-17) mis-compiled this direct form.
- Fence-fence: thread A writes three `data[]` strings, release fence, relaxed stores to `arr[]`; thread B relaxed
  loads, acquire fence, then reads `data[v]` safely.
- Mailbox scan: relaxed loads of 32 receiver ids, acquire fence only on the matching box.

## Common misconceptions / pitfalls
- `compare_exchange` compares with `operator==` - it is bitwise.
- `atomic<shared_ptr<T>>` makes `*p` thread-safe - it does not.
- `atomic_ref` lets you mix atomic and plain accesses concurrently - forbidden while refs exist.
- Using weak CAS without a loop.
- Assuming every `atomic<T>` is lock-free - check `is_always_lock_free`.

## Notable quotes (≤ 2, attributed, with page/section)
- "When a compare-and-exchange is in a loop, compare_exchange_weak will yield better performance on some platforms." (compare_exchange, Notes)

## Conflicts with other sources
- S028 (SELA Part 3 p. 44) calls an `acq_rel` fence a "full fence"; this source distinguishes acq_rel (acquire +
  release) from seq_cst fences, and only seq_cst emits a full barrier on x86. Teach this source.

## Usefulness for teaching
Primary for D12 and the CAS part of D13. The CAS-loop stack push is the standard first lock-free example.
