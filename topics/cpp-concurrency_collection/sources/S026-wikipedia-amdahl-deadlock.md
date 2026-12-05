---
id: S026
title: "Wikipedia - Amdahl's law; Deadlock (computer science)"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Amdahl%27s_law ; https://en.wikipedia.org/wiki/Deadlock_(computer_science)"
published: "living articles"
accessed: 2026-12-04
reliability: B
license: "CC BY-SA 4.0 (stated on the page)."
subtopics: ["D14 Performance: Amdahl's law (speedup calculations)", "D04 Deadlock: the four Coffman conditions, prevention/avoidance/detection, livelock"]
---
## Overview
Encyclopedia articles used for two textbook formulas/lists not stated explicitly in the primary C++
sources: the Amdahl speedup formula and the four Coffman deadlock conditions. Both trace to
primary papers (Amdahl 1967; Coffman, Elphick, Shoshani 1971).

## Key concepts
- **Amdahl's law**: speedup S = 1 / ((1 - p) + p / s), where p is the fraction of execution time that benefits
  from the improvement and s the speedup of that part (for parallelism, s = number of processors). As s -> infinity,
  S -> 1 / (1 - p). Original: Gene M. Amdahl, "Validity of the single processor approach to achieving large scale
  computing capabilities", AFIPS Spring Joint Computer Conference 1967, pp. 483-485. Gustafson's law is only linked.
- **Coffman conditions** (all four must hold): (1) mutual exclusion - a resource can be used by one process at a
  time; (2) hold and wait - holding at least one resource while requesting others; (3) no preemption - resources are
  released only voluntarily; (4) circular wait - a cycle of processes each waiting for a resource held by the next.
  Source: Coffman, Elphick, Shoshani, "System Deadlocks", ACM Computing Surveys, 1971.
- **Handling**: prevention (break a condition - e.g. a resource hierarchy/lock ordering breaks circular wait;
  request everything up front breaks hold-and-wait), avoidance (e.g. Banker's algorithm, needs advance knowledge),
  detection and recovery, ignoring ("ostrich algorithm").
- **Livelock**: processes keep changing state in response to each other but make no progress (Ashcroft 1975); a
  special case of starvation.

## Definitions
| Term | Definition |
|---|---|
| p (Amdahl) | Parallelizable fraction of the original run time |
| circular wait | Cycle of waits among holders of resources |

## Worked examples
- 95 % parallel -> maximum speedup 20x (figure caption). p = 0.3, s = 2 -> about 1.18x.
- Exam-style (derived): p = 0.9, 8 cores -> 1/(0.1 + 0.9/8) = 4.7x.

## Common misconceptions / pitfalls
- "Doubling cores doubles speed" - bounded by the serial fraction.
- "Deadlock needs only a cycle" - all four conditions must hold; std::lock/scoped_lock and lock ordering break
  circular wait, `try_lock` back-off breaks hold-and-wait.

## Notable quotes (≤ 2, attributed, with page/section)
- "If 95% of the work can be parallelized, the best possible speedup is 20 times." (Amdahl's law, figure caption)

## Conflicts with other sources
- None. S017 gives Amdahl's law verbally and defines deadlock via cycles (consistent).

## Usefulness for teaching
D14 Amdahl calculations (auto-gradable numeric answers) and D04's "4 conditions" list required by the proposal.
Reliability B: corroborated by S017 for both topics.
