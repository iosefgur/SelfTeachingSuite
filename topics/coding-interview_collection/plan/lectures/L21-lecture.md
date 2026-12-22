---
id: L21
title: "Combining methods & proposing an algorithm"
minutes: 19
sources: [S001, S002, S004, S005, S011, S013, S031, S033, S035, S036, S039, S041, S050, S051, S052, S054, S055, S056, S058, S059]
---
## What today is about

Welcome to the last lecture of the extension block. There is no new principle today. Until now, each lesson took one row of the decision table and practised it. Real problems are rarely that tidy: they usually need two or three principles at once. So today we learn the common combinations, how to choose between two candidates that both work, and how to recover when your first idea fails. We also practise saying a complete proposal out loud, quickly, the way you would in an interview.

The plan has four parts: the proposal card under time pressure, the common combinations, choosing between valid candidates, and what to do when the first idea fails. Then three worked problems, each following the six steps of the method card: understand, examples, break down and design, analyze, implement and test [S001, S005]. Every program in the lesson also runs a brute-force checker next to the chosen method, so a disagreement shows up at once.

## The proposal card under time pressure

An interview slot of about forty-five minutes usually holds only one problem [S002]. That means your proposal has to be short and audible. Here is a time budget that works; it is our suggestion, built on the steps of the method card [S001, S005].

Spend about two minutes on signals. Restate the task, ask for the sizes and limits, meaning n, the value range, memory and whether data arrives as a stream, and ask about edge cases [S001]. Interview problems often leave the constraints out, so either ask or state your assumption aloud [S056].

Spend about three minutes on candidates and a rejection. Say the brute force and its cost first [S005]. Then name two candidate method sets from the decision table and say why one of them loses.

Spend about five minutes on the outline and the complexity. Give three to six steps with the data structures named, then the time and space in named variables, such as n, k or L, and check them against the table of input sizes [S056, S004].

Throughout, think out loud and accept hints; interviewers expect both [S002]. Only after that do you start writing code.

## Common combinations

One problem often fits several principles at once. The research summary of the decision principles gives two neat examples: the problem of finding three numbers with a given sum is "sorting plus two pointers", and finding the duplicate in a read-only array is "cycle detection, or binary search" [S059]. Let us walk through the pairs you will meet most often, one at a time.

Sorting plus two pointers fits pairs or triples with a target sum, or the closest sum, when the order of the output does not matter [S033]. A hash count plus a heap of size K fits "the K most frequent" anything: count first, then keep the top K [S050, S039]. Breadth-first search plus a heap gives Dijkstra's algorithm, for shortest paths when all weights are non-negative [S031]. Binary search on the answer plus a greedy check fits "the smallest possible maximum" or "the largest possible minimum", whenever feasibility is monotone, as in splitting work into groups [S051].

A trie plus depth-first backtracking fits many words searched along paths in a grid or graph [S054, S052]. Prefix sums plus a hash map fit contiguous stretches with a given sum, even when negative numbers are allowed [S058]. Fast and slow pointers plus in-place reversal fit "find the middle of a list, then work on one half", as in the palindrome check [S055, S011]. Sorting plus a greedy choice fits interval problems, such as the most compatible intervals or the fewest removals [S035]. And a topological order plus dynamic programming over the resulting acyclic graph fits dependencies combined with "earliest", "longest" or "count" [S058, S036].

Use this list in both directions. A signal suggests a combination. But each combination also has a precondition: the data can be sorted, the weights are non-negative, the feasibility check is monotone, the graph has no cycle. Before you commit, check that precondition against the problem statement.

## Choosing between valid candidates

Often two method sets both work. Then decide with five questions, in this order.

First, the table of input sizes: does it pass? An n of about a hundred thousand needs n log n or better, while an n of at most four hundred allows cubic time [S056]. But be careful: a small limit does not prove that a slow solution is intended [S056]. Second, memory. A constant-extra-space requirement or a small device rules out hash sets and copies [S055, S056]. Third, output order and identity. Sorting loses the original positions, so if the task says "return the positions", you need to sort pairs of value and index, or use a hash map (our derivation from [S051]). Fourth, online versus offline. A stream cannot be sorted first, but a heap of size K or a hash set can process it item by item [S050]. And fifth, simplicity. Once a candidate reaches the best conceivable runtime, stop improving the time, and either work on space or keep the simpler code [S005].

## When the first idea fails

Sometimes nothing in the table fits, or your first plan stalls. Pólya's phase of devising a plan lists the classic moves: specialise, by trying tiny cases; generalise; solve an auxiliary problem first; or work backwards from the goal. And if the plan stalls, go back one phase, to understanding the problem [S041]. Cracking the Coding Interview adds another move: solve it incorrectly first, then fix why it fails. A wrong greedy approach often shows you exactly which information a correct method has to carry [S005].

One more skill belongs here: computing the cost of a combination correctly. Phases done one after another add. Sorting costs n log n and a scan costs n, so sorting followed by one scan is n log n. Work done for each item of another phase multiplies. A binary search for each of n values is n log n; a full scan for each of n values is n squared [S004].

## Worked problem one: three values closest to a target

The input is n integers, possibly negative, with n at least three, and a target. Return the total of three values at different positions that comes closest to the target, together with the three values. In the understand step, ask: is the input sorted? No. May it be reordered? Yes, so we can work on a sorted copy. What about ties between two totals equally far away? The lesson's data has unique best answers; otherwise you would ask. And n is up to a few thousand.

Examples: for minus four, two, seven, minus one, five and zero with a target of nine, the answer is zero plus two plus seven, exactly nine. With a target of twenty, the largest total possible is seven plus five plus two, fourteen, so the answer is fourteen.

The signals are "three values", "total closest to a target", n in the thousands, and unsorted but reorderable input. Three candidates come up. The brute force tries every triple, cubic time. The second is sorting plus two pointers: sort, fix the first value, then move two pointers over the rest [S033]. The third is a hash set of values: for each pair, look up the target minus the pair. The hash idea is rejected because a hash lookup finds only exact hits; it cannot find the closest value. The brute force is rejected because with n equal to five thousand it needs about two times ten to the tenth steps, far beyond the table of input sizes [S056]. We found no reason to expect anything better than quadratic here, so quadratic is the target.

The algorithm: sort; for each index i, put one pointer just after i and one at the end. Compare the current total with the best so far. If the total is too small, move the low pointer up; if too large, move the high pointer down; on an exact hit, stop. The invariant that makes this correct is that, because the array is sorted, moving a pointer only discards totals that are even further from the target on that side [S033].

For the cost: sorting is n log n, then n scans of linear length each, which multiplies to n squared, so the whole thing is quadratic, with linear space for the sorted copy [S004]. In the test step, note the C++ hot spot that setting the high pointer to the size minus one is only safe because n is at least three; with an unsigned size and an empty vector, that subtraction would wrap around [S005]. Also, the absolute difference can overflow near the largest integer, so use a wider type there. Good extra tests are a target of minus one hundred, which gives minus five from minus four, minus one and zero, and the input one, one, one.

## Worked problem two: dictionary words in a letter grid

The input is a grid of letters, here three rows reading c a t, o r e and d o g, plus a dictionary of words. Report every dictionary word that can be spelled by moving between side-adjacent cells, in four directions, without reusing a cell; report each word once, sorted. Sizes: grids up to twelve by twelve, up to thirty thousand words of length at most ten.

In this grid you can find cat along the top row, car by going down from the a to the r, core, dog along the bottom row, rod, and ore. You cannot find tea, because the e has no neighbouring a, and you cannot find cog, because the o below the c has no neighbouring g. So the expected answer is car, cat, core, dog, ore and rod.

The signals are "many words", "paths in a grid" and "each cell once": prefix queries along a path, plus a search with undo. The first candidate searches for each word separately, with a depth-first search from every matching cell. The second builds one trie of all the words, then runs one depth-first search from each cell that walks the trie alongside the grid, abandoning a path as soon as it is not the prefix of any word [S054, S052]. The per-word search is rejected because it repeats the grid search for every word, even for words that share a prefix, such as car, cat and core; with thirty thousand words, that multiplies the whole search by thirty thousand. The trie shares prefixes, so each path is walked once for all words that begin with it [S054].

The outline: build the trie. Then, from each cell, search with the current trie node. Stop if the cell's letter has no child in the trie; that is the pruning step [S052]. When you reach a word end, report the word and clear its mark. Mark the cell as used, recurse into the four neighbours, then unmark it; that is the undo step of backtracking [S052]. At the end, sort the found words.

For the cost, with c cells and a maximum word length L, one search from a cell visits at most four times three to the power L minus one paths: four first moves, then at most three, because you cannot step back onto your own path. That bound is our own. The trie removes the factor of the number of words, and pruning usually cuts far more.

The test step has a lovely detail. The word rod can be spelled along two different paths in this grid, because there are two o's next to the r. Clearing the word mark after the first report is what stops it being reported twice. And the word dod must not be found, because the grid has only one d, which would have to be used twice. Note too that the lesson keeps the trie in an arena, a vector of nodes with index links, so there is no deep recursive destruction, and a reference into that vector is safe only because nothing is inserted during the search.

## Worked problem three: the fewest semesters for a course catalogue

The input is a catalogue of courses with prerequisite pairs, where "a to b" means course b can be taken only after course a has been passed. A student may take any number of courses in one semester, provided all their prerequisites were passed in earlier semesters. Report the fewest semesters needed to finish every course. Ask whether the prerequisites can contain a cycle; if so, no plan exists, and you report that. Sizes go up to a hundred thousand courses and two hundred thousand pairs.

Take five courses, numbered zero to four, with pairs zero to two, one to two, two to three, and one to four. Courses zero and one have no prerequisites, so they go in semester one. Course two needs both, so it goes in semester two, and so does course four, which needs only course one. Course three needs course two, so it goes in semester three. The answer is three.

The signals are "only after", which means a directed graph of prerequisites, "fewest semesters", which is the length of the longest chain, and n around a hundred thousand. Trying all orders of courses is exponential and hopeless beyond about ten courses [S056]. Repeatedly relaxing every pair until nothing changes is correct, but costs n times e, about two times ten to the tenth here, so it is kept only as the checker [S056]. The chosen combination is a topological order plus a layer count, a dynamic programme over the order [S058, S036]. This is valid because the graph is acyclic; in topological order, every prerequisite is final before it is used.

The outline: build adjacency lists and count each course's unmet prerequisites. Start with the courses that have none, process them in waves, and each time a course is finished, lower the counter of its successors and queue those that reach zero [S013, S058]. The number of waves is the answer. If some course is never queued, the catalogue contains a cycle. This costs linear time and space in courses plus pairs.

In the test step, the key reasoning is that a course is queued only after every pair into it has been processed, so its wave is exactly one more than the latest of its prerequisites. Also, the cycle case must be reported rather than silently returning a smaller count. Good extra tests are an empty catalogue, a single course, and a catalogue where the last pair closes a loop.

## Common misconceptions

Four beliefs to drop. "A problem has exactly one principle." Many fit two rows of the table; the three-sum problem is sorting and two pointers [S059]. "The first workable idea is the answer." Compare it with the best conceivable runtime; if it is above, keep optimising, and if it reaches it, stop and simplify [S005]. "Constraints don't matter in interviews." They decide which candidate passes, and if none are given, ask or state your assumption [S056]. And "the cost of a combination is the cost of its most famous part." Sequential phases add and nested ones multiply: sort plus scan is n log n, but a scan for each element is n squared [S004].

## Recap

Budget your proposal: signals with sizes and limits, then two candidates and one rejection, then an outline with its complexity, and say it all out loud [S001, S002, S005]. Learn the combinations as pairs of signal and method set, such as sorting with two pointers, hashing with a heap, a trie with backtracking, and a topological order with dynamic programming, and always check each one's precondition [S033, S050, S054, S058]. Choose between valid candidates by the table of input sizes, memory, output order, online versus offline, and finally simplicity [S056, S051, S050, S005]. When you are stuck, specialise, generalise, solve an auxiliary problem, work backwards, or solve it incorrectly and fix it [S041, S005]. And compute combined costs correctly: sequential phases add, nested ones multiply [S004].
