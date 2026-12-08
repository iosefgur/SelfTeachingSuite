# Week 4 review — combinations, traversals, explicit stacks, optimisation, string collections (day 26)

Covers L15–L19 (ST22, ST23, ST24, ST26, ST27) plus ST19 (reading signals). 18 questions, ~45 min.
Pass mark 70 %. Code exercises are compiled and run when you submit; there is no output feedback before
submission. For algorithm exercises, correct output with a worse method than the one required earns at most 0.5.
Items marked **Which technique?** name no technique on purpose — choosing it is the task. Proposal-card answers
use the six lines: signals · method set · rejected alternative and why · algorithm (3–6 steps) · time/space · tests.

## Questions

### W4-Q1
- subtopic: ST19
- type: mcq
- difficulty: 1
- question: **Which technique?** A fitness tracker stores 10^5 daily step counts. Then 10^5 questions arrive, each asking for the total steps from day l to day r (inclusive). Which method set fits best?
- options: A) For each question, add up days l…r in a loop B) One pass computing running totals P (P[0] = 0), then answer each question as P[r] − P[l − 1] C) Sort the step counts, then binary-search l and r D) A size-K heap of the largest daily counts

### W4-Q2
- subtopic: ST19
- type: explain
- difficulty: 2
- question: Read this statement and **list the signals** you find (quote the words or constraints that trigger each), map each signal to a principle or method, and say which method you finally choose and which one you reject: "A delivery company has 2000 depots and 10^4 one-way roads; each road has a toll between 0 and 50. Find the cheapest total toll from depot 0 to every other depot, and list the depots that cannot be reached at all."

### W4-Q3
- subtopic: ST22
- type: mcq
- difficulty: 1
- question: The same puzzle (moving a token on a board by a few fixed moves) is asked three ways: (i) list **every** move sequence of length ≤ 8 that ends on the goal; (ii) give the **fewest** moves to the goal; (iii) give **how many** different sequences of exactly 30 moves end on the goal. Which assignment of methods fits best?
- options: A) (i) backtracking; (ii) breadth-first search over positions; (iii) DP over (moves made, position) B) (i) breadth-first search; (ii) depth-first backtracking; (iii) backtracking that counts the sequences C) (i) DP; (ii) a greedy "move closer" rule; (iii) breadth-first search D) Backtracking for all three

### W4-Q4
- subtopic: ST22
- type: exercise
- difficulty: 2
- language: cpp
- question: Print every **distinct** arrangement of the letters A, A, B, C in which no two equal letters stand next to each other, in alphabetical order, one per line; then print `count AABC: <n>`, then the number of such distinct arrangements of A, A, B, B, C as `count AABBC: <n>`, and finally how many arrangements of A, A, B, C the same search reports **without** skipping equal letters at the same depth, as `without skip AABC: <n>`. Required: backtracking that rejects a partial arrangement as soon as two equal letters touch, and skips an equal letter at the same depth — generating all permutations and filtering at the end earns at most 0.5.
- starter:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <vector>

  // TODO: void search(const std::string& letters, std::vector<bool>& used, std::string& current,
  //                   bool skipDuplicates, std::vector<std::string>& out)
  // TODO: std::vector<std::string> arrangements(std::string letters, bool skipDuplicates)

  int main() {
      // 1) each distinct arrangement of A A B C with no equal neighbours, alphabetical, one per line
      // 2) "count AABC: <n>"   3) "count AABBC: <n>"   4) "without skip AABC: <n>"
  }
  ```

### W4-Q5
- subtopic: ST22
- type: explain
- difficulty: 3
- question: **Which technique?** You have two unmarked jugs holding 5 and 7 litres and a tap. One action is: fill a jug, empty a jug, or pour from one jug into the other until the source is empty or the target is full. Find the fewest actions after which some jug holds exactly 4 litres, or report that it is impossible; also print one shortest action list. Write the proposal card: signals, method set, one rejected alternative and why, algorithm in 3–6 steps, time/space, two tests.

### W4-Q6
- subtopic: ST23
- type: exercise
- difficulty: 2
- language: cpp
- question: In a floor plan, `E` marks an emergency exit, `#` a wall and `.` a free cell; people move in 4 directions. For every free cell print the number of moves to the **nearest** exit (exits print 0, walls print `#`, cells that cannot reach any exit print `-`), one grid row per line, then `max: <largest distance>`. Required: one breadth-first search started from all exits at once, O(rows × cols) — one search per exit or per cell earns at most 0.5.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <queue>
  #include <string>
  #include <utility>
  #include <vector>

  int main() {
      const std::vector<std::string> grid{"E..#..", ".#.#.E", "...#..", "##.#.#", "..##.#"};
      // TODO: distances to the nearest exit; print the grid of digits / '#' / '-', then "max: <n>"
  }
  ```

### W4-Q7
- subtopic: ST23
- type: mcq
- difficulty: 2
- question: **Which technique?** A network has 10^4 routers and no cables at first. 10^5 cables are added one at a time; after each addition the console must say whether routers 0 and 1 can now reach each other. Which method set fits best?
- options: A) After each cable, run breadth-first search from router 0 B) A disjoint-set structure with union by size and path compression; after each cable, compare the representatives of 0 and 1 C) Dijkstra's algorithm from router 0 after each cable D) A topological order of the routers, recomputed after each cable

### W4-Q8
- subtopic: ST23
- type: true-false
- difficulty: 1
- question: If you run the "reverse the DFS finish order" topological sort with only a visited flag on a directed graph that contains a cycle, the algorithm notices the cycle and stops with an error.

### W4-Q9
- subtopic: ST23
- type: explain
- difficulty: 3
- question: Directed graph: 0→1, 0→2, 1→3, 2→3, 3→4, 4→2. (a) Run DFS from 0, visiting neighbours in ascending order, with white/grey/black colours. Write the order in which vertices turn grey and say at which edge a cycle is detected and which vertices form it. (b) Now delete the edge 4→2. Explain why a DFS that only keeps a single "visited" flag and reports a cycle whenever it meets a visited vertex would give a **false** cycle report on this smaller graph, while the colour version does not.

### W4-Q10
- subtopic: ST24
- type: short
- difficulty: 2
- question: Tree: 40 has left child 20 and right child 60; 20 has left child 10 and right child 30; 30 has left child 25; 60 has left child 50. An iterative in-order traversal pushes the whole left spine of a node before popping. Give the stack contents from **bottom to top** at the moment just before 25 is popped and printed.

### W4-Q11
- subtopic: ST24
- type: exercise
- difficulty: 2
- language: cpp
- question: A binary tree is stored in an arena (`std::vector<Node>`, children as indices, −1 = none). Print the sum of every root-to-leaf path, **leaves from left to right**, one per line, then `max: <largest sum>`. Required: no recursion — use an explicit stack of (node, sum so far). A recursive solution earns at most 0.5.
- starter:
  ```cpp
  #include <iostream>
  #include <stack>
  #include <utility>
  #include <vector>

  struct Node {
      int value;
      int left;    // index into the arena, -1 = none
      int right;
  };

  // TODO: std::vector<int> pathSums(const std::vector<Node>& tree, int root)   // no recursion

  int main() {
      // 5 -> (3, 8); 3 -> (2, 4); 8 -> (-, 1); 4 -> (7, -)
      const std::vector<Node> tree{{5, 1, 2}, {3, 3, 4}, {8, -1, 5}, {2, -1, -1},
                                   {4, 6, -1}, {1, -1, -1}, {7, -1, -1}};
      // print each path sum (leaves left to right), then "max: <n>"
  }
  ```

### W4-Q12
- subtopic: ST26
- type: mcq
- difficulty: 2
- question: **Which technique?** A truck can carry at most W kilograms (W up to 10^9). There are up to 10^5 crates with known weights, and every crate is worth the same. Load as **many crates as possible**. Which method set fits best?
- options: A) 0/1 knapsack table over capacities 0…W B) Sort the weights in increasing order and take crates while they still fit C) Try every subset of crates by backtracking D) A max-heap: always take the heaviest crate that still fits

### W4-Q13
- subtopic: ST26
- type: explain
- difficulty: 2
- question: A colleague says: "To pay a postage amount with the fewest stamps, always take the largest stamp that does not exceed what is left." The stamp values are {1, 7, 10}, unlimited supply. (a) Give the **smallest** amount for which the rule fails, with the greedy count and the optimal count, and argue why no smaller amount fails. (b) Write the DP that always gives the optimum (state, recurrence, base case, cost in terms of the amount A and the number of stamp values s).

### W4-Q14
- subtopic: ST26
- type: exercise
- difficulty: 3
- language: cpp
- question: Write n as a sum of perfect squares (1, 4, 9, 16, …) using as **few squares** as possible. Implement (1) the greedy rule "subtract the largest square that fits" and (2) a bottom-up DP, then print the results for n = 12 and n = 13 as `n=<n>: greedy <g>, dp <d>`, the smallest n in 1…50 where they disagree as `first failure: <n>`, and how many n in 1…50 they disagree on as `failures in 1..50: <count>`. Required: DP in O(n·√n) for all values up to 50 computed once.
- starter:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <vector>

  // TODO: int greedySquares(int n)
  // TODO: std::vector<int> dpSquares(int limit)   // best[n] for n = 0..limit

  int main() {
      // "n=12: greedy <g>, dp <d>", "n=13: ...", "first failure: <n>", "failures in 1..50: <count>"
  }
  ```

### W4-Q15
- subtopic: ST26
- type: true-false
- difficulty: 1
- question: If a problem has optimal substructure but its recursion never meets the same subproblem twice, caching the results (memoisation) does not improve the asymptotic running time — the method is then divide and conquer.

### W4-Q16
- subtopic: ST27
- type: explain
- difficulty: 3
- question: **Which technique?** A router holds 10^5 route entries, each a string of 0s and 1s of length 1…32. For each of 10^6 incoming 32-character addresses it must find the **longest stored entry that is a prefix of the address** (or report "none"). Write the proposal card: signals, method set, one rejected alternative and why, algorithm in 3–6 steps, time/space, two tests.

### W4-Q17
- subtopic: ST27
- type: true-false
- difficulty: 1
- question: A trie built from a dictionary can tell whether any stored word **contains** the letters "ana" somewhere inside it by walking a → n → a from the root.

### W4-Q18
- subtopic: ST27
- type: short
- difficulty: 2
- question: The words `car`, `cart`, `care`, `cat`, `dog`, `do` are inserted into a trie with one node per character (words sharing a prefix share its nodes). How many nodes does the trie have, **not counting the root**?

## Answer Key

### W4-Q1
- answer: B
- grading: 1 = B. Repeated range-sum queries are the prefix-sum signal: O(n) preprocessing, O(1) per question, O(n + q) total [S058]. A costs O(n·q) ≈ 10^10 in the worst case — far over the ~10^8 per second budget [S056]. C destroys the day order the question depends on; D answers a top-K question. Interleaved item: the answer is the prefix-sum extension of P6 [S058], not this week's topics. 0 = other.

### W4-Q2
- answer: Signals and mapping: "depots" and "one-way roads" → a directed graph, V = 2000, E = 10^4 (P4) [S013]; "toll between 0 and 50" → weighted edges, **non-negative** → Dijkstra is valid [S031]; "cheapest total … to every other depot" → single-source shortest paths (a min/max word that does **not** mean DP) [S057]; "cannot be reached" → vertices left at distance ∞ after the search [S031]; sizes → O((V + E) log V) ≈ 1.6·10^5 operations, trivially fast [S056]. Choose Dijkstra with a min-heap (`std::priority_queue` with `std::greater<>`) [S031, S018]. Reject BFS (counts edges, not tolls) and a DP table over the grid-like "previous depot" (the graph may have cycles, so there is no fixed fill order) [S031, S057]. (Zero-weight roads are fine for Dijkstra; negative ones would not be.)
- grading: 1 = at least four signals with the words that triggered them, Dijkstra chosen with the non-negative-weight reason, a valid rejection, unreachable handling; 0.5 = Dijkstra chosen but signals not tied to the text or no rejection; 0 = BFS or DP as the final choice.

### W4-Q3
- answer: A
- grading: 1 = A. "Every sequence" → enumerate with backtracking, cost proportional to the output [S052]; "fewest moves" → BFS over positions finds the shallowest goal first [S052, S031]; "how many sequences of exactly 30 moves" → the count can be astronomically large, so count with DP over (moves made, position) instead of listing [S052, S057]. B swaps the roles (BFS stores whole levels when all solutions are wanted; DFS gives no shortest guarantee); D enumerates an exponential number of sequences just to count them [S052]. 0 = other.

### W4-Q4
- expected:
  ```
  ABAC
  ABCA
  ACAB
  ACBA
  BACA
  CABA
  count AABC: 6
  count AABBC: 12
  without skip AABC: 12
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <vector>

  void search(const std::string& letters, std::vector<bool>& used, std::string& current, bool skipDuplicates,
              std::vector<std::string>& out) {
      if (current.size() == letters.size()) {
          out.push_back(current);
          return;
      }
      for (std::size_t i = 0; i < letters.size(); ++i) {
          if (used[i]) continue;
          // equal letter at the same depth: only the first unused copy may be placed here
          if (skipDuplicates && i > 0 && letters[i] == letters[i - 1] && !used[i - 1]) continue;
          if (!current.empty() && current.back() == letters[i]) continue;   // reject: equal neighbours
          used[i] = true;
          current.push_back(letters[i]);
          search(letters, used, current, skipDuplicates, out);
          current.pop_back();   // undo
          used[i] = false;
      }
  }

  std::vector<std::string> arrangements(std::string letters, bool skipDuplicates) {
      std::sort(letters.begin(), letters.end());
      std::vector<bool> used(letters.size(), false);
      std::string current;
      std::vector<std::string> out;
      search(letters, used, current, skipDuplicates, out);
      return out;
  }

  int main() {
      const auto list = arrangements("AABC", true);
      for (const auto& s : list) std::cout << s << '\n';
      std::cout << "count AABC: " << list.size() << '\n';
      std::cout << "count AABBC: " << arrangements("AABBC", true).size() << '\n';
      std::cout << "without skip AABC: " << arrangements("AABC", false).size() << '\n';
  }
  ```
- answer: Sort the letters, then choose → recurse → undo. Two rejects: a letter equal to the last placed one (prune the whole subtree at once), and an equal letter at the same depth whose earlier copy is unused (it would only repeat the same subtree) [S052]. Check: 12 distinct arrangements of AABC, 6 of which keep the two As together (treat AA as one block: 3! = 6), leaving 6. Without the skip, each arrangement is produced twice (the two As swapped) → 12 [S052].
- grading: 1 = output matches, pruning at the first violation and duplicate skipping at the same depth; 0.5 = output matches but generates all permutations and filters/deduplicates afterwards (e.g. a `std::set` of strings or `next_permutation` + filter); 0 = duplicates in the list, wrong counts, or doesn't compile.

### W4-Q5
- answer: **Signals:** "fewest actions" (shortest), a small finite state space — the pair (a, b) with 0 ≤ a ≤ 5, 0 ≤ b ≤ 7 is at most 48 states; each state has 6 actions; "or report impossible". **Method set:** breadth-first search over states with a parent map for the path (P4 on an implicit graph, P3's "fewest" branch) [S052, S031]. **Rejected:** depth-first enumeration of action sequences — exponential, revisits states through cycles (fill/empty loops) and gives no shortest guarantee [S052]; DP over "steps" also has no natural order because states form cycles. **Algorithm:** (1) start (0, 0), mark visited; (2) pop a state; if a = 4 or b = 4, stop; (3) generate the 6 successors in a fixed order (fill A, fill B, empty A, empty B, pour A→B, pour B→A), push unvisited ones with their parent; (4) if the queue empties → impossible; (5) walk parents back and reverse to print the actions. **Complexity:** O(S·6) time and O(S) space with S = 6·8 = 48 states [S031]. **Tests:** target 4 → reachable (e.g. fill 7, pour into 5 → (5, 2), empty 5, pour → (2, 0), fill 7, pour into 5 → (5, 4): 6 actions; BFS confirms the minimum); target 8 → impossible (larger than both jugs); target 0 → 0 actions.
- grading: 1 = signals + BFS over (a, b) states with visited set and parents + a valid rejection + O(states) complexity + tests incl. an impossible case; 0.5 = BFS idea right but no visited set / no path reconstruction / no rejection, or DFS with iterative deepening without discussing cost; 0 = plain DFS/backtracking presented as giving the fewest actions, or no workable algorithm.

### W4-Q6
- expected:
  ```
  012#21
  1#3#10
  234#21
  ##5#3#
  --##4#
  max: 5
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <queue>
  #include <string>
  #include <utility>
  #include <vector>

  int main() {
      const std::vector<std::string> grid{"E..#..", ".#.#.E", "...#..", "##.#.#", "..##.#"};
      const int rows = static_cast<int>(grid.size());
      const int cols = static_cast<int>(grid[0].size());
      std::vector<std::vector<int>> dist(grid.size(), std::vector<int>(grid[0].size(), -1));
      std::queue<std::pair<int, int>> q;
      for (int r = 0; r < rows; ++r)
          for (int c = 0; c < cols; ++c)
              if (grid[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)] == 'E') {
                  dist[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)] = 0;
                  q.push({r, c});                       // every exit starts in the queue at distance 0
              }
      const int dr[4] = {-1, 1, 0, 0};
      const int dc[4] = {0, 0, -1, 1};
      int maxDist = 0;
      while (!q.empty()) {
          auto [r, c] = q.front();
          q.pop();
          const int d = dist[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)];
          if (d > maxDist) maxDist = d;
          for (int k = 0; k < 4; ++k) {
              const int nr = r + dr[k], nc = c + dc[k];
              if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
              const auto ur = static_cast<std::size_t>(nr), uc = static_cast<std::size_t>(nc);
              if (grid[ur][uc] == '#' || dist[ur][uc] != -1) continue;
              dist[ur][uc] = d + 1;
              q.push({nr, nc});
          }
      }
      for (std::size_t r = 0; r < grid.size(); ++r) {
          std::string line;
          for (std::size_t c = 0; c < grid[r].size(); ++c) {
              if (grid[r][c] == '#') line += '#';
              else if (dist[r][c] == -1) line += '-';
              else line += static_cast<char>('0' + dist[r][c]);
          }
          std::cout << line << '\n';
      }
      std::cout << "max: " << maxDist << '\n';
  }
  ```
- answer: Put **all** exits in the queue at distance 0, then run one BFS: cells are discovered in order of distance to the nearest exit, so each cell is set once, O(rows × cols) [S031, S013]. The wall column splits the plan: the left side is served by the exit at the top-left, the right side by the exit on row 1; the two cells at the bottom-left are sealed off by walls and print `-`. One BFS per exit costs O(exits × cells); one per cell O(cells²).
- grading: 1 = output matches with a single multi-source BFS; 0.5 = output matches with one BFS per exit (taking the minimum) or per cell; 0 = wrong distances (e.g. DFS distances), unreachable cells printed as digits, or doesn't compile.

### W4-Q7
- answer: B
- grading: 1 = B. Connectivity that only grows, queried after every addition, is the union-find signal: near-constant amortised time per operation with both heuristics [S030]. A is correct but O(E·(V + E)) ≈ 10^5 × 1.1·10^5 ≈ 10^10 in the worst case [S056]; C answers weighted distances, not needed here [S031]; D is meaningless for undirected cables [S058]. 0 = other.

### W4-Q8
- answer: False
- grading: 1 = False. The DFS finish-order method assumes a DAG; on a cyclic graph it silently returns an order that violates some edge. Detecting the cycle needs a colour/state check (a "grey" vertex met again) or Kahn's in-degree method [S058]. 0 = True.

### W4-Q9
- answer: (a) Grey order: 0, 1, 3, 4, 2. DFS(0) → 1 → 3 → 4 → 2 (white, via 4→2) → 2's neighbour 3 is **grey** (still on the recursion path) → back edge 2→3 detected; the cycle is 3 → 4 → 2 → 3 [S058, S013]. (b) Without 4→2, DFS(0) goes 0 → 1 → 3 → 4, finishes 4, 3, 1, then visits 2 from 0 and meets 3 through 2→3. Vertex 3 is already visited but **finished** (black): 2→3 is a cross edge, and there is no cycle (the graph is a DAG: 0 1 2 3 4 is a valid order). A single visited flag cannot tell "on the current path" (grey) from "finished" (black), so it would report a false cycle; colours report a cycle only for an edge into a grey vertex (our derivation from [S058]).
- grading: 1 = correct grey order, back edge 2→3 and cycle {3, 4, 2}, plus the cross-edge explanation for (b); 0.5 = one part correct; 0 = claims the visited flag is enough or misses the cycle.

### W4-Q10
- answer: 40 30 25
- accept: 40 30 25 | 40, 30, 25 | 40,30,25 | [40, 30, 25]
- grading: 1 = exact. Push 40, 20, 10 (left spine); pop 10, pop 20; go to 20's right child 30 and push its left spine 30, 25 → stack (bottom→top) 40, 30, 25 [S053]. 0 = `40 20 30 25` (forgets that 20 was popped) or any other list.

### W4-Q11
- expected:
  ```
  10
  19
  14
  max: 19
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <stack>
  #include <utility>
  #include <vector>

  struct Node {
      int value;
      int left;    // index into the arena, -1 = none
      int right;
  };

  std::vector<int> pathSums(const std::vector<Node>& tree, int root) {
      std::vector<int> sums;
      if (root < 0) return sums;
      std::stack<std::pair<int, int>> st;   // (node index, sum of the path above it)
      st.push({root, 0});
      while (!st.empty()) {
          auto [i, above] = st.top();
          st.pop();
          const Node& n = tree[static_cast<std::size_t>(i)];
          const int sum = above + n.value;
          if (n.left < 0 && n.right < 0) {
              sums.push_back(sum);
              continue;
          }
          if (n.right >= 0) st.push({n.right, sum});   // right first, so left is processed first
          if (n.left >= 0) st.push({n.left, sum});
      }
      return sums;
  }

  int main() {
      const std::vector<Node> tree{{5, 1, 2}, {3, 3, 4}, {8, -1, 5}, {2, -1, -1},
                                   {4, 6, -1}, {1, -1, -1}, {7, -1, -1}};
      int best = 0;
      for (int s : pathSums(tree, 0)) {
          std::cout << s << '\n';
          if (s > best) best = s;
      }
      std::cout << "max: " << best << '\n';
  }
  ```
- answer: Each stack entry is a small frame: the node plus the state the recursive call would have received (the sum above it) — our derivation from [S053]. Pushing the right child before the left makes the left subtree come out first, as in iterative pre-order [S053], so leaves appear left to right: 5+3+2 = 10, 5+3+4+7 = 19, 5+8+1 = 14. O(n) time, O(h) stack.
- grading: 1 = output matches with an explicit stack and no recursion; 0.5 = output matches but recursive, or leaves in the wrong order fixed by sorting; 0 = wrong sums/order or doesn't compile.

### W4-Q12
- answer: B
- grading: 1 = B. All crates are worth the same, so the goal is the largest count; taking the lightest crates first is safe by an exchange argument — any optimal load can swap a heavier crate for a lighter unused one without exceeding W [S057]. O(n log n). A is O(n·W) with W = 10^9 — infeasible, and the "maximum ⇒ DP" reflex is the trap [S057, S056]; C is exponential; D takes heavy crates first and loses count. 0 = other.

### W4-Q13
- answer: (a) **14**: greedy takes 10 + 1 + 1 + 1 + 1 = 5 stamps, the optimum is 7 + 7 = 2. Smaller amounts: below 7 only 1s are usable (both agree); 7–9 → 7 plus 1s, optimal because 10 does not fit; 10–13 → greedy uses 10 plus up to three 1s (1–4 stamps), while any alternative uses 7 plus 3–6 ones (4–7 stamps) or only 1s, never fewer. A non-canonical stamp set is a standard greedy failure [S057]. (b) best[a] = fewest stamps for amount a; best[0] = 0; best[a] = 1 + min over stamps v ≤ a of best[a − v]; fill a = 1…A in increasing order. Time O(A·s), space O(A) — states × transition cost [S057, S036].
- grading: 1 = 14 with both counts and a valid "no smaller amount fails" argument + correct DP with base case and O(A·s); 0.5 = a valid counter-example that is not the smallest (e.g. 21 = 7+7+7) or missing argument, or DP without cost; 0 = claims greedy is always optimal here or no counter-example.

### W4-Q14
- expected:
  ```
  n=12: greedy 4, dp 3
  n=13: greedy 2, dp 2
  first failure: 12
  failures in 1..50: 10
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <vector>

  int greedySquares(int n) {
      int count = 0;
      while (n > 0) {
          int r = 1;
          while ((r + 1) * (r + 1) <= n) ++r;   // largest square <= n
          n -= r * r;
          ++count;
      }
      return count;
  }

  std::vector<int> dpSquares(int limit) {   // best[n] = fewest squares summing to n
      std::vector<int> best(static_cast<std::size_t>(limit) + 1, 0);
      for (int n = 1; n <= limit; ++n) {
          int b = n;   // n ones
          for (int r = 1; r * r <= n; ++r) b = std::min(b, best[static_cast<std::size_t>(n - r * r)] + 1);
          best[static_cast<std::size_t>(n)] = b;
      }
      return best;
  }

  int main() {
      const int limit = 50;
      const auto best = dpSquares(limit);
      for (int n : {12, 13})
          std::cout << "n=" << n << ": greedy " << greedySquares(n) << ", dp " << best[static_cast<std::size_t>(n)] << '\n';
      int first = -1, failures = 0;
      for (int n = 1; n <= limit; ++n) {
          if (greedySquares(n) != best[static_cast<std::size_t>(n)]) {
              ++failures;
              if (first == -1) first = n;
          }
      }
      std::cout << "first failure: " << first << '\n';
      std::cout << "failures in 1..50: " << failures << '\n';
  }
  ```
- answer: 12 = 9 + 1 + 1 + 1 (greedy, 4) but 4 + 4 + 4 (3); 13 = 9 + 4 for both. The greedy choice is not safe here, so use DP: best[n] = 1 + min over squares s ≤ n of best[n − s], with best[0] = 0; n·√n transitions in total — states × transition cost [S057, S017]. The checker loop is the "greedy vs DP on small inputs" counter-example search.
- grading: 1 = output matches with a bottom-up DP and a correct greedy; 0.5 = output matches with plain recursion/backtracking for the optimum (exponential) or DP recomputed from scratch per n; 0 = wrong output or doesn't compile.

### W4-Q15
- answer: True
- grading: 1 = True. DP needs both optimal substructure and **overlapping** subproblems; without repeated subproblems a cache is never hit, and the method is divide and conquer (as in mergesort) [S057]. 0 = False ("memoisation always helps").

### W4-Q16
- answer: **Signals:** many stored strings, queried many times; the query is "longest stored **prefix** of the input", not whole-key equality; alphabet {0, 1}; key length ≤ 32. **Method set:** a binary trie (two children per node) with an "entry ends here" mark; walk the address bit by bit and remember the last marked node — longest-prefix match is a classic trie application [S054]. **Rejected:** checking every stored entry against each address — 10^5 × 10^6 = 10^11 comparisons [S056]; also rejected as weaker: a hash set of entries probed with all 32 prefixes of each address — correct, but it hashes up to 32 strings of up to 32 characters per query, about O(32²) work per address, versus O(32) for the trie walk [S054, S039]. **Algorithm:** (1) insert each entry, marking its last node; (2) for an address, start at the root with best = none; (3) follow the child for each bit, updating best whenever the node is marked; (4) stop at a missing child or after 32 bits; report best. **Complexity:** build O(total entry length) ≤ 3.2·10^6 node steps; each query O(32); memory ≤ total length nodes × 2 child indices (an arena `std::vector` avoids pointer overhead). **Tests:** entries {"1", "10", "1011"} with address 1011…→ "1011"; address 0… → none; entries "1" and "10" with address 11… → "1" (the longer entry does not match).
- grading: 1 = signals + trie walk remembering the last marked node + a valid rejection with numbers + O(32) per query + tests incl. "none"; 0.5 = hash set of prefixes as the main proposal with correct cost (valid but weaker), or trie without the "last marked node" idea; 0 = scanning all entries per query or no workable algorithm.

### W4-Q17
- answer: False
- grading: 1 = False. A trie indexes **prefixes**: the walk a → n → a from the root only finds words that *start* with "ana". Substring (non-prefix) search needs other structures (suffix structures) [S054]. 0 = True.

### W4-Q18
- answer: 9
- accept: 9 | nine
- grading: 1 = 9. Branch c: c, ca, car, cart, care, cat (6 nodes); branch d: d, do, dog (3 nodes). "do" ends at an existing node — it only marks the end of a word [S054, S013]. 0 = 10 (counts the root), 18 (no sharing), or other.
