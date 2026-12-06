---
id: S004
title: "design-patterns-cpp (GitHub repository)"
authors: "Jakub Vojvoda"
type: web
location: "https://github.com/JakubVojvoda/design-patterns-cpp (default branch master; README, singleton/ and strategy/ sources read)"
published: "code dated 2016; last push 2024-05-12; MIT licence"
accessed: 2026-12-06
reliability: B
subtopics: ["D14 Creational patterns: factory, builder, singleton pitfalls", "D15 Structural patterns: adapter, decorator, pimpl/bridge, proxy", "D16 Behavioural patterns: observer, strategy, command, state, visitor"]
---
## Overview
A catalogue of the 23 classic Gang-of-Four patterns, one folder per pattern. It is the "textbook baseline": faithful to the 1994 class diagrams, small, and easy to read, but written in an older C++ style. Useful in the course as the "before" picture against which modern alternatives are compared. About 4.5k stars (informal popularity signal, not a quality guarantee).

## Structure
- Root: README.md (classification into creational / structural / behavioural, with one-line purposes; references GoF, Head First Design Patterns, Wikipedia), CMakeLists.txt, LICENSE.
- 23 folders (abstract-factory, adapter, bridge, builder, chain-of-responsibility, command, composite, decorator, facade, factory-method, flyweight, interpreter, iterator, mediator, memento, observer, prototype, proxy, singleton, state, strategy, template-method, visitor).
- Each folder: a short README (intent, "when to use" bullets) and one self-contained .cpp with a main(); adapter has two variants (ClassAdapter, ObjectAdapter). Each .cpp is named after participants in the GoF vocabulary (Context, ConcreteStrategyA, ...).

## Patterns and idioms used
- Classic virtual-interface hierarchies with abstract base class, virtual destructor and concrete subclasses.
- Raw owning pointers and manual new/delete in the files sampled (strategy takes a Strategy* const; singleton returns a raw pointer to a heap object).
- Singleton: a static pointer, lazily created in get(), copy operations deleted; the restart() helper deletes the instance but (in the sampled version) does not reset the pointer, which leaves a dangling pointer and no thread safety. This is a ready-made "what is wrong with this singleton" exercise.
- Little or no use of smart pointers, templates, lambdas, std::function or variant. No tests.

## Worth teaching
- Pattern vocabulary and intent statements: short, correct, and aligned with GoF names, good for naming participants.
- As an anti-example set: ask students to modernise Strategy (std::function / template parameter), Singleton (function-local static, or avoid it per S013 I.3), Observer (weak_ptr or token-based unsubscribe), Visitor (variant + visit).
- Breadth checklist for the pattern day: factory method, abstract factory, builder, adapter, decorator, proxy, observer, strategy, command, state, visitor are all here.

## Limitations
- Old style: do not present the code as current best practice; ownership is unclear in several examples.
- Only the README, singleton and strategy sources were read in detail; the rest was assessed from folder names and the README catalogue.
- No licence problem for ideas; the MIT code is still not copied into our lessons.

## Common misconceptions / pitfalls highlighted
- Singleton with manual lifetime (delete without reset, no thread safety).
- Strategy objects passed by raw pointer with unclear ownership.

## Notable quotes
- none.

## Conflicts with other sources
S005 and S013 recommend modern forms (function-local static singleton, value semantics); this repo shows the older raw-pointer form. Not a factual conflict, a generational difference.

## Usefulness for teaching
Day on patterns: baseline vocabulary and "spot the defects" exercises. Level: intermediate. Reliability B: educational, popular, unreviewed, outdated idioms.
