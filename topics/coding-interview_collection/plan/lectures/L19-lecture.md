---
id: L19
title: "String collections: hash map or trie?"
minutes: 19
sources: [S001, S005, S010, S013, S039, S047, S051, S054, S059]
---
## What today is about

Welcome to the lecture on string collections. Many interview problems hand you a pile of words, a dictionary, a log of codes or a long string cut into pieces, and then ask questions about them. Two structures compete for these problems: the hash set or hash map, which you met in the lesson on hash tables, and the trie, which you met in the lesson on trees. Today is not about how to build either one. It is about choosing. In the course's list of decision principles, this lecture covers two of them: principle P8, "hash map or trie for common substrings or prefixes", and principle P9, "trie for string collections" [S059].

We will go through four parts. First, the signals that tell you what kind of query you face. Second, what a hash map does well and what it costs. Third, what a trie adds, and what it costs. And fourth, the cases where you need no structure at all. After that we walk through three worked problems, the same way the lesson does, following the six steps of the method card: understand, examples, break down and design, analyze, implement, and test [S001, S005].

## Classify the query first

Here is the single most useful habit for this whole topic. Before you think about a structure, ask what the query looks like. In a typical string-collection problem, many strings are stored once and then queried many times [S054]. The query falls into one of three kinds. It may be about a whole word, as in "is this word in the dictionary?" or "how often does it appear?". It may be about a prefix, as in "which words start with these letters?", autocomplete, "what is the shortest root of this word?", or longest-prefix match. Or it may be about a substring, as in "does any stored text contain this?" [S054].

Once you know which of the three kinds you have, the structure almost picks itself. Whole word points to a hash set or hash map. Prefix points to a trie. Substring points to neither of them, and we will come back to that.

## When the key is the whole string

Use a hash set or a hash map when the key is the entire string. That covers membership tests, counting how often each word appears, and grouping words by a canonical key. A classic example of a canonical key is the sorted letters of a word, so that all anagrams land in the same bucket; another is the vector of letter counts [S039, S010]. It also covers a case that people often miss: fixed-length pieces. If the problem talks about every window of length k in a long string, each window is simply an exact key, and a hash map counts them directly [S039, S010].

What does it cost? A hash table gives average constant-time operations on whole keys, with a linear worst case when many keys collide [S039]. But be careful with the word "constant". To hash a string of length m, the hash function has to read all m characters, so one lookup really costs order m [S013, S039]. Keep that in mind, because it matters in the comparison with the trie.

One practical trap in C++: the iteration order of an `unordered_map` is unspecified. If your output has to be in a particular order, sort the results before printing, or use an ordered `std::map` instead.

## What a trie adds

Now the trie. Search and insert in a trie follow one link per character, so they cost order m for a key of length m, and that cost does not depend on how many keys are stored [S054]. So far that is the same as hashing. The trie earns its place through four extra abilities [S054].

The first is prefix enumeration. Walk down to the node for the prefix, then do a depth-first search of the subtree below it, and every word you meet starts with that prefix. The second is lexicographic order. If the depth-first search tries the children in the order a, b, c and so on, the words come out sorted, for free. The third is longest-prefix match. Walk down the trie along the query and remember the last node that ended a word; when you fall off, that remembered word is the longest stored prefix of the query. Routing tables for internet addresses are the classic application [S054]. And the fourth is that a trie needs no hash function at all, so there are no collisions to worry about [S054].

The price is memory. A node that holds an array of twenty-six child pointers, or two hundred fifty-six for raw bytes, is mostly full of null pointers [S054]. The usual remedies are a small map of children per node, a compressed trie, also called a radix trie, where chains of single children are merged, or a ternary search trie [S054]. And there is one more cost specific to C++. If each node owns its children through `unique_ptr`, destroying a very deep trie happens recursively, one call per level, which can exhaust the stack for long keys [S047]. That is why the worked programs in the lesson keep their nodes in an arena, a single vector, with integer indices as links.

## Hash map versus trie, side by side

Let us put the two next to each other in words. For an exact lookup of a key of length m, both cost order m: the hash map on average, the trie always [S013, S054]. For "is there any key starting with this prefix, and list them", the hash map has no direct answer, while the trie walks and searches [S054]. For keys in sorted order, the hash map needs a separate sort, while the trie gives them by a depth-first search from a to z [S054]. For memory, the hash map holds one entry per key, while the trie holds many nodes with sparse arrays [S039, S054]. And in practice, for random exact lookups, hashing is usually the faster of the two [S054].

The book Cracking the Coding Interview makes the same point from the other side: checking a prefix in a trie costs order K, about the same as hashing the string, so the trie wins only because it can enumerate prefixes [S013, S054]. You might object that a hash map could answer "does any word start with p?" if you simply stored every prefix of every word. That works, but it stores every prefix separately. A word of length L has L prefixes with up to L characters each, so that is order L squared characters per word, while the trie shares the common prefixes between words (that is our own derivation from [S054]).

## When you need no structure at all

Two last cases. First, the longest common prefix of a single list of words. You do not need a trie for that. You can compare the words column by column, which is called a vertical scan. Or you can notice that, in sorted order, every word lies between the smallest and the largest, so every word shares their common prefix, and you only need to compare those two. Both approaches cost order of the total number of characters and allocate nothing (our derivation from [S054]).

Second, substring search. A trie of words answers prefix questions, not "contains" questions. Substring search needs suffix structures, which the lesson only names [S054]. If a problem says "contains", do not reach for a word trie.

## Worked problem one: longest common prefix three ways

The first problem: given a list of lowercase words, return their longest common prefix, possibly empty. In the understand step you ask a few questions. Can the list be empty? Then return the empty string. Can a word be empty? Then the answer is empty too. And is this a single query or many? Here, a single one [S005].

For examples, take the words interval, internet, interior and intern. The first five columns agree, spelling i, n, t, e, r, and in the sixth column the letters differ, so the answer is "inter". That is a good example because one word, intern, is itself a prefix of another, and the words split at different letters.

In the design step, the signals are several strings compared with each other, "common prefix", and one single query: principle P8. There are three candidates. First, the vertical scan. Second, find the smallest and largest words and compare only those two. Third, build a trie and walk down from the root while each node has exactly one child and does not end a word [S054]. The trie is rejected as the answer, because for one query it allocates a node for every distinct prefix and costs more time and memory than a plain scan. It would only pay off if many prefix queries followed. The best conceivable runtime is order of the total number of characters, since in the worst case you must read every one.

The program in the lesson runs all three methods and prints their results side by side, so you can see they agree. The vertical scan loops over column positions and, inside, over the words; it returns as soon as some word has ended at this column or has a different letter from the first word. The min-and-max version finds the two extreme words in one pass with `minmax_element` and walks them in step. The trie version inserts every word, then descends.

In the test step, watch two hot spots. In the scan, you must check that the column is still inside the word before you read the letter at that column; reversing those two checks reads past the end. And in the trie, inserting an empty word marks the root as a word end, which correctly stops the walk and gives the empty prefix.

## Worked problem two: autocomplete

The second problem: a dictionary is loaded once, and then a user types a word letter by letter. After each letter, show up to three dictionary words that start with what has been typed, in alphabetical order. You ask about sizes: up to about a hundred thousand words, one query per keystroke, lowercase only [S005].

Take the dictionary map, mango, maple, mat, math, mask and moon, and type "math". After "m" the suggestions are mango, map and maple. Notice that mango comes before map, because n comes before p. After "ma" the list is the same. After "mat" it is mat and math. After "math" it is just math.

The signals are clear: a dictionary loaded once, "starts with", autocomplete, alphabetical order, many queries. That is principle P9 [S054]. Two candidates are valid. One is a trie: walk to the prefix node, then do a depth-first search over the children from a to z, collecting the first three words. The other is a sorted vector of words: use `lower_bound` to jump to the first word not smaller than the prefix, then read forward while the words still start with the prefix [S051]. A third idea, the hash set of words, is rejected, because it can only answer whole-word membership and cannot list words by prefix [S054, S013].

So how do you choose between the two valid ones? The sorted vector uses far less memory. The trie has a nice property for typing: you can keep a pointer to the current node, so each new letter costs one step down instead of a fresh binary search [S013]. Both are acceptable answers in an interview, as long as you say why.

In the analysis, the trie costs order of the total characters to build, and each query costs the prefix length to walk plus the part of the subtree visited until three words are found, with memory up to one node per character times twenty-six pointers [S054]. The sorted vector costs a sort to build, then for each query a binary search in which each comparison may read the whole prefix, plus a short forward read.

The lesson's program runs both methods for every prefix and prints the word "MISMATCH" if they ever disagree, which is a cheap built-in test. One detail in the depth-first search matters: the end-of-word flag is checked before visiting the children. That is what makes "mat" come out before "math".

## Worked problem three: repeated fixed-length pieces

The third problem: given a DNA string over the letters A, C, G and T, and a length k equal to four, report every length-four substring that occurs more than once, with its count, in alphabetical order. Occurrences may overlap, and the string can be up to a hundred thousand letters [S005].

The lesson's example string has eleven windows of length four. Counting them gives ACGT three times, CGTA twice and TACG twice; every other window appears once. Two edge cases are worth keeping for testing: a string shorter than k, which has no windows at all, and a string of six A's, which has three overlapping windows of four A's.

The signals here are "repeated", "fixed length" and "count". There is no prefix query anywhere. Every window is an exact key, so this is principle P8 with a hash map [S039]. A trie of all windows with counters at depth four would also work, but it only adds nodes and pointers, because nothing ever asks for a prefix [S054]. Comparing every pair of windows is the brute force, and it costs order n squared times k.

The plan is to count every window in an `unordered_map`, copy the ones with a count above one into a vector, and sort that vector, because the map's iteration order is unspecified. With n minus k plus one windows, each hashed in order k, the time is order n times k on average [S039].

The test step catches one classic C++ trap. The loop condition is written as "i plus k is at most the string's size", not as "i is at most the size minus k". The size is an unsigned number, so for a string shorter than k, subtracting k would wrap around to a huge value and the loop would read far past the end [S005].

## Common misconceptions

Let us clear up five beliefs that often appear. "A trie is faster than a hash set for exact lookup." No; both are order m for a key of length m, and hashing is usually faster in practice [S054, S013]. "A trie finds any substring." No; it finds prefixes, and substring search needs suffix structures [S054]. "Tries are memory-cheap." No; nodes with pointer arrays are mostly empty, and compression or map-based children are the remedies [S054]. "You need a trie for one longest common prefix." No; a vertical scan or a comparison of the smallest and largest words is enough. And finally, "trie operations cost order of the number of words." No; they cost order of the key length, independent of how many keys are stored [S054].

## Recap

Always classify the query first: a whole word points to a hash set or map, a prefix, autocomplete, sorted listing or longest-prefix match points to a trie, and a substring points to neither [S054, S039]. Exact lookup costs order of the key length in both structures, and only the trie can enumerate prefixes and hand you the keys in sorted order [S013, S054]. Fixed-length repeated pieces are exact keys, so hash every window and sort the output at the end [S039]. Tries pay for their power in memory, which compressed or map-based nodes reduce [S054]. And a one-off task, such as a single longest common prefix, needs no structure at all.
