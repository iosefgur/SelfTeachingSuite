# Coding Interview — Lesson & Exam Specs (brief for writers)

Read first: `.claude/skills/curriculum-design/SKILL.md` (lesson template, question block shape,
code questions, exam structure), `plan/subtopics.json`, `plan/teaching_plan.md` (especially
*Weak areas / flagged subtopics*), and the source summaries in `sources/` you are told to cite
(never `sources/_extract/`). This file says **what** to write; the skill says **how** it must look.

## Writer conventions (apply to every file)

### The 6-step backbone (mandatory)
Every worked problem is a `### Worked problem N — <title>` section with exactly these six
sub-headings, in this order (bold run-in headings are fine):
1. **Step 1 — Understand** (CTCI: *Listen*) — inputs, output, constraints, the clarifying questions an interviewer expects, and which detail of the statement matters [S001, S005].
2. **Step 2 — Examples** (CTCI: *Example*) — one specific, big-enough, *non-special* design example traced by hand, plus the edge inputs to keep for step 6 [S005, S001].
3. **Step 3 — Break down & design** (CTCI: *Brute force → Optimize → Walk through*) — the brute force in one or two sentences, then the optimization with the **named technique** (BUD / DIY / Simplify & generalize / Base case & build / Data-structure brainstorm / precompute / space-for-time) and the **BCR**; then a short walk-through of variables and invariants (pseudocode only as brief comments) [S005].
4. **Step 4 — Analyze** — time and space for brute force *and* optimized, using meaningful variable names (n, m, k, s…), not one "N" for everything [S004].
5. **Step 5 — Implement** — a complete, compilable `cpp` program (this becomes a "Try it" example); edge cases handled at the top of the function; helper functions named clearly [S005].
6. **Step 6 — Test** — the CTCI order: conceptual read-through → weird-looking code → hot spots → small cases → special cases [S005]; the program's `main` runs those cases and prints the results, which is the stated `expected` output. One sentence on refactoring if relevant [S001].

Each lesson begins with a 4-line "method card" reminder (the six steps with their CTCI names) linking to L01, and ends with `## Practice problems` (2–4 **original** problems, each with a one-line hint naming the technique; some reappear as check questions).

### Copyright and sourcing
- **Problems must be original or classic-generic** (two-sum, cycle detection, edit distance, merge intervals, LRU cache…). **Never copy or closely paraphrase a CTCI problem statement**, and never reuse the book's example data (e.g. its pairs-with-difference array). Cite the CTCI chapter as the source of the *technique*: "the runner technique [S011]".
- Every factual claim cites `[S0xx]` from this collection. Material in `teaching_plan.md` → *Weak areas* marked [unsourced] is mentioned as such and never tested. Algorithms labelled "our derivation from [S0xx]" may appear in code exercises (the reference solution verifies the output) but not as factual-recall questions.
- Cross-references to the C++ course (`topics/cpp-for-c-programmers_collection`) are allowed as "see C++ course L05", not as `[S0xx]` citations of this collection.
- Quotes ≤ 2 sentences per source section, attributed.

### Files and IDs
- Lessons → `plan/lessons/L##-<slug>.md` (file names fixed below); quizzes → `plan/exams/Q-L##.md`; reviews → `plan/exams/W1-review.md`, `W2-review.md`; final → `plan/exams/final.md`.
- Question IDs: lesson checks `L03-Q1…`; quizzes `Q-L03-1…`; reviews `W1-Q1…`, `W2-Q1…`; final `F-Q1…`. Never reuse an ID; never copy a question verbatim between files (re-use an idea only with new data and a new twist).
- Every question carries `subtopic`, `type`, `difficulty`. Lessons keep `answer`/`grading` inline (teacher-only); exams put them only in `## Answer Key`.
- Type mix: ≤ 40 % mcq per file; use `true-false`, `short` (with `accept:`), `explain`, `exercise`. Distractors come from the misconceptions listed per lesson.
- Difficulty: d1 = recall/recognise; d2 = apply/trace/fix/derive a Big O; d3 = design an algorithm, multi-step code or argue a trade-off.
- **"Solve it" explain questions** (open problem, no code required) ask for the 6-step outline: clarifying questions, brute force + Big O, technique, optimized Big O, 3 test cases. Grading: 1 = all five present and correct optimized complexity; 0.5 = correct idea but missing brute force/tests or wrong complexity; 0 = no workable algorithm.

### Code rules
- `language: cpp`, **C++20**, must compile with **MSVC 19.5x (`/std:c++20 /EHsc /W4`) and GCC 11+/Clang 14+ (`-std=c++20 -Wall -Wextra -pedantic`)** without warnings that matter. One `c` exercise is allowed in L08 (bits) if natural; then C17.
- No `<bits/stdc++.h>`, VLAs, `__builtin_*`, `__attribute__`, GNU extensions, `std::format`/`std::print`, `std::expected`, modules, ranges *views/pipelines* in questions (range *algorithms* such as `std::ranges::sort` are fine). `#include` every header used (MSVC does not include transitively).
- Idiomatic modern C++: `std::vector`/`std::string`/`std::string_view`/`std::span`, `std::unordered_map`/`set`, `std::priority_queue`, `std::unique_ptr` (or an arena `std::vector<Node>` + non-owning indices/pointers), no owning raw `new`/`delete`, no `malloc`, `std::size_t` vs `int` chosen deliberately (point out the unsigned-underflow hot spot `for (size_t i = n - 1; i >= 0; --i)` [S005]).
- Programs finish < 5 s, read no stdin, files, network or args.
- **Determinism**: `expected` only when stdout is identical on all three compilers. Never print: `std::hash` values, unordered-container iteration order (sort first), addresses, `capacity()`, timing (`<chrono>` measurements are allowed only in examples *without* `expected`), random numbers without a fixed algorithm, thread interleavings. Floating output only if exact (e.g. `7.5`). Print `bool` as `0/1` or with `std::boolalpha`, consistently per program.
- Threads: `join()` (or `std::jthread` scope end) before printing results; any printing from several threads is forced into a fixed order (condition variable / turn variable) or the program has no `expected`.
- UB demos are fragments labelled `// UB — do not rely on output`, never with `expected`.
- Code exercise default rubric: 1 = compiles, correct output, required complexity and idiom; 0.5 = correct output but worse complexity than required, or C idiom/safety issue (owning raw pointer, signed bit shifts…); 0 = doesn't compile / wrong / UB.
- Before reporting done, run `python -m apps.studyapp validate --topic coding-interview --files <your files> --run-code` from the project root and fix every PROBLEM and compiler warning in solutions.

### Lesson size
~38 min of reading + checks (~4 theory sections of ~4 min with "▶ Check: see L##-Q#" pointers, then the worked problems, misconceptions, summary). The quiz takes ~10 min. Worked-problem programs are the bulk of the lesson; keep theory sections tight — the student is an experienced C developer.

---

## L01 — The method & Big O
- **File**: `L01-method-and-big-o.md` · **Subtopics**: ST01, ST02, ST18 (communication only) · **Prerequisites**: none · **Day 1**
- **Objectives**
  1. Apply the 6 steps to a problem and name the CTCI flowchart step each corresponds to.
  2. State a brute force with its Big O, then improve it with BUD and argue about the BCR.
  3. Derive Big O for loops (add vs multiply, multiple variables, halving loops) and for recursion (branches^depth; space = max depth).
  4. Distinguish industry Big O from academic O/Θ/Ω, and best/worst/expected case from those bounds.
  5. Explain what interviewers evaluate besides the final answer (thinking aloud, hints, optimality, code quality).
- **Theory sections**
  - `### The 6 steps and the CTCI flowchart` — S001's six steps and the mapping table to Listen/Example/Brute force/Optimize/Walk through/Implement/Test [S001, S005]; Pólya's four phases as independent confirmation [S041]. Example-size reconciliation: big generic examples to discover, small/edge ones to test [S001, S005]. "Every detail is there for a reason" [S005].
  - `### Optimize & solve techniques and the BCR` — BUD, DIY, simplify & generalize, base case & build, data-structure brainstorm [S005]; BCR is about the *problem*, unrelated to best-case runtime; work below the BCR is free; once BCR is reached, optimize space [S005]. Derive, don't guess [S005].
  - `### Big O rules` — growth rate not speed; drop constants and non-dominant terms; a sum of *different* variables stays; add vs multiply; two arrays → O(a·b) [S004]. Academic vs industry meaning; formal set definition [S004, S038]. Best/worst/expected ≠ Ω/O/Θ [S004]; quicksort cases depend on the implementation (one sentence, details in L08) [S004, S037].
  - `### Logs, recursion and space` — halving gives log n; log base irrelevant, exponent base relevant [S004]; branches^depth; recursion stack counts as space, total calls do not [S004]; C/C++ don't guarantee tail-call elimination [S004 notes]. Powers-of-2 table for estimation [S005].
  - `### How you are judged` (short) — interviewers weigh optimality, time, hints needed and code quality relative to other candidates; think aloud; say if you've heard the problem [S005, S002] → ST18.
- **Worked problems** (6-step format; complete programs)
  1. *Pair with a given sum* (classic two-sum). Step 1 asks about negatives, duplicates, using one element twice, what to return. Brute O(n²)/O(1) → hash map value→index O(n)/O(n) (data-structure brainstorm; BCR O(n) because every element must be read) [S001 worked illustration, S005]. Function returns `std::optional<std::pair<std::size_t,std::size_t>>`. Tests in `main`: `{3, 8, 1, 6}` target 7; `{}` target 7; `{4}` target 8 (must not reuse the single element); `{-2, 5, 9}` target 7. `expected`:
     ```
     pair: 2 3
     no pair
     no pair
     pair: 0 2
     ```
  2. *Count pairs with difference k* (distinct values) — BUD bottleneck walk: brute O(n²) → sort + `std::binary_search` O(n log n) → `std::unordered_set` O(n) [S005 technique theme]. **Use our data, not the book's**: `{4, 10, 6, 1, 8, 3, 13}`, k = 3. Program runs all three versions and counts brute-force comparisons. `expected`:
     ```
     brute: 3 (comparisons: 21)
     sort+binary search: 3
     hash set: 3
     ```
  3. *Derive, then count* — four small functions that count their own iterations, each preceded in the lesson by the derivation: unordered pairs over n = 8 (n(n−1)/2); nested loops over two arrays of sizes 3 and 5 (a·b); `for (int i = n; i > 1; i /= 2)` with n = 1024 (log₂ n); `f(n) = f(n−1) + f(n−1)` with base `n <= 0`, n = 5, counting calls (2^(n+1) − 1) [S004]. Steps 1–6 may be compressed (this is an analysis exercise) but step 4 is the core. `expected`:
     ```
     unordered pairs n=8: 28
     two arrays 3x5: 15
     halving n=1024: 10
     calls f(5): 63
     ```
- **Misconceptions** (→ distractors): "skip the brute force, it's obvious" [S005]; "small or special examples are best for designing" [S005]; "BCR = best-case runtime" [S005]; "O(2N) is more precise" [S004]; "two recursive calls → O(N²)" [S004]; "nested loops over two arrays are O(N²)" [S004]; "total recursive calls = space" [S004]; "log base matters / exponent base doesn't" [S004]; "best case = Ω, worst case = O" [S004]; "a wrong final answer means failure" [S005].
- **Practice problems** (original): (a) given a list of meeting-room booking IDs, find whether any ID appears twice — brute vs sort vs hash set, with BCR; (b) derive the Big O of "for each word in a list of w words of length up to s, build its reversed copy, then sort the list" (meaningful variables); (c) count positions i where `a[i] + 1` also occurs in the array.
- **Question budget**: checks **7** (ST01 ×3, ST02 ×3, ST18 ×1; ≥ 1 exercise e.g. "implement the hash-set version of practice (c) and print the count for a given array"; d1 ×3, d2 ×3, d3 ×1). Quiz Q-L01 **8** (ST01 ×3 incl. one "which technique applies first?" and one BCR item, ST02 ×4 incl. a multi-variable derivation and a recursion-tree item, ST18 ×1; ≥ 1 exercise; d1 ×3, d2 ×4, d3 ×1).

## L02 — Arrays, strings & hash tables
- **File**: `L02-arrays-strings-hashing.md` · **Subtopics**: ST03 (+ ST02 amortized, ST01) · **Prerequisites**: L01 · **Day 2**
- **Objectives**
  1. Explain how a chained hash table works, its average vs worst-case cost, load factor and resizing; compare with open addressing.
  2. Choose between a counting array, `std::unordered_map`/`set` and `std::map`/`set`, stating the alphabet/character-set assumption.
  3. Use prefix sums + a hash map to count subarrays with a given sum (works with negatives).
  4. Explain amortized O(1) append and the quadratic cost of naive string building; use `reserve`/`+=`.
- **Theory sections**
  - `### Hash tables inside` — key → hash → bucket → chain; collisions unavoidable; average O(1), worst O(n); hashing a string key costs O(length) [S010, S018, S039]. Load factor, resize by doubling ⇒ amortized O(1) [S039, S038]. Open addressing (linear/quadratic/double hashing), clustering [S039]. Deletion tombstones and the `unordered_map` bucket interface: one sentence each, **[unsourced]**, not tested.
  - `### Choosing the container` — `unordered_map` vs `map` (O(log n), ordered) [S010, S018]; `operator[]` inserts a default value [S018]; counting array `std::array<int, 26>` / 256 when the alphabet is known — ask about ASCII/Unicode/case [S010].
  - `### Amortized growth and string building` — doubling array copies < 2n total; growing by a constant is O(n) per append [S004, S040, S010]; `s = s + w` in a loop is O(x·n²) [S010]; C++: `+=`/`append`, `reserve` [S010 C++ mapping].
  - `### Prefix sums meet hashing` — count of prefix values seen so far; the tree path-sum version of the same trick is in CTCI ch. 4 [S013]; why sliding windows fail with negatives (preview of L03) [S033].
- **Worked problems**
  1. *Group anagrams* (classic). Step 1: lowercase ASCII only? output order? Brute: compare every pair with sorted copies O(w²·s log s); optimized: key = sorted word (or 26-count signature) → `unordered_map<string, vector<string>>` O(w·s log s) [S005 simplify & generalize, S010]. Because unordered iteration order is unspecified, sort each group and then the groups before printing. Input `{"listen","stone","silent","notes","enlist","tones","apple"}`. `expected`:
     ```
     apple
     enlist listen silent
     notes stone tones
     ```
  2. *Count subarrays with sum k* (classic). Brute O(n²) with running sums → prefix sum + `unordered_map<long long,int>` of prefix counts, O(n)/O(n) (BUD: duplicated work) [S013 technique, S005]. Hot spot: seed the map with prefix 0 → count 1. Input `{1, 2, 3, -2, 2, 1}`, k = 3, plus `{}` k = 0 (→ 0) and `{0, 0}` k = 0 (→ 3). `expected`:
     ```
     brute: 5
     prefix+hash: 5
     empty: 0
     zeros: 3
     ```
  3. *Why amortized O(1)?* — a tiny hand-written `GrowArray` that counts element copies (do **not** print `std::vector::capacity`, it is implementation-defined): 16 pushes from capacity 1 with doubling vs with +1 growth [S004, S040]. Step 4 derives 1+2+4+8 and 1+2+…+15 before running. `expected`:
     ```
     doubling: 15 copies for 16 pushes
     grow-by-one: 120 copies for 16 pushes
     ```
- **Misconceptions**: "hash lookup is always O(1)" [S010, S039]; "amortized = average over random inputs" [S038, S040]; "any growth policy gives amortized O(1)" [S040]; "`m[key]` is a harmless read" [S018]; "a sliding window works for any subarray-sum problem" [S033]; "don't need to ask about the character set" [S010]; "`s = s + w` in a loop is linear" [S010].
- **Practice problems** (original): (a) index of the first character that occurs exactly once in a log line (counting array, two passes); (b) given two shopping lists, print items on both, sorted (hash set, then sort output); (c) longest run of consecutive integers present in an unsorted array (hash set, O(n)) — d3.
- **Question budget**: checks **6** (ST03 ×4, ST02 ×1 amortized, ST01 ×1 technique naming; ≥ 1 exercise; d1 ×2, d2 ×3, d3 ×1). Quiz **7** (ST03 ×5, ST02 ×1, ST01 ×1; ≥ 1 exercise e.g. practice (a) or "most frequent word, ties → alphabetically smallest"; d1 ×2, d2 ×4, d3 ×1).

## L03 — Two pointers, sliding window & testing
- **File**: `L03-two-pointers-sliding-window-testing.md` · **Subtopics**: ST04, ST05 · **Prerequisites**: L01, L02 · **Day 3**
- **Objectives**
  1. Apply opposite-end two pointers on sorted input and explain why each move safely discards candidates.
  2. Implement fixed and variable sliding windows and state the monotonicity condition that makes them correct.
  3. Use sortedness to reach O(n) time / O(1) space where a hash set needs O(n) space (BCR then space).
  4. Build a test list from equivalence partitions and boundary values, following the CTCI test order, and write an assert-style driver; recognise the GoogleTest shape.
- **Theory sections**
  - `### Two pointers` — opposite ends vs same direction; linear because each pointer moves ≤ n times; often needs sorting first (+O(n log n)) [S033]. CTCI's BCR walk to a two-pointer O(n)/O(1) for common elements of two sorted arrays [S005].
  - `### Sliding windows` — fixed size; variable size (extend right, shrink left) [S033]; the window-permutation idea as a DIY example [S005]; monotonicity requirement — fails with negative numbers (our note in S033) → use prefix sums (L02).
  - `### Testing like an interviewer` — CTCI test order [S005]; normal/extreme/illegal/strange inputs [S022]; equivalence partitioning and boundary values (two cases per boundary) [S049]; root-cause before patching [S005].
  - `### Test drivers in C++` — plain `assert` or a tiny `check(name, got, want)` helper printing PASS/FAIL (runs in the Study App); GoogleTest `TEST`, `EXPECT_EQ` vs `ASSERT_EQ`, fixtures, `RUN_ALL_TESTS` shown as a **non-runnable fragment** (GoogleTest is not installed for the Run button) [S048].
- **Worked problems**
  1. *Pair sum in a sorted array + common elements of two sorted arrays*. Brute O(n²) → hash set O(n)/O(n) → two pointers O(n)/O(1) using sortedness ("unused information") [S005, S033]. Inputs: `{1, 3, 4, 6, 8, 11}` target 10; common elements of that array and `{2, 3, 6, 9, 11, 13}`. Step 2 traces the pointer moves for the pair. `expected`:
     ```
     pair: 4 6
     common: 3
     ```
  2. *Longest substring without repeating characters* (classic) — variable window with last-seen positions in `std::array<int, 256>`; hot spot: the left edge must never move backwards (`l = max(l, last[c] + 1)`), exposed by `"abba"` [S033, S005]. Brute O(n³)/O(n²) → O(n) time, O(alphabet) space. Tests: `"interview"`, `"aaaa"`, `""`, `"abba"`. `expected`:
     ```
     interview 6
     aaaa 1
     <empty> 0
     abba 2
     ```
  3. *Shortest subarray with sum ≥ target (positive values) + a test driver* (classic) — variable window; Step 6 is the focus: partitions (empty, single element hitting/missing the target, no window, whole array) and boundary values [S049, S022]; a `check()` helper prints PASS lines; a GoogleTest version of two of the tests shown as a fragment [S048]. Cases: `{1,4,2,2,5,1}` t=8 → 3; `{}` t=8 → 0; `{9}` t=8 → 1; `{1,1}` t=5 → 0; `{2,2,2,2}` t=8 → 4. `expected`:
     ```
     PASS typical
     PASS empty
     PASS single
     PASS none
     PASS whole
     ```
- **Misconceptions**: "two pointers work on unsorted input" [S033]; "sliding window works with negative numbers" [S033]; "a hash set is always the best answer" (BCR then space) [S005]; "testing = a long list of cases" [S022]; "re-trace the big design example to test" [S005]; "boundary = any value near the edge" (must be a real member of a partition) [S049]; "use `ASSERT_*` everywhere" [S048]; "patch the first symptom" [S005].
- **Practice problems** (original): (a) given sorted daily temperatures and a band width w, the longest stretch of days whose max−min ≤ w (variable window; sorted ⇒ simple); (b) count pairs in a sorted array with sum < target (two pointers, count in O(n)); (c) write 6 boundary-value tests for a function `clamp_percent(int)` that maps to [0, 100].
- **Question budget**: checks **7** (ST04 ×4, ST05 ×3; ≥ 1 exercise; d1 ×2, d2 ×4, d3 ×1). Quiz **7** (ST04 ×4, ST05 ×3 incl. one "list the test cases by partition" item and one EXPECT vs ASSERT item; ≥ 1 exercise e.g. max sum of any window of size k, with tests; d1 ×2, d2 ×4, d3 ×1).

## L04 — Linked lists, stacks & queues
- **File**: `L04-linked-lists-stacks-queues.md` · **Subtopics**: ST06, ST07 · **Prerequisites**: L01, L02 · **Day 4**
- **Objectives**
  1. Reverse a list and find its middle with the runner technique; detect a cycle and its entry with Floyd's algorithm.
  2. Choose an ownership model for nodes (`unique_ptr` next, or an arena `vector<Node>` with non-owning links) and explain the recursive-destruction pitfall.
  3. Use `std::stack`/`std::queue`/`std::deque` correctly (`top()` then `pop()`, check `empty()`), and implement min-stack and queue-via-two-stacks.
  4. Apply the monotonic stack/deque invariant (next greater element, sliding-window maximum) and justify amortized O(1) per element.
- **Theory sections**
  - `### Lists in C++` — singly vs doubly (ask!) [S011]; `std::forward_list`/`std::list` [S011, S018]; `unique_ptr<Node> next`, and why destroying a long chain recurses once per node → iterative destructor [S047, S011]; identity vs value (compare node addresses for intersection) [S011].
  - `### The runner technique` — fast/slow pointers for the middle, k-th from the end, cycle detection [S011].
  - `### Stacks and queues` — LIFO/FIFO uses (backtracking, BFS) [S012]; STL adaptors, `pop()` returns `void`, no underflow exception [S012, S018]; min-stack with (value, min) pairs, `<=` vs `<` with duplicates [S012, S032]; queue via two stacks, lazy transfer, amortized O(1) [S012, S032].
  - `### Monotonic stack and deque` — monotonic deque for the window minimum, each element enters/leaves once [S032, S033]; next greater element is **our derivation from the same invariant** [S032] (label it).
- **Worked problems**
  1. *Reverse a list and find its middle* — `unique_ptr`-linked list 1..5, iterative reversal by moving `unique_ptr`s (no raw `new`), middle via runner, iterative destructor [S011, S047]. Brute for middle: count then walk (two passes); runner: one pass. Tests also on a 1-node and 2-node list (define "middle" for even length in step 1: the second middle). `expected`:
     ```
     reversed: 5 4 3 2 1
     middle: 3
     middle of 1: 1
     middle of 1 2: 2
     ```
  2. *Cycle detection and entry (Floyd)* — nodes in an arena `std::vector<Node>` with `Node* next` (non-owning; the vector owns) so a cycle doesn't create an ownership loop. Brute: `unordered_set<const Node*>` O(n)/O(n) → Floyd O(n)/O(1) [S011]. Lists: 0→1→…→6→3 and 0→1→2. `expected`:
     ```
     cycle starts at 3
     no cycle
     ```
  3. *Next greater element & sliding-window maximum* — brute O(n²) / O(n·k) → monotonic stack / deque of indices, O(n) amortized [S032, S033]. Array `{2, 7, 3, 5, 4, 6, 8}`, window k = 3. `expected`:
     ```
     next greater: 7 8 5 6 6 8 -1
     window max: 7 7 5 6 8
     ```
- **Misconceptions**: "smart pointers make long lists automatically safe" [S047]; "intersection by equal values" [S011]; "`stack.pop()` returns the value" [S012, S018]; "min-stack with one min variable is O(1)" [S012]; "`<` is fine for duplicate minima" [S012]; "the monotonic deque stores every element" [S032]; "queue-min is O(1) worst case" (amortized) [S032]; "recursion on a list is free" (O(n) stack) [S011].
- **Practice problems** (original): (a) remove the k-th node from the end in one pass (runner) on a `unique_ptr` list; (b) check whether a bracket string `([]{})` is balanced (stack); (c) for each day's stock price, how many consecutive previous days had a price ≤ today (monotonic stack) — d3.
- **Question budget**: checks **6** (ST06 ×3, ST07 ×3; ≥ 1 exercise; d1 ×2, d2 ×3, d3 ×1). Quiz **7** (ST06 ×3 incl. one "why can this destructor crash?" explain, ST07 ×4 incl. one min-stack exercise; d1 ×2, d2 ×4, d3 ×1).

## L05 — Trees, BSTs, heaps & tries
- **File**: `L05-trees-heaps-tries.md` · **Subtopics**: ST08 (+ ST01) · **Prerequisites**: L01, L04 · **Day 6**
- **Objectives**
  1. Use tree vocabulary precisely (binary vs BST, balanced, complete, full, perfect) and ask the right clarifying questions.
  2. Write in/pre/post-order traversals and validate a BST with min/max bounds; state recursion depth O(h).
  3. Explain heap insert/extract and O(n) bottom-up heapify; use `std::priority_queue` as max- and min-heap.
  4. Solve a running-median problem with two heaps and a prefix-count problem with a trie.
- **Theory sections**
  - `### Trees and the questions to ask` — definitions; don't assume BST/balanced/perfect; duplicates convention [S013].
  - `### Traversals and recursion depth` — in-order on BST = sorted; depth O(h), O(n) for a degenerate tree → stack risk in C++ [S013]; summing all nodes is O(n) even in a BST [S004].
  - `### Heaps` — min-heap bubble up/down [S013]; Floyd heapify O(n) vs n inserts O(n log n) [S037]; `std::priority_queue` is a **max-heap**, `std::greater<>` for min; no decrease-key [S018]. Two-heap median from the data-structure brainstorm [S005].
  - `### Tries` — nodes with child links + end-of-word flag; prefix query O(K), same as hashing the key [S013]. C++: `std::array<std::unique_ptr<Node>, 26>`.
- **Worked problems**
  1. *Is it a valid BST?* — brute: for each node check its whole subtree (O(n²) worst); optimized: pass (min, max) bounds down, O(n)/O(h) [S013]. Show the naive "children only" check failing. Tree A: 8(3(1, 6(4, 7)), 10); tree B: 8(3(1, 9), 10). Nodes owned by `unique_ptr`. `expected`:
     ```
     inorder A: 1 3 4 6 7 8 10
     A valid: 1
     B valid: 0
     B children-only check: 1
     ```
  2. *Running median of a stream* — brute: insert into a sorted vector, O(n) per insert; optimized: max-heap of the lower half + min-heap of the upper half, sizes within one, O(log n) per insert, O(1) query [S005 data-structure brainstorm, S018]. Stream `{5, 15, 1, 3, 8, 7, 9, 10}`; print the median after each element as `double`. `expected`:
     ```
     5 10 5 4 5 6 7 7.5
     ```
  3. *Prefix counts with a trie* — brute: scan all words per query O(w·s); trie with a per-node pass-through count, O(K) per query [S013]. Words `{"car","card","care","cat","dog"}`; queries `car`, `ca`, `do`, `z`, and whole-word lookups `ca`, `card`. `expected`:
     ```
     prefix car: 3
     prefix ca: 4
     prefix do: 1
     prefix z: 0
     word ca: 0
     word card: 1
     ```
- **Misconceptions**: "binary tree = BST" [S013]; "checking children is enough for a BST" [S013]; "a tree algorithm must be O(log n)" [S004]; "building a heap is O(n log n)" [S037]; "`priority_queue` is a min-heap" [S018]; "a trie is asymptotically faster than a hash table for exact lookup" [S013]; "tree recursion uses O(log n) stack" (O(h)) [S013].
- **Practice problems** (original): (a) the k-th smallest value in a BST via in-order with early stop; (b) the k largest scores from a stream using a size-k min-heap — O(n log k); (c) height of a binary tree iteratively with a queue (level order).
- **Question budget**: checks **6** (ST08 ×5, ST01 ×1 data-structure brainstorm; ≥ 1 exercise; d1 ×2, d2 ×3, d3 ×1). Quiz **7** (ST08 ×6 incl. a heap-direction distractor item and a traversal-trace item, ST01 ×1; ≥ 1 exercise e.g. practice (b); d1 ×2, d2 ×4, d3 ×1).

## L06 — Graphs
- **File**: `L06-graphs.md` · **Subtopics**: ST09 (+ ST01) · **Prerequisites**: L04, L05 · **Day 8**
- **Objectives**
  1. Represent graphs (adjacency list vs matrix) and choose BFS vs DFS; mark visited correctly (on enqueue for BFS).
  2. Compute unweighted shortest paths with BFS and weighted ones with Dijkstra (non-negative weights, lazy deletion).
  3. Produce a topological order with Kahn's algorithm and detect a cycle.
  4. Implement union-find with path compression + union by size, and state its amortized cost.
- **Theory sections**
  - `### Representations, DFS and BFS` — list vs matrix; DFS needs visited marks; BFS uses a queue, not recursion; mark when enqueuing; bidirectional search O(k^(d/2)) [S013]; BFS layers ⇒ fewest edges, `dist`/`parent` arrays [S031].
  - `### Topological sort` — derived in CTCI's build-order problem [S013]; Kahn's in-degree queue; a cycle leaves nodes unprocessed. Use a min-heap of ready nodes when a deterministic order is wanted (our choice, cite S018 for the min-heap idiom).
  - `### Dijkstra` — non-negative weights; proof idea; `priority_queue<pair<…>, vector<…>, greater<>>` + stale-entry check; O(m log n) [S031]. Bellman–Ford only named for negative weights [S031].
  - `### Union-find` — make/find/union; path compression + union by size → amortized O(α(n)) [S030]; deadlock detection as a cycle in a wait-for graph previews L09 [S024].
- **Worked problems**
  1. *Shortest path in a grid maze* — BFS on implicit grid graph, 4 directions; brute: DFS over all paths (exponential) [S031, S013]. Grid (S = start, E = end, # = wall), plus a variant with E walled off → −1:
     ```
     S..#.
     ##.#.
     .....
     .###E
     ```
     `expected`:
     ```
     shortest: 7
     unreachable: -1
     ```
  2. *Build order (topological sort with cycle detection)* — tasks 0..5, edges 5→2, 5→0, 4→0, 4→1, 2→3, 3→1; ready set as a min-heap for a deterministic order; then add edge 1→5 to create a cycle [S013, S018]. `expected`:
     ```
     order: 4 5 0 2 3 1
     cycle detected
     ```
  3. *Network delay (Dijkstra)* — directed weighted edges (0→1,4) (0→2,1) (2→1,2) (1→3,1) (2→3,5) (3→4,3), source 0; time for a signal to reach all nodes = max distance; brute: Bellman-style relax-all-edges n−1 times O(n·m) mentioned only [S031]. `expected`:
     ```
     dist: 0 3 1 4 7
     max delay: 7
     ```
  4. *(short, inside the union-find theory section — full program, steps 1–6 compressed)* — n = 6, edges (0,1), (1,2), (3,4), (2,0); report the first edge that closes a cycle and the number of components [S030]. `expected`:
     ```
     redundant: 2 0
     components: 3
     ```
- **Misconceptions**: "BFS can be written recursively" [S013]; "mark visited when dequeuing" (duplicates in queue) [S013]; "DFS on a graph doesn't need visited marks" [S013]; "Dijkstra works with negative edges" [S031]; "`priority_queue` pops the smallest" [S018, S031]; "skip the stale-entry check" [S031]; "O(α(n)) is the worst case of every DSU call" [S030]; "BFS gives shortest paths in weighted graphs" [S031].
- **Practice problems** (original): (a) number of islands in a character grid (BFS/DFS or DSU); (b) is an undirected graph bipartite (BFS 2-colouring); (c) minimum number of "word ladder"-style single-letter changes between two short words given a dictionary (BFS on implicit graph) — d3.
- **Question budget**: checks **6** (ST09 ×5, ST01 ×1; ≥ 1 exercise; d1 ×2, d2 ×3, d3 ×1). Quiz **7** (ST09 ×7 incl. one "which algorithm?" mcq across BFS/Dijkstra/topo/DSU and one Dijkstra trace; ≥ 1 exercise e.g. practice (a); d1 ×2, d2 ×4, d3 ×1).

## L07 — Recursion, backtracking & dynamic programming
- **File**: `L07-recursion-backtracking-dp.md` · **Subtopics**: ST10, ST11 (+ ST02) · **Prerequisites**: L01, L05 · **Day 9**
- **Objectives**
  1. Recognise recursive structure and write choose → recurse → undo backtracking; derive O(branches^depth) and stack depth.
  2. Generate subsets and distinct permutations (incl. `std::next_permutation` on sorted input).
  3. Turn overlapping recursion into memoization and then bottom-up tabulation; reduce space.
  4. Define state, recurrence, base cases and fill order for a 2-D DP (edit distance, LCS); recognise 0/1 knapsack as pseudo-polynomial.
- **Theory sections**
  - `### Recursion and backtracking` — recognising recursive problems; bottom-up / top-down / half-and-half [S017]; base case & build [S005]; undo shared state [S017]; O(n·2^n) subsets, permutations O(n²·n!) bound [S004]; recursion depth and C++ stack limits [S017]. `std::next_permutation` semantics and duplicates [S046].
  - `### From recursion to DP` — draw the tree, cache overlaps, Fibonacci exponential → O(n) → O(1) space [S017, S004]; terminology: CTCI calls memoization DP too [S017]; count overflow → `long long` [S017].
  - `### 2-D DP recipe` — state → recurrence → base → order → space reduction → traceback; edit distance (Wagner–Fischer), LCS, 0/1 knapsack recurrence and pseudo-polynomial O(nW) [S036]; two rows lose the edit script [S036]. 1-D knapsack array with descending capacity: **our derivation**, shown, not tested [S036 note]. Weighted interval scheduling as 1-D DP over sorted input (one paragraph) [S035].
- **Worked problems**
  1. *All subsets and distinct permutations* — base case & build [S005]; backtracking with exclude-first recursion on `{1, 2, 3}`; then distinct permutations of `"aab"` with sort + `next_permutation` [S046]; Step 4: O(n·2^n) and O(n·n!) [S004]. `expected`:
     ```
     subsets: [] [3] [2] [2 3] [1] [1 3] [1 2] [1 2 3]
     perms: aab aba baa
     ```
  2. *Fewest coins* (classic coin change) — Step 3 tries greedy first and shows it fails for coins `{1, 4, 6}`, amount 8 (greedy 6+1+1 = 3 coins; optimal 4+4) — "solve it incorrectly, then fix" [S005]; plain recursion → memo → bottom-up `vector<int>` O(amount·coins) [S017]. Tests: amount 0 → 0; coins `{5, 10}`, amount 3 → −1. `expected`:
     ```
     greedy: 3
     dp: 2
     amount 0: 0
     impossible: -1
     ```
  3. *Edit distance and LCS* — 2-D table recipe [S036]: edit distance `monday` → `money` and LCS length + reconstruction of the same pair (the LCS `mony` is unique, so the traceback output is deterministic); then the two-row version of edit distance gives the same number [S036]. Brute: recursion over three choices, O(3^(m+n)). `expected`:
     ```
     edit distance: 2
     lcs: mony (4)
     two-row edit distance: 2
     ```
- **Misconceptions**: "naive Fibonacci is O(n²)" [S004, S017]; "memoization and DP are different algorithms" [S017]; "greedy coin change is always optimal" (our counterexample, technique S005); "O(nW) knapsack is polynomial" [S036]; "subsequence = substring" [S036]; "the two-row table still gives the edit script" [S036]; "`next_permutation` on unsorted input lists all permutations" [S046]; "deep recursion is free in C++" [S017].
- **Practice problems** (original): (a) number of ways to climb n stairs taking 1, 2 or 3 steps (`long long`, n = 40); (b) all strings of n pairs of balanced brackets (backtracking with open/close counts); (c) number of monotone lattice paths in a grid with blocked cells (2-D DP) — d3.
- **Question budget**: checks **7** (ST10 ×3, ST11 ×3, ST02 ×1 recursion-tree Big O; ≥ 1 exercise; d1 ×2, d2 ×4, d3 ×1). Quiz **7** (ST10 ×3, ST11 ×4 incl. one "write the recurrence and base cases" explain; ≥ 1 exercise e.g. practice (a) or (c); d1 ×2, d2 ×4, d3 ×1).

## L08 — Sorting, searching & bits
- **File**: `L08-sorting-searching-bits.md` · **Subtopics**: ST12, ST13 (+ ST01) · **Prerequisites**: L01–L03 · **Day 10**
- **Objectives**
  1. Compare sorting algorithms (best/avg/worst, memory, stability) and pick the right `std::` algorithm (`sort`, `stable_sort`, `partial_sort`, `nth_element`).
  2. Explain the quicksort conflict: partition scheme decides the all-equal case; stack O(log n) only with smaller-side-first.
  3. Write binary-search variants (first/last occurrence, rotated array) without overflow or off-by-one, and map them to `lower_bound`/`upper_bound`/`equal_range`.
  4. Solve interval problems: merge, maximum overlap by event sweep, maximum non-overlapping by earliest finish.
  5. Manipulate bits with unsigned masks and C++20 `<bit>`, and apply `n & (n−1)` and XOR tricks.
- **Theory sections**
  - `### Sorting trade-offs` — table from S037 (insertion, merge, heap, quick, introsort); stability [S037]; comparison lower bound; counting sort O(n + k) stable via backwards placement [S037]; CTCI's five algorithms [S021]; external sort / bit-vector hints from size constraints [S021].
  - `### Quicksort, honestly` — Lomuto vs Hoare vs three-way on all-equal keys; pivot choice; stack depth [S037] — resolves S004/S021 claims (state the conflict explicitly).
  - `### Binary search variants` — off-by-one warnings, think beyond plain binary search [S021]; `lo + (hi − lo) / 2` or `std::midpoint` [S021 note]; degenerate O(n) with duplicates in rotated search [S021].
  - `### Intervals` — sweep over sorted endpoints with a counter [S034]; greedy by earliest finish, why earliest-start/shortest fail [S035]; merge intervals and meeting rooms are **our derivations from the sweep** [S034]; half-open vs closed tie-breaking [S034].
  - `### Bits for C programmers` — masks get/set/clear/update, two's complement, arithmetic vs logical shift; use unsigned (signed shifts/overflow pitfalls) [S014]; `<bit>`: `popcount`, `countr_zero`, `has_single_bit` take unsigned only, `countr_zero(0)` = width [S046, S018]; `n & (n − 1)` and the n = 0 trap [S014]; bit vectors (`std::bitset`, `vector<bool>`) [S021, S005].
- **Worked problems**
  1. *Binary-search variants* — first and last index of a value, count via `equal_range`, first element ≥ x, and search in a rotated sorted array (no duplicates) [S021]; brute O(n) scans vs O(log n). Array `{1, 2, 2, 2, 5, 7, 9}` (value 2; x = 6); rotated `{15, 18, 22, 3, 5, 9, 12}` (find 5 and 16). `expected`:
     ```
     first 2: 1
     last 2: 3
     count 2: 3
     first >= 6: 5
     rotated find 5: 4
     rotated find 16: -1
     ```
  2. *Interval toolkit* — sort + sweep/greedy, each O(n log n) vs O(n²) brute [S034, S035]. Merge `{[1,3],[2,6],[8,10],[9,12],[15,18]}` (closed); rooms needed for half-open `{[0,30),[5,10),[10,15),[15,20)}` (ends before starts at equal times); max non-overlapping among half-open `{[1,3),[2,5),[4,7),[6,9),[8,10),[9,12)}`. `expected`:
     ```
     merged: [1,6] [8,12] [15,18]
     rooms: 2
     max non-overlapping: 3
     ```
  3. *Bit toolkit* — `std::uint32_t x = 180` (0b1011'0100): popcount by Kernighan's loop vs `std::popcount`; `countr_zero`; power-of-two test `x && !(x & (x − 1))` vs `std::has_single_bit` for 64 and 180; set bit 0; clear bit 7; the single non-duplicated value in `{4, 1, 2, 1, 2}` by XOR; bits to flip to turn 29 into 15 [S014, S046]. `expected`:
     ```
     popcount: 4 4
     countr_zero: 2
     pow2 64: 1 1
     pow2 180: 0 0
     set bit 0: 181
     clear bit 7: 52
     single: 4
     flips 29->15: 2
     ```
- **Misconceptions**: "quicksort is fastest on all-equal input" [S037]; "quicksort always uses O(log n) memory" [S037, S021]; "`std::sort` is stable" [S037]; "heap building is O(n log n)" [S037]; "`(lo + hi) / 2` is always safe" [S021]; "rotated search stays O(log n) with duplicates" [S021]; "greedy by earliest start / shortest interval is optimal" [S035]; "`std::popcount(int)` compiles" [S046]; "signed right shift is logical in C++" [S014]; "`n & (n−1) == 0` alone tests a power of two" (n = 0) [S014].
- **Practice problems** (original): (a) smallest integer square root ≤ n by binary search on the answer (`long long`, no `sqrt`); (b) stable counting sort of exam scores 0..100 with names, keeping input order for ties; (c) given closed intervals of busy time for two people, list free intervals within [9, 17] — d3; (d) reverse the bits of a `uint32_t` (C17 allowed).
- **Question budget**: checks **7** (ST12 ×4, ST13 ×2, ST01 ×1 "which detail of the statement signals binary search / external sort?"; ≥ 1 exercise; d1 ×2, d2 ×4, d3 ×1). Quiz **7** (ST12 ×4 incl. one quicksort-conflict explain, ST13 ×3 incl. one "will this compile?" `<bit>` item; ≥ 1 exercise; d1 ×2, d2 ×4, d3 ×1).

## L09 — C/C++ interview questions, threads & locks
- **File**: `L09-cpp-questions-threads-locks.md` · **Subtopics**: ST14, ST15 · **Prerequisites**: L04, L06 (and the C++ course L05, L06, L10, L14 recommended) · **Day 12**
- **Objectives**
  1. Answer classic C/C++ questions with the modern answer: how virtual dispatch works (vtable), why polymorphic bases need virtual destructors, shallow vs deep copy vs move, `unique_ptr` by default / `shared_ptr` for shared ownership.
  2. State why `volatile` is not synchronization and what a data race is (UB); fix a racy counter with `std::atomic` or a mutex.
  3. Name the four deadlock conditions and prevent deadlock with lock ordering or `std::scoped_lock`.
  4. Use `std::condition_variable` with a predicate to order threads; explain release/acquire publication.
- **Theory sections**
  - `### Classic C/C++ questions, modern answers` — static vs dynamic binding, vtables, pure virtual, virtual destructor, overloading vs overriding [S023]; shallow/deep copy and the rule of 3/5/0 (point to C++ course L05) [S023]; hand-written ref-counted pointer as an exercise vs `make_unique`/`make_shared` in real code [S023]; templates vs generics [S027]; book style to avoid (`void main`, owning raw pointers) [S023]; long `unique_ptr` chains [S047].
  - `### Data races and the volatile myth` — data race definition = UB; happens-before; `volatile` gives no atomicity/ordering; MSVC `/volatile:ms` origin; `sig_atomic_t` legit use [S045]. **State the conflict**: CTCI 12.6 [S023] and 15.1 "immediately visible" [S024] vs the standard [S045, S028].
  - `### Atomics and memory order` — `std::atomic<int>`, `fetch_add`, relaxed for counters, release/acquire for a ready flag guarding data, default seq_cst [S045].
  - `### Locks and deadlock` — process vs thread [S024]; mutex + `lock_guard`; Coffman conditions; lock ordering; `std::scoped_lock(m1, m2)` deadlock avoidance; unnamed-temporary bug [S024, S028]; dining philosophers as discussion [S024]; check-then-act races [S024].
  - `### Condition variables` — `unique_lock`, wait with predicate (spurious/lost wakeups), modify shared state under the mutex [S028, S024]; `std::jthread` joins automatically [S024]. Reader-writer locks / thread pools / producer–consumer: one-line "exists" mention, not tested (RR-003).
- **Worked problems**
  1. *Polymorphism, virtual destructors and ownership* (a "trace the output" interview classic) — `struct Base { virtual ~Base(); virtual void speak() const; }`, `Derived` overriding; `std::unique_ptr<Base> p = std::make_unique<Derived>()`; then `p.reset()`; then a `shared_ptr` copied and reset printing `use_count()`. Step 3 discusses what goes wrong without `virtual` on the destructor (UB — described, not run) [S023]. `expected`:
     ```
     Derived::speak
     ~Derived
     ~Base
     count=1
     count=2
     count=1
     ```
  2. *A counter shared by 4 threads* — the racy `int`/`volatile int` version appears only as a commented fragment labelled UB [S045]; correct versions: `std::atomic<int>` with `fetch_add(1, std::memory_order_relaxed)` and an `int` under `std::mutex` + `std::lock_guard`, 4 threads × 10000 each; plus a release/acquire handoff (producer writes `data = 42`, then `ready.store(true, release)`; consumer spins on `acquire` load and stores what it read; main prints after join) [S045, S028]. `expected`:
     ```
     atomic: 40000
     mutex: 40000
     handoff: 42
     ```
  3. *Bank transfers without deadlock, and ping-pong ordering* — two accounts A = B = 1000; thread 1 moves 1 from A to B 1000 times, thread 2 moves 1 from B to A 500 times, opposite lock order ⇒ deadlock risk; fix with `std::scoped_lock lk(a.m, b.m)` [S028, S024]; Step 3 names the four conditions and which one the fix breaks. Then two threads alternate printing `ping`/`pong` 3 times each using a `condition_variable` with a predicate on a turn variable [S028]. `expected`:
     ```
     A=500 B=1500 total=2000
     ping
     pong
     ping
     pong
     ping
     pong
     ```
- **Misconceptions**: "`volatile` makes a shared flag thread-safe" [S045, S023 conflict]; "one thread's write is immediately visible to others" [S045, S024 conflict]; "relaxed is fine for a ready flag guarding data" [S045]; "a non-virtual destructor is fine if the derived class has no members" (UB anyway) [S023]; "`std::lock_guard(m);` locks for the scope" (unnamed temporary) [S028]; "wait without a predicate is OK" [S028]; "try-lock-and-back-off can't fail" (livelock) [S024]; "smart pointers make deep structures safe to destroy" [S047]; "templates are Java generics" [S027].
- **Practice problems** (original): (a) a move-only `Owner<T>` (like a minimal `unique_ptr`) with `release`/`reset`, deleted copy; (b) three threads that must print `first`, `second`, `third` in that order regardless of start order (condition variable or `std::latch`); (c) explain whether a given lock-acquisition pattern across three mutexes can deadlock and fix it by ordering.
- **Question budget**: checks **7** (ST14 ×4, ST15 ×3; ≥ 1 exercise; d1 ×2, d2 ×4, d3 ×1). Quiz **7** (ST14 ×3 incl. one vtable/virtual-destructor explain, ST15 ×4 incl. one "is this a data race?" item and one deadlock-conditions item; ≥ 1 exercise e.g. fix a racy counter or practice (b); d1 ×2, d2 ×4, d3 ×1).

## L10 — Math & logic, design rounds & behavioral
- **File**: `L10-math-design-behavioral.md` · **Subtopics**: ST16, ST17, ST18 · **Prerequisites**: L01, L02, L04, L09 · **Day 13**
- **Objectives**
  1. Use primes/sieve/gcd and the basic probability rules; attack a puzzle by writing down rules and balancing the worst case.
  2. Run the OOD 4-step approach and implement an LRU cache in O(1) per operation.
  3. Sketch a system with the scalability recipe (constraints → high level → components → bottlenecks) and use caching, sharding, consistent hashing, CAP and rate limiting correctly.
  4. Tell a STAR story with the action dominating, and prepare questions for the interviewer.
- **Theory sections**
  - `### Math you actually need` — primes, divisibility, gcd/lcm, sieve; `i*i` overflow (C++ note) [S015]; independence vs mutual exclusivity; logs, n!, expectation [S038]; puzzle strategies: start talking, write rules, worst-case balancing, reuse DIY/base case & build [S015, S041].
  - `### Object-oriented design` — four steps, Singleton/Factory cautions, don't subclass for runtime-changing state, skeleton not full code [S016]; C++ virtual destructor reminder (→ L09) [S016]. Thin area: no SOLID questions.
  - `### System design basics` — recipe [S020, S043]; performance vs scalability, latency vs throughput, caching strategies, sharding, denormalization, queues and back pressure [S043]; `mod N` remaps almost all keys → consistent hashing with virtual nodes [S020, S044]; CAP during a partition (not "pick 2") [S044, S043]; token bucket [S044]; numbers for estimation [S043, S005].
  - `### Behavioral rounds and the process` — what is evaluated, preparation grid, 2–3 projects, "I" not "we", questions to ask [S003, S002]; STAR 15/10/50/25 vs S.A.R. [S042, S003]; offers in one paragraph, dated [S006].
- **Worked problems**
  1. *Primes and gcd* (math in the 6-step frame) — count/list primes ≤ 50 by trial division up to √k for each k (O(n√n)) vs the Sieve of Eratosthenes starting at p² [S015]; the sieve's O(n log log n) bound is not in our sources — mention it as **[unsourced]**, never test it; `std::gcd`/`std::lcm` for 84 and 36. `expected`:
     ```
     primes <= 50: 2 3 5 7 11 13 17 19 23 29 31 37 41 43 47
     count: 15
     gcd(84,36)=12 lcm=252
     ```
  2. *LRU cache* — OOD steps (who uses it, core objects, relationships, actions) then implementation: `std::list<std::pair<int,std::string>>` + `std::unordered_map<int, list::iterator>`, `splice` to move to front, O(1) get/put [S020 mapping, S016]. Capacity 2: put(1,"a"), put(2,"b"), get(1), put(3,"c"), get(2), put(4,"d"), get(1), get(3), get(4). `expected`:
     ```
     get 1: a
     get 2: miss
     get 1: miss
     get 3: c
     get 4: d
     ```
  3. *Rate limiter (token bucket)* — the system-design building block coded small: capacity 3, refill 1 token per 1000 ms, starts full; time is passed in explicitly as integer milliseconds (no clock, deterministic) and tokens are `double` (all values are exact multiples of 0.5). Requests at t = 0, 0, 0, 0, 1000, 1000, 3500, 3500, 3500 [S044]. Step 1 asks: per user or global? burst allowed? what does "deny" do (drop/queue/503 + backoff) [S043]. `expected`:
     ```
     A A A D A D A A D
     ```
- **Misconceptions**: "independent = mutually exclusive" [S015]; "a policy/stopping rule changes per-event probabilities" [S015]; "OOD = design-pattern trivia" [S016]; "use Singleton by default" [S016]; "there is one correct system design" [S020]; "`hash % N` makes adding servers cheap" [S020, S044]; "CAP = pick any two" [S044]; "eventual consistency = no guarantee" [S043]; "the Situation is the main part of a story" [S042, S003]; "say 'we' to sound humble" [S003].
- **Practice problems** (original): (a) a consistent-hash ring with `std::map<std::uint32_t, std::string>` and `lower_bound` wrap-around, using a hand-written FNV-1a hash (never `std::hash`) so output is deterministic; (b) OOD sketch of a parking-garage gate system (classes and responsibilities only); (c) write one STAR story about a hard bug you fixed, ≤ 2 minutes, action ≥ half.
- **Question budget**: checks **8** (ST16 ×3, ST17 ×3, ST18 ×2; ≥ 1 exercise; d1 ×3, d2 ×4, d3 ×1). Quiz **8** (ST16 ×3 incl. one original puzzle, ST17 ×3 incl. one consistent-hashing or CAP item, ST18 ×2 incl. one "improve this answer with STAR" explain; ≥ 1 exercise e.g. practice (a) or an LRU variant; d1 ×3, d2 ×4, d3 ×1).

---

## Exam specs

All exams: questions per subtopic as listed; ≤ 40 % mcq; new items only (no copies of lesson/quiz
questions — same idea only with new data and a new twist); code exercises with `expected` +
`solution` verified by `validate --run-code`. Review and final code exercises give **no output feedback
before submission** (the app enforces this). Answer keys in `## Answer Key` with grading notes. Unlabeled
"mixed" problems (technique not named in the question; inspired by technique themes in S025/S026, but with
original statements) are tagged with the subtopic of their main technique.

### Q-L## — per-lesson quizzes (written by the lesson's writer)
Counts and mixes are given in each lesson's *Question budget* above (7–8 questions, ≥ 1 code exercise,
≈ 25 % d1 / 60 % d2 / 15 % d3). Quizzes test the lesson's objectives with new data; at least one item per
quiz uses the 6-step method explicitly ("state the brute force and its Big O, then…").

### W1-review — day 7 — `exams/W1-review.md` — 18 questions (ST01–ST08)
| Subtopic | Weight | Questions |
|---|---|---|
| ST01 | 3 | 3 |
| ST02 | 3 | 3 |
| ST03 | 3 | 3 |
| ST04 | 3 | 2 |
| ST05 | 1 | 1 |
| ST06 | 3 | 2 |
| ST07 | 3 | 2 |
| ST08 | 3 | 2 |
Difficulty: 5 × d1, 9 × d2, 4 × d3. Code exercises ≥ 3 (suggested: a hash-map counting problem [ST03]; a variable sliding window with a small test driver [ST04/ST05]; a monotonic-stack or heap problem [ST07/ST08]). Include one "solve it" 6-step explain item [ST01] and one Big O derivation with two variables [ST02].

### W2-review — day 11 — `exams/W2-review.md` — 18 questions (ST09–ST13 + cumulative)
| Subtopic | Weight | Questions |
|---|---|---|
| ST09 | 3 | 4 |
| ST10 | 3 | 2 |
| ST11 | 3 | 4 |
| ST12 | 3 | 3 |
| ST13 | 2 | 2 |
| ST03 (cumulative, mixed) | 3 | 1 |
| ST04 (cumulative, mixed) | 3 | 1 |
| ST07 (cumulative, mixed) | 3 | 1 |
Difficulty: 5 × d1, 9 × d2, 4 × d3. Code exercises ≥ 4 (suggested: BFS on a grid or DSU [ST09]; a 2-D DP [ST11]; a binary-search-on-the-answer or interval problem [ST12]; one unlabeled moderate problem, e.g. majority element with verification pass or k-th smallest via `std::nth_element` [ST03/ST12]). Include one quicksort-conflict explain [ST12] and one "will this `<bit>` call compile?" item [ST13].

### Final — day 14 — `exams/final.md` — 40 questions (all subtopics)
| Subtopic | ST01 | ST02 | ST03 | ST04 | ST05 | ST06 | ST07 | ST08 | ST09 | ST10 | ST11 | ST12 | ST13 | ST14 | ST15 | ST16 | ST17 | ST18 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Final q | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 3 | 3 | 2 | 3 | 3 | 2 | 2 | 2 | 2 | 2 | 2 |

Difficulty: 12 × d1, 20 × d2, 8 × d3. ≤ 16 mcq. Code exercises ≥ 6 spread over different subtopics (suggested:
ST03 hashing, ST06 or ST07 list/monotonic, ST09 graph, ST11 DP, ST12 search/intervals, ST15 threads with
deterministic output). ≥ 4 unlabeled moderate/hard problems (d2–d3) where the student must pick the technique
(e.g. running median, LRU-like structure, interval + heap, DP on strings). ≥ 3 `explain` items requiring
the modern correction of a CTCI claim or a trade-off (`volatile` [ST14/ST15], quicksort cases [ST12],
CAP [ST17]). ST18 items are explain (STAR critique) and short (what interviewers evaluate).

---

## Question totals per subtopic (planned)
| Subtopic | Lesson checks | Quizzes | W1 | W2 | Final | **Total** |
|---|---|---|---|---|---|---|
| ST01 | 7 (L01 3, L02 1, L05 1, L06 1, L08 1) | 5 (L01 3, L02 1, L05 1) | 3 | – | 2 | **17** |
| ST02 | 5 (L01 3, L02 1, L07 1) | 5 (L01 4, L02 1) | 3 | – | 2 | **15** |
| ST03 | 4 | 5 | 3 | 1 | 2 | **15** |
| ST04 | 4 | 4 | 2 | 1 | 2 | **13** |
| ST05 | 3 | 3 | 1 | – | 2 | **9** |
| ST06 | 3 | 3 | 2 | – | 2 | **10** |
| ST07 | 3 | 4 | 2 | 1 | 2 | **12** |
| ST08 | 5 | 6 | 2 | – | 3 | **16** |
| ST09 | 5 | 7 | – | 4 | 3 | **19** |
| ST10 | 3 | 3 | – | 2 | 2 | **10** |
| ST11 | 3 | 4 | – | 4 | 3 | **14** |
| ST12 | 4 | 4 | – | 3 | 3 | **14** |
| ST13 | 2 | 3 | – | 2 | 2 | **9** |
| ST14 | 4 | 3 | – | – | 2 | **9** |
| ST15 | 3 | 4 | – | – | 2 | **9** |
| ST16 | 3 | 3 | – | – | 2 | **8** |
| ST17 | 3 | 3 | – | – | 2 | **8** |
| ST18 | 3 (L01 1, L10 2) | 3 (L01 1, L10 2) | – | – | 2 | **8** |
| **Sum** | **67** | **72** | **18** | **18** | **40** | **215** |

Every subtopic has ≥ 8 distinct questions. Lesson writers must hit their per-subtopic counts exactly so the
totals hold. Code exercises planned: ≥ 10 in checks, ≥ 10 in quizzes, ≥ 7 in reviews, ≥ 6 in the final
(plus ~31 runnable worked-problem programs).

---

## Writer split (parallel)
Each **lesson writer** writes their lessons **and** the matching `Q-L##.md` quizzes. All writers work from this
file and the sources only; no writer depends on another's output.

| Writer | Lessons + quizzes | Questions | Worked programs | Notes |
|---|---|---|---|---|
| **Lesson writer A** | L01, L02, L10 | 44 (7+8, 6+7, 8+8) | 9 | Owns the 6-step format as first written in L01; L10 is the light lesson (thin OOD/math sources — stay within S015/S016). |
| **Lesson writer B** | L03, L04, L05 | 40 (7+7, 6+7, 6+7) | 9 | Testing conventions (check helper, GoogleTest fragment) in L03 are reused in spirit elsewhere, but writers B–D don't wait for it — the convention is defined here. |
| **Lesson writer C** | L06, L07 | 27 (6+7, 7+7) | 7 | Heaviest algorithm content (graphs, DP); careful with deterministic tie-breaking (min-heap ready set, unique LCS). |
| **Lesson writer D** | L08, L09 | 28 (7+7, 7+7) | 6 | Owns the two main conflicts (quicksort; `volatile`/visibility); threads programs must be deterministic. |
| **Exam writer** | `W1-review.md`, `W2-review.md`, `final.md` | 76 (18 + 18 + 40) | — | Works from these specs (objectives, worked data, misconceptions, practice lists) without waiting for lessons; must use **different data** from every worked problem and practice problem listed here, so collisions with lesson/quiz items are impossible. |

All five run `python -m apps.studyapp validate --topic coding-interview --files <their files> --run-code`
before reporting done.

---

# Extension (L11–L21): choosing the right methods — decision principles (days 15–30)

Brief: `library/SolveEffectively/proposal.md`. Schedule, goals, proposal card and assessment policy:
`teaching_plan.md` → *Extension*. Subtopics ST19–ST29 in `subtopics.json`. **All writer conventions above
still apply** (6-step worked problems, C++20 code rules, determinism, copyright, ID rules). Additions:

## Extension writer conventions

### Selection focus (what is new)
The techniques were taught in L03–L08. Extension lessons **do not re-teach** them beyond a 3–5 line
recap with a pointer ("see L05 *Heaps*"). Every worked problem's **Step 3** must:
1. list the **signals** found in Step 1 (quote the words/constraints of *our* statement that triggered them);
2. name **≥ 2 candidate method sets** and the principle number(s) they come from (P1…P10);
3. **reject one** with a reason: a constraint (n table [S056]), a counter-example, memory, output order,
   or a broken precondition (e.g. `lower_bound` on unsorted input [S051]);
4. give the BCR and the chosen outline.
Where practical, the program in Step 5 runs **two** candidates on the same input and prints both results
(and, for a rejected wrong method, its wrong output) so the comparison is visible.

Each extension lesson begins with the method card (as in L01–L10) **plus** a one-line reminder of the
proposal card (signals → methods → rejected alternative → algorithm → complexity → tests) and ends with:
- `## Proposal card` — the lesson's principle as one table row: signal · method set · cost · counter-signal · what instead.
- `## Practice problems` — 2–4 original problems (one-line hint naming the principle).
- `## Optional external practice` — 4–10 LeetCode numbers + titles + links taken from S059 for this principle,
  introduced with: "Optional, outside this course. Difficulty labels and free status come from an unverified
  catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read
  but never copy its code." **Never** restate a LeetCode problem's statement, examples or constraints.

### The "which technique?" question style (recurring)
Question text starts with `**Which technique?**` followed by an **original** 2–4 sentence problem with our
own data/constraints and no technique words in it (no "heap", "sorted ⇒", "window"…; the signals must be
*implicit* in input/output/constraints). Two forms:
- **WT-mcq** (`type: mcq`): "Which method set fits best?" Options are method *sets* on one line (e.g.
  `A) hash map of counts + size-K min-heap B) sort all counts C) backtracking over subsets D) max-heap of all items`).
  Distractors: the principle a *surface* word suggests (e.g. "maximum" → DP when greedy/graph is right), the
  right structure with the wrong orientation/complexity, a correct-but-too-slow method for the stated n.
- **WT-proposal** (`type: explain`): "Write the proposal card: signals, method set, one rejected alternative
  and why, algorithm in 3–6 steps, time/space, two tests." `answer:` holds a model card. `grading:` uses the
  rubric in `teaching_plan.md` → *Extension assessment* (1 / 0.5 / 0; a correct but suboptimal set ≤ 0.5).
- Tag: the subtopic of the principle that *should* be chosen (ST20–ST28), or ST19 when the point is choosing
  among several principles / reading constraints, or ST29 when ≥ 2 methods must be combined.
- Each quiz Q-L12…Q-L20 contains exactly **one** interleaved WT item tagged **ST19** whose correct answer is a
  principle from an *earlier* extension lesson or from the core (not the current lesson's), so the student
  cannot answer by "it's today's topic".

### Code questions in the extension
`language: cpp`, C++20, deterministic `expected`, `solution` verified by `validate --run-code` (same rules as
the core). Prefer exercises where the *selection* is graded: the question states the required complexity
(e.g. "O(n log k) time, O(k) extra space"); rubric 1 = correct output with the required method, 0.5 = correct
output with a worse method, 0 = wrong/doesn't compile. Starters may contain `main` with the test data and a
stub to fill. ≥ 1 code exercise in every lesson's checks and every quiz; data must differ from every worked
problem below.

### Sourcing reminders
- The ten rules themselves: cite **[S059]** (it records the brief). Method facts: cite the A/B method source
  (listed per lesson). Never cite S059 for a complexity or correctness claim.
- "Ours"/"derived" items in S050–S058 (heap orientation for K largest, LCP methods, the decision test in S057,
  the S056 → principle mapping, frame objects with a stage) are written "our derivation from [S0xx]"; they may
  be used in exercises and WT items (the reasoning is graded) but not as factual-recall questions.
- Not taught / never tested: rolling hash / Rabin–Karp, weighted interval scheduling (named only), Kahn's
  algorithm details, 2-D prefix sums, manual `make_heap`, Brent's speed figure, Morris traversal.

---

## L11 — Signals, constraints & the decision table
- **File**: `L11-signals-and-decision-table.md` · **Subtopics**: ST19 · **Prerequisites**: L01, L08 (all of L01–L10 recommended) · **Day 15**
- **Objectives**
  1. List the signals in a problem statement (input shape, output shape, constraints) and map each to candidate principles P1–P10 with the decision table.
  2. Turn a stated (or asked-for) n into a feasible complexity class and rule out methods that cannot pass.
  3. Give a counter-example for at least three rules (optimisation solved greedily, sorted input where a hash map is needed for indices, unsorted input where binary search still works, small n that does not imply brute force).
  4. Write a 6-line proposal card that matches Steps 1–4 of the 6-step method.
- **Theory sections**
  - `### Why choose before coding` — Step 3's data-structure brainstorm and BUD [S005]; the six steps [S001]; Pólya's "do you know a related problem?" [S041]; interviewers grade the path, not only the result [S002].
  - `### The decision table` — one row per principle: signal · method set · typical cost · counter-signal [S059 for the rules]; method citations per row: P1 [S050, S018], P2 [S051, S033], P3 [S052, S017], P4 [S013, S031], P5 [S053, S012], P6 [S039, S037], P7 [S057, S036], P8 [S054, S010], P9 [S054, S013], P10 [S055, S011]. Extension rows (not in the ten): prefix sums and topological order [S058], monotonic stack [S032], sort + greedy for intervals [S035]. One problem often fits several rows [S059].
  - `### Constraints → complexity` — the n table and ~10^8 simple operations/s [S056]; our derivation from [S056] of n ↔ principle (n ≤ 20 → P3; n ≤ ~5000 → O(n²) DP fine; n ≈ 10^5 → sort/heap/binary search/hash; "O(1) extra space" → two pointers / P10); hidden log factors of ordered containers and heaps [S056]; ask for n, or state an assumption [S056, S001].
  - `### When a rule misleads` — "max/min ⇒ DP" vs greedy, Dijkstra, BFS [S057]; sorted input but indices requested, unsorted peak search, non-monotone predicate [S051]; K closest on sorted input → binary-search window, not a heap [S050]; "small n is not a hint" [S056].
  - `### Writing the proposal` — the proposal card (`teaching_plan.md`) and how it compresses Steps 1–4 [S001, S005]; say it aloud before coding [S002].
- **Worked problems**
  1. *One array, three questions* — the same data `{9, 4, 7, 1, 8, 2, 6}` asked three ways: (a) the 3 largest values (P1: size-3 min-heap; full sort also fine here, but not on a stream); (b) is there a pair summing to 10 — report the first pair completed while scanning left to right (P6: hash set, input unsorted; rejected: sort + two pointers loses positions and costs O(n log n) [S051]); (c) the largest total of values with no two adjacent (P7: DP; rejected: greedy "take the largest available" — refuted in the text on `{5, 6, 5}`: greedy 6, optimal 10). `expected`:
     ```
     top3: 9 8 7
     pair10: 9 1
     nonadjacent max: 30
     ```
     (Hand check of the DP prefix values: 9, 9, 16, 16, 24, 24, 30.)
  2. *Constraint first* — "split task durations into two groups with the smallest difference of totals": with n ≤ 20 → enumerate subsets (P3, 2^n·n ≈ 2·10^7 [S056]); with n ≤ 10^5 but durations ≤ 100 → subset-sum DP over totals ≤ 10^7 (P7) [S056, S036]. Program runs both on `{3, 1, 4, 2, 2}` and `{7, 3, 2, 9}`. `expected`:
     ```
     {3,1,4,2,2}: enumerate 0, dp 0
     {7,3,2,9}: enumerate 1, dp 1
     ```
  3. *"Maximum" without DP* — the most meetings one room can host: half-open intervals `[1,3) [2,5) [4,6) [6,8) [5,9) [8,10) [9,12) [11,13) [0,20)`. Earliest-end greedy [S035] vs a wrong greedy (earliest start) vs brute force over all 2^9 subsets as a checker; the exchange argument in one paragraph [S057]. `expected`:
     ```
     earliest end: 5
     earliest start: 1
     brute force: 5
     ```
- **Misconceptions**: "every max/min problem is DP" [S057]; "sorted always means binary search" [S051]; "small n means brute force is intended" [S056]; "one problem, one principle" [S059]; "a principle is an algorithm" (it gives a method set; the design still has to be done) [S005]; "ordered maps/heaps are O(1) per operation" [S056].
- **Practice problems** (original): (a) n ≤ 15 friends — list every way to pick a team of 4 whose skills sum to at least S (P3); (b) the 10 hottest days among 10^5 readings (P1; full sort only rejected if streaming); (c) 10^6 sorted scores and 10^5 queries "how many scores ≥ x" (P2, `lower_bound` per query); (d) a sequence produced by repeatedly applying a fixed function — does it repeat, and from where (P10).
- **Optional external practice** (S059): 215, 167, 78, 102, 1, 322, 14, 141.
- **Question budget**: checks **7** (ST19 ×7: 2 WT-mcq, 1 WT-proposal, 1 true-false on a rule's limit, 1 short "largest feasible complexity for n = …" with `accept`, 1 explain counter-example, 1 code exercise; d1 ×2, d2 ×4, d3 ×1). Quiz **8** (ST19 ×8: 2 WT-mcq, 2 WT-proposal, 1 constraint short, 1 true-false, 1 explain "why does this rule fail here", 1 code exercise; d1 ×2, d2 ×5, d3 ×1).
- **Code-question ideas**: (a) minimal difference of two groups by bitmask enumeration on new durations (n = 6); (b) earliest-end greedy count on a new interval set, brute-force checker in the starter; (c) "pick the method": starter has an O(n²) duplicate-pair check over n = 20000 values generated by a fixed formula — rewrite with a hash set; `expected` prints only the boolean and the count (no timing).

## L12 — Top-K: heap, selection or sort?
- **File**: `L12-top-k-heap-selection-or-sort.md` · **Subtopics**: ST20 · **Prerequisites**: L05, L08, L11 · **Day 16**
- **Objectives**
  1. Recognise the K signal (top / K-th / closest K, streams, repeated "take the largest") and choose among full sort, size-K heap, `nth_element`, `partial_sort` and a binary-search window.
  2. Implement a size-K heap with the correct orientation and a custom comparator with tie-breaks.
  3. Merge K sorted sequences with a heap of heads and state O(N log K).
  4. Justify the choice from n, K, streaming and memory, and name the case where a heap is the wrong tool.
- **Theory sections** (recap of heaps: see L05)
  - `### The K signal and four tools` — sort Θ(n log n); size-K heap O(n log k) time, O(k) memory, works on streams; `nth_element` average O(n), mutates the input, sides unordered; `partial_sort` ≈ n log m with a sorted front [S050]; the comparison of options [S050].
  - `### Orientation and comparators` — K largest ⇒ min-heap of size K (our derivation from [S050]); `priority_queue` is a max-heap, `std::greater<>` for a min-heap, comparator "less means output later" [S018]; tie-break comparators for (count, word) pairs.
  - `### K-way merge and running statistics` — one head per source in a min-heap, O(N log K) (our derivation from [S050], operations from [S018]); two-heap median recap [S013, L05].
  - `### When not to use a heap` — sorted input: K closest via `lower_bound` + expanding left/right [S050, S051]; K close to n → sort; one-off K-th value with memory to spare → `nth_element` [S050].
- **Worked problems**
  1. *Four ways to the K largest* — `{15, 3, 22, 8, 41, 7, 19, 30, 2, 11}`, K = 4 by full sort, size-4 min-heap, `nth_element` with `std::greater{}` (then sort the front for printing — it is not sorted [S050]), `partial_sort`. Step 4 compares the four complexities. `expected`:
     ```
     sort: 41 30 22 19
     heap: 41 30 22 19
     nth_element: 41 30 22 19
     partial_sort: 41 30 22 19
     ```
  2. *K most frequent words with a tie rule* — combine P6 + P1: `std::unordered_map` counts, then a size-K heap ordered by (count desc, word asc); never print unordered iteration order. Words `red blue red green blue red yellow green blue black`, K = 3. `expected`:
     ```
     blue 3
     red 3
     green 2
     ```
  3. *Merge K sorted lists* — `{1,4,9}`, `{2,3,10}`, `{0,7}`, `{}`; heap of (value, list, index); reject "concatenate and sort" (O(N log N), ignores sortedness). `expected`:
     ```
     0 1 2 3 4 7 9 10
     ```
  4. *(short)* *K closest on sorted input — the counter-example* — `{1, 3, 4, 7, 9, 12, 15}`, x = 8, K = 3, ties → smaller value; `lower_bound` then expand (O(log n + K)) vs size-K heap (O(n log K)). `expected`:
     ```
     window: 4 7 9
     heap: 4 7 9
     ```
- **Misconceptions**: "use a max-heap of everything for the K largest" (O(n log n), O(n) memory) [S050]; "`priority_queue` is a min-heap" [S018]; "`nth_element` sorts the first K" [S050]; "`nth_element` is guaranteed linear" [S050]; "a heap is always best for K problems" (sorted input, K ≈ n) [S050, S051].
- **Practice problems** (original): (a) K-th smallest response time in a log of 10^6 values read once (heap vs `nth_element`); (b) the K students with the best average from (name, score) rows (P6 grouping + P1); (c) a scoreboard receiving scores one by one that prints the current 3rd best after each (stream, size-3 heap).
- **Optional external practice** (S059): 215, 347, 973, 703, 692, 658, 23, 295.
- **Question budget**: checks **6** (ST20 ×6: 1 WT-mcq, 1 true-false on `nth_element`, 1 short (heap orientation) with `accept`, 1 explain (heap vs sort for given n, K, streaming), 1 trace "heap contents after each push/pop", 1 code exercise; d1 ×2, d2 ×3, d3 ×1). Quiz **7** (ST20 ×6 + ST19 ×1 interleaved WT; ≥ 1 code; 1 WT-proposal on a K problem; d1 ×2, d2 ×4, d3 ×1).
- **Code-question ideas**: (a) K closest delivery points to a depot by squared integer distance, ties by index, O(n log k); (b) "fix the comparator" — the starter prints the K smallest instead of the K largest; (c) merge 3 sorted vectors and print only the first 6 values (stop early); (d) "merge the two biggest piles until one remains" simulation with a max-heap.

## L13 — Sorted input & monotone predicates
- **File**: `L13-sorted-input-binary-search-two-pointers.md` · **Subtopics**: ST21 · **Prerequisites**: L03, L08, L11 · **Day 17**
- **Objectives**
  1. Write binary search in predicate form with the invariants f(l) = 0, f(r) = 1 and a safe midpoint.
  2. Recognise "minimum X such that …" / "maximise the minimum" and apply binary search on the answer with a linear feasibility check; state the cost as (log range) × (check).
  3. Choose between two pointers, per-element binary search and a hash map for pair problems, and justify with order, indices and the number of queries.
  4. Explain three limits of the "sorted ⇒ binary search / two pointers" rule.
- **Theory sections** (recap: L08 variants, L03 two pointers)
  - `### The predicate view` — 0…0 1…1, sentinels l = −1, r = n, loop while r − l > 1; `l + (r − l)/2` or `std::midpoint` [S051]; `lower_bound` / `upper_bound` / `equal_range` and the partitioned precondition [S051].
  - `### Binary search on the answer` — monotone feasibility, range [lo, hi], cost = steps × check; the monotonicity argument written out [S051].
  - `### Two pointers or binary search?` — pair/closest problems on sorted data: two pointers O(n + m) vs n binary searches O(n log m) vs hash; many independent queries favour binary search [S033, S051, S021].
  - `### Limits` — indices lost by sorting; output-size bound; non-monotone checks; unsorted but still binary-searchable (peak); `lower_bound` on unsorted data is UB [S051]; two pointers on unsorted data only with a monotone invariant [S033].
- **Worked problems**
  1. *Smallest daily page limit* — documents in fixed order `{4, 8, 3, 6, 5, 2, 7}` must be printed within D = 3 days, no document split; find the minimum pages/day C. Search C in [max, sum] = [8, 35]; greedy day-count check O(n); reject a linear scan over C (O(n·sum)). `expected`:
     ```
     feasible(13): 0
     feasible(14): 1
     min capacity: 14
     ```
  2. *Closest pair sum from two sorted arrays* — A = `{1, 4, 6, 10}`, B = `{2, 5, 9, 13}`; brute O(nm), binary search for each a O(n log m), two pointers from A's start and B's end O(n + m). Targets 12 and 22 (unique optima). `expected`:
     ```
     target 12: 10 + 2 (diff 0)
     target 22: 10 + 13 (diff 1)
     ```
  3. *Peak without sortedness (the limit)* — find an index i with a[i] greater than its neighbours; the predicate "a[m] < a[m+1]" halves the range [S051]. Arrays `{1, 3, 8, 12, 9, 4, 2}` and `{5, 4, 3}`. `expected`:
     ```
     peak index 3 (12)
     peak index 0 (5)
     ```
- **Misconceptions**: "`(l + r) / 2` is always safe" [S051]; "`lower_bound` works on any range" [S051]; "binary search needs a sorted array" (it needs a monotone predicate) [S051]; "on sorted input always binary search" (pairs → two pointers O(n)) [S033]; "sort first, then return the original indices" without carrying them [S051].
- **Practice problems** (original): (a) minimum pages per hour to finish n chapters in D hours (answer search); (b) how many prices of a sorted list fall in [lo, hi] for 10^5 queries (`equal_range`-style); (c) first day a monotone sensor reading exceeds a threshold when the log is too large to scan.
- **Optional external practice** (S059): 704, 35, 34, 33, 153, 162, 167, 1011, 410.
- **Question budget**: checks **6** (ST21 ×6: 1 WT-mcq, 1 trace of l/r for a predicate, 1 true-false (UB on unsorted input), 1 explain monotonicity of a feasibility check, 1 short (lower vs upper bound index) with `accept`, 1 code exercise; d1 ×1, d2 ×4, d3 ×1). Quiz **7** (ST21 ×6 + ST19 ×1 interleaved WT; ≥ 1 code; 1 WT-proposal "maximise the minimum gap"; d1 ×2, d2 ×4, d3 ×1).
- **Code-question ideas**: (a) smallest divisor d with Σ ceil(aᵢ/d) ≤ T (answer search); (b) largest minimum distance when placing k sensors on sorted positions (answer search + greedy); (c) count pairs i < j with a[i] + a[j] in [lo, hi] on a sorted array via two bound computations (data different from L03); (d) first true in a `std::vector<bool>` of the form 0…01…1 with the l/r invariant.

## L14 — Beating O(n²): hash, sort or prefix sums?
- **File**: `L14-beating-quadratic-hash-sort-prefix.md` · **Subtopics**: ST25 · **Prerequisites**: L02, L08, L11 · **Day 18**
- **Objectives**
  1. Spot the nested-loop signal and name the bottleneck (inner search, repeated sums, pairwise comparison).
  2. Choose hash map/set vs sorting using expected vs worst-case cost, memory, output order and index needs.
  3. Use canonical keys / counting arrays and prefix sums + hash map (extension pattern) to reach O(n).
  4. Recognise when neither is best (e.g. an XOR identity gives O(1) space [S014]).
- **Theory sections** (recap: L02 hashing)
  - `### The nested-loop signal` — BUD bottleneck = the inner search; replace the inner loop by a lookup or by order [S005, S010].
  - `### Hash or sort?` — hash: expected O(1) operations, collision worst case, O(n) memory, no order [S039, S038]; sort: O(n log n), in place, adjacent comparison and two pointers, ordered output, deterministic [S037, S021]; decision table (our derivation from those sources).
  - `### Canonical keys and counting` — sorted word or count signature as the key; fixed counting array for small alphabets [S010].
  - `### Prefix sums + hash map (extension)` — prefix[0] = 0, range sums in O(1), any invertible operation such as XOR [S058]; "count earlier prefixes equal to current − k" [S058, S013]; seed the map with prefix 0.
- **Worked problems**
  1. *Two readings within w* — timestamps `{50, 12, 33, 90, 41, 7}`; brute O(n²) → sort + adjacent check O(n log n); reject a hash set (it answers equality, not "within w"). `expected`:
     ```
     w=5: yes (7, 12)
     w=4: no
     ```
  2. *Longest run of consecutive integers* — `{14, 3, 15, 2, 100, 4, 13, 16, 1, 5}`; sort O(n log n) vs hash set starting only at x with x − 1 absent, O(n) expected; both print the same. `expected`:
     ```
     sort: 5 (from 1)
     hash: 5 (from 1)
     ```
  3. *Longest balanced 0/1 segment* — `{1, 1, 0, 1, 0, 0, 1, 1, 1}`; map 0 → −1, prefix sums + hash map of first occurrence; brute O(n²) as checker; ties → earliest start. `expected`:
     ```
     brute: 6 (start 0)
     prefix+hash: 6 (start 0)
     ```
- **Misconceptions**: "hash lookups are always O(1)" [S039]; "hashing always beats sorting" (memory, ordered output, worst case) [S039, S037]; "sorting keeps the original positions" [S051]; "the prefix map needs no seed" [S058]; printing unordered-container order (course rule).
- **Practice problems** (original): (a) first order ID that repeats in a stream (hash set, stop early); (b) group product codes that are rearrangements of each other (canonical key); (c) count segments of a sensor log whose XOR equals a given mask (prefix XOR + hash map [S058]); (d) common values of two huge sorted files with O(1) memory (merge-style, not hash).
- **Optional external practice** (S059): 1, 217, 242, 49, 349, 128, 560, 238, 136.
- **Question budget**: checks **6** (ST25 ×6: 1 WT-mcq, 1 explain hash-vs-sort trade-off, 1 true-false on the worst case, 1 trace of the prefix map, 1 short Big O with `accept`, 1 code exercise; d1 ×1, d2 ×4, d3 ×1). Quiz **7** (ST25 ×6 + ST19 ×1 interleaved WT; ≥ 1 code; 1 WT-proposal "duplicate within distance k"; d1 ×2, d2 ×4, d3 ×1).
- **Code-question ideas**: (a) count subarrays with XOR equal to x; (b) intersection of two arrays printed sorted (hash set, then sort the output); (c) group words by letter-count signature, groups printed in sorted order; (d) product of all other elements without division (prefix × suffix).

## L15 — Combinations: backtracking or BFS?
- **File**: `L15-combinations-backtracking-or-bfs.md` · **Subtopics**: ST22 · **Prerequisites**: L07, L11 · **Day 20**
- **Objectives**
  1. Recognise the "all arrangements" signal and use n to confirm that enumeration is feasible.
  2. Write backtracking with reject / accept / undo and skip duplicates at the same depth.
  3. Choose BFS over states when the question asks for the fewest steps, and DFS backtracking when all solutions are needed.
  4. Recognise when "count the ways" or "best value" should become DP instead.
- **Theory sections** (recap: L07 subsets/permutations)
  - `### The "all" signal and the n hint` — 2^n, n!, C(n,k) times the output cost; n ≤ ~20 [S052, S056].
  - `### The skeleton` — reject / accept / children; choose → recurse → undo [S052, S017].
  - `### Pruning and duplicates` — prune near the root; most-constrained first; sort + skip an equal value at the same depth; a wrong reject loses solutions [S052]; `next_permutation` from a sorted start [S046].
  - `### Backtracking or BFS?` — DFS memory O(depth); BFS stores a whole level but finds the shallowest solution first [S052, S013, S031].
  - `### Limits` — repeated subproblems → memoise (DP) [S052, S057].
- **Worked problems**
  1. *Combinations hitting a target, each item once, duplicates present* — items `{2, 5, 2, 1, 2}`, target 5; sort, skip equal values at the same depth; also count results without the skip. `expected`:
     ```
     with duplicate skip:
     1 2 2
     5
     without skip: 4 results
     ```
  2. *Fewest button presses* — a counter starts at 1; buttons ×2 and +3; values above 50 are not allowed; fewest presses to reach 25 and one path (BFS, ×2 explored before +3, first-discovery parent). Reject depth-first enumeration of press sequences (exponential; no shortest guarantee without iterative deepening). `expected`:
     ```
     presses: 5
     path: 1 4 8 11 22 25
     ```
  3. *Arrangements with no neighbouring consecutive numbers* — permutations of 1..n where adjacent values never differ by 1; reject at the first violation; list for n = 4 and count for n = 5. `expected`:
     ```
     2 4 1 3
     3 1 4 2
     count n=4: 2
     count n=5: 14
     ```
- **Misconceptions**: "backtracking is useless because it is exponential" (pruning, small n) [S052]; "forgetting to undo is harmless" [S052]; "BFS is fine for listing all combinations" (memory) [S052]; "count the ways ⇒ enumerate them" (DP) [S052, S057]; "`next_permutation` from any start lists all permutations" [S046].
- **Practice problems** (original): (a) all ways to split a digit string into four numbers 0–255 (reject on ranges and leading zeros); (b) fewest single-wheel turns to move a 3-digit code from 000 to a target avoiding forbidden codes (BFS over 1000 states); (c) number of binary strings of length 30 with no two adjacent 1s — why DP and not enumeration.
- **Optional external practice** (S059): 78, 90, 46, 47, 77, 39, 40, 22, 79, 51.
- **Question budget**: checks **6** (ST22 ×6: 1 WT-mcq (all vs fewest vs count), 1 trace of a recursion tree with a prune, 1 true-false, 1 explain duplicate skipping, 1 short (number of leaves) with `accept`, 1 code exercise; d1 ×1, d2 ×4, d3 ×1). Quiz **7** (ST22 ×6 + ST19 ×1 interleaved WT; ≥ 1 code; 1 WT-proposal; d1 ×2, d2 ×4, d3 ×1).
- **Code-question ideas**: (a) subsets of a price list with total ≤ budget, printed in lexicographic order of index lists; (b) strings of length 5 over {a, b, c} with no equal neighbours — count and the first 4 in order; (c) BFS fewest knight moves on a 6×6 board between two squares; (d) count placements of k rooks avoiding forbidden cells.

## L16 — Trees & graphs: choosing the traversal
- **File**: `L16-choosing-bfs-dfs-graph-algorithms.md` · **Subtopics**: ST23 · **Prerequisites**: L06, L11 · **Day 21**
- **Objectives**
  1. Recognise implicit graphs (grids, states, words, dependencies) and choose a representation.
  2. Choose BFS (fewest edges, levels, multi-source spread) vs DFS (reachability, components, cycle colours, bottom-up tree values).
  3. Escalate correctly: weights → Dijkstra; growing connectivity → union-find; dependencies → topological order.
  4. Implement multi-source BFS and a DFS topological order with cycle detection.
- **Theory sections** (recap: L06)
  - `### Is it a graph?` — vertices and edges hidden in grids, states and dependencies [S013, S031].
  - `### BFS or DFS?` — decision table [S013, S031]; tree vs graph: a visited set is needed when cycles exist [S013].
  - `### Beyond plain traversal` — Dijkstra for non-negative weights [S031]; union-find [S030]; DFS finish-order topological sort, DAG only, colours added to detect cycles [S058]; build order [S013].
  - `### Limits` — BFS is shortest only when unweighted [S031]; deep recursion on big grids → explicit stack (L17) [S053].
- **Worked problems**
  1. *Multi-source spread* — minutes until every open cell is reached from all `S` cells at once (`#` wall, 4 directions), −1 if some cell is unreachable. Grid A rows `S..#`, `.#..`, `...S`, `#..#`; grid B rows `S.#.`, `..#.`. Reject "BFS from each source separately" (O(sources × cells)). `expected`:
     ```
     grid A: 3
     grid B: -1
     ```
  2. *Can the pipeline run, and in what order?* — tasks 0..4, edges 0→1, 1→2, 1→3, 2→4, 3→4; DFS in ascending neighbour order, white/grey/black colours, reversed finish order [S058]; then add 4→1. `expected`:
     ```
     order: 0 1 3 2 4
     with 4->1: cycle
     ```
  3. *Wrong tool on purpose* — directed weighted edges 0→1 (10), 0→2 (1), 2→3 (1), 3→1 (1): BFS gives the fewest edges, Dijkstra the lightest path [S031]. `expected`:
     ```
     fewest edges 0->1: 1 (weight 10)
     lightest path 0->1: 3
     ```
- **Misconceptions**: "BFS finds shortest weighted paths" [S031]; "DFS finds shortest paths" [S013]; "tree code works on graphs without a visited set" [S013]; "every directed graph has a topological order" [S058]; "recursive DFS is fine on a 1000×1000 grid" [S053].
- **Practice problems** (original): (a) fewest single-letter changes from one 4-letter code to another through a list of valid codes (BFS on words); (b) number of separate cave systems in a character map (DFS or union-find); (c) given n services and "A needs B" pairs, a start order or "impossible".
- **Optional external practice** (S059): 102, 112, 98, 200, 133, 994, 127, 207, 210, 797.
- **Question budget**: checks **6** (ST23 ×6: 2 WT-mcq (BFS / DFS / Dijkstra / union-find), 1 trace of BFS layers, 1 true-false, 1 explain colours vs visited, 1 code exercise; d1 ×1, d2 ×4, d3 ×1). Quiz **7** (ST23 ×6 + ST19 ×1 interleaved WT; ≥ 1 code; 1 WT-proposal; d1 ×2, d2 ×4, d3 ×1).
- **Code-question ideas**: (a) count regions of equal letters in a small grid; (b) diameter of a tree given as an edge list (two BFS passes); (c) sum of each level of a binary tree (BFS, integers); (d) number of components after each edge addition (union-find).

## L17 — Recursion to iteration with an explicit stack
- **File**: `L17-recursion-to-explicit-stack.md` · **Subtopics**: ST24 · **Prerequisites**: L04, L05, L07, L16 · **Day 22**
- **Objectives**
  1. Explain what a call frame holds and why an explicit stack can hold the same information.
  2. Write iterative pre-, in- and post-order traversals and an iterative DFS with frame objects carrying a stage.
  3. Use a stack for nested structure (brackets, nested repeat counts, postfix expressions).
  4. Decide when to convert (depth risk, interviewer request, pause/resume) and when bottom-up DP is the better rewrite.
- **Theory sections**
  - `### Why convert` — recursion depth O(h), O(n) for a skewed tree; recursive `unique_ptr` destruction [S053, S047, S013].
  - `### What the call stack stores` — the unfinished ancestors; arguments + local state + return point [S053, S012].
  - `### Three traversals iteratively` — pre (push right, then left), in (left spine), post (lastNodeVisited, or reversed root-right-left) [S053].
  - `### Frame objects with a stage` — our derivation from [S053]; level order uses a queue instead [S053].
  - `### Limits` — memoised recursion → tabulation rather than frame simulation [S053, S017]; Morris / parent pointers named only [S053].
- **Worked problems**
  1. *All three traversals, recursive vs iterative* — tree 50(30(20, 40(35, –)), 70(–, 80(75, –))) in an arena `std::vector<Node>`; print the iterative results and compare with the recursive ones. `expected`:
     ```
     pre:  50 30 20 40 35 70 80 75
     in:   20 30 35 40 50 70 75 80
     post: 20 35 40 30 75 80 70 50
     iterative == recursive: 1
     ```
  2. *A 200 000-deep tree* — a degenerate tree (each node has only a right child, values 1..200000) in an arena; the recursive sum is shown as a fragment only (not run: stack-overflow risk); the explicit-stack sum runs. `expected`:
     ```
     nodes: 200000
     sum: 20000100000
     ```
  3. *Nested repeat strings* — decode `k[...]` with a stack of (prefix, count) (our derivation from the stack uses in [S012]). Inputs `2[ab3[c]]x` and `3[z]2[y1[w]]`. Recursion is acceptable for shallow nesting; the stack version has no depth limit. `expected`:
     ```
     2[ab3[c]]x -> abcccabcccx
     3[z]2[y1[w]] -> zzzywyw
     ```
- **Misconceptions**: "push the left child first in iterative pre-order" [S053]; "the iterative version uses asymptotically less memory" (still O(h)) [S053]; "post-order is as easy as pre-order" (needs a stage / lastNodeVisited) [S053]; "convert every recursion by simulating frames" (DP tabulation) [S053, S017]; "a recursive destructor is always fine" [S047].
- **Practice problems** (original): (a) iterative flood fill with a stack on a 50×50 map; (b) maximum nesting depth of a bracket expression; (c) a BST iterator returning values in order one at a time (left-spine stack); (d) evaluate a postfix expression of integers.
- **Optional external practice** (S059): 144, 94, 145, 173, 230, 589, 20, 150, 394.
- **Question budget**: checks **6** (ST24 ×6: 1 WT-mcq (when to convert), 1 trace of stack contents for in-order, 1 true-false, 1 explain the stage field, 1 short (maximum stack size for a given tree) with `accept`, 1 code exercise; d1 ×1, d2 ×4, d3 ×1). Quiz **7** (ST24 ×6 + ST19 ×1 interleaved WT; ≥ 1 code; d1 ×2, d2 ×4, d3 ×1).
- **Code-question ideas**: (a) iterative maximum depth with a stack of (node, depth); (b) k-th smallest in a BST by early-stopping iterative in-order; (c) postfix evaluation of a fixed token list; (d) iterative post-order on a new tree (two-stack or reversed pre-order method).

## L18 — Optimisation: DP, greedy or a graph algorithm?
- **File**: `L18-optimisation-dp-greedy-or-graph.md` · **Subtopics**: ST26 · **Prerequisites**: L06, L07, L08, L11, L16 · **Day 24**
- **Objectives**
  1. Treat "minimum / maximum / longest / number of ways" as a question, not an answer: test for greedy, graph algorithm, binary search on the answer, heap, or DP.
  2. Apply the DP test (optimal substructure + overlapping subproblems) and estimate cost as states × transition.
  3. Argue a greedy choice with an exchange argument, or refute it with a counter-example.
  4. Recognise min-cost path problems that need Dijkstra rather than a DP table.
- **Theory sections** (recap: L07 DP recipe)
  - `### The min/max signal is a question` — decision test greedy → DP → backtracking (our derivation from [S057]); graph algorithms, binary search on the answer and heaps as other answers [S031, S051, S050].
  - `### The DP test` — optimal substructure, overlapping subproblems; without overlap it is divide and conquer; top-down vs bottom-up [S057, S017, S036].
  - `### The greedy test` — safe local choice, exchange argument, known greedy-optimal problems (interval scheduling, Dijkstra, fractional knapsack) [S057, S035].
  - `### Counter-examples` — non-canonical coin systems, 0/1 knapsack [S057, S036].
- **Worked problems**
  1. *When does greedy coin change fail?* — coins `{1, 5, 6, 9}` and `{1, 5, 10, 25}`; greedy vs DP; scan amounts 1..30 for the first disagreement. `expected`:
     ```
     {1,5,6,9} amount 11: greedy 3, dp 2
     {1,5,10,25} amount 63: greedy 6, dp 6
     first amount where greedy fails for {1,5,6,9}: 11
     ```
  2. *0/1 vs fractional knapsack* — capacity 6, items (weight, value) A(4, 24), B(3, 15), C(3, 15): ratio greedy on 0/1, DP on 0/1, ratio greedy on fractional (all results are integers). `expected`:
     ```
     0/1 greedy by ratio: 24
     0/1 dp: 30
     fractional greedy: 34
     ```
  3. *Cheapest path: DP table or Dijkstra?* — cost = sum of all cells on the path including both ends; grid rows `1 1 1 1`, `9 9 9 1`, `1 1 1 1`, `1 9 9 9`, `1 1 1 1`, top-left to bottom-right. Right/down moves only → DP (acyclic dependencies); four directions → cycles, so Dijkstra with a `std::greater<>` min-heap [S031]. `expected`:
     ```
     right/down only (DP): 16
     four directions (Dijkstra): 14
     ```
- **Misconceptions**: "max/min ⇒ DP" [S057]; "greedy is right if it works on my examples" [S057]; "DP helps without overlapping subproblems" [S057]; "the fractional greedy solves 0/1 knapsack" [S057]; "DP cost = number of states" (× transition cost; our derivation from [S057]).
- **Practice problems** (original): (a) maximum number of non-overlapping talks when all talks count equally (greedy) — and why unequal values change the method (named only, not tested); (b) number of ways to tile a 2×n strip with dominoes (DP count); (c) cheapest route between two towns given ticket prices (Dijkstra); (d) can a frog reach the last stone with given maximum jump lengths (greedy farthest reach vs DP).
- **Optional external practice** (S059): 70, 198, 322, 300, 1143, 72, 416, 139, 121, 55, 435.
- **Question budget**: checks **6** (ST26 ×6: 2 WT-mcq (DP vs greedy vs graph), 1 explain exchange argument, 1 explain constructing a counter-example, 1 true-false, 1 code exercise; d1 ×1, d2 ×3, d3 ×2). Quiz **7** (ST26 ×6 + ST19 ×1 interleaved WT; ≥ 1 code; 1 WT-proposal; d1 ×2, d2 ×4, d3 ×1).
- **Code-question ideas**: (a) minimum cost to climb stairs where each step has a cost and you may move 1 or 2 (DP); (b) farthest-reach greedy for "can you reach the end" with a DP checker; (c) largest number of non-overlapping intervals on new data; (d) minimum coins for another non-canonical system at an amount where greedy fails (data different from the worked problem).

## L19 — String collections: hash map or trie?
- **File**: `L19-strings-hash-map-or-trie.md` · **Subtopics**: ST27 · **Prerequisites**: L02, L05, L11 · **Day 25**
- **Objectives**
  1. Recognise string-collection signals (whole-word lookups, counts, shared prefixes, autocomplete, repeated fixed-length pieces).
  2. Choose a hash set/map or a trie and justify with the operations needed, memory and ordering.
  3. Implement prefix enumeration in a trie (lexicographic DFS) and longest common prefix with and without a trie.
  4. Name the limits: tries do not do substring search; pointer-array memory; one-off tasks need no structure.
- **Theory sections** (recap: L05 tries)
  - `### Signals` — many strings stored once, queried many times; prefix vs whole-word vs substring [S054].
  - `### Hash map/set` — exact keys, counts, canonical keys, fixed-length windows [S039, S010].
  - `### Trie` — O(m) per operation, independent of the number of keys; prefix enumeration; lexicographic order; longest-prefix match; memory and remedies [S054, S013].
  - `### Hash vs trie` — comparison [S054]; the same O(m) for exact lookup, only the trie enumerates prefixes [S013, S054].
  - `### No structure needed` — LCP by vertical scan, or by comparing the smallest and largest string after sorting (our derivation from [S054]); suffix structures for substring search (named only) [S054]; rolling hash named only (not covered).
- **Worked problems**
  1. *Longest common prefix three ways* — `{"interval", "internet", "interior", "intern"}` by vertical scan, sort + first/last, trie walk (stop at a word end or a branching node); plus `{"stack","steam","sea"}` and `{"abc",""}`. `expected`:
     ```
     vertical: inter
     sorted: inter
     trie: inter
     {stack,steam,sea}: s
     {abc,""}: (empty)
     ```
  2. *Autocomplete, three suggestions per typed prefix* — words `map, mango, maple, mat, math, mask, moon`; typing `math` letter by letter; trie DFS in a..z order vs sorted vector + `lower_bound` [S051]; compare costs. `expected`:
     ```
     m: mango map maple
     ma: mango map maple
     mat: mat math
     math: math
     ```
  3. *Repeated fixed-length pieces* — every length-4 substring of `ACGTACGTTACGTA` occurring more than once, with counts, printed sorted (hash map of `std::string` keys, then sort the output; or `std::map`) [S039]. Reject a trie (no prefix queries needed). `expected`:
     ```
     ACGT 3
     CGTA 2
     TACG 2
     ```
- **Misconceptions**: "a trie is faster than a hash set for exact lookup" [S054, S013]; "a trie finds any substring" [S054]; "tries are memory-cheap" [S054]; "you need a trie for one LCP" (our derivation from [S054]); "trie operations cost O(number of words)" (O(m)) [S054].
- **Practice problems** (original): (a) replace each word of a sentence by its shortest dictionary root (trie walk stopping at the first word end); (b) letters common to all words of a list, with multiplicity (per-letter minimum counts [S010]); (c) a dictionary answering queries with a `.` wildcard (trie + DFS); (d) count words with a given prefix — hash map of all prefixes vs trie with counters, memory compared.
- **Optional external practice** (S059): 14, 1002, 438, 187, 648, 208, 211, 677, 1268.
- **Question budget**: checks **6** (ST27 ×6: 1 WT-mcq (hash vs trie vs no structure), 1 trace of trie nodes created, 1 true-false (substring search), 1 explain memory trade-off, 1 short (number of trie nodes) with `accept`, 1 code exercise; d1 ×1, d2 ×4, d3 ×1). Quiz **7** (ST27 ×6 + ST19 ×1 interleaved WT; ≥ 1 code; 1 WT-proposal; d1 ×2, d2 ×4, d3 ×1).
- **Code-question ideas**: (a) shortest-root replacement on a new sentence; (b) number of stored words per prefix with node counters; (c) letters common to all words with multiplicity, printed sorted; (d) wildcard search returning 0/1 for a list of patterns.

## L20 — Fast & slow pointers
- **File**: `L20-fast-slow-pointers.md` · **Subtopics**: ST28 · **Prerequisites**: L04, L11 · **Day 27**
- **Objectives**
  1. State Floyd's three phases and why phase 2 finds μ and phase 3 finds λ.
  2. Recognise implicit linked structures: iterated functions and arrays used as next-pointers.
  3. Use the gap variant (k-th from the end) and the middle + reverse + compare pattern for a palindrome check in O(1) extra space.
  4. Choose between fast/slow pointers (O(1) space) and a hash set (simpler, O(n) space) and justify.
- **Theory sections** (recap: L04 runner, cycle detection)
  - `### Floyd's three phases` — meet; reset one pointer to the start for μ; walk once around for λ; O(λ + μ) time, O(1) space [S055].
  - `### Implicit lists` — any x → f(x) sequence on a finite set eventually cycles; arrays as next-pointers (our recognition from [S055]).
  - `### Middle and gap pointers` — middle when fast reaches the end; k-th from end with a leader k ahead [S011, S055].
  - `### Hash set or two pointers?` — the hash set stops at the first repeat, O(λ + μ) memory, needs hashable values [S055].
  - `### Limits` — null checks on acyclic lists; the meeting point is not the start; Brent named only [S055].
- **Worked problems**
  1. *Cycle of an iterated function* — f(x) = (x·x + 1) mod 11 from x₀ = 3 (sequence 3, 10, 2, 5, 4, 6, 4, …); Floyd vs a hash map value → first index (print only μ and λ). `expected`:
     ```
     mu: 4
     lambda: 2
     hash set: mu 4 lambda 2
     ```
  2. *The repeated value in a read-only array* — n + 1 values in 1..n, O(1) extra space, array not modified: treat i → a[i] as next-pointers and find the cycle entry; reject sorting (modifies the input) and a hash set (O(n) space); mention binary search on value counts as an O(n log n), O(1)-space alternative (our derivation from [S051]). Arrays `{3, 1, 3, 4, 2}` and `{2, 5, 9, 6, 9, 3, 8, 9, 7, 1}`. `expected`:
     ```
     {3,1,3,4,2}: 3
     {2,5,9,6,9,3,8,9,7,1}: 9
     ```
  3. *Palindrome list in O(1) extra space* — arena list; middle by fast/slow, reverse the second half, compare, reverse back. `expected`:
     ```
     1 2 3 2 1: palindrome 1, restored 1 2 3 2 1
     1 2 2 1: palindrome 1, restored 1 2 2 1
     1 2 3 1: palindrome 0, restored 1 2 3 1
     ```
- **Misconceptions**: "the meeting point is the cycle start" [S055]; "`while (fast->next)` is enough" (check `fast && fast->next`) [S055]; "fast/slow only works on linked lists" [S055]; "phase 1 gives the cycle length" [S055]; "the hash-set method is wrong" (it is correct, but O(n) memory) [S055].
- **Practice problems** (original): (a) does the digit-cube-sum sequence from n reach a fixed point or loop (iterated function); (b) remove the k-th node from the end of an arena list in one pass; (c) for an array of jump offsets, does following the jumps from index 0 loop forever.
- **Optional external practice** (S059): 141, 142, 876, 234, 202, 19, 143, 148, 160, 287.
- **Question budget**: checks **6** (ST28 ×6: 1 WT-mcq (hash vs fast/slow under a space limit), 1 trace of tortoise/hare positions, 1 true-false (meeting point), 1 short (μ or λ of a given sequence) with `accept`, 1 explain phase 2, 1 code exercise; d1 ×1, d2 ×4, d3 ×1). Quiz **7** (ST28 ×6 + ST19 ×1 interleaved WT; ≥ 1 code; d1 ×2, d2 ×4, d3 ×1).
- **Code-question ideas**: (a) μ and λ for a new function (e.g. f(x) = (3x + 2) mod 17 from a chosen x₀ — the writer computes and verifies); (b) second middle of an even-length arena list; (c) k-th from the end with the gap method; (d) jump-offset loop detection in O(1) space.

## L21 — Combining methods & proposing an algorithm
- **File**: `L21-combining-methods-proposing-algorithms.md` · **Subtopics**: ST29 · **Prerequisites**: L11–L20 · **Day 28**
- **Objectives**
  1. Name the common two- and three-method combinations and the signal that calls for each.
  2. Produce two valid candidate method sets for an unseen problem and choose by constraints, memory, output order, streaming and simplicity.
  3. Write and say a complete proposal card in ≤ 10 minutes, then implement the chosen algorithm.
  4. Recover when the first idea fails (specialise, generalise, auxiliary problem; "solve it incorrectly, then fix").
- **Theory sections**
  - `### The proposal card under time pressure` — 2 min signals, 3 min candidates + rejection, 5 min outline + complexity [S001, S005]; communicate as you go [S002].
  - `### Common combinations` — table: sort + two pointers [S033]; hash count + size-K heap [S050, S039]; BFS + heap = Dijkstra [S031]; binary search on the answer + greedy check [S051]; trie + DFS backtracking [S054, S052]; prefix sums + hash map [S058]; fast/slow + reversal [S055, S011]; sort + greedy for intervals [S035]; topological order + DP over a DAG [S058, S036]. One problem may fit several rows [S059].
  - `### Choosing between valid candidates` — the n table [S056]; memory, ordering, online vs offline; prefer the simplest method that meets the BCR [S005, S056].
  - `### When the first idea fails` — Pólya: specialise, generalise, auxiliary problem, work backwards [S041]; "solve it incorrectly first" [S005]; add sequential phases, multiply nested ones [S004].
- **Worked problems** (each Step 3 presents ≥ 2 candidates; the program runs the chosen one and a brute-force checker)
  1. *Three values with total closest to a target* — `{-4, 2, 7, -1, 5, 0}`; brute O(n³) vs sort + fix one + two pointers O(n²); reject hashing (no "closest" lookup). Targets 9 and 20 (unique optima). `expected`:
     ```
     target 9: 9 (0 2 7)
     target 20: 14 (2 5 7)
     ```
  2. *Dictionary words in a letter grid* — grid rows `cat`, `ore`, `dog`; 4-direction moves, no cell reused; dictionary `cat, car, core, dog, rod, tea, cog, ore`; candidate 1: search each word separately (W × cells × 4^L); candidate 2: trie of all words + one DFS per cell pruned by the trie [S054, S052]. Output sorted. `expected`:
     ```
     car cat core dog ore rod
     ```
  3. *Earliest finish of a task graph with unlimited workers* — durations `{3, 2, 4, 1, 5, 2}` for tasks 0..5; edges 0→2, 1→2, 1→3, 2→4, 3→4, 3→5; topological order [S058] + DP "finish = duration + max(finish of predecessors)" [S036]; reject trying all schedules. Critical path via the max-finish predecessor (unique here). `expected`:
     ```
     earliest finish: 12
     critical path: 0 2 4
     ```
- **Misconceptions**: "a problem has exactly one principle" [S059]; "the first workable idea is the answer" (compare with the BCR) [S005]; "constraints don't matter in interviews" [S056]; "combined cost = cost of the most famous part" (add sequential phases, multiply nested ones) [S004].
- **Practice problems** (original): (a) the K most frequent error codes in each hour of a log (group + count + heap); (b) minimum time for k machines processing jobs in a fixed order (answer search + greedy); (c) number of segments of a sensor log whose sum is a multiple of m (prefix remainders + hash map); (d) given word pairs known to be in alphabet order, recover the letter order or report impossible (graph + topological order).
- **Optional external practice** (S059): 15, 347, 1011, 212, 560, 234, 139, 207.
- **Question budget**: checks **7** (ST29 ×7: 1 WT-mcq, 3 WT-proposal (each needing ≥ 2 methods), 1 explain "compare two valid candidates", 1 short combined complexity with `accept`, 1 code exercise; d1 ×1, d2 ×4, d3 ×2). Quiz **8** (ST29 ×8: 2 WT-mcq, 3 WT-proposal, 1 explain, 2 code exercises; d1 ×1, d2 ×5, d3 ×2).
- **Code-question ideas**: (a) the K most frequent words with a given prefix (trie, or filter + hash + heap); (b) longest segment with at most k distinct values (window + hash counts); (c) minimum largest group sum when splitting an array into m contiguous parts (answer search + greedy); (d) earliest finish on a new task graph.

## Mock problems (day 29 buffer; original, for the timed proposal session)
Teacher material, not imported as questions. Each: 15 min proposal card; then code one of them.
1. A warehouse logs up to 2·10^5 shipments (item code, quantity). Report the 10 item codes with the largest total quantity; ties by code. *(hash sums + size-10 heap or `nth_element`; full sort acceptable unless memory/streaming is stated)*
2. A list of up to 10^4 product codes; for each typed prefix, report how many codes start with it and the alphabetically first one. *(trie with per-node counts and a first-word field; hash map of all prefixes rejected on memory)*
3. A robot on an r × c grid with walls may remove at most one wall; fewest moves to the exit, or −1. *(BFS over states (cell, wall used) — our design from [S031]; DFS rejected)*
4. n jobs in a fixed order go to k identical machines as contiguous blocks; minimise the busiest machine's total. *(binary search on the answer + greedy check [S051]; DP over split points rejected for n = 10^5)*

---

## Extension exam specs
Same rules as the core *Exam specs*: new items only, ≤ 40 % mcq, code exercises with `expected` + `solution`
verified by `validate --run-code`, no output feedback before submission, `## Answer Key` with grading notes.
Data must differ from **every** worked problem, practice problem, code-question idea and mock problem above.
"Which technique?" items follow the extension conventions; unlabeled problems name no technique.

### W3-review — day 19 — `exams/W3-review.md` — 18 questions (ST19–ST21, ST25 + cumulative)
| Subtopic | Weight | Questions |
|---|---|---|
| ST19 | 3 | 3 |
| ST20 | 3 | 4 |
| ST21 | 3 | 4 |
| ST25 | 3 | 4 |
| ST03 (cumulative, hashing) | 3 | 1 |
| ST08 (cumulative, heaps/tries) | 3 | 1 |
| ST12 (cumulative, sorting/searching) | 3 | 1 |

Difficulty: 5 × d1, 9 × d2, 4 × d3. ≤ 7 mcq. Code exercises ≥ 3 (suggested: top-K by a composite key with a tie-break [ST20]; binary search on the answer with a greedy check [ST21]; prefix sums + hash map count [ST25]). Which-technique items ≥ 4 (≥ 2 WT-proposal), including one where the "sorted" signal misleads (original indices requested) [ST21] and one where a heap is unnecessary (sorted input or K ≈ n) [ST20]. One constraint-reading item (given n, which candidate passes) [ST19].

### W4-review — day 26 — `exams/W4-review.md` — 18 questions (ST22–ST24, ST26, ST27 + ST19)
| Subtopic | Weight | Questions |
|---|---|---|
| ST19 | 3 | 2 |
| ST22 | 3 | 3 |
| ST23 | 3 | 4 |
| ST24 | 2 | 2 |
| ST26 | 3 | 4 |
| ST27 | 2 | 3 |

Difficulty: 5 × d1, 9 × d2, 4 × d3. ≤ 7 mcq. Code exercises ≥ 3 (suggested: backtracking with duplicate skipping or BFS fewest steps [ST22]; multi-source BFS or DFS topological order with a cycle report [ST23]; greedy-vs-DP checker on new data [ST26]; optionally an iterative traversal [ST24] or a trie prefix count [ST27]). Which-technique items ≥ 4 (≥ 2 WT-proposal), including one "maximum …" problem whose correct method is greedy or Dijkstra, not DP [ST26], and one "all vs fewest vs count" discrimination [ST22]. One explain item: give a counter-example to a greedy rule [ST26].

### final-2 — day 30 — `exams/final-2.md` — 32 questions (ST19–ST29)
Exam ID `final-2` (file stem; the importer classifies it as a final). Question IDs **`F2-Q1` … `F2-Q32`**
(never `F-Q#`, which belongs to the day-14 `final`). Title: "Final 2 — choosing techniques (cumulative, days 15–30)".

| Subtopic | ST19 | ST20 | ST21 | ST22 | ST23 | ST24 | ST25 | ST26 | ST27 | ST28 | ST29 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Final-2 q | 3 | 3 | 3 | 3 | 3 | 2 | 3 | 3 | 3 | 2 | 4 |

Difficulty: 10 × d1, 16 × d2, 6 × d3. ≤ 12 mcq. Code exercises ≥ 6 on different principles (suggested: P1 heap
with a tie-break, P2 answer search, P4 BFS / topological order, P6 or extension prefix + hash, P7 DP with a greedy
counter-check, P10 Floyd μ/λ; plus one combined ST29 problem). Which-technique items ≥ 8 (≥ 4 WT-proposal), of
which ≥ 4 are **unlabeled moderate/hard problems** tagged ST29 or the principle they need, each requiring ≥ 2
methods or the rejection of a misleading signal. ≥ 3 explain items on limits (a rule's counter-example: S057
greedy/DP, S051 sorted-but-indices or peak, S054 trie vs hash). ST24 items: one trace, one code or explain. ST19
items: one constraint-table item, one decision-table mcq, one "which signals did you use" explain.

---

## Extension question totals per subtopic (planned)
| Subtopic | Lesson checks | Quizzes | W3 | W4 | final-2 | **Total** |
|---|---|---|---|---|---|---|
| ST19 | 7 (L11) | 17 (Q-L11 8 + one in each of Q-L12…Q-L20) | 3 | 2 | 3 | **32** |
| ST20 | 6 | 6 | 4 | – | 3 | **19** |
| ST21 | 6 | 6 | 4 | – | 3 | **19** |
| ST22 | 6 | 6 | – | 3 | 3 | **18** |
| ST23 | 6 | 6 | – | 4 | 3 | **19** |
| ST24 | 6 | 6 | – | 2 | 2 | **16** |
| ST25 | 6 | 6 | 4 | – | 3 | **19** |
| ST26 | 6 | 6 | – | 4 | 3 | **19** |
| ST27 | 6 | 6 | – | 3 | 3 | **18** |
| ST28 | 6 | 6 | – | – | 2 | **14** |
| ST29 | 7 (L21) | 8 (Q-L21) | – | – | 4 | **19** |
| ST03 / ST08 / ST12 (cumulative) | – | – | 1 / 1 / 1 | – | – | **+3** |
| **Sum** | **68** | **79** | **18** | **18** | **32** | **215** |

Every new subtopic has ≥ 14 distinct questions. Code exercises planned: ≥ 11 in checks, ≥ 12 in quizzes,
≥ 6 in reviews, ≥ 6 in final-2 (plus 34 runnable worked-problem programs).

## Extension writer split (parallel)
| Writer | Lessons + quizzes | Questions | Worked programs | Notes |
|---|---|---|---|---|
| **Lesson writer E** | L11, L12, L13 | 41 (7+8, 6+7, 6+7) | 10 | L11 is the first file with the WT style and the proposal card; follow the conventions above (do not wait for others). |
| **Lesson writer F** | L14, L15, L16 | 39 (6+7 ×3) | 9 | L15/L16 BFS programs: fixed neighbour order and first-discovery parents for deterministic paths. |
| **Lesson writer G** | L17, L18, L19 | 39 (6+7 ×3) | 9 | L17's deep-tree program must not recurse; L18 Dijkstra on a grid with a `std::greater<>` min-heap. |
| **Lesson writer H** | L20, L21 | 28 (6+7, 7+8) | 6 | L21 programs include brute-force checkers; WT-proposal model answers in full proposal-card form. |
| **Exam writer 2** | `W3-review.md`, `W4-review.md`, `final-2.md` | 68 (18 + 18 + 32) | — | Works from these specs only; data different from every listed problem; final-2 IDs `F2-Q#`. |

All run `python -m apps.studyapp validate --topic coding-interview --files <their files> --run-code` before
reporting done. The `expected` values above were hand-computed by the analyst; if a writer's verified program
disagrees, re-check by hand, and if the program is right, use its output and say so in the writer's report.
