---
id: S004
title: "Cracking the Coding Interview, 6th ed. — Part VI: Big O"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Part VI (extract ctci.txt lines ~1935–3110)"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Big O / complexity", "Recursion & dynamic programming", "Sorting & searching", "Problem-solving method"]
---
## Overview
A long chapter that the author treats as essential: how to describe and derive the time and space cost of code the way industry interviewers expect. It covers the industry meaning of Big O compared with the academic O/Θ/Ω, best/worst/expected case, space including the recursion stack, dropping constants and non-dominant terms, adding versus multiplying, amortized time, where log n comes from, recursive runtimes (branches^depth), 16 worked examples and 12 extra exercises (VI.1–VI.12). The code is in Java, but every idea carries over directly to C/C++.

## Key concepts
- **Big O describes the growth rate, not the speed.** The book's analogy: sending a huge file electronically costs O(size), while flying it on a plane is O(1) in the file size. For a big enough file, the plane wins whatever the constants. Runtimes can involve several variables (painting a w×h fence with p coats is O(w·h·p)).
- **Academic vs industry Big O:** in academia O is an upper bound (printing an array is technically also O(N²)), Ω is a lower bound and Θ is a tight bound. In industry and interviews, "Big O" means the **tightest** description, which is close to the academic Θ. The book uses that meaning.
- **Best / worst / expected case** apply to particular inputs. Quicksort: best case O(N) when all elements are equal (this depends on the implementation), worst case O(N²) when the pivot is always the extreme value (e.g. first-element pivot on reverse-sorted input), expected O(N log N). Best case is rarely useful. Worst and expected cases are often equal but must both be given when they differ. **The cases are unrelated to O/Θ/Ω**, which describe bounds, not inputs.
- **Space complexity:** arrays of n elements take O(n) and n×n take O(n²). **The recursion stack counts:** a recursion n levels deep uses O(n) space. But n calls in total do not mean O(n) space if they are not on the stack at the same time (a loop calling a helper n times uses O(1) space).
- **Drop the constants:** O(2N) is O(N). Counting instructions (one loop with two checks versus two loops with one check each) is pointless at this level. Big O also does not promise that O(N) beats O(N²) for every input.
- **Drop non-dominant terms:** O(N² + N) -> O(N²); O(N + log N) -> O(N); O(5·2^N + 1000·N^100) -> O(2^N). But **a sum of different variables stays**: O(B² + A) can't be reduced without knowing how A and B relate. Growth order shown: log, linear, N log N, N², 2^N, N!, with even worse ones beyond (N^N...).
- **Add vs multiply:** "do A, then do B" gives O(A + B). "For each A, do B" gives O(A·B). This is a frequent interview error.
- **Amortized time:** a dynamic array that doubles its capacity when full has an occasional O(N) insert, but the total copying for X inserts is 1 + 2 + 4 + ... + X ≈ 2X, so each insert is **amortized O(1)**. (This matches `std::vector::push_back`.)
- **Where O(log N) comes from:** when each step halves the problem space (binary search, lookup in a balanced BST), the step count k satisfies 2^k = N, so k = log₂ N. **The base of a log does not matter** in Big O (only a constant factor), but **the base of an exponent does**: 8^n = 2^(3n) differs from 2^n by the non-constant factor 2^(2n).
- **Recursive runtimes:** a function that makes two calls to itself on n−1 has a call tree of depth n with 2^(n+1) − 1 nodes, so it is O(2^N), **not** O(N²). General pattern: **O(branches^depth)**. Its space is only O(depth) = O(N), because only one root-to-leaf path is on the stack at a time. Multiple recursive calls usually mean exponential time.
- **Memoization** (Example 15) turns exponential recursive Fibonacci into O(n) by caching results. This connects to DP (subtopic 8).

## Definitions
| Term | Definition |
|---|---|
| Big O (industry) | The tightest asymptotic description of how runtime/space grows with input size. |
| O / Ω / Θ (academic) | Upper / lower / tight bound. |
| Best / worst / expected case | Runtime on the most favourable / least favourable / typical input. |
| Space complexity | Extra memory as a function of input size, including the call stack. |
| Amortized time | Average cost per operation over a worst-case *sequence* of operations, where rare expensive steps are paid for by many cheap ones. |
| Memoization | Caching the results of recursive calls so each sub-problem is computed only once. |
| Dominant term | The fastest-growing term of a sum. It alone determines the Big O. |

## Worked examples (takeaways, paraphrased; no code reproduced)
1. Two consecutive (non-nested) loops over an array -> O(N). Iterating twice doesn't change the class.
2. Nested loop over all ordered pairs -> O(N²). It also follows from what the code means: there are N² pairs.
3. Inner loop starting at i+1 (unordered pairs) -> still O(N²). Four ways to see it: count iterations (sum 1..N−1 = N(N−1)/2), what it means (about half of all pairs), visualize (half of an N×N matrix), average inner work of N/2 times N. The book stresses *understanding* this pattern, not memorizing it.
4. Nested loops over **two different arrays** -> O(a·b), **not** O(N²). Using N for both inputs is a very common mistake.
5. Adding a fixed 100,000-iteration inner loop changes nothing: still O(a·b).
6. Reversing an array by swapping across the first half -> O(N). The halving is a constant factor.
7. Which of the following are O(N)? O(N+P) with P < N, O(2N) and O(N + log N) are. **O(N+M) is not**, because N and M are unrelated.
8. **Sort each string in an array, then sort the array:** the trap is using N for both the string length and the array length. With s = longest string length and a = array length: sorting each string is O(a·s log s). Sorting the array needs O(a log a) comparisons that each cost O(s), so O(a·s log a). The total is **O(a·s(log a + log s))**. Lesson: give variables meaningful names.
9. **Sum of the nodes of a balanced BST** -> O(N). Each node is visited once. Via branches^depth: 2^(log N) = N. "A BST doesn't mean there's a log."
10. **Primality by trial division up to √n** -> O(√n).
11. Recursive factorial -> O(n).
12. **All permutations of a string** -> about n! leaves, at most n·n! calls, O(n) work per call (string building/printing) -> **O(n²·n!)** upper bound.
13. **Naive recursive Fibonacci** -> O(2^N) by branches^depth. The tighter bound is about O(1.6^N), which is a "bonus point" observation.
14. Printing fib(0..n) with the naive fib -> the sum 2¹ + ... + 2ⁿ is still **O(2ⁿ)**, not O(n·2ⁿ), because n changes from call to call.
15. The same with memoization -> **O(n)**: each fib(i) does constant work after a cache lookup.
16. Recursive "powers of 2 up to n" (recurse on n/2) -> **O(log n)**, derived three ways: trace the halving, count the outputs (log n powers of 2 ≤ n), and rate of increase (one more call each time n doubles).

**Additional problems VI.1–VI.12 (themes only):** a product computed by repeated addition, recursive power, mod by arithmetic, division by repeated addition, integer square root by bisection versus by linear guessing, worst-case lookup in an unbalanced BST, search in a plain (non-search) binary tree, building an array by repeated "copy to a new array one larger" (O(n²)), digit sum (O(log n), i.e. the number of digits), generating all length-k strings and filtering the sorted ones (O(k·c^k)), and array intersection via sorting one array plus binary search (O(b log b + a log b)). In the extract, the answers for VI.1–VI.6 are garbled or missing. Answers 7–12 are present.

## Common misconceptions / pitfalls
- Writing O(2N) or O(N² + N) "for precision".
- Two recursive calls means O(N²). It is usually exponential.
- Using one letter N for unrelated sizes (strings vs array; two arrays).
- "A BST/tree algorithm must have a log in it." Full traversals are O(N).
- Confusing best/worst/expected case with Ω/Θ/O.
- Counting total recursive calls as space. Only the maximum stack depth counts.
- Assuming the log base or a constant factor in an exponent doesn't matter. Log bases don't matter. Exponent bases do.
- Forgetting the cost of the elementary operation: comparing strings costs O(s), and string concatenation costs O(length).

## Notable quotes (≤ 2, attributed, with page/section)
- "Big O just describes the rate of increase." — McDowell, Part VI, "Drop the Constants".

## Conflicts with other sources
- The quicksort best case of O(N) for all-equal elements depends on the implementation (the book says so). With a classic Lomuto partition, all-equal input is actually the *worst* case. Note this when teaching quicksort. A three-way partition gives O(N).
- Industry "Big O = tight bound" differs from textbook usage. Teach both, as the book does.

## Notes for the analyst
- **Subtopics:** "Big O / complexity" (core, 1–2 days). Also "Recursion & DP" (branches^depth, memoization), "Sorting & searching" (quicksort cases, binary search, merge sort in VI.12) and the "Problem-solving method" (step 4 of S001).
- **Exercises for an experienced C programmer:**
  - Translate examples into C++20 and *measure* them with `<chrono>`: time naive versus memoized Fibonacci, and push_back into a `std::vector` versus a vector that grows by +1 each time (`reserve(size()+1)`, the VI.9 pattern). Plotting the numbers makes amortized O(1) versus O(n²) concrete.
  - "Spot the cost" drills on C++-specific hidden costs: `std::string` `+` in a loop, `substr` copies against `std::string_view`, `std::map` against `std::unordered_map` lookups, `std::list` traversal, recursion depth against stack size, and `vector::erase` at the front.
  - Derive-don't-guess quizzes in the style of Examples 4, 7, 8 and 14 (multiple variables, a changing n). These make good auto-graded MCQs.
  - Ask for the space complexity of recursive C functions (stack frames) and for tail-recursion caveats. C/C++ do not guarantee tail-call elimination.
- The book refers to a math appendix (sum of 1..N, sum of powers of 2, bases of logs, "page 630", in Part XI "Advanced Topics"). That part is not in this researcher's share and may need its own source.
