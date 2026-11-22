---
id: S023
title: "Cracking the Coding Interview, 6th ed. — Chapter 12: C and C++"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 12"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["C/C++ interview questions", "Object-oriented design", "Arrays & strings & hash tables", "Bit manipulation", "Linked lists", "Trees, heaps, tries & graphs", "Testing"]
---
## Overview
A syntax refresher for candidates who list C++ on their CV — classes and inheritance, constructors/destructors, virtual functions, virtual destructors, default arguments, operator overloading, pointers and references, pointer arithmetic, templates — followed by 11 classic C/C++ questions: last K lines, reversing a C string, hash table vs `std::map`, how virtual functions work (vtables), shallow vs deep copy, `volatile`, why base destructors are virtual, deep-copying a pointer graph, writing a reference-counted smart pointer, aligned malloc/free, and a single-malloc 2D array. The code is pre-C++11 style (raw `new`/`delete`, `malloc` inside a template, `void main`, `using namespace std`), so for this course every answer needs a modern C++20 restatement — given below as "our mapping". Extract lines ~7933–8352 (concepts; some code blocks are truncated in the extract), 23572–24249 (solutions).

## Key concepts
- **Classes and access** — members of a `class` are private by default; `public:` opens them. (Ch. 12, "Classes and Inheritance") Our note: for `struct` the default is public — the only difference between the two keywords, plus default inheritance access.
- **Constructors** — run automatically when an object is created; the compiler generates a default constructor if you declare none. The *member initializer list* initializes fields before the constructor body runs and is required for `const` members, references, and members without a default constructor. (Ch. 12, "Constructors and Destructors")
- **Destructors** — run automatically when an object is destroyed; take no arguments; release resources the object owns. Our mapping: this is RAII — the C++ replacement for C's `goto cleanup` patterns.
- **Static vs dynamic binding** — a non-virtual call through `Base*` calls the *Base* version (resolved at compile time from the static type); declaring the function `virtual` makes the call resolve at run time to the dynamic type's override. (Ch. 12, "Virtual Functions")
- **Pure virtual functions and abstract classes** — `virtual f() = 0;` leaves the implementation to subclasses and makes the class non-instantiable.
- **Virtual destructor** — `delete basePtr` on a derived object with a non-virtual base destructor runs only the base destructor (formally undefined behaviour — our note); making it virtual runs derived then base destructors, in that order.
- **Default arguments** — must be the trailing parameters.
- **Operator overloading** — lets user types define `+`, etc. (the book's example takes a non-const reference; our mapping: take `const T&`, and prefer non-member `operator+` built on member `operator+=`).
- **Pointers** — hold addresses; two pointers to the same object alias each other; pointer size depends on the architecture (4 bytes on 32-bit, 8 on 64-bit) — interviewers often ask memory-size questions.
- **References** — an alias for an existing object; must be bound at initialization, cannot be null, cannot be reseated. A `const T&` may bind to a temporary (lifetime extended).
- **Pointer arithmetic** — `p++` advances by `sizeof(*p)` bytes.
- **Templates** — one generic class/function definition instantiated per type (book's example: a shifted-list container).
- **Overloading vs overriding** (from Ch. 13, applies equally to C++) — overloading: same name, different parameter lists, chosen at compile time; overriding: a derived class re-implements a base virtual function with the same signature, chosen at run time.

## Definitions
| Term | Definition |
|---|---|
| vtable | Per-class table of addresses of the class's virtual functions (implementation technique, not mandated by the standard). |
| vptr | Hidden per-object pointer to its class's vtable, set by constructors. |
| Static / dynamic binding | Call target fixed by the compiler from the static type / chosen at run time from the object's dynamic type. |
| Abstract class | Class with at least one pure virtual function; cannot be instantiated. |
| Shallow copy | Member-wise copy: pointers are copied, so both objects share the pointee. |
| Deep copy | Copy that also duplicates pointed-to data, so the copies are independent. |
| `volatile` | Tells the compiler the object may change outside the program's control, so every access must really be performed. |
| Smart pointer | Class that wraps a raw pointer and frees the object automatically (book: by reference counting). |
| Aligned allocation | Returned address is a multiple of a power-of-two alignment. |

## Worked examples
1. **12.1 Last K lines** — read the file once into a circular array of K strings (`lines[count % K]`); at the end, print from the oldest slot. O(n) time, O(K) lines in memory. Our C++20 mapping: `std::vector<std::string> ring(K)`, `std::getline`; or `std::deque` with `pop_front` once size exceeds K.
2. **12.2 Reverse a C string in place** — find the end pointer (stop before `'\0'`), swap with two pointers moving inward; handle `NULL`. Our mapping: `std::reverse(s, s + std::strlen(s))` or `std::ranges::reverse` on a `std::string`.
3. **12.3 Hash table vs `std::map`** — hash table: unordered, average O(1) insert/lookup, needs collision handling (chaining with lists of key+value nodes; store the original key to tell colliding keys apart), a good hash function, and resizing when the load factor grows (expensive, so not too often). `std::map`: balanced BST (red-black in practice), ordered iteration, guaranteed O(log n), no collisions. For small n, a map/BST is fine. Our mapping: `std::unordered_map` (C++11) is the standard hash table; `std::map`/`std::set` for ordering, `lower_bound`, range queries; a sorted `std::vector` + `std::lower_bound` or linear scan is often fastest for tiny n.
4. **12.4 How virtual functions work** — each class with virtual functions has a vtable; each object has a hidden vptr; a derived class's vtable holds its overrides and inherits base entries for functions it does not override; a virtual call loads the vptr, indexes the table, and calls through it. Our additions: vptr is set during construction, so virtual calls inside constructors/destructors resolve to the class currently being built; use `override` and `final` (C++11) to catch signature mismatches; cost = one indirect call and lost inlining unless devirtualized.
5. **12.5 Shallow vs deep copy** — the implicitly generated copy is shallow; sharing pointers causes double-free and dangling pointers when one copy is destroyed. Use deep copy by default; shallow only when you deliberately share. Our mapping: this is the **rule of three/five/zero** — if a class owns a raw resource, define copy constructor, copy assignment and destructor (plus move ops); better, hold members as `std::vector`/`std::string`/`std::unique_ptr` so the defaults are correct (rule of zero). Copy constructor signature `T(const T&)`; copy assignment `T& operator=(const T&)` with self-assignment safety (copy-and-swap).
6. **12.6 `volatile`** — prevents the compiler from caching a value in a register or deleting "redundant" reads/writes; useful for memory-mapped hardware registers and variables changed by signal handlers. The book's declarator forms: `volatile int* p` (pointee volatile), `int* volatile p` (pointer volatile), `int volatile* volatile p` (both). **Caution:** the book also says volatile is useful for variables shared between threads — that is wrong for C11/C++11 and later: `volatile` gives neither atomicity nor ordering; use `std::atomic` or a mutex (see S024, S028).
7. **12.7 Why base destructors are virtual** — so that deleting through a base pointer runs the most-derived destructor. Our rule (Core Guidelines C.35): a base class destructor should be either public and virtual, or protected and non-virtual.
8. **12.8 Deep copy of a two-pointer node graph** — DFS with a map from original node address → new node; insert into the map *before* recursing so cycles and shared nodes are copied once. O(n) nodes/edges with a hash map. Our mapping: `std::unordered_map<const Node*, Node*>`; same technique as copying a list with random pointers or cloning a graph.
9. **12.9 Reference-counted smart pointer** — store a pointer to the object and a pointer to a shared counter; constructor sets count 1; copy constructor shares both and increments; assignment checks self-assignment, releases the old target (decrement, delete at zero), then shares and increments; destructor releases. Plan in pseudocode first, then fill in syntax. Our mapping and critique: modern C++ uses `std::unique_ptr` (sole ownership, zero overhead, move-only) by default and `std::shared_ptr`/`std::weak_ptr` (atomic reference count in a control block, `std::make_shared`) only for real shared ownership; the book's version is not thread-safe, has no move operations, mixes `malloc`/`free` with `delete`, and its copy operations take non-const references.
10. **12.10 Aligned malloc/free** — allocate `bytes + (alignment − 1) + sizeof(void*)`, round the address up with `(addr + offset) & ~(alignment − 1)` (alignment must be a power of two), store the original pointer just before the aligned block, and in `aligned_free` read it back from index −1 and free it. Our mapping: C11 `aligned_alloc`, C++17 `std::aligned_alloc`, `alignas`, aligned `operator new(size, std::align_val_t)`, `std::align`.
11. **12.11 2D array with one malloc** — naive: an array of row pointers plus one malloc per row (and matching frees). Better: one block containing `rows` pointers followed by `rows*cols` ints; set `rowptr[i] = buf + i*cols`; then `arr[i][j]` works and a single `free` releases everything. Our mapping: in C++ prefer `std::vector<int>(rows*cols)` with `i*cols + j` indexing, or C++23 `std::mdspan`.

## Problem catalogue
| # | Short name | Technique(s) | Best time / space | Difficulty (1–3) |
|---|---|---|---|---|
| 12.1 | Last K lines of a file | Circular buffer | O(n) / O(K) lines | 1 |
| 12.2 | Reverse C string | Two pointers, null terminator | O(n) / O(1) | 1 |
| 12.3 | Hash table vs `std::map` | Chaining, load factor/rehash, balanced BST | O(1) avg vs O(log n) | 2 |
| 12.4 | Virtual function mechanism | vtable / vptr, dynamic binding | one indirect call | 2 |
| 12.5 | Shallow vs deep copy | Copy semantics, ownership | n/a | 1 |
| 12.6 | `volatile` | Compiler optimisation, declarator syntax | n/a | 2 |
| 12.7 | Virtual base destructor | Polymorphic deletion | n/a | 1 |
| 12.8 | Copy a two-pointer node graph | DFS + visited map (old → new) | O(n) / O(n) | 2 |
| 12.9 | Smart pointer class | Reference counting, rule of three, templates | O(1) per op | 3 |
| 12.10 | Aligned malloc/free | Over-allocate, bit-mask round-up, hidden header | O(1) / alignment−1+sizeof(void*) extra | 3 |
| 12.11 | 2D array with one malloc | Row-pointer header + contiguous data | O(rows) setup / one block | 2 |

## Common misconceptions / pitfalls
- Calling a non-virtual function through a base pointer and expecting the derived version.
- Forgetting the virtual destructor in a polymorphic base (leaks; formally UB).
- Assuming the compiler-generated copy is safe for classes that own raw pointers (double free).
- Treating `volatile` as a thread-synchronisation tool (the book itself suggests this; it is incorrect in modern C/C++).
- Self-assignment in `operator=` that frees before copying.
- Mismatched allocation/deallocation (`malloc`/`delete`, `new[]`/`delete`).
- Rounding-up mask tricks only work for power-of-two alignments.
- Book code style to avoid in answers: `void main`, `using namespace std` in headers, owning raw `new`/`delete`, `#define` constants (use `constexpr`).
- References "do not have memory of their own" — the standard leaves storage unspecified; a reference member typically does occupy pointer-sized storage (our note).

## Notable quotes (≤ 2, attributed, with page/section)
- "Unlike pointers, references cannot be null and cannot be reassigned to another piece of memory." — McDowell, Ch. 12, "Pointers and References".

## Conflicts with other sources
- `volatile` for shared variables between threads: the book recommends it in 12.6; cppreference and the C++ Core Guidelines (CP.8 "Don't try to use volatile for synchronization") say no — see S028 and the cpp-for-c-programmers collection (S001, S015). Teach the modern rule.
- Smart pointers: the book's hand-written class is educational; modern guidance (Core Guidelines R.20–R.24) is `unique_ptr` by default, `make_unique`/`make_shared`.

## Usefulness for teaching
Central for subtopic 13 (C/C++ interview questions), and very relevant to this student: an experienced C developer will find 12.2, 12.6, 12.10, 12.11 familiar and 12.4, 12.5, 12.7, 12.9 the real learning content. Suggested exercises in C++20: implement 12.9 as a minimal `unique_ptr`-like `Owner<T>` (move-only) and then a ref-counted version with `std::atomic<long>`; implement 12.8 with `unordered_map`; implement 12.10 and compare with `std::aligned_alloc`. **Gaps:** no move semantics/rvalue references, no `const` correctness, no exceptions/RAII discussion, no `static`/`inline`/linkage, no casts (`static_cast`…), no undefined behaviour, no STL algorithms; the cpp-for-c-programmers collection (S001 Core Guidelines, S006 RAII/rule of three, S007 smart pointers, S031 named casts) can fill these.
