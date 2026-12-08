---
id: L19
title: "String collections: hash map or trie?"
subtopics: [ST27]
minutes: 45
prerequisites: [L02, L05, L11]
---
> **Method card** (from L01): **1 Understand** (CTCI *Listen*) → **2 Examples** (*Example*) →
> **3 Break down & design** (*Brute force → Optimize → Walk through*) → **4 Analyze** (Big O before code) →
> **5 Implement** (*Implement*) → **6 Test** (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> **Proposal card** (from L11): signals → candidate methods → rejected alternative → algorithm → complexity → tests.

## Objectives
By the end you can:
- **recognise** string-collection signals: whole-word lookups, counts, shared prefixes, autocomplete, repeated fixed-length pieces;
- **choose** a hash set/map or a trie and **justify** the choice with the operations needed, memory and ordering;
- **implement** prefix enumeration in a trie (lexicographic DFS) and the longest common prefix with and without a trie;
- **name** the limits: tries do not do substring search, pointer-array nodes cost memory, one-off tasks need no structure.

## Theory

Recap (see L05 *Tries* and L02 *Hash tables*): a trie is a tree of characters whose root-to-node path spells a prefix, with an end-of-word flag on nodes that finish a word; C++ nodes typically hold `std::array<std::unique_ptr<Node>, 26>` children [S013, S054]. A hash table gives average Θ(1) operations on whole keys and O(n) in the worst case [S039]. This lesson covers the decision table's principles **P8** ("hash map or trie for common substrings / prefixes") and **P9** ("trie for string collections") [S059].

### Signals
Typical string-collection signals: **many strings stored once and queried many times**; the query is a **whole word** ("is it in the dictionary?", "how often?"), a **prefix** ("starts with", autocomplete, "shortest root of this word", longest-prefix match) or a **substring** ("contains") [S054]. Classify the query first — the structure follows from it.

▶ Check: L19-Q1

### Hash map/set
Use a hash set or map when the key is the **whole string**: membership, counts, grouping by a canonical key (sorted letters for anagrams, letter counts), and **fixed-length pieces** — every window of length k becomes a key [S039, S010]. Average cost is Θ(1) hash operations, but hashing a string of length m reads all m characters, so a lookup is O(m) [S013, S039]. Iteration order of `std::unordered_map` is unspecified: sort the results (or use `std::map`) when output order matters.

▶ Check: L19-Q4

### Trie
Search and insert follow one link per character: **O(m) for a key of length m, independent of how many keys are stored** [S054]. What a trie adds over a hash set [S054]:
- **prefix enumeration** — walk to the prefix's node, then DFS its subtree;
- **lexicographic order** — a DFS that tries children a..z lists the keys sorted;
- **longest-prefix match** — walk the query and remember the last end-of-word node (IP routing is the classic application);
- no hash function and no collisions.

Costs: nodes with 26 (or 256) child pointers are mostly null, so memory is large; remedies are a map of children, compressed (radix) tries or ternary search tries [S054]. A deep trie owned through `unique_ptr` is destroyed recursively (see L17 and [S047]).

▶ Check: L19-Q2, L19-Q5, L19-Q6

### Hash vs trie
| Need | Hash set/map | Trie |
|---|---|---|
| exact lookup of a length-m key | O(m) average [S013] | O(m) [S054] |
| "any key starting with p?", list them | not supported directly | walk + DFS [S054] |
| keys in sorted order | sort separately | DFS a..z [S054] |
| memory | one entry per key [S039] | many nodes, sparse arrays [S054] |
| in practice, random exact lookups | usually faster [S054] | slower |

CTCI makes the same point: checking a prefix in a trie costs O(K), like hashing the string — the trie wins only because it can **enumerate** prefixes [S013, S054]. A hash map of *all prefixes* of every word can answer "does any word start with p?" too, but it stores every prefix explicitly — O(L²) characters for a word of length L — while a trie shares them (our derivation from [S054]).

▶ Check: L19-Q3

### No structure needed
- **Longest common prefix of one list** — compare column by column (vertical scan), or compare only the smallest and the largest string in sorted order, because every string between them shares their common prefix; both are O(total length) with no trie (our derivation from [S054]).
- **Substring search** ("contains") — a trie of words does not help; that needs suffix structures, named here only [S054]. Rolling hashes are not covered in this course.

## Worked examples

### Worked problem 1 — Longest common prefix three ways

**Step 1 — Understand.** Input: a list of lowercase words. Output: their longest common prefix (possibly empty). Clarifying questions: can the list be empty? (return ""); can a word be empty? (then the answer is ""); one query or many? (one) [S005].

**Step 2 — Examples.** `{interval, internet, interior, intern}`: columns i, n, t, e, r agree; column 6 has v, n, i, n → `inter`. Not a special case: the words differ at different letters and one word (`intern`) is a prefix of another. Edge inputs: `{stack, steam, sea}` → `s`; `{abc, ""}` → empty.

**Step 3 — Break down & design.**
- *Signals:* several strings compared with each other, "common prefix", **one** query (P8).
- *Candidates:* (a) vertical scan — no structure (our derivation from [S054]); (b) min and max string in sorted order, compare only those two (our derivation from [S054]); (c) build a trie and walk down while a node has exactly one child and is not a word end (P9) [S054].
- *Rejected:* (c) as the *answer* — it allocates a node per distinct prefix and costs more memory and time than (a) for a single query; it would pay off only if many LCP-style prefix queries followed. We still run it to compare. A hash map of all prefixes is rejected for the same reason plus its O(L²) storage per word.
- *BCR:* O(S), S = total number of characters — in the worst case every character must be read.
- *Outline (a):* for col = 0, 1, …: stop when some word ends at col or differs from word 0.

**Step 4 — Analyze.** (a) O(S) time, O(1) extra space. (b) O(S) for `minmax_element` (each comparison reads up to the common prefix) — O(S log n) if you sort fully; O(1) extra. (c) O(S) time but O(S · 26) pointers of memory in the worst case [S054].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <array>
#include <cstddef>
#include <iostream>
#include <memory>
#include <string>
#include <vector>

using Words = std::vector<std::string>;

std::string lcp_vertical(const Words& w) {
    if (w.empty()) return "";
    std::size_t col = 0;
    while (true) {
        for (const auto& s : w)
            if (col == s.size() || s[col] != w[0][col]) return w[0].substr(0, col);
        ++col;
    }
}

std::string lcp_sorted(const Words& w) {
    if (w.empty()) return "";
    const auto [lo, hi] = std::minmax_element(w.begin(), w.end());   // smallest, largest
    std::size_t k = 0;
    while (k < lo->size() && k < hi->size() && (*lo)[k] == (*hi)[k]) ++k;
    return lo->substr(0, k);
}

struct TrieNode {
    std::array<std::unique_ptr<TrieNode>, 26> child{};
    int children = 0;
    bool end = false;
};

void insert(TrieNode& root, const std::string& s) {
    TrieNode* n = &root;
    for (char ch : s) {
        auto& next = n->child[ch - 'a'];
        if (!next) {
            next = std::make_unique<TrieNode>();
            ++n->children;
        }
        n = next.get();
    }
    n->end = true;
}

std::string lcp_trie(const Words& w) {
    TrieNode root;
    for (const auto& s : w) insert(root, s);
    std::string out;
    const TrieNode* n = &root;
    while (!n->end && n->children == 1) {           // stop at a word end or a branch
        for (int c = 0; c < 26; ++c) {
            if (n->child[c]) {
                out += static_cast<char>('a' + c);
                n = n->child[c].get();
                break;
            }
        }
    }
    return w.empty() ? "" : out;
}

std::string all_three(const Words& w) {            // the three methods must agree
    const std::string a = lcp_vertical(w), b = lcp_sorted(w), c = lcp_trie(w);
    if (a != b || a != c) return "MISMATCH";
    return a.empty() ? "(empty)" : a;
}

int main() {
    const Words words{"interval", "internet", "interior", "intern"};
    std::cout << "vertical: " << lcp_vertical(words) << '\n';
    std::cout << "sorted: " << lcp_sorted(words) << '\n';
    std::cout << "trie: " << lcp_trie(words) << '\n';
    std::cout << "{stack,steam,sea}: " << all_three({"stack", "steam", "sea"}) << '\n';
    std::cout << "{abc,\"\"}: " << all_three({"abc", ""}) << '\n';
}
```

**Step 6 — Test.** *Conceptual:* all three stop at the first column where the words disagree or one ends. *Weird-looking code:* `while (true)` in `lcp_vertical` always exits through the inner `return`, because the shortest word ends eventually. *Hot spots:* `col == s.size()` must be tested **before** `s[col]`; `ch - 'a'` assumes lowercase input; in the trie an empty word marks the root as a word end, which correctly yields "". *Small/special cases:* one word → the word itself; the empty list → "". Output:
```
vertical: inter
sorted: inter
trie: inter
{stack,steam,sea}: s
{abc,""}: (empty)
```

### Worked problem 2 — Autocomplete, three suggestions per typed prefix

**Step 1 — Understand.** Input: a dictionary loaded once; then the user types a word letter by letter. Output: after each letter, up to three dictionary words starting with the typed prefix, in alphabetical order. Clarifying questions: dictionary size? (up to 10⁵ words); how many queries? (one per keystroke, many users); are words lowercase? (yes) [S005].

**Step 2 — Examples.** Dictionary `map, mango, maple, mat, math, mask, moon`; typing `math`: `m` → mango map maple; `ma` → the same; `mat` → mat math; `math` → math. Note `mango` < `map` (n < p). Edge inputs: a prefix with no match (`mz` → nothing), a prefix equal to a whole word.

**Step 3 — Break down & design.**
- *Signals:* "dictionary loaded once", "starts with", "autocomplete", alphabetical order, many queries (P9) [S054].
- *Candidates:* (a) trie, walk to the prefix node, DFS a..z collecting the first 3 words (P9) [S054]; (b) sorted vector + `std::lower_bound(prefix)`, then read forward while words start with the prefix (P2) [S051]; (c) hash set of words.
- *Rejected:* (c) — a hash set answers only whole-word membership and cannot enumerate words by prefix [S054, S013]. Both (a) and (b) are valid; (b) uses far less memory, (a) can keep a pointer to the current node as the user types, so each new letter costs one step instead of a new binary search [S013].
- *BCR:* O(p + output) per query, p = prefix length.
- *Outline (a):* insert all words; for each prefix walk p links; DFS with children in a..z, emitting a word when its end flag is set, stopping after 3.

**Step 4 — Analyze.** Trie: build O(S); query O(p) to walk plus the DFS until 3 words are found (bounded by the visited subtree part). Memory up to S nodes × 26 pointers [S054]. Sorted vector: build O(S log n) for the sort; query O(p · log n) for `lower_bound` (each comparison costs up to p) + O(3 · p) to read forward; memory O(S).

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <array>
#include <cstddef>
#include <iostream>
#include <memory>
#include <string>
#include <vector>

struct TrieNode {
    std::array<std::unique_ptr<TrieNode>, 26> child{};
    bool end = false;
};

void insert(TrieNode& root, const std::string& s) {
    TrieNode* n = &root;
    for (char ch : s) {
        auto& next = n->child[ch - 'a'];
        if (!next) next = std::make_unique<TrieNode>();
        n = next.get();
    }
    n->end = true;
}

void collect(const TrieNode* n, std::string& path, std::vector<std::string>& out, std::size_t limit) {
    if (out.size() == limit) return;
    if (n->end) out.push_back(path);                       // a word before its extensions
    for (int c = 0; c < 26 && out.size() < limit; ++c) {
        if (n->child[c]) {
            path.push_back(static_cast<char>('a' + c));
            collect(n->child[c].get(), path, out, limit);  // depth = word length: shallow
            path.pop_back();
        }
    }
}

std::vector<std::string> suggest_trie(const TrieNode& root, const std::string& prefix) {
    const TrieNode* n = &root;
    for (char ch : prefix) {
        n = n->child[ch - 'a'].get();
        if (!n) return {};                                 // no word has this prefix
    }
    std::vector<std::string> out;
    std::string path = prefix;
    collect(n, path, out, 3);
    return out;
}

std::vector<std::string> suggest_sorted(const std::vector<std::string>& sorted, const std::string& prefix) {
    std::vector<std::string> out;
    for (auto it = std::lower_bound(sorted.begin(), sorted.end(), prefix);
         it != sorted.end() && out.size() < 3 && it->compare(0, prefix.size(), prefix) == 0; ++it)
        out.push_back(*it);
    return out;
}

int main() {
    std::vector<std::string> dict{"map", "mango", "maple", "mat", "math", "mask", "moon"};
    TrieNode root;
    for (const auto& w : dict) insert(root, w);
    std::sort(dict.begin(), dict.end());
    const std::string typed = "math";
    for (std::size_t len = 1; len <= typed.size(); ++len) {
        const std::string prefix = typed.substr(0, len);
        const auto a = suggest_trie(root, prefix);
        if (a != suggest_sorted(dict, prefix)) std::cout << "MISMATCH ";
        std::cout << prefix << ':';
        for (const auto& w : a) std::cout << ' ' << w;
        std::cout << '\n';
    }
}
```

**Step 6 — Test.** *Conceptual:* the end flag is checked before the children, so `mat` precedes `math`. *Weird-looking code:* `it->compare(0, prefix.size(), prefix) == 0` is a "starts with" test without building a substring. *Hot spots:* `child[ch - 'a']` assumes lowercase; `lower_bound` needs the vector sorted [S051]. *Small/special cases:* `mz` returns nothing in both methods; the program prints `MISMATCH` if the two candidates ever disagree. Output:
```
m: mango map maple
ma: mango map maple
mat: mat math
math: math
```

### Worked problem 3 — Repeated fixed-length pieces

**Step 1 — Understand.** Input: a DNA string over A, C, G, T and a length k = 4. Output: every length-4 substring that occurs more than once, with its count, in alphabetical order. Clarifying questions: may occurrences overlap? (yes); string length? (up to 10⁵) [S005].

**Step 2 — Examples.** `ACGTACGTTACGTA` has 11 windows: ACGT, CGTA, GTAC, TACG, ACGT, CGTT, GTTA, TTAC, TACG, ACGT, CGTA → ACGT 3, CGTA 2, TACG 2. Edge inputs: a string shorter than k (no windows), all letters equal (`AAAAAA` → AAAA 3).

**Step 3 — Break down & design.**
- *Signals:* "repeated", "fixed length", "count" — exact keys, no prefix query (P8).
- *Candidates:* (a) hash map from window string to count (P6/P8) [S039]; (b) `std::map` (sorted keys for free); (c) trie of all windows with counters at depth k (P9); (d) brute force — compare every pair of windows.
- *Rejected:* (c) — no prefix query is needed, so the trie only adds nodes and pointers [S054]; (d) — O(n²·k).
- *BCR:* O(n·k) to read every window.
- *Outline:* count every window in an `unordered_map`, copy those with count > 1 into a vector, sort it (the map's iteration order is unspecified).

**Step 4 — Analyze.** n − k + 1 windows, each hashed in O(k): O(n·k) average time [S039]; O(n·k) space for the keys; sorting r reported windows costs O(r log r · k).

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

std::vector<std::pair<std::string, int>> repeated(const std::string& s, std::size_t k) {
    std::unordered_map<std::string, int> count;
    for (std::size_t i = 0; i + k <= s.size(); ++i) ++count[s.substr(i, k)];   // i + k: no underflow
    std::vector<std::pair<std::string, int>> out;
    for (const auto& [piece, c] : count)
        if (c > 1) out.emplace_back(piece, c);
    std::sort(out.begin(), out.end());               // fixed order: never print hash order
    return out;
}

int main() {
    for (const auto& [piece, c] : repeated("ACGTACGTTACGTA", 4))
        std::cout << piece << ' ' << c << '\n';
}
```

**Step 6 — Test.** *Conceptual:* every window is counted once. *Weird-looking code:* `i + k <= s.size()` instead of `i <= s.size() - k`, which would underflow for a string shorter than k [S005]. *Hot spots:* the sort before printing. *Small/special cases:* `repeated("ACG", 4)` is empty; `AAAAAA` gives `AAAA 3`. Output:
```
ACGT 3
CGTA 2
TACG 2
```

## Common misconceptions
- **"A trie is faster than a hash set for exact lookup."** Both are O(m) for a key of length m, and hashing is usually faster in practice [S054, S013].
- **"A trie finds any substring."** It finds prefixes; substring search needs suffix structures [S054].
- **"Tries are memory-cheap."** Pointer-array nodes are mostly null; compression or map children are the remedies [S054].
- **"You need a trie for one longest common prefix."** A vertical scan or comparing the smallest and largest strings is enough (our derivation from [S054]).
- **"Trie operations cost O(number of words)."** They cost O(m), the key length, independent of the number of stored keys [S054].

## Summary
- Classify the query first: whole word → hash set/map; prefix, autocomplete, sorted listing, longest-prefix match → trie; substring → neither [S054, S039].
- Exact lookup costs O(m) in both; only the trie enumerates prefixes and gives lexicographic order [S013, S054].
- Fixed-length repeated pieces are exact keys: hash every window, then sort the output [S039].
- Tries cost memory (sparse child arrays); remedies are compressed or map-based nodes [S054].
- One-off tasks such as a single LCP need no structure (our derivation from [S054]).

## Proposal card
| Signal | Method set | Cost | Counter-signal | What instead |
|---|---|---|---|---|
| many words stored once, queried by prefix / "starts with" / autocomplete / shortest root / sorted listing | trie with end flags (+ counters or stored suggestions); DFS a..z | O(m) per operation, independent of the number of words; memory up to S × alphabet pointers | whole-word lookups and counts; fixed-length windows; a single one-off query; substring search | hash set/map (+ sort for output); vertical scan; suffix structures (named only) [S054, S039] |

## Practice problems
1. **Shortest roots** — replace every word of a sentence by the shortest dictionary root that is its prefix (keep the word if none). *Hint: P9 — trie walk that stops at the first end flag.*
2. **Letters in every word** — list the letters common to all words of a list, with multiplicity. *Hint: P8 — per-letter minimum counts over 26 counters [S010].*
3. **Wildcard dictionary** — store words and answer queries in which `.` matches any one letter. *Hint: P9 — trie + DFS over all children at a `.`.*
4. **Prefix counter** — count the stored words that start with a given prefix. *Hint: P8 vs P9 — hash map of all prefixes vs trie nodes with counters; compare memory.*

## Optional external practice
Optional, outside this course. Difficulty labels and free status come from an unverified catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read but never copy its code.
- [14 — Longest Common Prefix](https://leetcode.com/problems/longest-common-prefix/)
- [1002 — Find Common Characters](https://leetcode.com/problems/find-common-characters/)
- [438 — Find All Anagrams in a String](https://leetcode.com/problems/find-all-anagrams-in-a-string/)
- [187 — Repeated DNA Sequences](https://leetcode.com/problems/repeated-dna-sequences/)
- [648 — Replace Words](https://leetcode.com/problems/replace-words/)
- [208 — Implement Trie (Prefix Tree)](https://leetcode.com/problems/implement-trie-prefix-tree/)
- [211 — Design Add and Search Words Data Structure](https://leetcode.com/problems/add-and-search-word-data-structure-design/)
- [677 — Map Sum Pairs](https://leetcode.com/problems/map-sum-pairs/)
- [1268 — Search Suggestions System](https://leetcode.com/problems/search-suggestions-system/)

## Check questions

### L19-Q1
- subtopic: ST27
- type: mcq
- difficulty: 2
- question: **Which technique?** A spelling checker loads a dictionary of 200 000 words once at start-up. For every word of each incoming document it must answer only "is this exact word in the dictionary?". Which method set fits best?
- options: A) a hash set of the dictionary words B) a trie of the dictionary words with end flags C) a hash map from every prefix of every word to a flag D) the unsorted word list, scanned once per query
- answer: A
- grading: 1 = A. Whole-word membership is the hash set's job: O(m) per query to hash the word and usually faster in practice [S054, S013]. B works but adds memory and gives no advantage without prefix queries ("a trie is faster for exact lookup" misconception) [S054]. C stores every prefix explicitly — wasted memory (our derivation from [S054]). D is O(n · m) per query.

### L19-Q2
- subtopic: ST27
- type: short
- difficulty: 2
- question: Words are inserted, in this order, into an empty trie that already has its root node: `car`, `cart`, `cat`, `dog`. How many new nodes does each insertion create? Answer with four numbers in order.
- accept: 3 1 1 3 | 3,1,1,3 | 3, 1, 1, 3
- answer: 3 1 1 3 — `car` creates c, a, r; `cart` reuses c-a-r and adds t; `cat` reuses c-a and adds t; `dog` shares nothing and adds d, o, g [S054].
- grading: 1 = 3 1 1 3; 0.5 = one number wrong because a shared prefix was not reused; 0 = otherwise.

### L19-Q3
- subtopic: ST27
- type: true-false
- difficulty: 1
- question: After inserting a dictionary into a trie, you can list every stored word that contains the letters `ion` anywhere (not only at the start) by walking the path i → o → n from the root.
- answer: False
- grading: 1 = False. A trie answers prefix queries; the walk i-o-n finds only words that *start* with "ion". Substring search needs suffix structures (or a scan) [S054].

### L19-Q4
- subtopic: ST27
- type: explain
- difficulty: 2
- question: You must store 1 million short product codes (lowercase, average length 8) and answer "how many codes start with p?" quickly. Compare the memory of (a) a trie whose nodes hold `std::array<std::unique_ptr<Node>, 26>`, (b) a trie whose nodes hold a small map of children, and (c) a hash map from every prefix of every code to a count. Which would you choose and why?
- answer: (a) Up to ~8 million nodes (fewer where prefixes are shared), each with 26 pointers — about 208 bytes of pointers per node on a 64-bit system, mostly null — the classic trie memory problem [S054]. (b) Stores only existing children, much smaller per node but slower per step; compressed/radix tries or ternary search tries are further remedies [S054]. (c) Answers in O(|p|) with no tree, but stores every prefix of every code as a separate key — about 8 entries per code with their characters and hash-table overhead, and nothing is shared between codes (our derivation from [S054]); counts are easy to maintain. Choice: a trie with compact children (b) plus a counter per node — shared prefixes are stored once and the query is one walk of |p| links; (c) is acceptable if memory is ample and codes are short. Answers that justify (c) with a correct memory estimate earn full credit.
- grading: 1 = correct qualitative memory comparison of all three + a justified choice; 0.5 = compares only two, or choice without memory reasoning; 0 = claims tries are memory-cheap or that a hash set of codes can answer prefix counts.

### L19-Q5
- subtopic: ST27
- type: short
- difficulty: 2
- question: The words `bat`, `bath`, `bad`, `ban`, `bee` are inserted into an empty trie. How many nodes does the trie have **not counting the root**?
- accept: 8 | eight
- answer: 8 — b, ba, bat, bath, bad, ban, be, bee: each distinct prefix is one node [S054].
- grading: 1 = 8; 0 = otherwise (17 counts letters without sharing; 9 includes the root).

### L19-Q6
- subtopic: ST27
- type: exercise
- difficulty: 3
- language: cpp
- question: Given dictionary roots and a sentence of lowercase words separated by single spaces, replace each word by the **shortest** root that is a prefix of it (keep the word if no root is). Required: a trie of the roots and a walk per word that stops at the first end-of-word flag — O(total length of roots + sentence) time. Print the new sentence.
- starter:
  ```cpp
  #include <array>
  #include <iostream>
  #include <memory>
  #include <sstream>
  #include <string>
  #include <vector>

  std::string replace_roots(const std::vector<std::string>& roots, const std::string& sentence) {
      // your code
      return sentence;
  }

  int main() {
      const std::vector<std::string> roots{"rep", "re", "un", "pre", "cat"};
      std::cout << replace_roots(roots, "unhappy cattle repeat the prepaid cat") << '\n';
      std::cout << replace_roots(roots, "dog") << '\n';
  }
  ```
- expected:
  ```
  un cat re the pre cat
  dog
  ```
- solution:
  ```cpp
  #include <array>
  #include <cstddef>
  #include <iostream>
  #include <memory>
  #include <sstream>
  #include <string>
  #include <vector>

  struct Node {
      std::array<std::unique_ptr<Node>, 26> child{};
      bool end = false;
  };

  std::string replace_roots(const std::vector<std::string>& roots, const std::string& sentence) {
      Node root;
      for (const auto& r : roots) {
          Node* n = &root;
          for (char ch : r) {
              auto& next = n->child[ch - 'a'];
              if (!next) next = std::make_unique<Node>();
              n = next.get();
          }
          n->end = true;
      }
      std::istringstream in(sentence);
      std::string word, out;
      while (in >> word) {
          std::string replacement = word;
          const Node* n = &root;
          for (std::size_t i = 0; i < word.size(); ++i) {
              n = n->child[word[i] - 'a'].get();
              if (!n) break;                                  // no root continues here
              if (n->end) { replacement = word.substr(0, i + 1); break; }   // shortest root
          }
          if (!out.empty()) out += ' ';
          out += replacement;
      }
      return out;
  }

  int main() {
      const std::vector<std::string> roots{"rep", "re", "un", "pre", "cat"};
      std::cout << replace_roots(roots, "unhappy cattle repeat the prepaid cat") << '\n';
      std::cout << replace_roots(roots, "dog") << '\n';
  }
  ```
- answer: Insert the roots into a trie; for each word walk its letters and stop at the first end flag (shortest root) or at a missing child (no root). Each word costs O(its length), independent of the number of roots [S054]. A hash set of roots also works but must test every prefix of every word: O(L²) per word for the substrings (our derivation from [S054]).
- grading: 1 = correct output with a trie walk that stops at the first end flag; 0.5 = correct output by testing all prefixes in a hash set or by scanning all roots per word; 0 = wrong output (e.g. picks `rep` for `repeat`) / does not compile.
