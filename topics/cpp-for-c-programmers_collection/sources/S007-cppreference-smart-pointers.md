---
id: S007
title: "cppreference.com — std::unique_ptr; std::shared_ptr"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/memory/unique_ptr ; https://en.cppreference.com/w/cpp/memory/shared_ptr"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Dynamic memory: new/delete vs malloc/free & smart pointers", "Interoperating with C", "Concurrency basics", "Copy/move semantics & rule of 0/3/5"]
---
## Overview
Reference pages for the two owning smart pointers (weak_ptr covered via shared_ptr's control-block description). Precise semantics, typical uses, and — most relevant to C programmers — the custom-deleter example that wraps a C `FILE*` with `fclose`.

## Key concepts
### unique_ptr (C++11, `<memory>`)
- Owns one object (or array via `unique_ptr<T[]>`, which uses `delete[]` and provides `operator[]`); deletes it on destruction, `reset()` or reassignment; may be empty.
- **Move-only** — not copyable; ownership is transferred with `std::move`; after the move the source is null. A `const unique_ptr` can never give up its object.
- **Custom deleter** — any callable taking the pointer; default is `std::default_delete` (`delete`). Enables wrapping C resources (`FILE*`/`fclose`).
- **Factories** — `std::make_unique<T>(args…)` (C++14), `make_unique_for_overwrite` (C++20).
- **Uses** — exception-safe ownership, passing/returning ownership, containers of polymorphic objects (`vector<unique_ptr<Base>>`), pImpl (works with incomplete types, but `T` must be complete where the destructor/reset is instantiated).
- **Derived→base** — `unique_ptr<D>` converts to `unique_ptr<B>`; deleting then needs a virtual `~B`, else UB (shared_ptr doesn't have this problem because its deleter is captured at construction).
- Long linked lists of `unique_ptr` nodes can overflow the stack on recursive destruction → write an iterative destructor.
- `constexpr`-usable since C++23.
### shared_ptr
- Several owners; object destroyed when the last owning `shared_ptr` is destroyed or reset.
- **Control block** — holds (pointer to) the object, type-erased deleter/allocator, strong count and weak count; freed when the weak count also hits zero.
- **`make_shared`** — one allocation for object + control block (vs two from a raw pointer).
- **Thread safety** — different `shared_ptr` objects (even copies of each other) can be used from different threads; the counts are atomic. Concurrent non-const access to the *same* `shared_ptr` object is a race (use `std::atomic<std::shared_ptr>`); the pointee is not made thread-safe.
- **Aliasing constructor** — share ownership of an object while pointing at a member of it.
- **Pitfall** — constructing a second `shared_ptr` from the same raw pointer → two control blocks → double delete (UB). Copy the `shared_ptr` instead (or use `enable_shared_from_this`).
- Cost: two pointers per `shared_ptr` + control block + atomic count updates.

## Definitions
| Term | Definition |
|---|---|
| Deleter | Callable invoked to release the managed pointer. |
| Control block | Heap structure holding shared/weak counts and deleter for a `shared_ptr` group. |
| weak_ptr | Non-owning observer of a `shared_ptr`-managed object; breaks cycles; `lock()` yields a `shared_ptr` or empty. |
| pImpl | Pointer-to-implementation idiom hiding class internals behind a `unique_ptr<Impl>`. |

## Worked examples
1. **Wrapping a C FILE*:** `void close_file(std::FILE* fp) { std::fclose(fp); }` then `using unique_file_t = std::unique_ptr<std::FILE, decltype(&close_file)>; unique_file_t fp(std::fopen("demo.txt","r"), &close_file);` — `fclose` runs automatically at scope exit.
2. **Ownership transfer:** `auto p = std::make_unique<D>(); auto q = pass_through(std::move(p)); assert(!p);`.
3. **Array form:** `std::unique_ptr<D[]> p(new D[3]);` — three destructor calls at scope exit.
4. **Iterative list destructor:** `while (head) { auto next = std::move(head->next); head = std::move(next); }`.
5. **Multithreaded shared_ptr:** one object shared by three threads; main thread `reset()`s; destructor runs when the last copy goes.

## Common misconceptions / pitfalls
- "`unique_ptr` has runtime overhead like garbage collection" — it is a plain deterministic wrapper (page doesn't quantify size; with an empty deleter it is commonly pointer-sized — corroborate before teaching).
- "`shared_ptr` makes the pointed-to object thread-safe" — only the reference count is.
- "I can make two `shared_ptr`s from the same `new`'d pointer" — UB.
- "`unique_ptr<int>` works for `new int[n]`" — must use `unique_ptr<int[]>` (else `delete` instead of `delete[]`).
- "Default deleter is fine for `malloc`'d memory" — no; supply `free` as deleter.

## Notable quotes (≤ 2, attributed, with page/section)
- "The object is destroyed and its memory deallocated when either of the following happens: the last remaining shared_ptr owning the object is destroyed; the last remaining shared_ptr owning the object is assigned another pointer via operator= or reset()." — cppreference, std::shared_ptr.

## Conflicts with other sources
None found; consistent with S001 R.20–R.24 and S017 (learncpp 22.x).

## Usefulness for teaching
Core for the smart-pointer lesson and for "wrap a C API with RAII" exercises. Intermediate. weak_ptr only covered indirectly (see S001 R.24).
