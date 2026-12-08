# Week 3 review — signals, top-K, sorted input, beating O(n²) (+ cumulative) (day 19)

Covers L11–L14 (ST19, ST20, ST21, ST25) plus cumulative items on ST03, ST08 and ST12. 18 questions, ~45 min.
Pass mark 70 %. Code exercises are compiled and run when you submit; there is no output feedback before
submission. For algorithm exercises, correct output with a worse method than the one required earns at most 0.5.
Items marked **Which technique?** name no technique on purpose — choosing it is the task. Proposal-card answers
use the six lines: signals · method set · rejected alternative and why · algorithm (3–6 steps) · time/space · tests.

## Questions

### W3-Q1
- subtopic: ST19
- type: mcq
- difficulty: 1
- question: A problem gives n ≤ 2·10^5 values and the usual time limit of about one second. Using the constraint table (roughly 10^8 simple operations per second), which candidate is the slowest one that still passes?
- options: A) Check every pair of values, O(n²) B) Sort, then one linear pass, O(n log n) C) Try every subset, O(2^n · n) D) Check every triple, O(n³)

### W3-Q2
- subtopic: ST19
- type: short
- difficulty: 2
- question: A statement says n ≤ 400. According to the constraint table, what is the largest exponent k such that an O(n^k) algorithm is still expected to pass? (Answer with a number.)

### W3-Q3
- subtopic: ST19
- type: mcq
- difficulty: 2
- question: **Which technique?** A build tool has up to 10^6 configuration files numbered 0…n−1. File i names at most one "next" file to read, given as a read-only array `next` (−1 = none). The tool may use only a constant amount of extra memory. Decide whether reading from file 0 and following "next" ever loops forever. Which method set fits best?
- options: A) A hash set of visited file numbers, stop at the first repeat B) Two walkers over `next` from file 0, one moving one step and one moving two steps; a loop exists if they ever meet C) Sort a copy of `next` and look for equal neighbours D) Breadth-first search from file 0 with a visited array of size n

### W3-Q4
- subtopic: ST20
- type: true-false
- difficulty: 1
- question: After `std::nth_element(v.begin(), v.begin() + k, v.end(), std::greater{});` the elements `v[0] … v[k-1]` are the k largest values **in decreasing order**.

### W3-Q5
- subtopic: ST20
- type: mcq
- difficulty: 2
- question: **Which technique?** A shop's 10^6 prices are stored in increasing order. For a customer's budget x, show the 20 prices nearest to x (on equal distance, the lower price wins). Many customers ask, one after another. Which method set fits best per query?
- options: A) A size-20 max-heap keyed on |price − x| over all prices, O(n log 20) B) Find the first price ≥ x by binary search, then grow a window left/right 20 times, O(log n + 20) C) Copy the prices, sort the copy by |price − x|, take the first 20, O(n log n) D) A hash map from price to position, then look up x − 1, x + 1, x − 2, … until 20 are found

### W3-Q6
- subtopic: ST20
- type: exercise
- difficulty: 3
- language: cpp
- question: A league table lists players as (name, wins, losses). Rank players by **more wins first, then fewer losses, then name in alphabetical order**. Print the top K = 4 players, best first, one per line as `name wins losses`. Required: a heap that never holds more than K players (O(n log K) time, O(K) extra space) — sorting the whole table earns at most 0.5.
- starter:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <queue>
  #include <string>
  #include <vector>

  struct Player {
      std::string name;
      int wins;
      int losses;
  };

  // TODO: bool better(const Player& a, const Player& b)  — the ranking rule
  // TODO: std::vector<Player> topK(const std::vector<Player>& players, std::size_t k)

  int main() {
      const std::vector<Player> players{{"ana", 7, 2}, {"bo", 9, 4},  {"cy", 7, 1},
                                        {"dee", 9, 4}, {"eli", 5, 0}, {"fay", 9, 3},
                                        {"gus", 7, 1}, {"hal", 2, 9}, {"ivy", 6, 6}};
      // print the top 4, best first: "name wins losses"
  }
  ```

### W3-Q7
- subtopic: ST20
- type: explain
- difficulty: 3
- question: **Which technique?** A weather service runs 200 stations. Each station's log holds 10^4 temperature readings already in increasing order. Produce the 1000 lowest readings over all stations, in increasing order, while keeping memory far below the 2·10^6 readings in total. Write the proposal card: signals, method set, one rejected alternative and why, algorithm in 3–6 steps, time/space, two tests.

### W3-Q8
- subtopic: ST21
- type: mcq
- difficulty: 2
- question: **Which technique?** A loading dock has a list of 10^5 parcel weights in arrival order (not ordered by weight, all distinct). Find two parcels whose weights add up exactly to the truck's spare capacity C, and print their **positions in the arrival list**. Which method set fits best?
- options: A) Sort the weights, move two pointers inward from both ends, print the positions where the pair was found B) One pass with a hash map weight → position: for each parcel look up C − weight among earlier parcels C) Sort the weights, then for each weight binary-search C − weight and print the two indices found D) Two nested loops over all pairs

### W3-Q9
- subtopic: ST21
- type: exercise
- difficulty: 3
- language: cpp
- question: Flowers stand at integer positions on a straight path (given in increasing order). A sprinkler placed anywhere with integer radius r waters the closed interval [p − r, p + r]. With at most k sprinklers, all of the same radius, every flower must be watered. Find the **smallest radius r** for each k in {3, 2, 1, 8} and print `k=<k>: <r>`. Required: binary search over r with an O(n) greedy check, O(n log(span)) in total — trying r = 0, 1, 2, … one by one earns at most 0.5.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <vector>

  // TODO: int sprinklersNeeded(const std::vector<int>& pos, int r)   // greedy, O(n)
  // TODO: int minRadius(const std::vector<int>& pos, int k)          // binary search on r

  int main() {
      const std::vector<int> flowers{1, 2, 4, 8, 9, 15, 16, 20};
      for (int k : {3, 2, 1, 8}) {
          // print "k=<k>: <smallest radius>"
      }
  }
  ```

### W3-Q10
- subtopic: ST21
- type: explain
- difficulty: 2
- question: The values are {12, 18, 30, 7} and X ranges over the integers 1…100. Two "find the smallest X such that …" tasks are proposed: (a) "at least 3 of the values are ≤ X"; (b) "at least 3 of the values are divisible by X". For each predicate, decide whether binary search on X is valid and explain why using the 0…0 1…1 shape. For the valid one give the answer; for the other show three values of X that break the shape.

### W3-Q11
- subtopic: ST21
- type: short
- difficulty: 1
- question: For the sorted vector `{2, 5, 5, 5, 9, 11}`, give the 0-based indices returned by `std::lower_bound(…, 5)`, `std::upper_bound(…, 5)` and `std::lower_bound(…, 10)`, in that order, separated by spaces.

### W3-Q12
- subtopic: ST25
- type: exercise
- difficulty: 2
- language: cpp
- question: A ledger holds daily balance changes (positive or negative). Count the contiguous runs of days whose total change is exactly k, for k = 4, 0 and 9, printing `k=<k>: <count>`. Required: O(n) expected time with one pass — the O(n²) double loop over all start/end pairs earns at most 0.5.
- starter:
  ```cpp
  #include <iostream>
  #include <unordered_map>
  #include <vector>

  // TODO: long long countSubarraysWithSum(const std::vector<int>& a, long long k)

  int main() {
      const std::vector<int> a{3, -1, 4, -2, 2, 1, -3, 5};
      for (long long k : {4LL, 0LL, 9LL}) {
          // print "k=<k>: <count>"
      }
  }
  ```

### W3-Q13
- subtopic: ST25
- type: explain
- difficulty: 3
- question: **Which technique?** A monitoring system stores up to 10^5 event timestamps (integers, unsorted, repeats possible). For a given gap d > 0, count the pairs of events (each unordered pair of positions counted once) whose timestamps differ by exactly d. Write the proposal card: signals, method set, one rejected alternative and why, algorithm in 3–6 steps, time/space, two tests (one with repeated timestamps).

### W3-Q14
- subtopic: ST25
- type: true-false
- difficulty: 1
- question: Replacing "sort, then compare neighbours" by "insert into a `std::unordered_set` and check `insert(...).second`" makes duplicate detection O(n) **in the worst case**.

### W3-Q15
- subtopic: ST25
- type: explain
- difficulty: 2
- question: You must print the distinct values of a vector of 10^6 integers in increasing order; the vector may be modified and extra memory is tight. Design A: insert everything into a `std::unordered_set`, copy it to a vector, sort, print. Design B: `std::sort`, then `std::unique`, then print. Compare A and B on time, extra memory and determinism of the output, say which you would propose, and name one situation in which the other design would win.

### W3-Q16
- subtopic: ST03
- type: mcq
- difficulty: 1
- question: In a hash table with chaining, what normally triggers a rehash into a larger bucket array?
- options: A) Any collision between two keys B) The number of elements divided by the number of buckets exceeding the maximum load factor C) Erasing an element D) A lookup for a missing key

### W3-Q17
- subtopic: ST08
- type: short
- difficulty: 2
- question: `std::priority_queue<int, std::vector<int>, std::greater<int>> q;` then `q.push(6); q.push(2); q.push(9); q.push(4); q.pop(); q.pop();` — what does `q.top()` return now?

### W3-Q18
- subtopic: ST12
- type: mcq
- difficulty: 2
- question: **Which technique?** A clinic has up to 10^5 appointment requests, each a half-open time range [start, end). Every request must be served, and two overlapping requests need different rooms. What is the least number of rooms? Which method set fits best?
- options: A) Sort by start time; keep a min-heap of the end times of rooms in use, reusing the room that frees up earliest B) Try every assignment of requests to rooms (backtracking) C) Sort by end time and greedily count non-overlapping requests D) A hash map from start time to the number of requests starting then

## Answer Key

### W3-Q1
- answer: B
- grading: 1 = B. With n = 2·10^5, n log n ≈ 3.6·10^6 operations; the table puts n ≤ 5·10^5 at O(n log n), while O(n²) = 4·10^10 is far beyond ~10^8 per second [S056]. C and D are hopeless; A is the "it is only a double loop" trap [S056]. 0 = anything else.

### W3-Q2
- answer: 3
- accept: 3 | O(n^3) | O(n³) | n^3 | n³
- grading: 1 = 3. The table lists n ≤ 400 → O(n³) (400³ = 6.4·10^7) and n ≤ 80 → O(n⁴) [S056]. 0 = 2 (too pessimistic) or 4.

### W3-Q3
- answer: B
- grading: 1 = B. Following `next` is an iterated function on a finite set — an implicit linked list; the constant-memory demand rules out the visited set (A) and the visited array (D), both O(n) memory; fast and slow walkers detect the loop in O(λ + μ) steps with O(1) memory (our recognition from [S055]). A is correct but breaks the memory limit [S055]; C answers a different question (whether two files point to the same file) and copies the array. Interleaved item: the answer is principle P10 [S059], not this week's topics. 0 = other.

### W3-Q4
- answer: False
- grading: 1 = False. `nth_element` only guarantees that `v[k]` holds the value a full sort would put there and that everything before it is not "after" it in the given order; neither side is sorted [S050]. To print them in order, run `std::sort` (or `std::partial_sort`) on the first k afterwards [S050]. 0 = True ("nth_element sorts the first K" misconception).

### W3-Q5
- answer: B
- grading: 1 = B. The input is already ordered, so binary search finds the closest position in O(log n) and a two-sided window yields the 20 nearest in O(20) more steps [S051, S050]. A is correct but O(n log 20) per query — it ignores the ordering; the heap is the wrong tool when the data is sorted [S050]. C is O(n log n) per query. D only finds exact prices and fails for non-integer gaps. 0 = A, C or D.

### W3-Q6
- expected:
  ```
  fay 9 3
  bo 9 4
  dee 9 4
  cy 7 1
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <queue>
  #include <string>
  #include <vector>

  struct Player {
      std::string name;
      int wins;
      int losses;
  };

  // true if a ranks strictly better than b: more wins, then fewer losses, then name A..Z
  bool better(const Player& a, const Player& b) {
      if (a.wins != b.wins) return a.wins > b.wins;
      if (a.losses != b.losses) return a.losses < b.losses;
      return a.name < b.name;
  }

  std::vector<Player> topK(const std::vector<Player>& players, std::size_t k) {
      if (k == 0) return {};
      // "better" as the less-than: the heap top is the WEAKEST of the current K winners
      auto cmp = [](const Player& a, const Player& b) { return better(a, b); };
      std::priority_queue<Player, std::vector<Player>, decltype(cmp)> heap(cmp);
      for (const auto& p : players) {
          if (heap.size() < k) {
              heap.push(p);
          } else if (better(p, heap.top())) {
              heap.pop();
              heap.push(p);
          }
      }
      std::vector<Player> out;
      while (!heap.empty()) {
          out.push_back(heap.top());
          heap.pop();
      }
      std::reverse(out.begin(), out.end());   // weakest came out first
      return out;
  }

  int main() {
      const std::vector<Player> players{{"ana", 7, 2}, {"bo", 9, 4},  {"cy", 7, 1},
                                        {"dee", 9, 4}, {"eli", 5, 0}, {"fay", 9, 3},
                                        {"gus", 7, 1}, {"hal", 2, 9}, {"ivy", 6, 6}};
      for (const auto& p : topK(players, 4))
          std::cout << p.name << ' ' << p.wins << ' ' << p.losses << '\n';
  }
  ```
- answer: For the K best, keep a heap of at most K players whose top is the *weakest* kept player: a new player replaces the top only if it ranks better. In `std::priority_queue` the comparator means "less = comes out later", so passing `better` as the less-than puts the worst kept player on top [S018]; this is the "K largest ⇒ min-heap" orientation (our derivation from [S050]). O(n log K) time, O(K) space [S050]. The three-level tie-break separates fay/bo/dee (9 wins) and cy/gus (7 wins, 1 loss: cy wins by name).
- grading: 1 = output matches, heap capped at K, correct comparator; 0.5 = output matches but sorts the whole table or keeps all n in a heap (O(n log n), O(n) memory); 0 = wrong order (e.g. gus before cy, dee before bo), wrong orientation, or doesn't compile.

### W3-Q7
- answer: **Signals:** 200 inputs that are each already ordered; output = the first 1000 of the merged order; memory far below total size. **Method set:** K-way merge with a min-heap of one "head" per station (value, station, index), stopping after 1000 outputs [S018]; cost O((K + 1000) log K) with K = 200 stations (our derivation from [S050]). **Rejected:** concatenate all 2·10^6 readings and sort — O(N log N) time and O(N) memory, ignores that every log is already ordered; also rejected: a size-1000 heap over all readings (reads all 2·10^6 values, O(N log 1000)). **Algorithm:** (1) push the first reading of every non-empty station; (2) pop the smallest, output it; (3) push the next reading of the same station if any; (4) repeat until 1000 outputs or the heap is empty. **Complexity:** time O(K log K + 1000 log K) ≈ 10^4 operations, space O(K) heap entries. **Tests:** one station holds all of the lowest readings (others never advance); some stations empty; fewer than 1000 readings in total (stop when the heap empties).
- grading: 1 = signals + heap-of-heads merge with early stop + a valid rejection + O((K + 1000) log K)-type cost + tests; 0.5 = correct merge but no early stop / no rejection / wrong complexity, or "size-1000 heap over everything" (correct but suboptimal set) [S050]; 0 = full sort as the proposal or no workable algorithm. Rubric: `teaching_plan.md` → *Extension assessment*.

### W3-Q8
- answer: B
- grading: 1 = B. The output asks for **original positions**; sorting destroys them unless (value, position) pairs are carried, and the input is not ordered anyway, so the "sorted ⇒ two pointers" reflex misleads here [S051]. A hash map from weight to position finds the partner of each parcel among earlier ones in O(n) expected time [S039]. A and C print positions in the sorted copy (wrong) and cost O(n log n); D is O(n²) ≈ 5·10^9 pair checks for n = 10^5 [S056]. (Sorting pairs (weight, position) + two pointers is correct but O(n log n): accept in discussion, not as the mcq answer.) 0 = other.

### W3-Q9
- expected:
  ```
  k=3: 3
  k=2: 4
  k=1: 10
  k=8: 0
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <vector>

  // Greedy check: sprinklers of radius r needed to cover all (sorted) positions.
  int sprinklersNeeded(const std::vector<int>& pos, int r) {
      int count = 0;
      std::size_t i = 0;
      while (i < pos.size()) {
          ++count;
          const long long reach = static_cast<long long>(pos[i]) + 2LL * r;  // covers [pos[i], pos[i] + 2r]
          while (i < pos.size() && pos[i] <= reach) ++i;
      }
      return count;
  }

  int minRadius(const std::vector<int>& pos, int k) {
      if (pos.empty()) return 0;
      int lo = -1;                                        // invariant: radius lo is infeasible (sentinel)
      int hi = (pos.back() - pos.front() + 1) / 2;        // invariant: radius hi is feasible (one sprinkler)
      while (hi - lo > 1) {
          const int mid = lo + (hi - lo) / 2;
          if (sprinklersNeeded(pos, mid) <= k) hi = mid;
          else lo = mid;
      }
      return hi;
  }

  int main() {
      const std::vector<int> flowers{1, 2, 4, 8, 9, 15, 16, 20};
      for (int k : {3, 2, 1, 8}) std::cout << "k=" << k << ": " << minRadius(flowers, k) << '\n';
  }
  ```
- answer: Predicate "radius r needs ≤ k sprinklers" is monotone (a larger radius never needs more sprinklers), so binary search on r over [0, ceil(span/2)] with sentinels l = −1 (infeasible), r = ceil(span/2) (feasible) [S051]. The check is greedy: put the left edge of a sprinkler's interval at the first unwatered flower (centre p + r) and skip every flower ≤ p + 2r, O(n). k = 3: r = 2 needs 4 ({1,2,4} {8,9} {15,16} {20}), r = 3 needs 3 → 3. k = 1: span 19 → 10. k = 8: eight flowers, radius 0 suffices. Total O(n log span) [S051].
- grading: 1 = output matches with binary search on r and an O(n) greedy check; 0.5 = output matches with a linear scan over r (O(n · span)) or an O(n²) check; 0 = wrong output (typical: off-by-one in the covered interval, giving 2 for k = 3), infinite loop, or doesn't compile.

### W3-Q10
- answer: (a) Valid. For a fixed set of values, raising X can only add values that are ≤ X, so once the count reaches 3 it stays ≥ 3: the predicate over X = 1…100 has the shape 0…0 1…1, which is what binary search needs [S051]. Sorted values 7, 12, 18, 30 → the third smallest is 18, so the answer is **X = 18** (X = 17 → only 7, 12). (b) Not valid: "count of values divisible by X ≥ 3" is not monotone. X = 3 → 12, 18, 30 (true); X = 4 → only 12 (false); X = 6 → 12, 18, 30 (true). The pattern true, false, true breaks 0…0 1…1, so a binary search may discard the region containing the true answer; a non-monotone check breaks the search [S051]. Use a linear scan over X (100 checks) instead.
- grading: 1 = (a) valid with the "can only add" argument and 18; (b) invalid with a concrete true/false/true triple; 0.5 = correct verdicts but no argument or no counter-example, or wrong number in (a); 0 = calls (b) binary-searchable.

### W3-Q11
- answer: 1 4 5
- accept: 1 4 5 | 1, 4, 5 | 1,4,5
- grading: 1 = exact. `lower_bound` returns the first element not less than the value (index 1, the first 5); `upper_bound` the first element greater than it (index 4, the 9); `lower_bound(10)` the first element ≥ 10 (index 5, the 11) [S051]. Equal-range length 4 − 1 = 3 copies of 5. 0 = `1 3 …` (upper bound taken as "last equal") or any other triple.

### W3-Q12
- expected:
  ```
  k=4: 5
  k=0: 2
  k=9: 1
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <unordered_map>
  #include <vector>

  long long countSubarraysWithSum(const std::vector<int>& a, long long k) {
      std::unordered_map<long long, long long> seen;   // prefix value -> how many times seen
      seen[0] = 1;                                     // the empty prefix
      long long prefix = 0, count = 0;
      for (int x : a) {
          prefix += x;
          auto it = seen.find(prefix - k);
          if (it != seen.end()) count += it->second;
          ++seen[prefix];
      }
      return count;
  }

  int main() {
      const std::vector<int> a{3, -1, 4, -2, 2, 1, -3, 5};
      for (long long k : {4LL, 0LL, 9LL}) std::cout << "k=" << k << ": " << countSubarraysWithSum(a, k) << '\n';
  }
  ```
- answer: Prefix sums 0, 3, 2, 6, 4, 6, 7, 4, 9. A run (i, j] has total P[j] − P[i], so for every j count the earlier prefixes equal to P[j] − k with a hash map of prefix counts seeded with {0: 1} [S058, S013]. k = 4: pairs (P2, P3), (P0, P4), (P2, P5), (P1, P6), (P0, P7) → 5. k = 0: equal prefixes 6/6 and 4/4 → 2. k = 9: the whole ledger → 1. A sliding window would fail because values can be negative. O(n) expected time, O(n) space [S039].
- grading: 1 = output matches with one pass and a seeded prefix-count map; 0.5 = output matches with the O(n²) double loop (or O(n²) with prefix array); 0 = wrong output (a missing seed gives k=4: 3, k=9: 0) or doesn't compile.

### W3-Q13
- answer: **Signals:** unsorted values, n = 10^5 (so O(n²) ≈ 5·10^9 pair checks is too slow [S056]); the question is an equality between pairs ("differ by exactly d"); repeats are allowed, so multiplicities matter. **Method set:** hash map value → count [S039] (P6, the nested-loop bottleneck is the inner search [S005]). **Rejected:** the double loop over all pairs — too slow for n = 10^5 [S056]. (Sort + two pointers is a valid O(n log n) alternative; it must handle runs of equal values carefully [S033].) **Algorithm:** (1) build `count[t]` for every timestamp; (2) for each distinct key t, add `count[t] × count[t + d]` (d > 0, so each unordered pair is counted once); (3) use 64-bit totals. **Complexity:** O(n) expected time, O(u) space for u distinct timestamps; worst case degrades with collisions [S039]. **Tests:** {5, 5, 8} with d = 3 → 2 (both 5s pair with 8); {1, 4, 7, 10} with d = 3 → 3; d larger than every gap → 0.
- grading: 1 = signals + hash counts with multiplicity + a valid rejection + O(n) expected + tests including repeats; 0.5 = correct set but ignores repeats (counts distinct pairs only) or no rejection/complexity, or proposes sort + two pointers without justifying the extra log factor; 0 = O(n²) as the proposal or no workable algorithm.

### W3-Q14
- answer: False
- grading: 1 = False. Hash-set operations are O(1) **expected**; with many collisions (bad hash or adversarial keys) one operation can cost O(n), so the worst case is O(n²) [S039, S038]. Sorting gives a guaranteed O(n log n) [S037]. 0 = True ("hash lookups are always O(1)").

### W3-Q15
- answer: **Time:** A is O(n) expected for the set plus O(u log u) to sort the u distinct values; B is O(n log n) worst case, then O(n) for `unique` [S039, S037]. **Extra memory:** A stores u values in nodes/buckets (often several times the raw size) plus a copy; B sorts in place and needs O(1)–O(log n) extra [S037]. **Determinism:** both print sorted output; A must sort before printing because unordered iteration order is unspecified, and A's cost depends on the hash quality [S039]. **Proposal:** B, because memory is tight and the output must be ordered anyway. **When A wins:** if u is much smaller than n (many repeats) and memory is available, A does O(n) expected work and sorts only u values; also when the input may not be modified.
- grading: 1 = correct time, memory and determinism comparison + choice B with the memory/order reason + a valid case for A; 0.5 = choice right but one dimension missing or wrong (e.g. "hash is always faster"); 0 = picks A for the stated constraints without justification or claims unordered output is acceptable.

### W3-Q16
- answer: B
- grading: 1 = B. The load factor α is elements ÷ buckets; when α crosses its threshold the table is rehashed into one about twice the size, which keeps inserts amortised O(1) [S039, S038]. Collisions alone (A) are normal in chaining; erasing (C) may at most shrink the table and lookups (D) never resize it [S039]. 0 = other.

### W3-Q17
- answer: 6
- accept: 6
- grading: 1 = 6. With `std::greater<int>` the queue is a min-heap [S018]: the pops remove 2 and then 4, leaving {6, 9}, so the top is 6. 0 = 9 or 4 ("priority_queue is always a max-heap" or wrong pop count).

### W3-Q18
- answer: A
- grading: 1 = A. Process requests by start time; the min-heap top is the room that frees earliest — reuse it if it is free by the new start, otherwise open a room; the answer is the largest heap size, O(n log n) [S035, S018]. C solves a different problem (most requests in **one** room) [S035]; B is exponential; D ignores durations. 0 = other.
