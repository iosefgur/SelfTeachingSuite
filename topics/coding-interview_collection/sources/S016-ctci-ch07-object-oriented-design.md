---
id: S016
title: "Cracking the Coding Interview, 6th ed. — Chapter 7: Object-Oriented Design (+ solutions)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 7"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Object-oriented design", "Arrays & strings & hash tables", "Stacks & queues", "Trees, heaps, tries & graphs", "System design & scalability", "C/C++ interview questions"]
---
## Overview
Chapter 7 (extract lines ~6220–6454; solutions ~16772–19213) treats OOD questions as a test of whether you can produce clean, maintainable class designs — not of design-pattern trivia. It gives a four-step approach (handle ambiguity, core objects, relationships, actions), covers Singleton and Factory Method, and presents twelve design problems. The solutions are long Java class sketches; the reusable lessons are the *design decisions and trade-offs* explained around them.

## Key concepts
- **Step 1 — Handle ambiguity.** Questions are deliberately vague; ask who uses the system and how (the "six Ws": who, what, where, when, how, why). Example: an industrial coffee machine vs a simple one for elderly users lead to very different designs.
- **Step 2 — Core objects.** List the nouns (restaurant: Table, Guest, Party, Order, Meal, Employee, Server, Host).
- **Step 3 — Relationships.** Membership (has-a), inheritance (is-a), multiplicities (one-to-many, many-to-many). Beware wrong assumptions (a communal table can host several parties) and agree with the interviewer how general the design must be.
- **Step 4 — Actions.** Walk through key use cases; this often reveals missing objects.
- **Design patterns** — mostly out of scope; **Singleton** (single instance with global access; criticised as an anti-pattern partly because it hinders unit testing) and **Factory Method** (an interface for creating objects where subclasses, or a type parameter, decide the concrete class). Don't hunt for "the right pattern"; design what fits.
- **Recurring design heuristics from the solutions:**
  - Abstract base classes where instantiating the base makes no sense (Card with game-specific value; Employee; Conversation; Vehicle).
  - Prefer a **state field over a subclass** when the state changes at runtime (Othello piece colour flips → one Piece class with a colour; Minesweeper exposed/unexposed is a flag, not ExposedCell/UnexposedCell subclasses; a blank cell is a number cell with 0).
  - Separate concerns (Board vs Game; ParkingLot → Levels → Spots; book reader split into user manager, library, display) — trading extra layers for clarity; "err towards more organization".
  - Singleton only if a single instance is truly guaranteed — discuss it (Othello Game).
  - Explain *why* you chose something; interviewers care more about reasoning than the specific choice.
  - Interview expectations: you won't write the whole system; sketch classes and implement the one or two interesting algorithms.
- **C++ mapping (ours):** abstract class = class with a pure virtual function and a virtual destructor; prefer `std::unique_ptr` ownership in containers of polymorphic objects; `enum class` for suits/sizes/orientations; a Meyers singleton (function-local static) is thread-safe since C++11; range-based `for` support (7.9) requires `begin()/end()` returning iterators.

## Definitions
| Term | Definition |
|---|---|
| Core object | A primary entity of the domain that becomes a class. |
| Singleton | Pattern restricting a class to one instance with a global access point. |
| Factory Method | Pattern deferring the choice of concrete class to subclasses or a parameter. |
| Chaining (hash table) | Each bucket holds a linked list of key/value cells. |
| Circular array | Fixed buffer with a moving logical start index; rotation is O(1). |

## Problem catalogue
| # | Short name | Gist (our words) | Key techniques / design ideas | Complexity note | Diff. |
|---|---|---|---|---|---|
| 7.1 | Card deck → blackjack | Generic deck and a game-specific subclass | Clarify "generic"; Suit enum, abstract Card, generic Deck with shuffle/deal; BlackJackCard and BlackJackHand (ace = 1 or 11 is the hand's job) | — | 1 |
| 7.2 | Escalating call centre | Route calls to the first free employee up a hierarchy | Abstract Employee with Respondent/Manager/Director; per-rank lists/queues; Call carries a minimum rank; dispatcher escalates | — | 2 |
| 7.3 | Jukebox | Classic OOD sketch | Jukebox façade, CD/Song/Playlist (queue wrapper)/User; clarify scope | — | 1 |
| 7.4 | Parking lot | Vehicles of different sizes and multi-spot parking | Explicit assumptions; abstract Vehicle (Motorcycle/Car/Bus); ParkingLot → Level → ParkingSpot with a size field rather than spot subclasses; bus needs consecutive large spots | — | 2 |
| 7.5 | Online book reader | Users, library, reading sessions | Split responsibilities into manager classes behind a system façade; discuss when that's over-engineering | — | 1 |
| 7.6 | Jigsaw solver | Model pieces/edges and solve | Edge shape enum (inner/outer/flat), orientation→edge map, piece rotation; group corners/borders/inner, fill grid in order, search the right group with fitsWith | ~O(N²·pieces) naive (ours) | 3 |
| 7.7 | Chat server | Backend components and hard problems | UserManager, User, Conversation (abstract: Group/Private), AddRequest, UserStatus; DB + clients + sharded servers; hard parts: knowing who's online (heartbeat), memory vs DB consistency, scale, DoS | — | 3 |
| 7.8 | Othello | Game, board, pieces, players | Piece has a colour that flips (no subclasses); Board vs Game separation; who keeps score; singleton trade-off | — | 2 |
| 7.9 | Rotatable circular array | Generic container with O(1) rotate and for-each iteration | Store a `head` offset; single index-conversion helper with modular arithmetic; fix negative `%`; implement iterator | rotate O(1), access O(1) | 2 |
| 7.10 | Minesweeper | Text game with flood reveal | Cell (isBomb, number, exposed/guess flags), Board, Game, GamePlay/result types; place bombs by putting them in the first K cells then **Fisher–Yates shuffle**; compute numbers by incrementing neighbours of each bomb; expand blanks with a BFS queue (or recursion) | O(rows·cols) (ours) | 3 |
| 7.11 | In-memory file system | Files and directories | Abstract Entry (name, parent, timestamps, size) with File and Directory (list of entries); recursive size; alternative: separate lists for files and subdirs | — | 2 |
| 7.12 | Chained hash table | Implement a generic hash map | Array of linked lists of (key, value) cells — store the key to disambiguate collisions; index = hash % size; alternative BST backing gives O(log n) and ordering | O(1) avg / O(n) worst | 2 |

## Worked examples
1. **Applying the four steps to a parking lot (7.4):** ambiguity — vehicle types, levels, payment? → objects — Vehicle, Spot, Level, Lot → relationships — Lot has Levels, Level has Spots, Vehicle occupies 1..5 Spots → actions — park/unpark, find consecutive spots. Lesson exercise: do the same for a different prompt.
2. **Circular array index (7.9):** logical index i maps to `(head + i) mod n`; rotating right by k changes only `head`. Pitfall noted by the book: `−8 % 3` is −2 in Java (and in C/C++), so normalise by adding n before the final modulo.
3. **Minesweeper bomb placement (7.10):** retrying random cells degrades when many bombs; instead, place K bombs in the first K cells and shuffle (for each i pick random j in [i, N−1] and swap). C++: `std::shuffle` with `std::mt19937` (ours).
4. **Chained hash table in C++ (7.12, ours):** `std::vector<std::list<std::pair<K,V>>> buckets;` index `std::hash<K>{}(key) % buckets.size()`; rehash when load factor exceeds a threshold — ties to S010's hash-table theory.

## Common misconceptions / pitfalls
- Diving into classes without clarifying users, scope and constraints.
- Pattern-hunting instead of designing for the problem.
- Subclassing for runtime-changing state (colour, exposed status) — forces object replacement and dangling references from the board.
- Overusing Singleton (testing difficulty; assumption of exactly one instance).
- Writing too much code; interviewers expect a skeleton plus the interesting algorithms.
- Iterator off-by-one (first `hasNext()/next()` call in 7.9).
- C++ (ours): deleting a derived object through a base pointer without a virtual destructor is UB.

## Notable quotes (≤ 2, attributed, with page/section)
- "Remember that in many problems, what you did is less important than why you did it." — McDowell, ch. 7 solutions (7.8 Othello).

## Conflicts with other sources
None found. The chat server's suggestion of XML for client–server messages reflects 2015 practice; modern answers would usually say JSON/protobuf over WebSockets — flag as dated rather than wrong.

## Usefulness for teaching
Main source for the OOD day; best taught as a guided design conversation plus one coded component in C++20 (circular array with iterators, chained hash table, Minesweeper flood fill). The four-step method is a reusable rubric for grading open answers. 7.7 overlaps subtopic 12 (system design — ch. 9, another researcher). Gap: no SOLID principles or composition-vs-inheritance discussion in explicit terms.
