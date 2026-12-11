---
id: S060
title: "Design Principles (OOSE course lecture notes, JHU-hosted) + Wikipedia: Composition over inheritance"
authors: "course notes: no individual author named (page links to a JHU OOSE site); Wikipedia contributors"
type: web
location: "https://pl.cs.jhu.edu/oose/lectures/design-principles.shtml ; https://en.wikipedia.org/wiki/Composition_over_inheritance"
published: "unknown"
accessed: 2026-12-11
reliability: B
subtopics: ["Object-oriented design"]
---
## Overview
Answers RR-001: an OOD source independent of CTCI. A university-style OOSE lecture on SRP, open/closed, Liskov and composition, with small refactoring examples, plus Wikipedia for the composition-vs-inheritance trade-off. Institution is inferred from the site links, not stated by an author line.

## Key concepts
- **Single Responsibility (SRP)** — a class should have one focus of responsibility; overlaps with cohesion and separation of concerns. A "God class" that holds all policy logic violates it.
- **Open/Closed (OCP)** — open for extension, closed for modification; related to "encapsulate what varies". Heavy overriding in subclasses is itself a modification and can break OCP.
- **Composition vs inheritance** — remedies for OCP problems: favour composition (plug the varying part in as a component) or allow subclassing but make nearly all methods final. Wikipedia: composition models what an object can do, components can be swapped (even at runtime), inheritance trees are static; cost: forwarding methods; it is a guideline, not a strict rule.
- **Liskov substitution** — "is-a" in English does not guarantee a valid subclass: Square extending Rectangle breaks substitutability when dimensions are mutable.
- **Data-centric anti-pattern** — passive data classes plus a controller doing all checks; push behaviour into the domain classes.

## Definitions
| Term | Definition |
|---|---|
| God class | One class that centralises many concerns |
| Method forwarding | Container passes calls to its components |

## Worked examples
- Library checkout: a big `checkoutBook` method with all policy checks is refactored into `customer.canCheckoutBook()` and `book.isAvailable()`, so policy changes no longer touch library code.
- Automobile SRP test: for each method (start, drive, changeTires, wash, checkOil) ask whether the class has primary responsibility; if not, move it.
- Wikipedia game objects: a base GameObject with visibility/update/collision delegates; Player = visible+movable+solid, Smoke = visible+movable, assembled from parts instead of a class hierarchy.

## Common misconceptions / pitfalls
- "Overriding is harmless" (OCP says it modifies behaviour); "X is a Y so subclass it"; "composition is always better" (Wikipedia: selective guideline).

## Notable quotes
"Classes should not have more than one focus of responsibility." (JHU OOSE notes, SRP section; as relayed by fetch summary)

## Conflicts with other sources
None. S016 (CTCI ch. 7) teaches a design process; this source adds principles. Interview design questions (S016) rarely test SOLID by name; use as vocabulary.

## Usefulness for teaching
Subtopic 11 / ST17 (L10): gives SRP, OCP, composition questions and a refactoring example. Difficulty 1-2. Not covered here: interface segregation and dependency inversion (not read); a full interview-style class-design walk-through still comes from S016 (LRU cache).
