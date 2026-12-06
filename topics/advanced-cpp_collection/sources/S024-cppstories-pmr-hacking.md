---
id: S024
title: "Polymorphic Allocators, std::vector Growth and Hacking"
authors: "Bartlomiej Filipek (C++ Stories)"
type: web
location: "https://cppstories.com/2020/06/pmr-hacking.html"
published: "2020-06 (last updated 2020-06-29)"
accessed: 2026-12-06
reliability: B
subtopics: ["D11 Allocators, PMR"]
---
## Overview
Worked tutorial that uses pmr containers over a stack buffer to observe vector growth, and shows how nested pmr containers share a resource. Includes hooking operator new to see heap fallback.

## Key concepts
- **monotonic_buffer_resource** - bump allocator over a caller-supplied buffer; never frees individual allocations ("it can only grow"); not thread safe; can chain to an upstream resource when the buffer is exhausted.
- **Pool resources** - `synchronized_pool_resource` (thread-safe) and `unsynchronized_pool_resource` manage pools of fixed-size blocks; they also chain to an upstream.
- **Propagation** - elements that are themselves pmr types (e.g. `pmr::string` inside `pmr::vector`) obtain memory from the parent container's resource; short strings may sit in the buffer, long ones go upstream. (The article describes the behaviour but does not name `uses_allocator`; see S012 for the mechanism.)
- **Default resources** - `new_delete_resource()` is the default; `null_memory_resource()` throws bad_alloc on every request, useful to prove "no heap use" in tests.
- **Size cost** - `pmr::string` is larger than `std::string` because it stores a resource pointer.
- **Custom resource** - derive from `memory_resource`; implement do_allocate, do_deallocate, do_is_equal.

## Definitions
| Term | Definition |
|---|---|
| upstream resource | fallback resource used when a pool/monotonic resource runs out |
| propagation | child containers/elements inheriting the parent's memory resource |

## Worked examples
1. `pmr::vector<char>` on a 64-byte stack buffer, pushing 'a'..'z': watch reallocations consume buffer, then fall back.
2. `pmr::vector<pmr::string>` with `reserve(5)`: short strings stored in the buffer, a long string goes to the upstream heap.
3. Hooked `operator new` proves fallback to the heap beyond the buffer.

## Common misconceptions / pitfalls
- A monotonic resource never reuses memory: a vector growing repeatedly wastes the earlier blocks; use `reserve`.
- Resource must outlive containers using it.
- The article's own output comment on the buffer size is inconsistent (32 vs about 16 entries); do not copy the numbers.
- The operator new hooks are illustrative, not production code.

## Notable quotes
None used.

## Conflicts with other sources
S017 uses looser resource names; follow the standard names (S012).

## Usefulness for teaching
D11 main worked example; intermediate. Missing: benchmark data, uses_allocator construction details, thread-safety experiments.
