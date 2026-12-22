---
id: L10
title: "Math & logic, design rounds & behavioral"
minutes: 18
sources: [S002, S003, S004, S005, S006, S015, S016, S018, S020, S038, S041, S042, S043, S044]
---
## A lighter lesson with wide reach

Welcome to the lecture on math and logic, design rounds and behavioral interviews. This is the light lesson of the course, but it covers the most ground. Some interview rounds are not about algorithms at all: a puzzle, a class design, a sketch of a whole system, or a conversation about your past projects. Each has its own small toolkit, and today we collect them.

A word of honesty first. The material on object-oriented design and on puzzles rests mainly on one source each, two chapters of CTCI, so this lecture stays close to what those chapters say. We go in four parts: the math you actually need, object-oriented design, system design basics, and behavioral rounds.

## Primes, divisibility and gcd

Every positive integer is a product of primes. One number divides another exactly when, for every prime, its exponent in the first is no larger than in the second [S015]. That view explains gcd and lcm at once. The greatest common divisor takes the minimum exponent of each prime; the least common multiple takes the maximum. So gcd times lcm equals the product of the two numbers [S015]. Take eighty-four, which is two squared times three times seven, and thirty-six, which is two squared times three squared. The gcd is two squared times three, twelve. The lcm is two squared times three squared times seven, two hundred and fifty-two. And twelve times two hundred and fifty-two is three thousand and twenty-four, which is indeed eighty-four times thirty-six. C++17 provides `std::gcd` and `std::lcm` in the numeric header [S015].

To test whether a number is prime by trial division, you only need divisors up to its square root, because a factor above the square root pairs with a cofactor below it. That gives O of root n per test [S015, S004]. To find all primes up to n, use the Sieve of Eratosthenes: for each prime p, cross off its multiples, starting at p squared, since the smaller multiples were already crossed off by smaller primes [S015]. By hand for n equals twenty: cross off multiples of two from four, multiples of three from nine, and then five squared is twenty-five, beyond twenty, so stop. What remains is two, three, five, seven, eleven, thirteen, seventeen and nineteen. One C++ hot spot: a loop condition that compares i times i with n can overflow an int for large n, so use a wider type [S015]. The sieve's running time is a well-known result, but it is not covered by our sources, so we leave it aside and do not test it.

The worked program for this part lists the primes up to fifty with a sieve, fifteen of them, and cross-checks the count with trial division of every number, printing a warning only if the two disagree. It also prints the gcd and lcm of eighty-four and thirty-six.

## Probability and puzzles

Three rules of probability carry most interview questions [S015]. The probability of A and B is the probability of B given A, times the probability of A. The probability of A or B is the sum of their probabilities minus the probability of both. And two special cases: if A and B are independent, the probability of both is the product. If they are mutually exclusive, the probability of either is the sum.

These two special cases are constantly confused. CTCI calls mixing them up a strange but common error [S015]. Two events with non-zero probability can never be both independent and mutually exclusive. Think of one roll of a die: "the roll is one" and "the roll is six" cannot both happen, so they are mutually exclusive. But that makes them dependent: knowing the roll was one tells you it was not six. The probability of both is zero, not one thirty-sixth [S015].

Expected values add up. This is linearity of expectation: the expected number of heads in k fair tosses is k over two [S038]. And a stopping rule or a policy never changes the probability of each individual event [S015].

Now puzzles. CTCI's strategies [S015]. Start talking: think aloud. Write down the rules you discover. Balance the worst case: choose early moves so that every branch has a similar worst case. And reuse algorithm techniques, because, in McDowell's words, "Brainteasers are often nothing more than algorithm questions with the technical aspects removed." [S015] Pólya's classic heuristics fit here too: solve smaller cases and look for a pattern, and work backwards [S041].

Here is the balancing idea in action, as an original puzzle from the lesson. Eighty-one identical-looking tokens, one slightly heavier, and a two-pan balance. A balance has three outcomes: left heavier, right heavier, or level. So split into three groups of twenty-seven. One weighing tells you which group holds the heavy token; each further weighing cuts the suspects to a third. Counting argument: k weighings distinguish at most three to the k cases, which tells you the least number of weighings that can possibly work [S015]. Splitting into halves wastes the "level" outcome and needs more weighings.

## Object-oriented design

Object-oriented design questions test whether you can produce a clean, maintainable class design, not whether you know design-pattern trivia [S016]. CTCI gives four steps [S016]. One, handle ambiguity: ask who uses the system and how, the who, what, where, when, how and why. Two, define the core objects, the nouns of the domain. Three, analyze the relationships: has-a, is-a, one-to-many, and agree how general the design must be. Four, investigate the actions: walk through the main use cases, which often reveals missing objects.

The chapter adds several heuristics [S016]. Use abstract base classes where the base itself makes no sense on its own. Prefer a state field over a subclass when the state changes at run time; otherwise the object must be replaced, and everyone holding it keeps a stale reference. Separate concerns. Treat Singleton with care: it is often criticised as an anti-pattern, partly because it makes unit testing hard, so use it only when exactly one instance is truly guaranteed. Factory Method lets subclasses or a parameter pick the concrete class. Explain why you chose something, and sketch the skeleton plus the one or two interesting algorithms rather than the whole system [S016]. And in C++, remember that a polymorphic base needs a virtual destructor [S016].

The state-field rule is worth an example. A candidate designs a document editor with a draft class and a published class, and publishes by deleting the draft object and creating a published one. But the status changes at run time, so it should be a field of one Document class, with a "publish" action. Replacing objects forces every holder of a pointer, the editor window, the search index, the sharing list, to be updated or left dangling. Walking through the actions step, "the author publishes the document", would have exposed the problem [S016].

## Worked problem: an LRU cache

The second worked problem combines design and code: a least-recently-used cache. Step one of the design method is ambiguity. Who uses it? A service caching results by integer key. Operations: get a value or a miss, and put a key and value. The capacity is fixed, and when the cache is full, the least recently used entry is evicted. Does get count as a use? Yes. Does put on an existing key update and refresh it? Yes. Thread safety is out of scope [S016, S020].

Trace an example with capacity two. Put one, put two, get one, which returns "a" and makes one the most recent. Put three, which evicts two. Get two is a miss. Put four evicts one. Get one is a miss, while three and four are hits.

The core objects are the cache, its entries and a recency order. The cache has a map from key to entry and a recency list. Get means find, then move to the front; put means insert at the front and perhaps evict from the back [S016]. A brute force keeps a vector in recency order, with linear find and linear move. The data-structure brainstorm finds the better design [S005]: a hash map gives constant-time find, a doubly linked list gives constant-time move and eviction, so combine them, mapping each key to a list iterator [S020]. In C++, the list's splice operation relinks a node to the front without copying it, so the iterator stored in the map stays valid; list iterators are invalidated only by erasing their own element [S018]. That gives constant average time per operation and space proportional to the capacity [S020].

Two hot spots appear in testing. When evicting, erase the map entry before popping the back of the list, because you still need the key. And handle capacity zero. At scale, the same cache would be partitioned by hashing the query, or replicated, and entries would get a time-out [S020].

## System design basics

CTCI's recipe for system design is: scope the problem, make reasonable assumptions, draw the major components, find the key issues and bottlenecks, and redesign for them [S020]. The System Design Primer has the same shape: use cases, constraints and assumptions, then a high-level design, then core components, then scaling [S043]. The process is graded more than the final design, and McDowell is clear that "There are good solutions and bad solutions. There is no perfect solution." [S020]

Some vocabulary [S043, S020]. Performance versus scalability: slow for one user is a performance problem, fast for one user but slow under load is a scalability problem. Latency versus throughput: aim for maximal throughput at acceptable latency. Caching comes in three flavours: cache-aside loads on a miss and sets a time to live; write-through writes synchronously and stays fresh but makes writes slower; write-behind writes asynchronously and risks losing data. Invalidation is the hard part [S043]. Sharding can be vertical, by feature, key-based, or directory-based [S020], and denormalization trades costlier writes for faster reads [S043, S020]. Queues move slow work off the request path, and when a queue is full, the system rejects with an HTTP 503 and lets clients retry with exponential backoff [S043].

Consistent hashing solves a specific problem. If you assign keys to servers with the hash modulo N, changing N remaps almost every key [S020, S044]. Going from four to five servers, a key keeps its server only when its hash modulo four equals its hash modulo five, which holds for roughly one key in five. Instead, place servers and keys on a hash ring; a key belongs to the next server clockwise. Adding or removing a server moves only the keys on the arc it takes over. Virtual nodes, several ring points per server, even out the load [S044]. In the lesson's exercise, a ring of three caches gains a fourth, and only two keys out of ten move, both to the new server [S044].

Then CAP. Consistency means every read sees the latest write or an error. Availability means every request to a non-failing node gets an answer, possibly stale. Partition tolerance means the system keeps working despite lost messages. Partitions cannot be ruled out, so during a partition a system must give up consistency or availability; without a partition it can have both [S044, S043]. "Pick any two of three" is the misleading slogan [S044]. And eventual consistency, as in DNS or e-mail, still guarantees that replicas converge; it is not "no guarantee" [S043].

Rate limiting is often done with a token bucket. Tokens arrive at a rate r, up to a capacity b. A request is allowed if a token is present, and takes it; otherwise it is non-conforming and is dropped, queued or marked. The long-run rate stays at most r, and bursts are bounded by b [S044]. The worked program uses capacity three and one token per second, starting full. Four requests at time zero give allow, allow, allow, deny. At one second, one token has arrived: allow, then deny. At three and a half seconds, two and a half tokens have arrived: allow, allow, deny. The whole history is summarized in two numbers, the token count and the last time, so each request costs constant time and memory [S044]. Time is passed in explicitly, so the program is deterministic.

For estimates, remember that two to the ten is about a thousand, two to the twenty a million, two to the thirty a billion and two to the forty a trillion [S005, S043]. A main-memory reference is about a hundred nanoseconds, a round trip inside a data centre about five hundred microseconds, and a disk seek about ten milliseconds. These are approximate and dated, good for orders of magnitude only [S043].

## Behavioral rounds

Interviewers evaluate analytical skill, coding, computer-science fundamentals, experience, and culture fit and communication [S002]. Experienced candidates are held to deeper answers on design and on "hardest bug" questions [S002].

Prepare with a grid [S003]. Put your projects in columns and themes in rows: challenges, mistakes, what you enjoyed, leadership, conflicts, what you would do differently. Fill each cell with a few keywords. Master one to three projects you can discuss in technical depth. Prepare a real weakness and how you compensate for it. And prepare genuine, insightful and passion questions to ask the interviewer. While answering, be specific, limit details, and say "I", not "we", because interviews assess individuals [S003].

Structure stories with STAR: Situation, Task, Action, Result, with a suggested split of about fifteen, ten, fifty and twenty-five percent [S042]. CTCI's S.A.R. folds the task into the situation and adds Nugget First: open with a one-line summary [S003]. Both agree that, in McDowell's words, "In almost all cases, the 'action' is the most important part of the story." [S003, S042] An honest, partial result is acceptable [S042].

Hear a weak answer to "tell me about a time you learned something quickly": "The company moved to a new build system, there was a lot of pressure, many projects were affected, and in the end everybody got used to it and things went fine." Almost all of it is situation, it says "everybody" instead of "I", and nothing shows what the speaker did or achieved [S042, S003]. A better version opens with a nugget, "I became the team's build-system expert in two weeks", spends a sentence or two on context, then about half the time on what I did, step by step, and ends with a concrete result or lesson [S003, S042].

Finally, after the interviews, and with the caveat that this is dated, US-centric advice from 2015: offers usually expire in one to four weeks and extensions can be requested; compare total compensation and career growth, not base salary alone; and negotiating is normal [S006].

## Recap

Prime factorization explains gcd and lcm, trial division needs only divisors up to the square root, the sieve starts crossing off at p squared, and independent events are not the same as mutually exclusive ones [S015]. For puzzles, talk, write down the rules, balance the worst case and reuse algorithm techniques [S015]. Object-oriented design goes from ambiguity to core objects to relationships to actions, with state fields for anything that changes at run time [S016]. System design follows scope, assumptions, components, bottlenecks and redesign, with an LRU cache built from a hash map and a list, consistent hashing, CAP during partitions and token buckets for rate limits [S020, S043, S044]. And in behavioral rounds, prepare a grid, say "I", and let the action fill half of every story [S003, S042].
