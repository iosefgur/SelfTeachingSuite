---
id: S028
title: "Function pointers, and Methods in C and Assembly (CS 301 lecture notes, Fall 2014)"
authors: "Dr. Orion Lawlor, University of Alaska Fairbanks, Computer Science"
type: web
location: "https://www.cs.uaf.edu/courses/cs301/2014-fall/notes/methods"
published: "2014"
accessed: 2026-11-20
reliability: B
subtopics: ["Inheritance, virtual functions & vtables", "Interoperating with C"]
---
## Overview
University lecture notes that build object-style dispatch in C from function pointers, show the assembly of an indirect call, and then recreate C++ virtual methods in plain C with a shared vtable. The only source in the collection that explicitly connects C "ops struct" idioms to C++ virtual functions — ideal for C programmers.

## Key concepts
- **Function pointer** — holds a code address; at assembly level "just a normal pointer" used with `call`. A `typedef` names the signature.
- **Methods by hand** — a struct can carry a function pointer field; passing the struct pointer as a `self` argument lets the function read the struct's data.
- **Assembly of the call** — the struct pointer goes in `rdi`; `call QWORD[rdi+8]` loads the function pointer at a fixed offset and calls it (an indirect call).
- **C vtable** — each object holds a pointer to a shared, read-only table of function pointers; a call is `p.vtable->bar(&p)`. Parent and child objects point at different tables → different code from the same call site (two indirections: object→table, table→function).
- **What C++ adds** — the `virtual` keyword, automatic `this`, compiler-generated tables and a hidden vptr per object (set by constructors).
- **Costs/trade-off** — a class with virtual methods grows by one pointer (8 bytes on x86-64). Per-object function pointers cost space in every instance; a shared vtable keeps objects small and stores pointers once — better with many operations.
- **Real-world C usage** — Linux kernel "ops" structs (`backlight_ops`, `cdrom_device_ops`, `consw`, `ablkcipher_alg`), often grouped into a separate read-only struct.

## Definitions
| Term | Definition |
|---|---|
| Indirect call | Call through an address loaded from memory/register rather than a fixed target. |
| Ops struct | C struct of function pointers implementing an interface (kernel idiom). |
| vptr | Hidden per-object pointer to the class's vtable in C++. |

## Worked examples
1. **Per-object pointer:** `struct Worker { int stress; void (*work)(struct Worker* self); };` then `w.work(&w);` (pattern from the notes; code is our paraphrase).
2. **Shared vtable in C:** `struct FooVtable { void (*bar)(struct Foo*); }; struct Foo { const struct FooVtable* vtable; ... }; p.vtable->bar(&p);` — compare with C++ `struct Foo { virtual void bar(); }; p.bar();`.
3. **Exercise idea (ours):** translate a kernel-style `file_operations`-like struct into an abstract C++ base class with pure virtual functions, and list what the compiler now checks (signatures, missing overrides via `override`/abstract instantiation errors).

## Common misconceptions / pitfalls
- "Virtual functions are magic/slow" — same mechanism a C programmer writes by hand with an ops table.
- "Each object stores all its method pointers" — only one vptr; the table is shared per class.
- "C ops tables and C++ vtables are equally safe" — in C a missing/NULL entry fails only at run time; C++ checks overriding and forbids instantiating abstract classes (C++ safety point corroborated by S002/S001 C.128).

## Notable quotes (≤ 2, attributed, with page/section)
- At the assembly level, "a function pointer is just a normal pointer" — Lawlor, CS 301 notes.

## Conflicts with other sources
None; consistent with S002 and S017 descriptions of the vptr/vtable.

## Usefulness for teaching
Bridge lesson for subtopic 11 (C ops tables ↔ virtual functions). Easy–intermediate for C programmers. Older (2014) but the mechanism is unchanged.
