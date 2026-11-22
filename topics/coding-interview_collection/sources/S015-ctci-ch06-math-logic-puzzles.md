---
id: S015
title: "Cracking the Coding Interview, 6th ed. — Chapter 6: Math and Logic Puzzles (+ solutions)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 6"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Math & logic puzzles", "Problem-solving method", "Bit manipulation", "Big O / complexity"]
---
## Overview
Chapter 6 (extract lines ~5860–6208; solutions ~15826–16771) acknowledges that many companies ban brainteasers but candidates still meet them, usually fair ones that can be reasoned out. It covers primes (factorization, divisibility, gcd/lcm, primality testing, Sieve of Eratosthenes), basic probability (conditional, Bayes, union, independence vs mutual exclusivity), and four solving strategies: start talking, write down rules and patterns, worst-case balancing, and reuse of the algorithm-solving approaches (Base Case and Build, Do It Yourself). Ten puzzles follow.

## Key concepts
- **Prime factorization** — every positive integer is a product of primes (many with exponent 0). x divides y iff each prime's exponent in x ≤ its exponent in y.
- **gcd / lcm** — gcd takes the minimum exponent of each prime, lcm the maximum; therefore gcd(x,y)·lcm(x,y) = x·y. C++17: `std::gcd`, `std::lcm` in `<numeric>` (ours).
- **Primality** — trial division from 2 to n−1 is naive; checking only up to √n suffices because any factor a > √n pairs with a cofactor b < √n. Strictly, only prime divisors need checking.
- **Sieve of Eratosthenes** — cross off multiples of each successive prime starting at prime² (smaller multiples were already crossed off); optimization: store only odd numbers to halve memory. C++: `std::vector<bool>` or `std::vector<char>` (ours).
- **Probability** — P(A and B) = P(B|A)·P(A); Bayes: P(A|B) = P(B|A)·P(A)/P(B); P(A or B) = P(A) + P(B) − P(A and B). Independent: P(A and B) = P(A)P(B). Mutually exclusive: P(A or B) = P(A) + P(B). Two events with non-zero probability can never be both independent and mutually exclusive.
- **Strategies** — (1) think aloud; (2) record discovered "rules" (rope-burning example: two 1-hour ropes of uneven density; lighting both ends halves a rope's time); (3) **worst-case balancing** — restructure early decisions so all branches have similar worst cases (nine-balls weighing: split into thirds, not halves); (4) treat puzzles as algorithm problems with the technical layer removed.

## Definitions
| Term | Definition |
|---|---|
| Divides (x \| y) | y mod x = 0. |
| gcd / lcm | Greatest common divisor / least common multiple. |
| Conditional probability P(B\|A) | Probability of B given that A occurred. |
| Independent events | Knowing one tells you nothing about the other. |
| Mutually exclusive events | They cannot both occur. |
| Worst-case balancing | Making the worst-case cost equal across branches to minimise the overall worst case. |
| Relatively prime | gcd = 1. |

## Problem catalogue
| # | Short name | Gist (our words) | Technique(s) | Key result | Diff. |
|---|---|---|---|---|---|
| 6.1 | One weighing for the odd bottle | Find the heavier-pill bottle with a single exact weighing | Take i pills from bottle i; excess weight /0.1 identifies the bottle | 1 weighing | 1 |
| 6.2 | One shot vs two-of-three | Which game to choose given hit probability p | Compare P(win) = p vs 3p²(1−p) + p³; solve inequality | Game 1 if p < 0.5, Game 2 if p > 0.5, tie at 0, 0.5, 1 | 2 |
| 6.3 | Dominoes on a mutilated board | Cover 62 squares (opposite corners removed) with 31 dominoes? | Colouring/invariant argument: removed corners share a colour → 30 vs 32, each domino covers one of each | Impossible | 1 |
| 6.4 | Ants on a polygon | Collision probability for ants walking randomly | Only "all clockwise" or "all counter-clockwise" avoid collision | 1 − (1/2)^(n−1); 3/4 for a triangle | 1 |
| 6.5 | Measure with two jugs | Get an exact volume with 5- and 3-unit jugs | Simulate pours; general fact: coprime jug sizes can measure any amount up to their sum | 4 units in ~6 steps | 1 |
| 6.6 | Blue-eyed island | When do the blue-eyed people leave? | Base Case and Build / induction on the number c of blue-eyed people | All c leave on night c | 2 |
| 6.7 | Stop-at-first-girl policy | Resulting gender ratio | Expected boys per family = Σ geometric series = 1; or "each birth is an independent 50/50" argument; simulate in code | 1 : 1 | 2 |
| 6.8 | Two-egg drop, 100 floors | Minimise worst-case drops | Worst-case balancing: step sizes X, X−1, X−2 … with X(X+1)/2 ≥ 100 | 14 drops (floors 14, 27, 39, …) | 2 |
| 6.9 | Toggled lockers | Which lockers end open after 100 toggle passes? | Locker n toggled once per divisor; odd divisor count ⇔ perfect square | 10 open | 1 |
| 6.10 | Find the poisoned bottle | 1000 bottles, 10 reusable strips, 7-day result lag | Naive repeated splitting (28 days); digit-per-day scheme (~10 days) with duplicate-digit handling; optimal: bottle id in binary, strip i receives bottles with bit i set → read the id after one round | 7 days (needs 2^T ≥ B) | 3 |

## Worked examples
1. **Rope timing (rules approach):** light rope 1 at both ends and rope 2 at one end; when rope 1 finishes (30 min) light rope 2's other end; it finishes 15 min later.
2. **Nine balls in two weighings:** groups of three; one weighing identifies the heavy group; second weighing of two balls from that group (third set aside) identifies the ball.
3. **Probability check (lesson-ready):** numbers 1–10, P(even and ≤ 5) = (2/5)(1/2) = 1/5; P(even or ≤ 5) = 1/2 + 1/2 − 1/5 = 4/5.
4. **Egg drop arithmetic:** X(X+1)/2 ≥ 100 → X ≈ 13.65 → round up to 14; each later drop of egg 1 reduces egg 2's linear search by one, keeping the total constant.
5. **Binary encoding (6.10):** 2^10 = 1024 ≥ 1000, so each bottle's 10-bit id determines which strips it touches; positive strips spell the id — direct link to S014.

## Common misconceptions / pitfalls
- Confusing independence with mutual exclusivity (the book calls this a strange but common mix-up).
- Stopping at "seems possible" on 6.3 instead of finding an invariant.
- Optimising the absolute worst case of one branch only (6.8 naive 10-floor steps → 19 drops) rather than balancing all branches.
- 6.7 intuition that the policy favours girls; stopping rules don't change the per-birth probability.
- Puzzles usually carry a clue in the constraints (single weighing in 6.1, the 7-day lag in 6.10).
- Integer overflow in sieve/primality code (`i*i` with `int`) — ours, C++-specific.

## Notable quotes (≤ 2, attributed, with page/section)
- "Brainteasers are often nothing more than algorithm questions with the technical aspects removed." — McDowell, ch. 6, "Algorithm Approaches".

## Conflicts with other sources
None found. (The book itself notes the industry debate over whether brainteasers should be asked at all.)

## Usefulness for teaching
Good half-day topic: primes/sieve and gcd give C++ coding exercises (`std::gcd`, sieve with `std::vector<bool>`), the probability rules give closed-answer quiz items, and the puzzles train the "write down rules / balance the worst case" habits. Low priority for a 14-day course relative to data structures; 6.8 and 6.10 are the most interview-relevant. Gap: combinatorics (n choose k, counting) and modular arithmetic are only touched — the book's "Useful Math" appendix (outside this range) may help.
