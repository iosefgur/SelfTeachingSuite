---
id: S015
title: "Learning Rust With Entirely Too Many Linked Lists"
authors: "Aria Desires (book.toml author; formerly known as Alexis Beingessner - the former name is UNVERIFIED from the fetched pages)"
type: book
location: "https://rust-unofficial.github.io/too-many-lists/ ; source https://github.com/rust-unofficial/too-many-lists (book.toml, src/SUMMARY.md, fourth.md fetched 2026-12-04)"
published: "living; chapter 'A Production Unsafe Deque' is complete in SUMMARY.md but listed as TODO on the index page"
accessed: 2026-12-04
reliability: B
license: "MIT (repo license-MIT; GitHub SPDX: MIT)."
subtopics: ["D07 Box, Option<Box>", "D08 Rc/RefCell and why graphs/back-pointers are hard", "D16 Raw pointers, Miri, Stacked Borrows", "D18 Capstone warning"]
---
## Overview
A tutorial that teaches Rust by implementing increasingly hard linked lists. It's the main source for the
outline's rule "don't fight cyclic graphs on day 1" and for showing why pointer-heavy C structures clash with
ownership. The author openly dislikes linked lists and argues `Vec`/`VecDeque` are better almost always.

## Structure (SUMMARY.md)
1 A Bad Stack (layout, ownership 101, push/pop, testing, `Drop`); 2 An Ok Stack (`Option`, generics,
peek, `IntoIter`/`Iter`/`IterMut`); 3 A Persistent Stack (`Rc`, drop, `Arc`); 4 **A Bad Safe Deque**
(`Rc<RefCell<..>>` doubly-linked; "basically a demonstration that this is a very bad idea"); 5 An Ok
Unsafe Queue (raw pointers, **Miri**, **Stacked Borrows**); 6 A Production Unsafe Deque (variance, panic
safety, `Send`/`Sync`, cursors); 7 A Bunch of Silly Lists.

## Key concepts
- Singly-linked stacks are easy with `Option<Box<Node>>` and `mem::replace`/`take`.
- A safe doubly-linked list needs `Rc<RefCell<Node>>` + `Weak`. It ends up verbose, slow and still
  easy to get wrong ("safe doesn't mean correct").
- Real doubly-linked structures in std are written with raw pointers in `unsafe`. Check them with Miri;
  mixing references and raw pointers breaks the aliasing model (Stacked Borrows).
- Linked lists are rarely the right data structure. Prefer `Vec`, `VecDeque` or arenas.

## Definitions
| Term | Definition |
|---|---|
| Stacked Borrows | An experimental aliasing model for Rust references that Miri can check |
| persistent list | An immutable list sharing tails between versions via `Rc` |

## Worked examples
- Ch. 1-2 stack (good D07 lab: `Box`, `Option::take`, custom `Drop` to avoid recursive-drop stack overflow).
- Ch. 4 as a *cautionary* demo for D08 (don't assign it as an exercise).

## Common misconceptions / pitfalls
- "Rust can't do linked lists" - it can, safely (Box), clumsily (Rc/RefCell) or with unsafe.
- "Linked lists are efficient" - the author argues they rarely are.

## Notable quotes (≤ 2, attributed, with page/section)
- "I hate linked lists. With a passion." (Introduction)

## Conflicts with other sources
- none (agrees with S003 case study 2 and S004: arenas/indices over pointer graphs).

## Usefulness for teaching
D07-D08 motivation, D16 raw pointers + Miri, and the warning in the D18 capstone. Use it as a narrative
source, not for exercises.
