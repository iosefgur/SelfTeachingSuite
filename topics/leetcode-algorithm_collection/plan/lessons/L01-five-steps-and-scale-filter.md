---
id: L01
title: "The 5 steps and the scale filter"
subtopics: [ST01, ST02]
minutes: 48
prerequisites: []
---
## Objectives
By the end you can:
- **recite** the 5 steps and the question that each step asks;
- **map** the largest N to a complexity class that fits;
- **estimate** the number of steps of an algorithm before you write it;
- **replace** an O(N) loop by a formula, an O(√N) method or an O(log N) method when N is huge.

## Theory

### 1. The 5 steps
This course uses one procedure for every problem. You ask five questions, always in the same order.

| Step | Question you ask | What the answer gives you |
|---|---|---|
| 1 Scale | How large is N, and which methods are fast enough? | a list of methods you may forget |
| 2 Given | What do I get for free? Sorted data? Few different values? May I change the input? | a cheap tool, such as binary search |
| 3 Contradiction | Which action does the simple solution repeat? | a **mediator**: a container that remembers the result |
| 4 Structure | What shape does the problem have: a range, a graph, a set of choices? | a known pattern |
| 5 Check | Overflow? Empty input? Copies that are not needed? | code that is right on the first submit |

**N** is the size of the input, for example the number of elements. The **brute force** is the simplest
correct solution: try everything.

Usually one step *decides* the method and the others only confirm it. Today Step 1 decides.

▶ Check question: L01-Q1 uses Step 1 alone.

### 2. Count steps, do not guess
**Complexity** says how the number of steps grows with N. We write it with a big O and ignore constant factors:

- one loop over N elements is O(N);
- a loop inside a loop is O(N²);
- halving the data again and again is O(log N), because 2^20 is about 10^6, so about 20 halvings turn
  10^6 into 1.

The **budget** is about 10^8 simple steps per second [S001]. Put the largest N into the formula and compare:

- two loops, N = 2 000: about 4·10^6 steps, fine;
- two loops, N = 10^5: 10^10 steps, 100 times over the budget.

You do not have to run anything to know this. Program P1 does the same arithmetic.

▶ Check question: L01-Q3 asks for a double loop and its step count.

### 3. The limits table
Work backwards: from the largest N to the slowest class that still fits [S001].

| Largest N | Slowest class that fits | Steps at that N |
|---|---|---|
| 10 to 11 | O(N!), all orders | 4·10^6 to 4·10^7 |
| 20 | O(2^N · N), all subsets | 2·10^7 |
| 400 | O(N³) | 6·10^7 |
| 5 000 | O(N²) | 2.5·10^7 |
| 10^5 to 5·10^5 | O(N log N) | 2·10^6 to 10^7 |
| 5·10^6 | O(N) | 5·10^6 |
| about 10^14 | O(√N) | 10^7 |
| larger | O(log N) or a formula | below 100 |

Three remarks:

- It is a **rule of thumb, not a law**. The source allows N = 7 500 for O(N²); we use the more careful value
  5 000 [S001]. The √N row is ours: √(10^14) = 10^7 steps, which is inside the budget.
- A small N does **not** prove that a slow solution is intended [S001]. The table only removes methods that are
  too slow. A faster one is always welcome.
- Some steps hide a factor. One operation on an ordered container (`std::map`, `std::set`) or on a heap
  (`std::priority_queue`) costs O(log N), not O(1) [S001].

▶ Check question: L01-Q2 computes one row of the table.

### 4. Stop at √N: divisors and primes
A **prime** is a number above 1 whose only divisors are 1 and itself. The slow test tries every d from 2 to n − 1.

Divisors come in pairs: if d divides n, then n / d divides n too. Both cannot be larger than √n, because their
product would be larger than n. So if no d ≤ √n divides n, no other divisor exists. **Trial division** stops at
√n and costs O(√N) [S030]. The loop condition is `i * i <= n`. Compute `i * i` in `long long`: in `int` it can
overflow [S030]. **Overflow** means that a result does not fit into its type.

Do you need *all* primes up to n? Then do not test each number. Use the **sieve of Eratosthenes**: keep one flag
per number and cross out the multiples of each prime.

- Start at i·i. A smaller multiple of i has a smaller prime factor, so it is already crossed out [S030].
- Only primes i ≤ √n have to cross out [S030].
- The cost is O(N log log N), in practice almost O(N) [S030].

One number: trial division. All numbers up to n: sieve. Program P3 shows both.

▶ Check question: L01-Q4 asks you to write `is_prime`.

### 5. Formulas, gcd and lcm
**Euclid's algorithm** finds the greatest common divisor: gcd(a, b) = gcd(b, a mod b), until b is 0. The cost is
O(log min(a, b)) [S029]. Example: (48, 18) → (18, 12) → (12, 6) → (6, 0), so the gcd is 6. In C++ call
`std::gcd` from `<numeric>` [S029].

The least common multiple is `a / gcd * b`. Divide **first**: the product `a * b` may not fit, even when the
result does [S029].

A formula can replace a whole loop. How many numbers in 1..N are divisible by a **or** by b?

1. `N / a` numbers are divisible by a, because every a-th number is.
2. `N / b` numbers are divisible by b.
3. A number divisible by both was counted twice. These are the multiples of the lcm, so subtract them once.

The answer is `N / a + N / b - N / lcm`. This argument is called inclusion–exclusion. The loop needs N steps, the
formula only a few operations plus one gcd.

▶ Check question: L01-Q6 asks which methods remain when N = 10^15.

### 6. Fast power: one squaring per bit
x^13 looks like 12 multiplications. Write 13 in binary: 1101, so 13 = 8 + 4 + 1 and x^13 = x^8 · x^4 · x^1.
Each power x^1, x^2, x^4, x^8 is the square of the one before it. So loop over the bits of the exponent
[S028]:

- lowest bit is 1 → multiply the result by the current power;
- square the current power;
- drop the lowest bit: `e >>= 1`.

| Round | e (binary) | power | result for x = 3 |
|---|---|---|---|
| 1 | 1101 | 3^1 = 3 | 3 |
| 2 | 110 | 3^2 = 9 | 3 |
| 3 | 11 | 3^4 = 81 | 243 |
| 4 | 1 | 3^8 = 6561 | 1 594 323 |

That is one round per bit: O(log N) [S028]. If the task wants the answer modulo p, reduce after **every**
multiplication [S028]. With p around 10^9, the product of two reduced numbers is at most about 10^18, and a
`long long` holds that (its maximum is about 9.2·10^18).

▶ Check question: L01-Q5 counts the rounds for a large exponent.

## Worked examples

Press **Try it** on each program, change a number and run it again.

### Program P1: try all pairs, but count the steps first
Task: count the pairs i < j whose values differ by at most 2. The first element has N − 1 partners, the next one
N − 2, and so on: together N(N − 1) / 2 pairs.

```cpp
#include <iostream>
#include <vector>

// Brute force: look at every pair i < j once. O(N^2).
long long close_pairs(const std::vector<int>& a) {
    const int n = static_cast<int>(a.size());
    long long count = 0;
    for (int i = 0; i < n; ++i) {
        for (int j = i + 1; j < n; ++j) {
            const int d = a[i] - a[j];
            if (d >= -2 && d <= 2) ++count;
        }
    }
    return count;
}

// How many pairs does the double loop visit?
long long pair_steps(long long n) { return n * (n - 1) / 2; }

int main() {
    const std::vector<int> a{4, 9, 5, 1, 8, 3};
    std::cout << "close pairs: " << close_pairs(a) << '\n';

    const long long budget = 100'000'000;   // about one second
    for (long long n : {2'000LL, 100'000LL}) {
        const long long steps = pair_steps(n);
        std::cout << "N = " << n << ": " << steps << " steps, "
                  << (steps <= budget ? "fits" : "too slow") << '\n';
    }
}
```
Output:
```
close pairs: 5
N = 2000: 1999000 steps, fits
N = 100000: 4999950000 steps, too slow
```
Same code, different N, opposite decision. That is the whole idea of Step 1.

### Program P2: LC 50, Pow(x, n)
**Task** ([LeetCode 50](https://leetcode.com/problems/powx-n/), restated): you get a real number x and an integer n.
Compute x to the power n yourself, without `std::pow`. The exponent may be negative. In our version, n is any
`int`, and x = 0 never comes with a negative n.

- **Step 1 Scale (decides):** |n| goes up to about 2·10^9. One multiplication per unit of n is 20 times over the
  budget. Even O(N) fails, so we need O(log N): **fast power**.
- **Step 2 Given:** nothing here. The input is two numbers, not a list.
- **Step 3 Contradiction:** brute force multiplies by the same x again and again. Squaring reuses the last power,
  so one variable is the mediator; no container is needed.
- **Step 4 Structure:** none needed.
- **Step 5 Check:** for n < 0 use 1 / x and −n. But −n does not fit into `int` for the smallest `int`, and signed
  overflow is undefined behaviour: the program may do anything [S031]. So copy n into a `long long` **before**
  you negate [S028]. n = 0 gives 1, because the loop never runs.

```cpp
#include <iostream>
#include <limits>

// Integer version: base^e mod p, for e >= 0 and p up to about 2'000'000'000.
long long power_mod(long long base, long long e, long long p) {
    long long result = 1 % p;
    base %= p;
    while (e > 0) {
        if (e & 1) result = result * base % p;   // this bit is set
        base = base * base % p;                  // x^1, x^2, x^4, ...
        e >>= 1;                                 // next bit
    }
    return result;
}

// LC 50: real base, any int exponent.
double power(double x, int n) {
    long long e = n;                             // widen first ...
    if (e < 0) { x = 1.0 / x; e = -e; }          // ... then negate
    double result = 1.0;
    while (e > 0) {
        if (e & 1) result *= x;
        x *= x;
        e >>= 1;
    }
    return result;
}

int rounds(long long e) {                        // loop rounds = bits of e
    int r = 0;
    for (; e > 0; e >>= 1) ++r;
    return r;
}

int main() {
    std::cout << "3^13 mod 1000 = " << power_mod(3, 13, 1000) << '\n';
    std::cout << "2^100 mod 1000000007 = " << power_mod(2, 100, 1'000'000'007) << '\n';
    std::cout << "1.5^4 = " << power(1.5, 4) << ", 2^-3 = " << power(2.0, -3) << ", 7^0 = " << power(7.0, 0) << '\n';
    std::cout << "(-1)^INT_MIN = " << power(-1.0, std::numeric_limits<int>::min()) << '\n';
    std::cout << "rounds: e = 1000 -> " << rounds(1000) << ", e = 10^12 -> " << rounds(1'000'000'000'000) << '\n';
}
```
Output:
```
3^13 mod 1000 = 323
2^100 mod 1000000007 = 976371285
1.5^4 = 5.0625, 2^-3 = 0.125, 7^0 = 1
(-1)^INT_MIN = 1
rounds: e = 1000 -> 10, e = 10^12 -> 40
```
**Complexity:** O(log |n|) time, at most 32 rounds for an `int` exponent; O(1) memory.

### Program P3: one prime test, or all primes at once
```cpp
#include <iostream>
#include <vector>

bool is_prime(long long n) {                      // O(sqrt(n))
    if (n < 2) return false;
    for (long long i = 2; i * i <= n; ++i)
        if (n % i == 0) return false;
    return true;
}

std::vector<bool> sieve(int n) {                  // O(n log log n)
    std::vector<bool> prime(n + 1, true);
    prime[0] = false;
    if (n >= 1) prime[1] = false;
    for (int i = 2; 1LL * i * i <= n; ++i) {      // 1LL: the square is a long long
        if (!prime[i]) continue;
        for (int m = i * i; m <= n; m += i) prime[m] = false;
    }
    return prime;
}

int main() {
    for (long long n : {91LL, 97LL, 1'000'001LL, 1'000'003LL})
        std::cout << n << (is_prime(n) ? " is prime" : " is not prime") << '\n';

    const std::vector<bool> prime = sieve(100);
    int count = 0;
    bool same = true;
    for (int i = 0; i <= 100; ++i) {
        if (prime[i]) ++count;
        if (prime[i] != is_prime(i)) same = false;
    }
    std::cout << "primes up to 100: " << count << '\n';
    std::cout << "both methods agree: " << (same ? "yes" : "no") << '\n';
}
```
Output:
```
91 is not prime
97 is prime
1000001 is not prime
1000003 is prime
primes up to 100: 25
both methods agree: yes
```
91 looks prime, but it is 7 · 13. The sieve needs one flag per number, so it fits when n is some millions, not
when n is 10^14.

### Program P4: a formula instead of a loop
We check the formula against the loop for small N. Then we trust it for an N that no loop can reach.

```cpp
#include <iostream>
#include <numeric>

long long lcm_of(long long a, long long b) {
    return a / std::gcd(a, b) * b;                // divide first
}

long long by_loop(long long n, long long a, long long b) {     // O(N)
    long long count = 0;
    for (long long x = 1; x <= n; ++x)
        if (x % a == 0 || x % b == 0) ++count;
    return count;
}

long long by_formula(long long n, long long a, long long b) {  // O(log min(a, b))
    return n / a + n / b - n / lcm_of(a, b);
}

int main() {
    std::cout << "gcd(48, 18) = " << std::gcd(48, 18) << ", lcm(48, 18) = " << lcm_of(48, 18) << '\n';
    for (long long n : {3LL, 30LL, 1000LL})
        std::cout << "N = " << n << ": loop " << by_loop(n, 4, 6) << ", formula " << by_formula(n, 4, 6) << '\n';
    std::cout << "N = 10^15: formula " << by_formula(1'000'000'000'000'000, 4, 6) << '\n';
}
```
Output:
```
gcd(48, 18) = 6, lcm(48, 18) = 144
N = 3: loop 0, formula 0
N = 30: loop 10, formula 10
N = 1000: loop 333, formula 333
N = 10^15: formula 333333333333333
```

### The trap: "N ≤ 20, so try all orders"
N = 20 looks tiny. But there are two very different kinds of "try everything":

- **all subsets** (take or skip each element), O(N) work each: 2^20 · 20 ≈ 2·10^7 steps. It fits [S001].
- **all orders**: 20! ≈ 2.4·10^18 steps. With 10^8 steps per second this takes more than 700 years.

All orders fit only up to N = 10 or 11 [S001]. Before you write "try everything", say *which* everything, and
compute the number.

## Common misconceptions
- **"The table is a law."** It is a rule of thumb. Constant factors, memory and the judge also matter [S001].
- **"N is small, so the solution must be exponential."** A small N only *allows* a slow method. It does not prove
  that one is intended [S001].
- **"I can take the modulus once, at the end."** The product overflows long before the end. Reduce after every
  multiplication [S028].

## Summary
- Five steps, always in this order: Scale, Given, Contradiction, Structure, Check.
- Budget: about 10^8 simple steps per second. Put the largest N into the formula *before* you code [S001].
- N = 20 allows all subsets (2^N · N), never all orders (N!).
- Huge N: O(√N) trial division up to about 10^14; beyond that O(log N) (gcd, fast power) or a formula.
- All primes up to n: sieve, starting at i·i. Use `long long` for `i * i` and for products.

## Optional practice
Ungraded, outside the 60 minutes.
- Submit [LC 50](https://leetcode.com/problems/powx-n/). Write the 5-step card first, then the code from memory.
- Change P2 so that it prints e in binary in every round. Compare it with the table for 3^13.

## Check questions

### L01-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: A problem says N ≤ 2·10^5. What is the slowest class that still fits into a budget of about 10^8 steps?
- options: A) O(2^N) B) O(N²) C) O(N log N) D) O(N³)
- answer: C
- grading: 1 = C. N log N is about 2·10^5 · 18 ≈ 3.6·10^6 steps. N² is already 4·10^10, 400 times over the budget [S001].

### L01-Q2
- subtopic: ST01
- type: short
- difficulty: 2
- question: An algorithm visits all subsets of N elements and does N steps for each subset: O(2^N · N). How many **million** steps is that for N = 20? Round to a whole number.
- answer: 21
- accept: 21 | 20.97 | 20.971520 | 20 | 21 million | 20 million | 20.97 million | 21M | 20971520 | 20,971,520 | 20 971 520
- hint: 2^10 = 1 024, so 2^20 is a little more than one million.
- grading: 1 = 21 (or 20 to 21): 2^20 · 20 = 1 048 576 · 20 = 20 971 520. This fits the budget [S001]. 0 = another order of magnitude.

### L01-Q3
- subtopic: ST01
- type: exercise
- difficulty: 2
- language: cpp
- question: In this task N ≤ 2 000, so a double loop is fast enough. Write two functions. `pair_steps(n)` returns the number of pairs i < j among n elements, without a loop. `count_pairs(a)` counts the pairs i < j where `a[i] + a[j]` is divisible by 7, with nested loops that visit each pair once. The program first prints the step count, then the answer.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  long long pair_steps(long long n) {
      // TODO: number of pairs i < j, no loop
      return n;
  }

  long long count_pairs(const std::vector<int>& a) {
      // TODO: nested loops over i < j
      return static_cast<long long>(a.size());
  }

  int main() {
      const std::vector<int> small{3, 4, 10, 7, 14, 1};
      std::cout << pair_steps(6) << " steps, " << count_pairs(small) << " pairs\n";

      std::vector<int> big(2000);
      for (int i = 0; i < 2000; ++i) big[i] = (i * 37 + 11) % 1000;
      std::cout << pair_steps(2000) << " steps, " << count_pairs(big) << " pairs\n";
  }
  ```
- expected:
  ```
  15 steps, 3 pairs
  1999000 steps, 285571 pairs
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <vector>

  long long pair_steps(long long n) {
      return n * (n - 1) / 2;
  }

  long long count_pairs(const std::vector<int>& a) {
      const int n = static_cast<int>(a.size());
      long long count = 0;
      for (int i = 0; i < n; ++i) {
          for (int j = i + 1; j < n; ++j) {
              if ((a[i] + a[j]) % 7 == 0) ++count;
          }
      }
      return count;
  }

  int main() {
      const std::vector<int> small{3, 4, 10, 7, 14, 1};
      std::cout << pair_steps(6) << " steps, " << count_pairs(small) << " pairs\n";

      std::vector<int> big(2000);
      for (int i = 0; i < 2000; ++i) big[i] = (i * 37 + 11) % 1000;
      std::cout << pair_steps(2000) << " steps, " << count_pairs(big) << " pairs\n";
  }
  ```
- answer: `pair_steps` is n(n − 1) / 2. `count_pairs` starts j at i + 1, so each pair is visited once and no element is paired with itself. For N = 2 000 that is about 2·10^6 steps, far below 10^8 [S001].
- grading: 1 = right output, O(N²) loop with j starting at i + 1, and O(1) `pair_steps`; 0.5 = right output but `pair_steps` uses a loop, or all ordered pairs are visited and the result is halved, or one small bug; 0 = otherwise.

### L01-Q4
- subtopic: ST02
- type: exercise
- difficulty: 2
- language: cpp
- question: Write `is_prime(long long n)` with trial division. It must finish for n ≈ 10^12, so think about where the loop may stop and in which type you compute the square.
- starter:
  ```cpp
  #include <iostream>

  bool is_prime(long long n) {
      // TODO: trial division, O(sqrt(n))
      return n > 0;
  }

  int main() {
      for (long long n : {1LL, 2LL, 49LL, 999999937LL, 1000000000039LL})
          std::cout << n << ' ' << (is_prime(n) ? "yes" : "no") << '\n';
  }
  ```
- expected:
  ```
  1 no
  2 yes
  49 no
  999999937 yes
  1000000000039 yes
  ```
- solution:
  ```cpp
  #include <iostream>

  bool is_prime(long long n) {
      if (n < 2) return false;
      for (long long i = 2; i * i <= n; ++i) {
          if (n % i == 0) return false;
      }
      return true;
  }

  int main() {
      for (long long n : {1LL, 2LL, 49LL, 999999937LL, 1000000000039LL})
          std::cout << n << ' ' << (is_prime(n) ? "yes" : "no") << '\n';
  }
  ```
- answer: Numbers below 2 are not prime. Then test i = 2, 3, … while `i * i <= n`, with i as `long long`. Divisors come in pairs, and the smaller one of each pair is at most √n [S030]. For 10^12 that is about 10^6 steps. 49 checks that the condition is `<=` and not `<`.
- hint: If d divides n, then n / d divides n too. Which of the two is at most √n?
- grading: 1 = right output in O(√N) with a 64-bit square; 0.5 = one small bug (1 is called prime, `<` instead of `<=`, `int` overflow in `i * i`) but the √N idea is there; 0 = loop up to n, or otherwise wrong.

### L01-Q5
- subtopic: ST02
- type: short
- difficulty: 1
- question: Fast power halves the exponent in every round until it is 0. How many rounds does the loop run for the exponent 10^9?
- answer: 30
- accept: 30 | 30 rounds | 30 iterations | thirty
- grading: 1 = 30. The loop runs once per bit, and 2^29 ≈ 5.4·10^8 < 10^9 < 2^30 ≈ 1.07·10^9, so 10^9 has 30 bits [S028]. 0 = otherwise.

### L01-Q6
- subtopic: ST02
- type: explain
- difficulty: 2
- question: A problem has N = 10^15. Explain with numbers why no loop over 1..N can work, even with a very simple body. Then name the kinds of method that remain, and give one example of each.
- answer: The budget is about 10^8 simple steps per second [S001]. A loop over 1..N needs 10^15 steps, which is 10^7 seconds, about 4 months. A simple body does not help, because the number of rounds alone is too large. What remains: (1) O(log N), about 50 steps: fast power [S028] or Euclid's gcd [S029]; (2) a formula in O(1), for example counting multiples with N / a + N / b − N / lcm; (3) O(√N), about 3·10^7 steps, which still fits: trial division [S030].
- grading: 1 = compares 10^15 with about 10^8 per second, and names O(log N) and a formula with an example (√N is a welcome extra); 0.5 = says "too slow" without numbers, or names only one kind of method; 0 = suggests a faster loop or sorting.
