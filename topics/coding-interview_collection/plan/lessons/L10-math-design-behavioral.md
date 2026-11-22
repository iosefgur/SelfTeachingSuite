---
id: L10
title: "Math & logic, design rounds & behavioral"
subtopics: [ST16, ST17, ST18]
minutes: 60
prerequisites: [L01, L02, L04, L09]
---
> **Method card** (from L01): 1 Understand (*Listen*) · 2 Examples (*Example*) · 3 Break down & design (*Brute force → Optimize → Walk through*) · 4 Analyze · 5 Implement · 6 Test (concept → weird code → hot spots → small → special) [S001, S005]

## Objectives
By the end you can:
- **use** primes, the sieve, gcd/lcm and the basic probability rules, and **attack** a puzzle by writing down rules and balancing the worst case;
- **run** the OOD four-step approach and **implement** an LRU cache with O(1) operations;
- **sketch** a system with the scalability recipe and **use** caching, sharding, consistent hashing, CAP and rate limiting correctly;
- **tell** a STAR story in which the action dominates, and **prepare** questions for the interviewer.

This is the light lesson of the course. The OOD and puzzle material rests mainly on one source each (CTCI ch. 7 and ch. 6), so it stays close to what those chapters say.

## Theory

### Math you actually need
- **Primes and divisibility.** Every positive integer is a product of primes; x divides y exactly when each prime's exponent in x is ≤ its exponent in y [S015]. **gcd** takes the minimum exponent of each prime and **lcm** the maximum, hence gcd(x, y)·lcm(x, y) = x·y [S015]. C++17 has `std::gcd` and `std::lcm` in `<numeric>` [S015].
- **Primality.** Trial division only needs divisors up to √n, because a factor above √n pairs with a cofactor below it — O(√n) [S015, S004]. The **Sieve of Eratosthenes** crosses off multiples of each prime starting at p², since smaller multiples were already crossed off [S015]. C++ hot spot: a loop condition `i * i <= n` on `int` can overflow for large n — use a wider type [S015]. (The sieve's O(n log log n) running time is a well-known result but is **[unsourced]** in this course and not tested.)
- **Probability.** P(A and B) = P(B|A)·P(A); P(A or B) = P(A) + P(B) − P(A and B). *Independent*: P(A and B) = P(A)·P(B). *Mutually exclusive*: P(A or B) = P(A) + P(B). Two events with non-zero probability can never be both — CTCI calls mixing them up a strange but common error [S015]. Expected values add up (linearity of expectation): the expected number of heads in k fair tosses is k/2 [S038].
- **Puzzle strategies** [S015]: start talking (think aloud); **write down the rules** you discover; **balance the worst case** — choose early moves so that every branch has a similar worst case (split into thirds when a balance has three outcomes); and reuse the algorithm techniques, because "Brainteasers are often nothing more than algorithm questions with the technical aspects removed." (McDowell, ch. 6) Pólya's heuristics — solve smaller cases and look for a pattern, work backwards — fit here too [S041]. A stopping rule or policy never changes the probability of each individual event [S015].

▶ Check: L10-Q1, L10-Q2, L10-Q3

### Object-oriented design
OOD questions test whether you can produce a clean, maintainable class design, not design-pattern trivia [S016]. The four steps [S016]:
1. **Handle ambiguity** — ask who uses it, and how (who, what, where, when, how, why).
2. **Define the core objects** — the nouns of the domain.
3. **Analyze relationships** — has-a, is-a, one-to-many; agree how general the design must be.
4. **Investigate actions** — walk through the main use cases; this often reveals missing objects.

Design heuristics from the chapter [S016]: use abstract base classes where the base itself makes no sense; **prefer a state field over a subclass when the state changes at runtime** (otherwise the object must be replaced and everyone holding it is left with a stale reference); separate concerns; treat **Singleton** with care — it is often criticised as an anti-pattern, partly because it makes unit testing hard, so use it only if exactly one instance is truly guaranteed; **Factory Method** lets subclasses or a parameter pick the concrete class. Explain *why* you chose something, and sketch the skeleton plus the one or two interesting algorithms rather than the whole system [S016]. C++ reminder: a polymorphic base needs a virtual destructor (see L09) [S016].

▶ Check: L10-Q6

### System design basics
**The recipe.** CTCI: scope the problem → make reasonable assumptions → draw the major components → find the key issues/bottlenecks → redesign for them [S020]. The System Design Primer gives the same shape: use cases, constraints and assumptions → high-level design → core components → scale it [S043]. The process is graded more than the final design, and there is no single correct answer: "There are good solutions and bad solutions. There is no perfect solution." (McDowell, ch. 9) [S020]

**Vocabulary** [S043, S020]:
- *Performance vs scalability*: slow for one user is a performance problem; fast for one but slow under load is a scalability problem. *Latency vs throughput*: aim for maximal throughput at acceptable latency.
- *Caching*: cache-aside (load on a miss, set a TTL), write-through (synchronous, fresh, slower writes), write-behind (asynchronous, risk of loss); invalidation is the hard part [S043]. An LRU cache evicts the least recently used entry [S020].
- *Sharding*: vertical (by feature), key-based, directory-based [S020]; *denormalization* trades costlier writes for faster reads [S043, S020].
- *Queues and back pressure*: move slow work off the request path; when the queue is full, reject (e.g. HTTP 503) and let clients retry with exponential backoff [S043].

**Consistent hashing.** With `hash(key) mod N`, changing N remaps almost every key [S020, S044]. Instead, place servers and keys on a hash ring; a key belongs to the next server clockwise, so adding or removing a server moves only the keys of the arc it takes over (about n/m of n keys over m slots). **Virtual nodes** — several ring points per server — even out the load [S044].

**CAP.** *Consistency* = every read sees the latest write or an error; *availability* = every request to a non-failing node gets a (possibly stale) answer; *partition tolerance* = the system keeps working despite lost messages. Partitions cannot be ruled out, so **during a partition** a system must give up C or A; without a partition it can have both [S044, S043]. "Pick any two of three" is the misleading slogan [S044]. Eventual consistency (DNS, e-mail) still guarantees convergence — it is not "no guarantee" [S043].

**Rate limiting with a token bucket.** Tokens arrive at rate r up to a capacity b; a request is allowed if a token is present (and takes it), otherwise it is non-conforming — dropped, queued or marked. The long-run rate is ≤ r and bursts are bounded by b [S044].

**Numbers for estimation**: 2¹⁰ ≈ thousand, 2²⁰ ≈ million, 2³⁰ ≈ billion, 2⁴⁰ ≈ trillion [S005, S043]; main-memory reference ≈ 100 ns, datacenter round trip ≈ 500 µs, disk seek ≈ 10 ms — approximate and dated, orders of magnitude only [S043].

▶ Check: L10-Q4, L10-Q5

### Behavioral rounds and the process
Interviewers evaluate analytical skill, coding, CS fundamentals, experience and culture fit/communication [S002]. Experienced candidates are held to deeper answers on design and "hardest bug" questions [S002].

Preparation [S003]: build a **preparation grid** — your projects as columns, themes (challenges, mistakes, enjoyed, leadership, conflicts, what you'd do differently) as rows, each cell a few keywords; master 1–3 projects you can discuss in technical depth; prepare a real weakness and how you compensate; prepare *genuine*, *insightful* and *passion* questions to ask. While answering: be specific, limit details, and **say "I", not "we"** — interviews assess individuals [S003].

**STAR** (Situation, Task, Action, Result) with a suggested split of about 15 % / 10 % / 50 % / 25 % [S042]. CTCI's **S.A.R.** folds the task into the situation and adds **Nugget First** — open with a one-line summary [S003]. Both agree: "In almost all cases, the 'action' is the most important part of the story." (McDowell, Part V) [S003, S042]. An honest, partial result is acceptable [S042].

After the interviews (dated, US-centric, 2015): offers usually expire in 1–4 weeks and extensions can be asked for; compare total compensation and career growth, not base salary alone; negotiating is normal [S006]. Company-specific process details in CTCI are historical and not tested.

▶ Check: L10-Q7, L10-Q8

## Worked problems

### Worked problem 1 — Primes and gcd
**Step 1 — Understand.** List and count the primes ≤ n (n = 50), and compute gcd and lcm of 84 and 36. Questions: is 1 prime? (no) Is n inclusive? (yes) How large can n get? (it decides between trial division and a sieve, and whether `i * i` fits in `int`) [S015].

**Step 2 — Examples.** n = 20 by hand with the sieve: cross off multiples of 2 from 4, of 3 from 9, then 5² = 25 > 20, stop → 2 3 5 7 11 13 17 19. 84 = 2²·3·7 and 36 = 2²·3², so gcd = 2²·3 = 12 and lcm = 2²·3²·7 = 252 [S015].

**Step 3 — Break down & design.** *Brute force:* test each k ≤ n by trial division with divisors d while d·d ≤ k [S015]. *Optimize — duplicated work (BUD):* trial division re-discovers the same small factors for every k; the sieve crosses off multiples of each prime once, starting at p² [S015, S005]. *Walk-through:* `composite` vector of n + 1 flags; for p from 2 while p·p ≤ n, if p is unmarked, mark p², p² + p, …. gcd/lcm: `std::gcd`, `std::lcm` [S015].

**Step 4 — Analyze.** Trial division: O(√k) per number [S004, S015], O(n√n) for all k ≤ n. Sieve: O(n) space; its time is well known to be O(n log log n) — **[unsourced]** here.

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <iostream>
#include <numeric>
#include <vector>

bool is_prime_trial(long long k) {
    if (k < 2) return false;
    for (long long d = 2; d * d <= k; ++d)       // long long: d * d cannot overflow here
        if (k % d == 0) return false;
    return true;
}

std::vector<int> sieve(int n) {
    std::vector<bool> composite(static_cast<std::size_t>(n) + 1, false);
    std::vector<int> primes;
    for (long long p = 2; p <= n; ++p) {
        if (composite[static_cast<std::size_t>(p)]) continue;
        primes.push_back(static_cast<int>(p));
        for (long long m = p * p; m <= n; m += p)  // start at p*p
            composite[static_cast<std::size_t>(m)] = true;
    }
    return primes;
}

int main() {
    const int n = 50;
    std::vector<int> primes = sieve(n);
    int trial_count = 0;
    for (int k = 0; k <= n; ++k) trial_count += is_prime_trial(k) ? 1 : 0;
    if (trial_count != static_cast<int>(primes.size())) std::cout << "MISMATCH\n";

    std::cout << "primes <= " << n << ":";
    for (int p : primes) std::cout << ' ' << p;
    std::cout << "\ncount: " << primes.size() << '\n';
    std::cout << "gcd(84,36)=" << std::gcd(84, 36) << " lcm=" << std::lcm(84, 36) << '\n';
}
```
Output:
```
primes <= 50: 2 3 5 7 11 13 17 19 23 29 31 37 41 43 47
count: 15
gcd(84,36)=12 lcm=252
```

**Step 6 — Test.** *Conceptual:* the sieve's inner loop starts at p² [S015]. *Hot spots:* `p * p` in `long long`; the vector has n + 1 entries so index n is valid; 0 and 1 are rejected by `k < 2`. *Small/special:* n = 2 → `2`; the trial-division count cross-checks the sieve (no `MISMATCH` line). Check: 12·252 = 3024 = 84·36 [S015].

### Worked problem 2 — LRU cache (OOD + implementation)
**Step 1 — Understand (OOD step 1: ambiguity).** Who uses it? A service caching results by integer key. Operations: `get(key)` → value or miss; `put(key, value)`; fixed capacity; when full, evict the **least recently used** entry. Does `get` count as a use? (yes) Does `put` on an existing key update and refresh it? (yes) Thread safety? (out of scope here) [S016, S020].

**Step 2 — Examples.** Capacity 2: put(1,"a"), put(2,"b"), get(1) → a (order now 1, 2), put(3,"c") evicts 2 (order 3, 1), get(2) → miss, put(4,"d") evicts 1 (order 4, 3), get(1) → miss, get(3) → c, get(4) → d.

**Step 3 — Break down & design (OOD steps 2–4).** *Core objects:* the cache, its entries, a recency order. *Relationships:* the cache has-a map from key to entry and has-a recency list. *Actions:* get = find + move to front; put = insert at front, maybe evict the back [S016]. *Brute force:* a vector of (key, value) in recency order — find is O(n), moving to the front O(n). *Data-structure brainstorm* [S005]: a hash map gives O(1) find; a doubly linked list gives O(1) move and evict; combine them — map key → list iterator [S020]. In C++, `std::list::splice` relinks a node to the front without copying it, so the iterator stored in the map stays valid — list iterators are not invalidated by insertions, only by erasing their own element [S018].

**Step 4 — Analyze.** Vector version: O(n) per operation for capacity n. Map + list: O(1) average per `get`/`put`, O(capacity) space [S020].

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <iostream>
#include <list>
#include <optional>
#include <string>
#include <unordered_map>
#include <utility>

class LruCache {
public:
    explicit LruCache(std::size_t capacity) : capacity_(capacity) {}

    std::optional<std::string> get(int key) {
        auto it = index_.find(key);
        if (it == index_.end()) return std::nullopt;
        order_.splice(order_.begin(), order_, it->second);   // mark most recent, O(1)
        return it->second->second;
    }

    void put(int key, std::string value) {
        if (capacity_ == 0) return;                           // edge case first
        if (auto it = index_.find(key); it != index_.end()) {
            it->second->second = std::move(value);
            order_.splice(order_.begin(), order_, it->second);
            return;
        }
        if (order_.size() == capacity_) {                     // evict least recent (back)
            index_.erase(order_.back().first);
            order_.pop_back();
        }
        order_.emplace_front(key, std::move(value));
        index_[key] = order_.begin();
    }

private:
    using Entry = std::pair<int, std::string>;
    std::size_t capacity_;
    std::list<Entry> order_;                                  // front = most recent
    std::unordered_map<int, std::list<Entry>::iterator> index_;
};

void show(LruCache& c, int key) {
    auto v = c.get(key);
    std::cout << "get " << key << ": " << (v ? *v : "miss") << '\n';
}

int main() {
    LruCache c(2);
    c.put(1, "a");
    c.put(2, "b");
    show(c, 1);
    c.put(3, "c");      // evicts 2
    show(c, 2);
    c.put(4, "d");      // evicts 1
    show(c, 1);
    show(c, 3);
    show(c, 4);
}
```
Output:
```
get 1: a
get 2: miss
get 1: miss
get 3: c
get 4: d
```

**Step 6 — Test.** *Conceptual:* the map stores list iterators; they stay valid because `splice` relinks nodes and we erase a node only together with its map entry [S018]. *Hot spots:* erase from `index_` **before** `pop_back` (we still need the key); capacity 0; `put` on an existing key must not grow the size. *Small/special cases:* the trace above covers hit, miss, eviction after a refreshing `get`. At scale, the same cache is partitioned by `hash(query) mod N` or replicated, and entries get a time-out [S020].

### Worked problem 3 — Rate limiter (token bucket)
**Step 1 — Understand.** Questions an interviewer expects [S043, S044]: per user or global? (one bucket, one user here) Are bursts allowed? (yes, up to the capacity) What does "deny" do — drop, queue, or reply 503 so the client backs off? (drop and report `D`) Parameters: capacity 3, refill 1 token per 1000 ms, starts full. Time is passed in explicitly as integer milliseconds so the program is deterministic (no clock).

**Step 2 — Examples.** Requests at t = 0, 0, 0, 0, 1000, 1000, 3500, 3500, 3500. Tokens: 3 → three allows, the 4th finds 0 → deny. At 1000 ms one token has arrived → allow, then deny. At 3500 ms, 2.5 tokens have arrived (0 → 2.5) → allow (1.5), allow (0.5), deny. Expected `A A A D A D A A D`.

**Step 3 — Break down & design.** *Brute force:* keep a log of all request times and count those in the last window — O(requests in window) per call and memory per request. *Optimize (precompute/space for time):* a token bucket summarises the whole history in two numbers, `tokens` and `last_ms` [S044]. *Walk-through:* on each request: `tokens = min(capacity, tokens + (now − last) · rate)`, `last = now`; if `tokens ≥ 1`, subtract 1 and allow, else deny.

**Step 4 — Analyze.** Request log: O(w) time and space for w requests per window. Token bucket: O(1) time and O(1) space per user.

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <vector>

class TokenBucket {
public:
    TokenBucket(double capacity, double tokens_per_ms)
        : capacity_(capacity), rate_(tokens_per_ms), tokens_(capacity) {}

    bool allow(long long now_ms) {
        if (now_ms > last_ms_) {                                  // refill lazily
            tokens_ = std::min(capacity_, tokens_ + static_cast<double>(now_ms - last_ms_) * rate_);
            last_ms_ = now_ms;
        }
        if (tokens_ >= 1.0) { tokens_ -= 1.0; return true; }
        return false;                                             // non-conforming: drop
    }

private:
    double capacity_, rate_, tokens_;
    long long last_ms_ = 0;
};

int main() {
    TokenBucket bucket(3.0, 1.0 / 1000.0);
    const std::vector<long long> times{0, 0, 0, 0, 1000, 1000, 3500, 3500, 3500};
    for (std::size_t i = 0; i < times.size(); ++i)
        std::cout << (i ? " " : "") << (bucket.allow(times[i]) ? 'A' : 'D');
    std::cout << '\n';
}
```
Output:
```
A A A D A D A A D
```

**Step 6 — Test.** *Conceptual:* refill happens before the check, and `min` caps the burst at the capacity [S044]. *Hot spots:* time going backwards (ignored by `now_ms > last_ms_`); floating-point drift — every value here is a multiple of 0.5, so it is exact; a production version would count in integer milli-tokens. *Special cases:* a long idle gap must not exceed 3 tokens. In the system, a denied request returns 503 and the client retries with exponential backoff [S043].

## Common misconceptions
- "Independent = mutually exclusive." Two events with non-zero probability can't be both [S015].
- "A policy or stopping rule changes the per-event probability." It doesn't [S015].
- "OOD is design-pattern trivia." It is about clean classes and reasons [S016].
- "Use Singleton by default." It hinders testing; use it only when one instance is guaranteed [S016].
- "There is one correct system design." There are good and bad ones, no perfect one [S020].
- "`hash % N` makes adding servers cheap." Almost every key moves; use consistent hashing [S020, S044].
- "CAP means pick any two." The trade-off binds during a partition [S044].
- "Eventual consistency means no guarantee." Replicas converge [S043].
- "The Situation is the main part of a story." The Action is [S042, S003].
- "Say 'we' to sound humble." Interviewers assess you — say "I" [S003].

## Summary
- Math: prime factorization drives gcd/lcm; trial division to √n; the sieve starts at p²; independence ≠ mutual exclusivity [S015].
- Puzzles: talk, write down rules, balance the worst case, reuse algorithm techniques [S015].
- OOD: ambiguity → core objects → relationships → actions; state fields over runtime-changing subclasses; explain why [S016].
- Systems: scope → assumptions → components → bottlenecks → redesign; LRU = hash map + list; consistent hashing; CAP during partitions; token bucket for rate limits [S020, S043, S044].
- Behavioral: preparation grid, "I" not "we", STAR with the action ≈ half; bring questions [S003, S042].

## Practice problems
(a) Build a consistent-hash ring with `std::map<std::uint32_t, std::string>` and `lower_bound` with wrap-around, using a hand-written hash (never `std::hash`) so the output is deterministic; measure how many keys move when a server joins. *Hint: ring lookup = first point ≥ hash(key), else `begin()`.* (→ L10-Q5)
(b) OOD sketch of a parking-garage gate system: classes and responsibilities only. *Hint: four OOD steps; ask about payment and vehicle types first.*
(c) Write one STAR story about a hard bug you fixed, at most 2 minutes, with the action at least half. *Hint: Nugget First, then S/T briefly, then "I did three things…".*

## Check questions

### L10-Q1
- subtopic: ST16
- type: true-false
- difficulty: 1
- question: A fair die is rolled once. A = "the roll is 1", B = "the roll is 6". Because A and B cannot both happen, they are independent events.
- answer: False
- grading: 1 = False: A and B are mutually exclusive; P(A and B) = 0 ≠ P(A)·P(B) = 1/36, so they are dependent (knowing A happened tells you B didn't). Events with non-zero probability can't be both independent and mutually exclusive [S015]. 0.5 = False without reason.

### L10-Q2
- subtopic: ST16
- type: short
- difficulty: 2
- question: gcd(48, 180) = 12. Using the relation between gcd and lcm, what is lcm(48, 180)?
- answer: 720, because gcd·lcm = x·y → 48·180 / 12 = 720. Check by factorization: 48 = 2⁴·3, 180 = 2²·3²·5, lcm = 2⁴·3²·5 = 720 [S015].
- accept: 720
- grading: 1 = 720; 0 = anything else.

### L10-Q3
- subtopic: ST16
- type: explain
- difficulty: 2
- question: Puzzle: 27 identical-looking metal tokens, exactly one is slightly heavier. You have a two-pan balance. What is the minimum number of weighings that **guarantees** finding the heavy token, and why can't you do it with fewer? Name the strategy.
- answer: 3 weighings. Worst-case balancing: each weighing has three outcomes (left heavier, right heavier, balance), so split into three equal groups of 9 — one weighing identifies the group of 9 holding the heavy token, then 3 of 3, then 1 of 3 [S015]. Fewer is impossible (our counting argument): k weighings distinguish at most 3^k cases and 3² = 9 < 27. Splitting into halves wastes the "balance" outcome and needs more weighings in the worst case.
- grading: 1 = 3 with the thirds strategy and a reason for the lower bound (3^k outcomes); 0.5 = 3 with the strategy but no lower-bound argument; 0 = a halves-based answer (e.g. 5).

### L10-Q4
- subtopic: ST17
- type: mcq
- difficulty: 1
- question: Cache keys are spread over 4 servers by `hash(key) % 4`. A 5th server is added and the rule becomes `hash(key) % 5`. Roughly what fraction of keys now maps to a different server?
- options: A) About 1/5 — only the new server's share moves B) About 4/5 — almost every key moves C) None — existing keys keep their server D) Exactly 1/4
- answer: B
- grading: 1 = B. A key keeps its server only when h mod 4 = h mod 5, which holds for about 1 in 5 keys; changing N remaps almost everything [S020, S044]. A is what **consistent hashing** achieves (only the arc taken over moves) [S044].

### L10-Q5
- subtopic: ST17
- type: exercise
- difficulty: 3
- language: cpp
- question: Practice problem (a). Complete the `Ring` class: `add(server, vnodes)` places `vnodes` points on the ring at `hash(server + "#" + i)` for i = 0 … vnodes−1; `owner(key)` returns the server of the first point whose hash is ≥ `hash(key)`, wrapping to the first point when there is none. Use `std::map<std::uint32_t, std::string>` and `lower_bound`. The deterministic hash is given (FNV-1a followed by a bit-mixing finalizer — never use `std::hash`, whose values are implementation-specific). `main` prints the owners of 10 keys with 3 servers, adds a 4th, prints again and counts the moved keys.
- starter:
  ```cpp
  #include <cstddef>
  #include <cstdint>
  #include <iostream>
  #include <map>
  #include <string>
  #include <string_view>
  #include <vector>

  std::uint32_t ring_hash(std::string_view s) {
      std::uint32_t h = 2166136261u;                 // FNV-1a
      for (char c : s) { h ^= static_cast<unsigned char>(c); h *= 16777619u; }
      h ^= h >> 16; h *= 0x85ebca6bu;                // finalizer: spreads similar strings
      h ^= h >> 13; h *= 0xc2b2ae35u;
      h ^= h >> 16;
      return h;
  }

  class Ring {
  public:
      void add(const std::string& server, int vnodes) {
          // your code
      }
      std::string owner(std::string_view key) const {
          // your code
          return "";
      }
  private:
      std::map<std::uint32_t, std::string> ring_;
  };

  int main() {
      const std::vector<std::string> keys{"alice", "bob", "carol", "dave", "erin",
                                          "frank", "grace", "heidi", "ivan", "judy"};
      Ring ring;
      for (const char* s : {"cache-a", "cache-b", "cache-c"}) ring.add(s, 3);
      std::vector<std::string> before;
      std::cout << "before:";
      for (const auto& k : keys) { before.push_back(ring.owner(k)); std::cout << ' ' << before.back(); }
      ring.add("cache-d", 3);
      int moved = 0;
      std::cout << "\nafter:";
      for (std::size_t i = 0; i < keys.size(); ++i) {
          std::string now = ring.owner(keys[i]);
          std::cout << ' ' << now;
          if (now != before[i]) ++moved;
      }
      std::cout << "\nmoved: " << moved << " of " << keys.size() << '\n';
  }
  ```
- expected:
  ```
  before: cache-b cache-b cache-a cache-b cache-c cache-b cache-c cache-a cache-c cache-a
  after: cache-b cache-b cache-d cache-b cache-c cache-b cache-c cache-a cache-c cache-d
  moved: 2 of 10
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <cstdint>
  #include <iostream>
  #include <map>
  #include <string>
  #include <string_view>
  #include <vector>

  std::uint32_t ring_hash(std::string_view s) {
      std::uint32_t h = 2166136261u;                 // FNV-1a
      for (char c : s) { h ^= static_cast<unsigned char>(c); h *= 16777619u; }
      h ^= h >> 16; h *= 0x85ebca6bu;                // finalizer: spreads similar strings
      h ^= h >> 13; h *= 0xc2b2ae35u;
      h ^= h >> 16;
      return h;
  }

  class Ring {
  public:
      void add(const std::string& server, int vnodes) {
          for (int i = 0; i < vnodes; ++i)
              ring_[ring_hash(server + "#" + std::to_string(i))] = server;
      }
      std::string owner(std::string_view key) const {
          if (ring_.empty()) return "";
          auto it = ring_.lower_bound(ring_hash(key));   // first point clockwise
          if (it == ring_.end()) it = ring_.begin();      // wrap around
          return it->second;
      }
  private:
      std::map<std::uint32_t, std::string> ring_;
  };

  int main() {
      const std::vector<std::string> keys{"alice", "bob", "carol", "dave", "erin",
                                          "frank", "grace", "heidi", "ivan", "judy"};
      Ring ring;
      for (const char* s : {"cache-a", "cache-b", "cache-c"}) ring.add(s, 3);
      std::vector<std::string> before;
      std::cout << "before:";
      for (const auto& k : keys) { before.push_back(ring.owner(k)); std::cout << ' ' << before.back(); }
      ring.add("cache-d", 3);
      int moved = 0;
      std::cout << "\nafter:";
      for (std::size_t i = 0; i < keys.size(); ++i) {
          std::string now = ring.owner(keys[i]);
          std::cout << ' ' << now;
          if (now != before[i]) ++moved;
      }
      std::cout << "\nmoved: " << moved << " of " << keys.size() << '\n';
  }
  ```
- answer: `add` inserts one map entry per virtual node; `owner` uses `lower_bound(hash(key))` and wraps to `begin()` at the end. O(log p) per lookup for p ring points. Only keys on the arcs taken by the new server move — here 2 of 10, and both move **to** `cache-d`, never between old servers — while `% N` would move most keys [S044, S020].
- grading: 1 = correct output with `lower_bound` + wrap-around, no `std::hash`; 0.5 = output correct but a linear scan of the ring, or missing the empty-ring guard with an explanation; 0 = wrong output (typically the missing wrap-around) or doesn't compile.

### L10-Q6
- subtopic: ST17
- type: explain
- difficulty: 2
- question: In an OOD round for a traffic-light controller, a candidate models `RedLight`, `YellowLight` and `GreenLight` as three subclasses of `Light`; to switch colour the controller deletes the object and creates one of another subclass. Critique this design and propose a better one, saying which OOD step would have revealed the problem.
- answer: The colour changes at runtime, so it should be a **state field** (an `enum class Colour` inside one `Light` class, with a `next()` action), not a subclass. Replacing objects on every change forces every holder of a pointer/reference (intersection, timers, display) to be updated or left dangling [S016]. Walking through the **actions** (step 4: "the light changes colour every 30 s") exposes the problem; subclasses are for kinds that never change, e.g. pedestrian vs vehicle signals [S016].
- grading: 1 = state field instead of subclasses + the stale-reference/object-replacement reason + names the actions step (or a concrete use-case walk-through); 0.5 = right fix without the reason; 0 = keeps the subclasses.

### L10-Q7
- subtopic: ST18
- type: mcq
- difficulty: 1
- question: In a 2-minute STAR answer, which part should take the most time?
- options: A) Situation — the interviewer needs the full context B) Task — it shows what you were responsible for C) Action — what you did and why, about half the answer D) Result — numbers impress most
- answer: C
- grading: 1 = C. The suggested split is roughly S 15 %, T 10 %, A 50 %, R 25 % [S042]; CTCI agrees the action is the most important part [S003]. A is the most common failure [S003, S042].

### L10-Q8
- subtopic: ST18
- type: explain
- difficulty: 2
- question: Critique this answer to "Tell me about a hard bug you fixed": *"We had a big embedded project with a lot of legacy code and a difficult customer, and the schedule was very tight, and there were many teams involved. Eventually we found a race condition in the driver and we fixed it, and the customer was happy."* Name three concrete problems and say how to restructure it.
- answer: (1) Almost all of it is situation; there is no real action [S042, S003]. (2) "We" throughout — the interviewer cannot tell what *you* did [S003]. (3) The result is vague, and nothing shows a trait or technical depth; experienced candidates are expected to give deeper "hardest bug" answers [S002, S003]. Restructure: Nugget First ("I tracked down a race in a UART driver that corrupted 1 in 10 000 frames"), one or two sentences of situation/task, then about half the time on the action in steps ("I did three things: reproduced it with a stress test, …, then fixed the lock ordering"), and a concrete result or lesson [S003, S042].
- grading: 1 = at least three of {situation-heavy, "we" not "I", no action detail, vague result/no attribute} plus a STAR/Nugget restructuring with the action dominating; 0.5 = two problems or no restructuring; 0 = calls it a good answer.
