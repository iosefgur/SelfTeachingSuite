---
id: L02
title: "Arrays, strings & hash tables"
minutes: 20
sources: [S001, S004, S005, S010, S013, S016, S018, S033, S038, S039, S040]
---
## The workhorse of interview solutions

Welcome to the second lecture. In the first one, the hash table kept appearing as the answer to the question, how do I remove the bottleneck? That is no accident. A large share of interview problems on arrays and strings are solved by putting something into a hash table and looking it up later. So today we open the hash table and look at how it works, because knowing the mechanics lets you state its cost honestly, including the cases where it is not constant time.

We will cover four things. How a hash table works inside, including load factor, resizing and the two main designs. How to choose between a hash container, an ordered container and a plain counting array. Why appending to a growing array is cheap on average, and why naive string building is not. And a beautiful trick that combines prefix sums with a hash map. Then we will walk through three worked problems.

## Hash tables inside

A hash table takes a key and turns it into a number called the hash code. It then maps that code to a bucket, usually by taking the code modulo the number of buckets. In the design called chaining, each bucket holds a list of key and value entries [S010].

Collisions, where two keys land in the same bucket, cannot be avoided. There are infinitely many possible keys and only finitely many buckets. That is why each entry must keep its own key, not just its value: when two keys share a bucket, the stored key is the only way to tell them apart [S010, S016].

With a good hash function and few collisions, a lookup costs constant time on average. In the worst case, though, every key lands in the same chain, and a lookup degenerates into a linear scan, order n [S010, S018, S039]. And do not forget that computing the hash of a string key is itself linear in the length of the string [S010]. So when you say "constant time lookup" for string keys, you really mean constant time per character of the key.

What keeps the chains short? The load factor, usually written alpha, which is the number of entries divided by the number of buckets. A lower load factor means faster operations [S039]. When the load factor crosses a threshold, the table rehashes: it allocates roughly twice as many buckets and moves every entry over. That rehash costs order n, but because the size doubles each time, the occasional expensive rehash averages out to amortized constant time per insert [S039, S038]. One textbook analysis keeps the load factor at most one and shows that any sequence of m inserts and removals spends only order m in total on resizing [S038].

There is a second design, called open addressing. Here every entry lives directly in the bucket array, and on a collision you follow a probe sequence to find another slot [S039]. Linear probing simply tries the next slot, then the next. It is friendly to the processor's cache, but it tends to form long runs of occupied slots, a problem called primary clustering. Quadratic probing jumps by growing steps, and double hashing uses a second hash function to decide the step size [S039]. Open addressing cannot hold more entries than slots, so its load factor can never exceed one, and in practice tables keep it somewhere around 0.6 to 0.75. Chaining, by contrast, degrades gradually as it fills up [S039].

## Choosing the container

In C++ you have three natural choices, and each fits a different need.

If you need lookup or counting by key and you do not care about order, use the unordered map or unordered set. That gives constant time on average and linear time in the worst case [S018].

If you need the keys in sorted order, or range queries such as "all keys between ten and twenty", use std map or std set. These are balanced trees, so each operation costs log n, and in exchange iteration visits the keys in order [S010, S018].

And if the keys come from a small, known alphabet, such as lowercase letters or bytes, a plain array of counters is best: an array of twenty-six or two hundred fifty-six ints. Each access is constant time, and the space is proportional to the alphabet size [S010].

That last choice depends on a question you should always ask: what is the character set? Plain ASCII has one hundred twenty-eight characters, extended ASCII two hundred fifty-six, and Unicode far more. Ask also about upper and lower case and about whitespace. The answers change your table size and the complexity you state [S010].

One C++ trap deserves special mention. Using the square-bracket operator on a map with a key that is not there does not just read; it inserts a default-constructed value, and that insertion can even trigger a rehash [S018]. To test whether a key is present, use find, contains, or count. People coming from other languages are caught by this all the time.

## Amortized growth and string building

Now let us talk about the growing array, which in C++ is std vector. When it is full and you append, it allocates a bigger buffer and copies everything across. If the capacity doubles each time, the copies for n appends add up to one plus two plus four and so on, which totals less than two n. So each append costs amortized constant time, even though an individual append occasionally costs order n [S004, S010, S040].

The doubling is essential. If instead the array grows by a constant amount, say one slot or a hundred slots, each append costs order n amortized, and n appends cost order n squared [S040]. Geometric growth is what makes it work.

A word on the term amortized, because it is often misunderstood. Amortized is a guarantee over any sequence of operations. It involves no probability and no assumption about random inputs. It is not an average over typical cases [S038, S040]. If someone says the cost is amortized constant, they are promising that no matter what you do, the total over n operations is linear.

The same arithmetic explains why naive string building is slow. Suppose you join n words, each of length x, by writing s equals s plus w in a loop. Each step copies the whole string built so far, so the total copying is x plus two x plus three x and so on up to n x, which is order x times n squared [S010]. In C++, s equals s plus w also creates a temporary string. Writing s plus-equals w, or calling append on the same string, ideally after reserving the total length, makes the whole job linear [S010]. And push back on a vector is the doubling array we just discussed, with reserve to pre-size it [S010].

## Prefix sums meet hashing

Here is the trick that ties this lesson together. Define the prefix sum at position j as the sum of the first j elements. Then the subarray from position i up to position j minus one sums to k exactly when prefix of j minus prefix of i equals k [S013].

So while you scan the array, keep a hash map from each prefix value to how many times you have seen it. At each position, the number of earlier prefixes equal to the current sum minus k is exactly the number of subarrays that end here and sum to k. CTCI uses this trick on paths from the root of a tree down to a node, in its chapter on trees [S013]; here we apply the same idea to an array.

The important property is that it works with negative numbers. The sliding window technique from the next lesson does not, because its rule of shrinking from the left assumes that sums only grow as the window grows [S033]. When negatives are allowed, prefix sums plus a hash map is your tool.

## Worked problem one: group anagrams

You get a list of w words, each at most s letters long. Group the words so that each group holds rearrangements of the same letters. Clarifying questions: lowercase ASCII only? Yes. What output order? Unspecified, so we fix one to make the output deterministic: words inside a group are sorted, and the groups are sorted too. Any duplicates? None here [S010, S005].

For the example, take listen, stone, silent, notes, enlist, tones, and apple. Sort the letters of each word, and you find that listen, silent and enlist all become the same string, stone, notes and tones become another, and apple is alone. Words with the same sorted form belong together.

The brute force compares every pair of words by their sorted copies, order w squared comparisons. The technique here is simplify and generalize [S005]. The simpler problem, "are two words anagrams?", is solved by a canonical form: the sorted letters, or a count of each of the twenty-six letters [S010]. Generalize from two words to a group by using that canonical form as the key of a hash map, whose value is the list of words with that key.

The program, described in words, loops over the words, makes a copy of each, sorts the copy to get the key, and appends the original word to the map entry for that key. Here, unusually, inserting through the square-bracket operator is exactly what we want. Afterwards it moves the groups into a vector, sorts each group, and sorts the list of groups, because iterating an unordered map gives an unspecified order. It prints three lines: apple; then enlist, listen, silent; then notes, stone, tones.

The analysis: building the keys costs w times s log s, plus hashing; space is order w times s [S004, S010]. The best conceivable runtime is w times s, since every character must be read, and a twenty-six-count key instead of a sorted key would reach it. For tests, try an empty list, a single word, and two words that are anagrams of each other.

## Worked problem two: count subarrays with sum k

Now the prefix-sum trick in action. Given n integers, negatives allowed, and a number k, count the contiguous, non-empty subarrays whose sum is k. Clarify that sums might overflow an int, so we use long long, and that an empty array is valid and gives zero [S001, S005].

Take the array one, two, three, minus two, two, one, with k equal to three. The prefix sums, starting with a leading zero, are zero, one, three, six, four, six, seven. Every earlier and later pair of prefixes that differ by three is one subarray. Zero and three give the subarray one, two. Three and six give the single three. One and four give two, three, minus two. Three and the second six give three, minus two, two. Four and seven give two, one. That is five subarrays. Listing them by hand was slow and error-prone, but the prefix view is already the algorithm.

The brute force picks every start, extends the end, and keeps a running sum, order n squared. Using BUD, the duplicated work is that every start re-adds the same elements [S005]. Prefix sums compute them once, and a hash map of prefix counts turns "how many earlier prefixes equal the current sum minus k?" into one constant-time average lookup [S013]. The BCR is linear, and this reaches it.

The program has two functions. The brute force uses two nested loops. The fast version starts with a hash map that already contains prefix zero with count one, representing the empty prefix. Then, for each element, it adds the element to the running sum, looks up the running sum minus k and adds that count to the answer, and only then increments the count for the current sum. Main prints five for both methods, zero for the empty array, and three for an array of two zeros with k equal to zero, because there are two single zeros and the pair.

Two hot spots deserve attention in testing. First, the seed: drop the initial entry for prefix zero, and every subarray starting at index zero is missed. Second, lookup before insert: otherwise, with k equal to zero, you would count an empty subarray at every position. The brute force serves as a cross-check for the optimized answer [S005].

## Worked problem three: why amortized constant time?

The last problem is an experiment. We build our own growable array starting at capacity one and push sixteen values, once with a doubling policy and once growing by one slot, and we count every element copy.

Before running anything, predict. With doubling, resizes happen when pushing the second, third, fifth and ninth elements, copying one, two, four and eight elements: fifteen copies in total, fewer than sixteen pushes, so constant amortized time per push [S004, S040]. Growing by one, every push after the first copies everything already there: one plus two and so on up to fifteen, which is one hundred twenty copies [S040].

The program defines a small class holding a buffer, a size, a capacity, a flag for the growth policy and a copy counter. When size equals capacity, it allocates a new buffer of the new capacity, copies the old elements while counting, and swaps the buffers. Main pushes sixteen values into each and prints fifteen and one hundred twenty. The numbers match the prediction. Push one thousand twenty-four values and doubling gives one thousand twenty-three copies, while growing by one gives more than half a million: linear versus quadratic [S040]. If you know C, this is precisely the question of which growth strategy you choose when calling realloc [S010].

## Traps to avoid

Before we recap, let me collect the mistakes this lesson is designed to prevent, because each of them is something interviewers hear regularly.

The first is the claim that hash lookup is always constant time. It is constant on average; in the worst case, when keys pile up in one chain, it is linear [S010, S039]. Saying "constant on average" costs you nothing and shows that you know the difference.

The second is confusing amortized with average. Amortized cost is a bound over any sequence of operations, with no randomness involved, while an average over random inputs is a different and weaker kind of statement [S038, S040].

The third is believing that any growth policy gives amortized constant appends. Only geometric growth does; growing by a fixed number of slots gives linear cost per append [S040].

The fourth is treating the square-bracket operator on a map as a harmless read. When the key is missing, it inserts a default value [S018]. In the anagram problem that insertion was exactly what we wanted; in a membership test it is a bug.

The fifth is reaching for a sliding window on every subarray-sum problem. With negative numbers the window's shrinking rule breaks, and prefix sums with a hash map are the right tool [S033].

The sixth is forgetting to ask about the character set, which decides both the size of a counting table and the complexity you state [S010].

And the last is assuming that building a string with s equals s plus w in a loop is linear. It is quadratic in the number of pieces [S010].

Three practice problems in the lesson let you apply all of this: a first-unique-character task on a log line, a common-items task on two shopping lists, and a longest-run task on an unsorted array. Work out the method for each yourself, using the six steps, and check it in the questions.

## Recap

A chained hash table hashes a key to a bucket and keeps a chain per bucket; lookups are constant on average but linear in the worst case, doubling on resize gives amortized constant inserts, and open addressing probes inside the array and must stay below a load factor of one [S010, S038, S039]. Choose unordered containers for lookup, map and set for order, and a counting array for a small known alphabet, after asking about the character set; and remember that the square-bracket operator inserts [S010, S018]. Doubling growth makes appends amortized constant, while constant growth and s equals s plus w loops are quadratic [S004, S010, S040]. Prefix sums plus a map of prefix counts count subarrays with sum k in linear time, negatives included, as long as you seed the map with prefix zero [S013].
