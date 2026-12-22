---
id: L18
title: "Optimisation: DP, greedy or a graph algorithm?"
minutes: 20
sources: [S001, S005, S017, S031, S035, S036, S050, S051, S057, S059]
---
## A signal that asks a question

Welcome to the lecture on optimisation problems. In lesson seven we learned the recipe for dynamic programming: write the plain recursion, find the calls that repeat, and either cache them, which is memoisation, or fill a table from the base cases, which is tabulation. Along the way you define the state, the recurrence, the base cases and the fill order [S017][S036]. Principle seven on our decision list says: dynamic programming for optimisation and counting [S059]. Today we ask where that rule is right, and where it misleads you.

As always we work through the six-step method and present the choice with a proposal card [S001][S005].

The lecture has four parts. First, why "minimum" or "maximum" is a question rather than an answer. Second, the test for dynamic programming. Third, the test for greedy, with the exchange argument. Fourth, counter-examples. Then three worked problems: coin change, the two kinds of knapsack, and the cheapest path through a grid.

## Minimum and maximum are questions

Words like minimise, maximise, longest, or number of ways tell you what the output is: an optimum or a count. They do not tell you which method finds it. So when you hear them, run a short decision test, which is our derivation from the comparison source [S057].

First: is a locally best choice provably safe, such as "take the interval that ends earliest" or "take the smallest first"? Then greedy.

Second: if not, do the choices interact, with subproblems that repeat? Then dynamic programming.

Third: if every solution must be listed, then backtracking, from lesson fifteen.

And there are other answers to an optimisation signal that you already know. Shortest paths with non-negative weights point to Dijkstra; fewest edges point to breadth-first search [S031]. "The smallest value such that a check passes", with a monotone check, points to binary search on the answer [S051]. And "the K best items" points to a heap or to selection [S050].

## The dynamic-programming test

Dynamic programming needs two properties [S057]. The first is optimal substructure: an optimal answer is built from optimal answers to subproblems. The second is overlapping subproblems: a naive recursion solves the same subproblems again and again, so a cache pays off.

If there is no overlap, the technique is plain divide and conquer, as in merge sort or quicksort. The subproblems are disjoint, and a cache would never be hit [S057]. Top-down memoisation and bottom-up tabulation are just two implementations of the same idea [S057][S017].

How do you estimate the cost? It is the number of states times the cost of one transition, which is our derivation from the same source [S057]. Coin change, for example, has one state per amount from zero up to the target, and each transition tries every coin type, so the cost is the amount times the number of coin types. The zero-one knapsack costs the number of items times the capacity, which is called pseudo-polynomial, because it grows with the numeric value of the capacity, not with its number of digits [S036].

## The greedy test

Greedy takes the locally best choice and never revisits it. It keeps a single partial solution, and it needs more structure in the problem than dynamic programming does [S057]. It is provably right for problems such as interval scheduling by earliest finish time [S035], Dijkstra's shortest paths, the Kruskal and Prim spanning-tree algorithms, and the fractional knapsack [S057]. But there is no complete characterisation of when greedy works [S057]. You have to argue it each time.

The usual proof is an exchange argument. Take an optimal solution that differs from the greedy one, and look at the first position where they differ. Swap in the greedy choice, and show that this does not make the solution worse. Repeat by induction, and the greedy solution is shown to be optimal [S057].

For interval scheduling it goes like this. Every interval that the greedy discards overlaps the chosen interval's finish time, so an optimal solution can use at most one of those intervals. Choosing the one that ends earliest therefore never hurts [S035].

## Counter-examples

"It worked on my examples" proves nothing. But a single counter-example is enough to kill a greedy rule [S057]. Two classic ones.

Coins. "Take the largest coin that fits" is optimal for some coin systems and wrong for others. With coins one, three and four, and an amount of six, greedy takes four, then one, then one: three coins. But three plus three is only two coins [S057].

The zero-one knapsack. Sorting items by value per unit of weight is optimal for the fractional knapsack, where you may take part of an item. It fails when items cannot be split [S057][S036].

How do you build a counter-example yourself? Make the greedy's first choice block a better combination. A big item that wastes capacity, or a coin that leaves an awkward remainder.

## Worked problem one: when does greedy coin change fail?

The input is a coin system, with unlimited coins of each value and always including a coin of one, and an amount. The output is the minimum number of coins; and, for a given system, the first amount from one to thirty where "largest coin first" is not optimal.

Understand. Is one always present? Yes, so every amount can be paid. Are values distinct and positive? Yes. Bounds: amounts up to ten thousand, at most ten coin types [S005].

Examples. With coins one, five, six and nine, and an amount of eleven, greedy takes nine, then one and one: three coins. By hand, five plus six is two coins. With the familiar system one, five, ten and twenty-five, and an amount of sixty-three, greedy takes twenty-five, twenty-five, ten, and three ones: six coins, and no combination of five coins reaches sixty-three, so six is right. Edge inputs: an amount of zero, and an amount equal to a coin.

Design. The signal is "minimum number of coins", an optimisation, and the choices interact, because one coin changes what remains. Candidate one: greedy, largest coin first, in time proportional to the number of coin types. Candidate two: dynamic programming over amounts, where the best for an amount is one plus the minimum, over all coins, of the best for the amount minus that coin. Candidate three: breadth-first search over amounts, where using one coin is one edge and we want the fewest edges. We reject greedy because of the counter-example, eleven as five plus six [S057]. Breadth-first search is correct, since every edge weighs one, but here it is no simpler than the table.

The outline has a twist: run both greedy and the table on every amount from one to thirty and report the first disagreement. The program is a greedy-versus-DP checker.

Analyze. Greedy costs a sort of the coins plus one pass. The table has amount plus one states, each with one transition per coin type, so its cost is amount times coin types in time and amount in space [S057]. The checker over thirty amounts is trivial.

Implement. The greedy function takes the coins by value, sorts its copy from largest to smallest, and for each coin takes as many as fit, using division and remainder. The table function sets a sentinel "infinity" to amount plus one, which is larger than any real answer, starts the table at zero for amount zero, and fills it upward. The program prints, for the odd system and eleven, greedy three and table two; for the usual system and sixty-three, six and six; and then that the first amount where greedy fails for one, five, six, nine is eleven.

Test. Conceptually, the table entry for a smaller amount is always computed before the larger one, because we fill upward. The sentinel amount plus one cannot overflow and is larger than any answer, since at most "amount" coins of value one are ever needed. A guard ensures the coin is not larger than the current amount before indexing. Special cases: amount zero gives zero, and amount nine gives one, for both methods. And here is the refactoring note worth remembering: the checker loop is a reusable tool. Whenever you propose a greedy rule, compare it with a slow exact method on all small inputs.

## Worked problem two: zero-one versus fractional knapsack

Capacity six. Three items, each a pair of weight and value: A weighs four and is worth twenty-four; B weighs three and is worth fifteen; C weighs three and is worth fifteen. What is the best total value when each item is taken whole or not at all, and when items may be split? One copy of each item, integer weights [S005].

Examples. Value per unit of weight: A has six, B and C have five each. The ratio greedy on the whole-item version takes A, using four units of capacity, and then neither B nor C fits, since either would bring the weight to seven. Total: twenty-four. By hand, B plus C weigh exactly six and are worth thirty. In the fractional version, take A for twenty-four, plus two thirds of B for ten: thirty-four. Edge inputs: capacity zero, and an item heavier than the capacity.

Design. The signal is "best total value" under a capacity, and in the whole-item version the choices interact through the remaining capacity. Candidate one is greedy by ratio. Candidate two is a table over items and capacity, where for each item and capacity you take the better of skipping the item, or taking it and adding its value to the best for the reduced capacity [S036]. For the whole-item version we reject greedy, because of the counter-example: twenty-four is less than thirty [S057]. For the fractional version, greedy is optimal, so the table would be unnecessary there [S057].

The outline: one sort by ratio, used by both greedy functions, and a one-dimensional table iterated downward in capacity.

Analyze. The ratio greedy is n log n for the sort. The table is n times the capacity in time, and, with a single row, capacity in space. Iterating the capacity downward is what makes sure each item is used at most once, which is our derivation from the source. And again, n times W is pseudo-polynomial [S036].

Implement. The ratio sort compares two items by cross-multiplying, value of one times weight of the other, so no floating point is needed. The whole-item greedy walks the sorted items and takes each one that still fits. The table function loops over items, and for each item loops capacity from the top down to the item's weight, keeping the larger of the current entry and the entry for the reduced capacity plus the item's value. The fractional greedy takes whole items while they fit, and then a proportional part of the next one. The program prints twenty-four for the whole-item greedy, thirty for the table, and thirty-four for the fractional greedy.

Test. The same ratio order feeds both greedy functions, so the difference between them comes only from whether items can be split. The hot spot is the downward capacity loop: an upward loop would let one item be counted twice. Another is the integer division in the fractional case, which happens to be exact for this data; a general version would use a fraction or a floating-point value. A capacity of zero gives zero in all three.

## Worked problem three: cheapest path, table or Dijkstra?

The input is a grid of positive cell costs from one to nine; the cost of a path is the sum of all cells on it, both ends included. We want the cheapest cost from the top-left to the bottom-right corner, first when only right and down moves are allowed, and then when all four directions are allowed. The grid can be up to a thousand by a thousand. A path may revisit cells, but with positive costs that never pays [S005].

The example grid has five rows and four columns. The top row is all ones. The second row is nines except for a one at the right end. The third row is all ones. The fourth row is a one at the left end followed by nines. And the bottom row is all ones. So there is a winding corridor of ones: along the top, down the right side, back along the middle, down the left side, and along the bottom.

With only right and down moves, you go along the top row, which costs four, and down the right column to the middle row, which brings you to six. But from there, going down means entering the fourth row on its right side, which is a nine, so you reach fifteen, and the last cell makes it sixteen. With four directions you can follow the corridor: along the top for four, down to the middle row for six, left along the middle row for nine, down the left column for eleven, and right along the bottom row for fourteen. Edge inputs: a one-by-one grid, and a single row.

Design. The signal is "cheapest", an optimisation, on a grid, which is an implicit graph. Candidate one is a table where each cell's best is its own cost plus the smaller of the best above and the best to the left. Candidate two is Dijkstra on the grid graph with a min-heap [S031]. Candidate three is breadth-first search. For four directions we reject the table, and this is the key insight of the lesson. A cell can depend on its right or lower neighbour as well, so the dependencies form cycles, and no fill order exists. We reject breadth-first search because it counts edges, not costs [S031]. But with right and down moves only, the dependencies are acyclic, and the table is correct and simpler than Dijkstra.

Analyze. The table costs rows times columns in time and space, or one row of space if you keep only one. Dijkstra with lazy deletion costs E log V, where V is the number of cells and E is at most four times V, so about cells times log cells in time, and cells in space. Costs are non-negative, which Dijkstra requires. And if you leave out the check for stale heap entries, the cost can rise to V times E [S031].

Implement. The table version fills the grid row by row, left to right, taking the minimum of the cell above and the cell to the left where they exist; the start cell has no predecessor and simply takes its own cost. The Dijkstra version numbers each cell as row times columns plus column, sets every distance to the largest integer except the start, which gets its own cost, and pushes the start onto a min-heap built with `std::greater` [S031]. It repeatedly pops the smallest entry, skips it if its distance no longer matches the stored one, and otherwise relaxes the four neighbours inside the grid. The program prints sixteen for right and down only, and fourteen for four directions.

Test. Conceptually, the table reads only the upper and left neighbours, which the row-by-row loop has already filled, and Dijkstra pops each cell's final distance first because costs are non-negative [S031]. The hot spots are the stale-entry check, and the rule that the "no predecessor" marker, the largest integer, must never be added to. A one-by-one grid returns its single cost for both methods, and for a single row both methods agree.

## Common misconceptions

Five misconceptions to leave behind. "Minimum or maximum means dynamic programming": check first for a safe greedy choice or a graph algorithm; Dijkstra, breadth-first search and interval scheduling solve optimisation problems without a table [S057][S031][S035]. "Greedy is right if it works on my examples": only a proof, usually an exchange argument, makes it right, and one counter-example makes it wrong [S057]. "Dynamic programming helps without overlapping subproblems": without overlap the cache is never hit, and that is divide and conquer [S057]. "The fractional greedy solves the zero-one knapsack": unsplittable items break it, as twenty-four versus thirty showed [S057][S036]. And "the cost of a DP is the number of states": it is states times the cost of a transition [S057].

## Recap

An optimisation signal asks which method to use: greedy when a local choice is provably safe, a shortest-path algorithm, binary search on the answer, a heap, or dynamic programming. Dynamic programming needs both optimal substructure and overlapping subproblems, and costs states times transition. Greedy needs a proof, usually an exchange argument, and one counter-example, such as an odd coin system or the zero-one knapsack, is enough to reject it; a greedy-versus-DP checker on small inputs finds such counter-examples fast. And for grid paths, acyclic dependencies like right-and-down allow a table, while cycles, as with four directions, call for Dijkstra with a min-heap.
