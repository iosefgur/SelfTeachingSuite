---
id: S006
title: "The Rust Programming Language - Experiment Introduction (Brown University interactive edition)"
authors: "Cognitive Engineering Lab, Brown University (lab members listed on cel.cs.brown.edu: Will Crichton, Shriram Krishnamurthi, Kathi Fisler, Tim Nelson, Gavin Gray, Zheyuan Wu, Zihan Li)"
type: book
location: "https://rust-book.cs.brown.edu/ (front page; ch04-02-references-and-borrowing.html); lab page https://cel.cs.brown.edu/ ; source repo https://github.com/cognitive-engineering-lab/rust-book"
published: "living fork of S005"
accessed: 2026-12-04
reliability: A
license: "Site states no licence. The fork's repo contains LICENSE-MIT and LICENSE-APACHE (inherited from the official book). Whether the added quizzes and Aquascope diagrams fall under the same terms is UNVERIFIED - cite and paraphrase only, don't copy quiz items."
subtopics: ["D04 Ownership", "D05 Borrowing (permissions model)", "D06 Lifetimes", "D08 Interior mutability"]
---
## Overview
An experimental fork of the official Book. The front page calls it a fork "created by researchers at the
Cognitive Engineering Lab" at **Brown University**. The user's notes attribute it to a "Stanford Secure
Computer Systems Group", but that's wrong: the site and the lab page both name Brown University's
Cognitive Engineering Lab (see Conflicts). It adds chapter quizzes (retry until 100%; no retry after
viewing answers), reader highlighting, and a rewritten **ownership chapter** with **Aquascope** diagrams
of compile-time permissions and run-time memory. It also edits text where quiz answers revealed
misconceptions. The research behind it: "A Grounded Conceptual Model for Ownership Types in Rust"
(OOPSLA 2023) and "Profiling Programming Language Learning" (OOPSLA 2024), both cited on the site.

## Key concepts (ch. 4.2 References and Borrowing)
- **Permissions on places** (compile-time only): **R** read (copy), **W** write (mutate), **O** own
  (move/drop), and **F** flow (a reference may flow into an expression, e.g. be returned; constant within a
  function body). A `let` binding starts with R+O, plus W if `let mut`.
- **Borrowing changes permissions**: `&v[2]` removes W and O from `v` (it stays readable); the reference
  gets R+O, and `*num` gets R. `&mut` removes **all** permissions from the borrowed place while the
  reference is live; `*num` gains W.
- **Permissions return** when the reference's lifetime ends (its last use), which may be
  non-contiguous across `if` branches (= non-lexical lifetimes).
- **Pointer Safety Principle**: data must never be aliased and mutated at the same time. It explains
  the `Vec::push` + live reference error (push may reallocate, so the reference would dangle). That's the
  C++ iterator-invalidation bug turned into a compile error.
- Diagrams: gained permissions marked `+`, lost ones struck out; filled letters = used on that line,
  hollow = needed but missing.

## Definitions
| Term | Definition |
|---|---|
| place | Anything on the left of an assignment: variable, `*r`, `a[i]`, `s.f` |
| Aquascope | Brown's tool that draws permission/memory diagrams for Rust programs |

## Worked examples
- `Vec::push` while holding `&v[2]` -> error; fix by ending the borrow first (iterator invalidation lab).
- Returning a reference to a local (F permission missing) -> lifetime error (D06).

## Common misconceptions / pitfalls
- "A borrow lasts until the end of the scope" - it ends at the last use (NLL).
- "Read-only data can't be borrowed mutably later" - permissions return when the borrow ends.

## Notable quotes (≤ 2, attributed, with page/section)
- "data should never be aliased and mutated at the same time." (ch. 4.2, Pointer Safety Principle)

## Conflicts with other sources
- Attribution: the user's outline credits a Stanford group; the site, lab page and repo all name Brown
  University's Cognitive Engineering Lab. Use Brown.

## Usefulness for teaching
The best mental model for the "Does this compile?" questions (D04-D06). Teach R/W/O(+F) as a reasoning
tool. The permissions are a teaching model, not rustc's real algorithm. Diagrams can't be copied (licence
unclear), so redraw them in our own form.
