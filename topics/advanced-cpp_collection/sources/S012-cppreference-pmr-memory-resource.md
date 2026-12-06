---
id: S012
title: "cppreference: std::pmr (memory_resource, polymorphic_allocator, monotonic and pool resources); Microsoft Learn: <memory_resource>"
authors: "cppreference.com contributors; Microsoft"
type: docs
location: "https://en.cppreference.com/w/cpp/memory/memory_resource ; https://en.cppreference.com/w/cpp/memory/monotonic_buffer_resource ; https://learn.microsoft.com/en-us/cpp/standard-library/memory-resource?view=msvc-170"
published: "living documents"
accessed: 2026-12-06
reliability: A
subtopics: ["D11 Allocators and PMR basics"]
---
## Overview
Reference material for C++17 polymorphic memory resources. cppreference lists the abstract memory_resource interface, the concrete resources, and polymorphic_allocator; the Microsoft page lists the MSVC header contents. Neither is a tutorial.

## Key concepts
- **Classic allocator problem** - the allocator is part of a container's type (vector<int, A>), so containers with different allocators have unrelated types.
- **pmr idea** - std::pmr::polymorphic_allocator<T> holds a pointer to a std::pmr::memory_resource and forwards allocate/deallocate virtually, so std::pmr::vector<int> has one type regardless of the memory strategy. (memory_resource)
- **Provided resources** - new_delete_resource (default behaviour), null_memory_resource (always fails, useful to forbid allocation), monotonic_buffer_resource (bump allocation from a buffer, never frees until destroyed or released, optional upstream), unsynchronized_pool_resource and synchronized_pool_resource (size-class pools). get_default_resource / set_default_resource. (memory_resource, monotonic_buffer_resource)
- **Propagation** - pmr containers use scoped allocation: nested pmr containers (e.g. strings inside a vector) receive the parent's resource on construction (uses-allocator construction).
- **Lifetime rule** - the resource must outlive every container using it; polymorphic_allocator does not own the resource; copy-constructing a pmr container without passing a resource falls back to the default resource, which silently loses the arena.
- **Typical uses** - stack-buffer-backed containers for short-lived work, arena per request/frame, testing allocation counts with a custom resource.

## Definitions
| Term | Definition |
|---|---|
| memory_resource | Abstract class with do_allocate, do_deallocate, do_is_equal |
| polymorphic_allocator | Allocator adaptor that delegates to a memory_resource pointer |
| Arena / monotonic allocation | Allocate by bumping a pointer; free everything at once |

## Worked examples (paraphrased)
- A std::array<byte, 4096> as the buffer for a monotonic_buffer_resource, then a pmr::vector<pmr::string> built from it; observe that the first allocations do not touch the heap.
- Counting resource: a small subclass of memory_resource that counts allocations and forwards upstream.

## Common misconceptions / pitfalls
- Resource destroyed before the container (dangling).
- Monotonic resource never reuses freed memory, so long-running loops grow.
- Mixing std::string and pmr::string (different types).
- Assuming thread safety: unsynchronized resources are not thread safe.

## Notable quotes
- none.

## Conflicts with other sources
none found.

## Usefulness for teaching
D11 only; keep to a half-lesson ("why allocators, how pmr removes the type problem"). Thin: no tutorial or talk reviewed; S006 Chapter 10 (local buffer optimisation, file list only) is a related idea but does not use pmr.
