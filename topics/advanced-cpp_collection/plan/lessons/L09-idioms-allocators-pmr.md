---
id: L09
title: "Idioms (ScopeGuard, NVI, policies) and PMR allocators"
subtopics: [ST17, ST11]
minutes: 45
prerequisites: [L02, L06]
---
# Idioms (ScopeGuard, NVI, policies) and PMR allocators

`cpp-for-c-programmers` taught RAII: a destructor releases what the constructor acquired, so cleanup happens on
every exit path. L02 used it for exception safety, and L06 showed CRTP and type erasure. Today extends those
ideas in two directions. First, three **idioms** that make classes safer to use: ScopeGuard (RAII for one-off
actions), NVI (a base class that keeps control of its customisation points) and policy-based design (behaviour
chosen at compile time). Second, **polymorphic memory resources** (`std::pmr`): the standard's way to choose where
a container's memory comes from without changing the container's type.

## Objectives
By the end you can:
1. **Write** a ScopeGuard that runs a lambda at scope exit and **apply** `dismiss()` to build a commit-or-rollback step.
2. **Explain** what the non-virtual interface (NVI) idiom lets a base class enforce, and state the C.35 rule for base destructors.
3. **Compare** policy-based design (compile-time strategy) with a run-time strategy, and constrain a policy with a concept.
4. **Explain** why `std::vector<int, A>` and `std::vector<int, B>` are unrelated types while `std::pmr::vector<int>` is one type.
5. **Apply** `monotonic_buffer_resource` over a stack buffer with a `null_memory_resource()` upstream, and name the lifetime pitfalls of pmr.

## Theory

### ScopeGuard: RAII for an action, not a resource
RAII normally wraps a *resource* in a class: a file, a lock, a heap block. Often, though, the thing to undo is a
one-off *action*: "I appended to this list; if the next step fails, remove it again". Writing a dedicated class for
each such action is overkill. A **ScopeGuard** generalises RAII: it stores a callable (usually a lambda) and calls it
in its destructor, so the action runs on every exit path, including early returns and exceptions [S006][S013][S031]. The
Core Guidelines name this tool `final_action` (rule E.19: use a `final_action` object to express cleanup if no
suitable resource handle is available); the GSL provides it as `gsl::finally` [S013][S032].

The guard becomes a **transaction** tool once it can be switched off. Add a `dismiss()` member: perform step 1,
create a guard that undoes step 1, perform step 2, and if step 2 succeeded call `dismiss()`. Failure anywhere
before the dismissal undoes step 1; success keeps it [S031][S032]. That is exactly the commit-or-rollback shape of the **strong
exception-safety guarantee** from L02 [S015]. The progression "try/catch → RAII class → lambda guard → on-exit /
on-failure variants" is one of the idioms Pikus develops in his book's ScopeGuard chapter [S006].

Two rules keep a guard safe. The rollback action must not throw: destructors are expected never to throw, and the
strong and basic guarantees both assume that [S015][S031]. And the guard must not be copyable, or the action would run
twice [S032].

```cpp
template <class F>
class ScopeGuard {
public:
    explicit ScopeGuard(F f) : f_(std::move(f)) {}
    ScopeGuard(const ScopeGuard&) = delete;
    ScopeGuard& operator=(const ScopeGuard&) = delete;
    ~ScopeGuard() { if (active_) f_(); }
    void dismiss() noexcept { active_ = false; }
private:
    F f_;
    bool active_ = true;
};
// usage (CTAD deduces F):  ScopeGuard undo{[&] { list.pop_back(); }};
```

▶ Check: L09-Q1.

### NVI: the base class keeps control
In the **non-virtual interface** idiom the public member functions of a base class are **non-virtual**, and each
one calls a **private (or protected) virtual hook** that derived classes override [S014]. The public function is
the single entry point, so the base can add work *around* every customisation: validate arguments
(preconditions), check results (postconditions), log, take a lock, measure time [S014]. A derived class can change
*how* the step is done but cannot skip the checks, because callers never reach the hook directly. NVI also limits
the fragile-base-class problem and is closely related to the Template Method pattern [S014].

Private virtual functions surprise many readers: a derived class may override a private virtual even though it
cannot call the base version. Making virtual functions public "just in case" is listed as the pitfall that breaks
NVI [S014].

NVI pairs with a Core Guidelines rule about destruction. **C.35**: a base class destructor should be either
**public and virtual** (users may delete through a base pointer) or **protected and non-virtual** (they may not)
[S013]. A polymorphic base should also suppress public copy and move (C.67), to avoid slicing [S013].

▶ Check: L09-Q2.

### Policy-based design: strategy at compile time
In **policy-based design** a *host* class template takes one or more *policy* classes as template parameters, each
implementing one orthogonal aspect of behaviour: how indices are checked, how errors are reported, how memory is
obtained, whether a lock is taken [S014]. Alexandrescu's *Modern C++ Design* popularised it, and it is a
**compile-time Strategy**: the choice is fixed when the type is written, the calls can be inlined, and there is no
virtual dispatch [S014]. The standard library's own example is the allocator parameter of every container [S014].
Pikus builds smart pointers out of deletion and copying policies in the same style [S006].

C++20 concepts make policies self-documenting: instead of "the policy must have a static `check` function" in a
comment, write a concept and constrain the host's parameter with it; a wrong policy is rejected with a readable
error [S014][S013]. The pitfall is **policy explosion**: every extra parameter multiplies the number of distinct
types, makes type names long and makes the host harder to read [S014].

Contrast with the run-time Strategy from L08 (`std::function` member): it can be swapped while the program runs
and every strategy gives the same object type, but each call is indirect. Policies give zero-overhead, compile-time
choice at the price of a separate type per combination.

▶ Check: L09-Q3.

### Why allocators were hard, and what pmr changes
Every standard container takes an allocator as a template parameter. Because the allocator is **part of the type**,
`std::vector<int, ArenaAlloc>` and `std::vector<int, std::allocator<int>>` are **unrelated types**: a function
taking one cannot accept the other without becoming a template, and the choice of memory strategy leaks into every
interface [S012].

C++17's `std::pmr` (polymorphic memory resources) moves the choice from compile time to run time [S012]. The
allocator `std::pmr::polymorphic_allocator<T>` holds a **pointer to a `std::pmr::memory_resource`** and forwards
every allocation to it through virtual functions. The aliases `std::pmr::vector<T>`, `std::pmr::string`,
`std::pmr::map<K, V>` use that allocator, so a `std::pmr::vector<int>` has **one type** whatever resource feeds it
[S012]. A custom resource derives from `memory_resource` and implements three virtual functions:
`do_allocate`, `do_deallocate` and `do_is_equal` [S012][S024].

Note that `std::pmr::string` and `std::string` are still **different types** (different allocator parameter); the
pmr version is also larger because it stores the resource pointer [S024].

▶ Check: L09-Q4.

### The standard resources, propagation and lifetime
The library provides these resources [S012][S024]:

| Resource | Behaviour |
|---|---|
| `new_delete_resource()` | uses `operator new`/`delete`; the default |
| `null_memory_resource()` | every allocation throws `std::bad_alloc`: proves "no allocation here" |
| `monotonic_buffer_resource` | bump allocation from a buffer; individual `deallocate` calls are ignored; memory is freed only when the resource is released or destroyed; asks its *upstream* when the buffer runs out |
| `unsynchronized_pool_resource` | pools of fixed-size blocks, single-threaded |
| `synchronized_pool_resource` | the same, safe to share between threads |

`get_default_resource()` / `set_default_resource()` read and replace the process-wide default that pmr containers
use when you pass no resource [S012]. Stroustrup reports a real case: an event queue of `shared_ptr`s fragmented
memory to over 6 GB; one `synchronized_pool_resource` shared by the containers brought it under 3 MB [S017].

**Propagation.** pmr containers use scoped allocation: when a `pmr::vector<pmr::string>` constructs an element, the
string receives the vector's resource too, so the whole nested structure lives in one arena [S012][S024].

**Lifetime pitfalls** [S012][S024]:
- The allocator does **not own** the resource; the resource must outlive every container that uses it.
- Copy-constructing a pmr container without passing a resource gives the copy the **default** resource, silently
  leaving your arena.
- A monotonic resource never reuses freed memory, so a vector that grows repeatedly wastes its old blocks:
  `reserve` first, and do not use one monotonic arena for a long-running loop.
- `monotonic_buffer_resource` and `unsynchronized_pool_resource` are **not thread-safe** [S012][S017].

▶ Check: L09-Q5, L09-Q6.

## Worked examples

### Example 1: ScopeGuard as commit-or-rollback
Step 1 adds a balance entry; step 2 writes the ledger and may throw. The guard undoes step 1 unless dismissed [S031].

```cpp
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

template <class F>
class ScopeGuard {
public:
    explicit ScopeGuard(F f) : f_(std::move(f)) {}
    ScopeGuard(const ScopeGuard&) = delete;
    ScopeGuard& operator=(const ScopeGuard&) = delete;
    ~ScopeGuard() { if (active_) f_(); }
    void dismiss() noexcept { active_ = false; }
private:
    F f_;
    bool active_ = true;
};

void record(std::vector<std::string>& ledger, const std::string& entry) {
    if (entry.empty()) throw std::invalid_argument("empty ledger entry");
    ledger.push_back(entry);
}

void post(std::vector<int>& balances, std::vector<std::string>& ledger,
          int amount, const std::string& entry) {
    balances.push_back(amount);                                   // step 1
    ScopeGuard undo{[&balances] { balances.pop_back(); std::cout << "  rolled back\n"; }};
    record(ledger, entry);                                        // step 2 may throw
    undo.dismiss();                                               // commit
    std::cout << "  committed " << entry << '\n';
}

int main() {
    std::vector<int> balances;
    std::vector<std::string> ledger;
    for (const std::string entry : {"deposit", ""}) {
        std::cout << "post '" << entry << "':\n";
        try {
            post(balances, ledger, 100, entry);
        } catch (const std::exception& e) {
            std::cout << "  error: " << e.what() << '\n';
        }
    }
    std::cout << "balances: " << balances.size() << ", ledger: " << ledger.size() << '\n';
}
```
Output: the first post commits; the second prints `rolled back` (the guard ran during stack unwinding, before
the `catch`) and then the error; both vectors end with one element, so the state is consistent.

### Example 2: NVI `Document::save()`
```cpp
#include <iostream>
#include <memory>
#include <string>
#include <vector>

class Document {
public:
    Document() = default;
    Document(const Document&) = delete;             // C.67: no slicing copies
    Document& operator=(const Document&) = delete;
    virtual ~Document() = default;                  // C.35: public and virtual

    bool save(const std::string& text) {            // public, non-virtual
        if (text.empty()) {                         // precondition owned by the base
            std::cout << "[" << kind() << "] refused: empty text\n";
            return false;
        }
        std::cout << "[" << kind() << "] saving\n";
        do_save(text);                              // the customisation point
        std::cout << "[" << kind() << "] done\n";   // logging owned by the base
        return true;
    }
private:
    virtual std::string kind() const = 0;
    virtual void do_save(const std::string& text) = 0;
};

class TextFile final : public Document {
    std::string kind() const override { return "txt"; }
    void do_save(const std::string& text) override { std::cout << "  write " << text << '\n'; }
};

class Markdown final : public Document {
    std::string kind() const override { return "md"; }
    void do_save(const std::string& text) override { std::cout << "  write # " << text << '\n'; }
};

int main() {
    std::vector<std::unique_ptr<Document>> docs;
    docs.push_back(std::make_unique<TextFile>());
    docs.push_back(std::make_unique<Markdown>());
    for (const auto& d : docs) d->save("notes");
    docs[0]->save("");
}
```
Neither derived class can skip the empty-text check or the logging: they only implement the private hooks.

### Example 3: a policy host constrained by a concept
```cpp
#include <array>
#include <concepts>
#include <cstddef>
#include <iostream>
#include <stdexcept>

template <class P>
concept IndexPolicy = requires(std::size_t i, std::size_t n) {
    { P::check(i, n) } -> std::same_as<std::size_t>;
};

struct ThrowOnError {
    static std::size_t check(std::size_t i, std::size_t n) {
        if (i >= n) throw std::out_of_range("index out of range");
        return i;
    }
};

struct ClampIndex {
    static std::size_t check(std::size_t i, std::size_t n) { return i < n ? i : n - 1; }
};

template <class T, std::size_t N, IndexPolicy Check>
class CheckedArray {
public:
    T& operator[](std::size_t i) { return data_[Check::check(i, N)]; }
private:
    std::array<T, N> data_{};
};

static_assert(!IndexPolicy<int>);                // a non-policy is rejected at compile time

int main() {
    CheckedArray<int, 3, ClampIndex> clamped;
    clamped[7] = 42;                             // clamped to index 2
    std::cout << "clamped[2] = " << clamped[2] << '\n';

    CheckedArray<int, 3, ThrowOnError> strict;
    try {
        strict[7] = 42;
    } catch (const std::out_of_range& e) {
        std::cout << "strict: " << e.what() << '\n';
    }
}
```
`CheckedArray<int, 3, ClampIndex>` and `CheckedArray<int, 3, ThrowOnError>` are different types: the same
"allocator in the type" effect that pmr was invented to avoid.

### Example 4: an arena on the stack that refuses the heap
```cpp
#include <array>
#include <cstddef>
#include <iostream>
#include <memory_resource>
#include <new>
#include <string>
#include <vector>

int main() {
    std::array<std::byte, 4096> buffer{};
    std::pmr::monotonic_buffer_resource arena{buffer.data(), buffer.size(),
                                              std::pmr::null_memory_resource()};
    std::pmr::vector<std::pmr::string> words{&arena};
    words.reserve(5);                                   // monotonic: avoid wasted growth
    for (const char* w : {"alpha", "beta", "gamma", "delta", "omega"}) words.emplace_back(w);
    for (const auto& w : words) std::cout << w << ' ';
    std::cout << "\nheap: not used\n";                  // any upstream request would have thrown

    std::array<std::byte, 16> tiny{};
    std::pmr::monotonic_buffer_resource small{tiny.data(), tiny.size(),
                                              std::pmr::null_memory_resource()};
    try {
        std::pmr::vector<int> numbers{&small};
        numbers.reserve(100);                           // far more than 16 bytes
        std::cout << "fits\n";
    } catch (const std::bad_alloc&) {
        std::cout << "out of arena\n";
    }
}
```
Output: the five words, `heap: not used`, `out of arena`. The null upstream turns "the buffer ran out" into a
loud `bad_alloc` instead of a silent heap fallback, which is a cheap way to prove a hot path does not allocate
[S012][S024]. The program never prints byte counts or addresses: those differ between standard libraries and
build modes.

### Example 5: a counting resource and the copy pitfall
```cpp
#include <iostream>
#include <memory_resource>
#include <string>
#include <vector>

class CountingResource : public std::pmr::memory_resource {
public:
    explicit CountingResource(std::pmr::memory_resource* upstream) : upstream_(upstream) {}
    int live() const { return live_; }
    bool used() const { return total_ > 0; }
private:
    void* do_allocate(std::size_t bytes, std::size_t align) override {
        void* p = upstream_->allocate(bytes, align);
        ++live_;
        ++total_;
        return p;
    }
    void do_deallocate(void* p, std::size_t bytes, std::size_t align) override {
        upstream_->deallocate(p, bytes, align);
        --live_;
    }
    bool do_is_equal(const std::pmr::memory_resource& other) const noexcept override {
        return this == &other;
    }
    std::pmr::memory_resource* upstream_;
    int live_ = 0;
    int total_ = 0;
};

int main() {
    CountingResource counter{std::pmr::new_delete_resource()};
    {
        std::pmr::vector<std::pmr::string> names{&counter};
        names.emplace_back("a string long enough to need its own heap block");
        names.emplace_back("short");
        bool nested = names[0].get_allocator().resource() == &counter;
        std::cout << "element uses counter: " << (nested ? "yes" : "no") << '\n';

        std::pmr::vector<std::pmr::string> copy = names;          // no resource passed
        bool same = copy.get_allocator().resource() == &counter;
        std::cout << "copy uses counter: " << (same ? "yes" : "no") << '\n';
    }
    std::cout << "used: " << (counter.used() ? "yes" : "no") << '\n';
    std::cout << "balanced: " << (counter.live() == 0 ? "yes" : "no") << '\n';
}
```
Output: `element uses counter: yes` (propagation), `copy uses counter: no` (the copy fell back to the default
resource), `used: yes`, `balanced: yes`. Only yes/no facts are printed, never the counts themselves, because the
number of allocations depends on the library and build mode.

## Common misconceptions
- **"A guard needs a class per resource."** A ScopeGuard / `final_action` takes any lambda, so one template covers every one-off cleanup [S013][S006][S031].
- **"Public virtual functions are more flexible."** They let every derived class bypass the base's checks; NVI keeps virtuals private and the public interface non-virtual [S014].
- **"`pmr::string` and `std::string` are the same type."** Different allocator parameter, different type; you cannot pass one where a reference to the other is expected [S012][S024].
- **"Monotonic resources reuse freed memory."** `deallocate` is a no-op; memory returns only when the resource is released or destroyed [S012][S024].
- **"The allocator owns the resource."** `polymorphic_allocator` only holds a pointer; destroy the resource first and the container dangles [S012].

## Summary
- ScopeGuard runs a lambda at scope exit; `dismiss()` on the success path turns it into commit-or-rollback (E.19 `final_action`) [S013][S015][S031].
- NVI: public non-virtual entry point, private virtual hooks; base destructor public virtual or protected non-virtual (C.35) [S014][S013].
- Policy-based design = compile-time Strategy via template parameters; constrain policies with concepts; beware policy explosion [S014].
- `polymorphic_allocator` holds a `memory_resource*`, so `std::pmr::vector<int>` is one type for every memory strategy [S012].
- Resources: new/delete (default), null, monotonic, pools; propagation into nested pmr containers; resource outlives containers, copies fall back to the default, monotonic never reuses [S012][S024].

## Check questions

### L09-Q1
- subtopic: ST17
- type: exercise
- difficulty: 2
- language: cpp
- question: Complete the class template `ScopeGuard` so that it calls its stored callable in the destructor unless `dismiss()` was called, and cannot be copied. Keep `apply` and `main` unchanged; the program must print the three lines shown.
- starter:
  ```cpp
  #include <iostream>
  #include <string>
  #include <utility>
  #include <vector>

  template <class F>
  class ScopeGuard {
  public:
      explicit ScopeGuard(F f) : f_(std::move(f)) {}
      // TODO: forbid copying, run f_ on destruction unless dismissed, add dismiss()
  private:
      F f_;
  };

  bool apply(std::vector<std::string>& log, const std::string& entry, bool fail) {
      log.push_back(entry);
      ScopeGuard undo{[&log] { log.pop_back(); std::cout << "rollback\n"; }};
      if (fail) return false;          // early exit: the guard must undo the push
      std::cout << "commit " << entry << '\n';
      undo.dismiss();
      return true;
  }

  int main() {
      std::vector<std::string> log;
      apply(log, "a", false);
      apply(log, "b", true);
      std::cout << "size: " << log.size() << '\n';
  }
  ```
- expected:
  ```
  commit a
  rollback
  size: 1
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <string>
  #include <utility>
  #include <vector>

  template <class F>
  class ScopeGuard {
  public:
      explicit ScopeGuard(F f) : f_(std::move(f)) {}
      ScopeGuard(const ScopeGuard&) = delete;
      ScopeGuard& operator=(const ScopeGuard&) = delete;
      ~ScopeGuard() { if (active_) f_(); }
      void dismiss() noexcept { active_ = false; }
  private:
      F f_;
      bool active_ = true;
  };

  bool apply(std::vector<std::string>& log, const std::string& entry, bool fail) {
      log.push_back(entry);
      ScopeGuard undo{[&log] { log.pop_back(); std::cout << "rollback\n"; }};
      if (fail) return false;          // early exit: the guard must undo the push
      std::cout << "commit " << entry << '\n';
      undo.dismiss();
      return true;
  }

  int main() {
      std::vector<std::string> log;
      apply(log, "a", false);
      apply(log, "b", true);
      std::cout << "size: " << log.size() << '\n';
  }
  ```
- answer: Add a `bool active_ = true;` flag, a destructor `~ScopeGuard() { if (active_) f_(); }`, `void dismiss() noexcept { active_ = false; }`, and delete the copy constructor and copy assignment so the action cannot run twice. This is the E.19 `final_action` idea with a commit switch [S013][S006].
- grading: 1 = output matches, destructor runs the action only when not dismissed, copying deleted, compiles warning-free. 0.5 = output matches but the guard is copyable, or `dismiss` is implemented by replacing the callable in a way that still calls something. 0 = does not compile, wrong output, or rollback done by hand in `apply` instead of by the guard.

### L09-Q2
- subtopic: ST17
- type: mcq
- difficulty: 1
- question: In the non-virtual interface (NVI) idiom, what does the base class gain by making the public `save()` non-virtual and the overridable `do_save()` private?
- options: A) Calls to `save()` become faster because there is no virtual call at all B) The base can run its own checks, logging or locking around every customisation, and derived classes cannot bypass them C) Derived classes can no longer override `do_save()`, because private functions cannot be overridden D) Objects can be safely deleted through a base pointer without a virtual destructor
- answer: B
- grading: 1 = B: the public non-virtual function is the only entry point, so pre/postconditions and logging owned by the base always run [S014]. A is wrong (the hook is still a virtual call); C is the misconception that private virtuals cannot be overridden (they can); D contradicts C.35, which still requires a public virtual or protected non-virtual destructor [S013]. 0 = any other option.

### L09-Q3
- subtopic: ST17
- type: explain
- difficulty: 2
- question: A logger must support "write to console" and "write nothing" behaviours. Compare implementing the choice as a **policy** template parameter (`Logger<ConsoleSink>`) with a **run-time strategy** (`std::function<void(std::string_view)>` member). Give one advantage of each and one typical pitfall of policy-based design.
- answer: Policy: the behaviour is chosen at compile time, calls can be inlined, no indirection or allocation, and a concept can check the policy's interface; it is a compile-time Strategy [S014]. Run-time strategy: the behaviour can be swapped while the program runs (e.g. from a config file), and all loggers share one type, so they fit in one container or one function parameter. Pitfall of policies: each combination is a distinct type (`Logger<ConsoleSink>` vs `Logger<NullSink>` are unrelated), and many orthogonal policies lead to combinatorial explosion and unreadable type names [S014].
- grading: 1 = one valid advantage of each side and the distinct-types / policy-explosion pitfall. 0.5 = only one side's advantage, or no pitfall. 0 = claims both are resolved at run time or that policies need virtual functions.

### L09-Q4
- subtopic: ST11
- type: mcq
- difficulty: 1
- question: Why is `std::pmr::vector<int>` a single type no matter which memory resource supplies its memory?
- options: A) Because pmr containers always allocate from the global heap and the resource is only a hint B) Because its allocator, `std::pmr::polymorphic_allocator<int>`, stores a pointer to a `memory_resource` and forwards allocations through virtual calls, so the strategy is chosen at run time C) Because `std::pmr::vector` is a type-erased wrapper like `std::any` that can hold any vector D) Because the resource is a template parameter that defaults to `new_delete_resource`
- answer: B
- grading: 1 = B [S012]. A is wrong (a monotonic resource over a stack buffer never touches the heap); C confuses pmr with type erasure of the container itself; D is the classic allocator design that pmr replaces (a template parameter would make the types differ). 0 = any other option.

### L09-Q5
- subtopic: ST11
- type: true-false
- difficulty: 2
- question: A `std::pmr::monotonic_buffer_resource` reuses memory that a container returns through `deallocate`, so a vector that grows many times inside it uses no more buffer than its final size.
- answer: False
- grading: 1 = False: a monotonic resource only bumps forward; `deallocate` does nothing and memory is released only when the resource is released or destroyed, so repeated growth wastes the old blocks (use `reserve`) [S012][S024]. 0.5 = False without the reason. 0 = True.

### L09-Q6
- subtopic: ST11
- type: exercise
- difficulty: 2
- language: cpp
- question: Make `values` take its memory from a 1024-byte stack buffer through a `std::pmr::monotonic_buffer_resource` whose upstream is `std::pmr::null_memory_resource()`, so any heap fallback would throw. Fill it with 1..10 and print the sum and the confirmation line exactly as shown.
- starter:
  ```cpp
  #include <array>
  #include <cstddef>
  #include <iostream>
  #include <memory_resource>
  #include <numeric>
  #include <vector>

  int main() {
      std::array<std::byte, 1024> buffer{};
      // TODO: a monotonic_buffer_resource over buffer with a null upstream
      std::pmr::vector<int> values;    // TODO: use the resource
      // TODO: push 1..10, print "sum: <sum>" and then "heap: not used"
  }
  ```
- expected:
  ```
  sum: 55
  heap: not used
  ```
- solution:
  ```cpp
  #include <array>
  #include <cstddef>
  #include <iostream>
  #include <memory_resource>
  #include <numeric>
  #include <vector>

  int main() {
      std::array<std::byte, 1024> buffer{};
      std::pmr::monotonic_buffer_resource arena{buffer.data(), buffer.size(),
                                                std::pmr::null_memory_resource()};
      std::pmr::vector<int> values{&arena};
      values.reserve(10);
      for (int i = 1; i <= 10; ++i) values.push_back(i);
      std::cout << "sum: " << std::accumulate(values.begin(), values.end(), 0) << '\n';
      std::cout << "heap: not used\n";
  }
  ```
- answer: Construct `std::pmr::monotonic_buffer_resource arena{buffer.data(), buffer.size(), std::pmr::null_memory_resource()};`, pass `&arena` to the vector's constructor, optionally `reserve(10)` (avoids wasted growth in a monotonic arena), push 1..10 and print the sum. The null upstream guarantees that reaching the final line means no heap allocation happened [S012][S024]. The resource is declared before the vector, so it outlives it.
- grading: 1 = resource over the stack buffer with null upstream, vector constructed with it, output matches, resource declared before the vector. 0.5 = output matches but the upstream is the default (heap fallback possible) or the vector does not use the resource. 0 = does not compile or wrong output.
