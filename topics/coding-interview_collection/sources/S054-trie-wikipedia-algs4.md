---
id: S054
title: "Wikipedia — Trie; Princeton Algorithms 4e — Tries (R-way and ternary search tries)"
authors: "Wikipedia contributors; Robert Sedgewick and Kevin Wayne (algs4 booksite)"
type: web
location: "https://en.wikipedia.org/wiki/Trie ; https://algs4.cs.princeton.edu/52trie/"
published: "unknown (living pages)"
accessed: 2026-12-08
reliability: B
subtopics: ["Trees, heaps, tries & graphs", "Arrays & strings & hash tables", "Decision principles 8 and 9: hash map or trie for common prefixes; trie for string collections"]
---
## Overview
Definition, operations, costs and trade-offs of tries versus hash tables and BSTs. The algs4 page is marked "under major construction" by its authors and has little detail beyond naming R-way and ternary tries; Wikipedia carries most facts. S013 already defines tries and gives the O(K) prefix check; this source adds comparison and variants.

## Key concepts
- **Trie** — ordered tree where a node's key is the path of characters from the root; nodes do not store keys; root = empty string. (Wikipedia)
- **Operations (m = key length)** — search/insert follow one link per character: O(m), independent of the number of stored keys; delete clears the value and prunes childless valueless nodes. Prefix search = walk to the prefix node, then enumerate its subtree.
- **Versus hash table** — no hash function, no collisions, keys can be listed in lexicographic order, prefix queries are natural; hashing is faster in practice on random access and the trie wastes memory with sparse child arrays. (Wikipedia)
- **Versus balanced BST** — O(m) against O(m log n) (each comparison costs O(m)).
- **Space** — array-of-pointers nodes are mostly null; remedies: compressed/radix trie, bitmaps, smaller alphabet per level, ternary search trie (algs4). Many short strings with shared prefixes compress well.
- **Applications** — autocomplete/predictive text, spell checking, longest-prefix match (IP routing, algs4 example 128.112.136.12 → 128.112), sorted traversal. (both)
- **Recognition (ours)**: many dictionary words + many queries by prefix; "starts with", wildcard; avoid when only whole-word equality is needed (use a hash set).
- **Hashing vs trie for common prefixes (ours, derived)**: a hash map of all prefixes of every string answers "does any word start with p" in O(|p|) after O(total length) preprocessing but stores every prefix explicitly (O(total length²) characters worst case); a trie shares prefixes. For one-off "longest common prefix of a list", no structure is needed: compare column by column, or compare only min and max strings after sorting, O(total length).

## Definitions
| Term | Definition |
|---|---|
| Trie / prefix tree | Tree of characters whose root-to-node path spells a prefix |
| Radix (compressed) trie | Trie with single-child chains merged |
| TST | Ternary search trie: each node has less/equal/greater links, one character per node |

## Worked examples
- Autocomplete (ours): insert all words; walk to the node of the typed prefix; DFS its subtree collecting words (limit K results or keep the top suggestions on the nodes).
- Minimal node layout in C++ (S013): `std::array<std::unique_ptr<Node>,26>` plus `bool end`.

## Common misconceptions / pitfalls
- Wikipedia's summary table writes O(n) for the operations while its text uses O(m) with m the key length; use O(m) and define it. (inconsistency in the source)
- Memory: 26 or 256 pointers per node is large; an unordered_map child table or compression helps. (Wikipedia)
- Tries do not help with substring (non-prefix) search; that needs suffix structures (named in Wikipedia, not summarised here).
- The algs4 page gives no explicit cost figures; do not cite it for complexity.
- Deep tries destroyed through `unique_ptr` recurse (S047).

## Notable quotes (≤ 2, attributed, with page/section)
- none.

## Conflicts with other sources
S013 says trie prefix check is the same O(K) as hashing the string; consistent with the above (both O(m)), but only the trie supports prefix enumeration.

## Usefulness for teaching
Principles 8–9; difficulty 2–3. Gap: no source for the longest-common-prefix problem itself (derived above).
