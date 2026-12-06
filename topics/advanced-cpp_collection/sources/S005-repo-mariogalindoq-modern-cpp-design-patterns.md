---
id: S005
title: "Modern-CPP-Design-Patterns: 38 Design Patterns and C++ Idioms implemented in Modern C++ (GitHub repository)"
authors: "Mario Galindo Queralt"
type: web
location: "https://github.com/MarioGalindoQ/Modern-CPP-Design-Patterns (default branch main; READMEs 000, 001, 003, and pattern readmes for Singleton, Variant, CRTP, Deducing This, Type Erasure, Strategy, Observer, Thread Pool, Error Handling read)"
published: "last push 2026-11-03; licence field not recognised by GitHub (README badge says 'Free Use'), check terms before reuse"
accessed: 2026-12-06
reliability: B
subtopics: ["D01 Value categories and move semantics", "D03 Special member functions, rule of 0/3/5", "D06 constexpr, consteval, if constexpr, compile-time computation", "D09 Type erasure", "D10 Polymorphism alternatives: CRTP and variant + visit", "D14 Creational patterns: factory, builder, singleton pitfalls", "D15 Structural patterns: adapter, decorator, pimpl/bridge, proxy", "D16 Behavioural patterns: observer, strategy, command, state, visitor", "D17 C++ idioms: RAII, NVI, policy-based design", "D23 Thread-safe queue and thread pool"]
---
## Overview
A recent single-author collection that re-implements GoF patterns and several C++ idioms using C++14 to C++23 features, with several variants per pattern so the reader can compare classic and modern forms. The author states that tools were used to tidy documentation and formatting but the designs are his own. The most course-relevant repository of the three.

## Structure
- Top level: 000.Readme.txt (overview), 001_Patterns_Index.txt (all 38 with one-line purposes), 002_OO_Principles.txt (SOLID and other principles), 003_How_to_compile.txt (g++ with -std=c++23, -Wall -Wextra -Wpedantic, -pthread), 004_Rule_of_Seven.txt.
- 38 numbered folders: 7 creational (Builder, Factory Method, Abstract Factory, Prototype, Singleton, Lazy Initialization, Named Constructors), 10 structural (Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy, Mixin, Register, Module Loader), 11 behavioural (Chain of Responsibility, Command, Interpreter, Iterator, Mediator, Memento, Observer, Finite State Machine, Strategy, Template Method, Visitor), and 10 "modern C++" items (Framework, Null Object, Variant, CRTP, Deducing This, Error Handling with std::expected, Thread Pool, Component Registry / data-oriented design, Type Erasure, Expression Templates).
- Each pattern: a readme (intent, problem, solution, list of examples), and numbered sub-folders with one .cpp, a diagram.md and a captured output.txt, so students can compare behaviour without compiling.

## Patterns and idioms used (examples of how variants differ)
- Singleton: function-local static (Meyers), a registry/multiton, and a C++23 hierarchy using "deducing this" to keep a fluent interface.
- Builder: static (compile-time), dynamic, and deducing-this variants.
- Strategy: virtual with smart pointers, composition of several strategies, and a template-based static strategy with no virtual calls.
- Observer: classic GoF, CRTP versions (basic, smart-pointer, topic-based) and a version using an existing signal library.
- State machine: classic GoF states versus a std::variant-based machine.
- Variant: lifecycle/size experiments and value-semantic polymorphism; CRTP: static polymorphism, object counter, polymorphic clone, heap clone for variants.
- Type erasure: wrapper + private concept interface + model template ("triad"); examples for serialization and a task queue; the readme positions it between intrusive inheritance and the closed std::variant.
- Thread pool: persistent workers, bounded queue with backpressure, std::function<void()> tasks.
- Error handling: std::variant-based result, then std::expected.
- A "Rule of Seven" device: every special member (default, copy, move, copy-assign, move-assign, destructor, parametric constructor) prints a tag, so object lifetimes can be traced in the output.
- Memory: RAII, unique_ptr, shared_ptr throughout; no manual delete in the readmes read.

## Worth teaching
- The compare-the-variants approach: same problem solved by inheritance, CRTP, variant and type erasure.
- Rule-of-Seven tracing as a classroom technique for D01/D03.
- Type erasure triad and the open-vs-closed polymorphism argument (D09, D10).
- Bounded queue / backpressure idea for the thread-pool day (D23).
- Error-handling-as-values as an API-design alternative (D13).

## Limitations
- Built and verified with GCC on Linux at C++23; deducing-this, std::expected and Module Loader (.so plugins) are not portable to a pure MSVC /std:c++20 setup. Treat those as "preview" material or provide C++20 equivalents.
- Licence unclear: do not copy code; the course must use original examples.
- Readme prose is partly promotional ("masterclass", "production-grade"); verify claims before repeating.
- Only the readmes were read; individual .cpp files were not audited for correctness.

## Common misconceptions / pitfalls highlighted
- Singleton "easy class diagram, hard implementation" (lifetime, thread safety, extensibility).
- Believing CRTP needs inheritance to be confusing: deducing this removes the template base.
- Confusing closed (variant) with open (type erasure) polymorphism.

## Notable quotes
- none.

## Conflicts with other sources
Presents std::variant dispatch as a replacement for GoF Visitor/State; S006 (Packt ch. 18) keeps Visitor as a class-based pattern and extends it (acyclic, static). Both are valid; the course should state the trade-off (closed set of types vs. open hierarchy).

## Usefulness for teaching
Best single repo for D09, D10, D14-D17 and the pool part of D23; level intermediate to advanced. Reliability B.
