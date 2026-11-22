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
