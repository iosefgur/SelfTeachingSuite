---
id: S047
title: "Re: Segmentation fault with unique_ptr (gcc mailing list)"
authors: "Mikhail Maltsev (reply), thread started by tassos_souris"
type: web
location: "https://gcc.gnu.org/pipermail/gcc/2015-February/216502.html"
published: "2015-02-15"
accessed: 2026-11-21
reliability: C
subtopics: ["C/C++ interview questions", "Linked lists", "Recursion & dynamic programming"]
---
## Overview
A GCC mailing-list reply that diagnoses a segfault when destroying a long singly linked list whose nodes own their successors through `std::unique_ptr<node> next`. Used to verify the R2 claim (S011) that such lists can overflow the stack on destruction. C-rated (a forum post), but it includes a real backtrace and an explanation by a GCC contributor. No cppreference or Core Guidelines page stating this was found.

## Key concepts
- **Cause** — destroying the head node runs the destructor of its `next` member, which destroys the next node, which destroys *its* `next`, and so on: one set of stack frames per node. The reply notes "the recursion depth is linear WRT list size". The backtrace alternates `node::~node` → `default_delete::operator()` → `unique_ptr::~unique_ptr`.
- **Optimization masks it** — at higher optimization levels the tail call may be eliminated so the crash disappears, but this isn't guaranteed and shouldn't be relied on.
- **Symptom** — the poster reported that 1000 nodes worked and larger lists crashed in the `unique_ptr` destructor (the exact threshold depends on stack size).

## Definitions
| Term | Definition |
|---|---|
| Recursive destruction | Destructor chains in which each object's destructor destroys an owned object of the same kind |

## Worked examples
- **Fix (our code, based on the explanation; the same idea appears in later std-proposals/GCC 2024 threads found by search but not read in full):** give the list (or node) a destructor that loops: `while (head) head = std::move(head->next);` — each iteration destroys one node whose `next` is already empty, so the depth stays constant.

## Common misconceptions / pitfalls
- "Smart pointers make linked structures automatically safe" — ownership is safe; *destruction depth* is not.
- Testing only in Release builds, where tail-call elimination hides the problem.
- The same issue applies to deep trees owned through `unique_ptr` children (our generalisation).

## Notable quotes (≤ 2, attributed, with page/section)
- "the recursion depth is linear WRT list size" — M. Maltsev, gcc list, 2015-02-15.

## Conflicts with other sources
None. Consistent with the (unsourced) note in the C++ collection's S007 (`cpp-for-c-programmers_collection/sources/S007-cppreference-smart-pointers.md`).

## Usefulness for teaching
Verification for the S011 C++ note. Teach it as a known pitfall with this citation and the iterative-destructor fix; good open-answer question for subtopic 13 ("why can this crash, and how do you fix it?"). Corroborate with an A-rated source if one is found later.
