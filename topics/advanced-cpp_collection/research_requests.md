# Research requests - Advanced C++

(No requests yet. topic-analyst: add `## RR-001` blocks below in the standard format: status, requested_by, subtopic, need, resolution.)

## RR-001
status: done
requested_by: topic-analyst
subtopic: ST14 Creational patterns (singleton)
need: "A docs source (e.g. cppreference 'Storage duration' / static local variables, or the standard wording) stating that initialization of a function-local static is thread-safe since C++11 (magic statics), plus the MSVC note if any (/Zc:threadSafeInit). Course proceeds without it: L08 marks the claim [unsourced] and does not test it."
resolution: "S025 (cppreference + MSVC /Zc:threadSafeInit)"

## RR-002
status: done
requested_by: topic-analyst
subtopic: ST13 API design (pimpl/ABI, strong types)
need: "1-2 authoritative sources independent of S013/S014: (a) cppreference 'PImpl' page or similar on pimpl costs/benefits including ABI stability of a library's public classes; (b) an article or docs page on strong types (wrapper types for units/IDs) with a worked example. Course proceeds without it: ABI stability stays [unsourced] and untested in L07."
resolution: "S026 (pimpl/ABI), S027 (strong types)"

## RR-003
status: done
requested_by: topic-analyst
subtopic: ST16 Behavioural patterns (observer lifetime)
need: "One reliable source (docs, book excerpt or expert article; not a repo README) on observer/signal-slot lifetime problems in C++: dangling observers, unsubscribe on destruction (RAII connection/token), weak_ptr-based observers. S004/S005 READMEs are the only current support. Course proceeds: L08 teaches the RAII token from S005 ideas; no item tests weak_ptr details."
resolution: "S028, S029, S030 (S030 reliability C)"

## RR-004
status: done
requested_by: topic-analyst
subtopic: ST17 C++ idioms (ScopeGuard)
need: "A second source for ScopeGuard beyond S006 file names and S013 E.19: e.g. GSL final_action documentation, or Alexandrescu/Marginean's original ScopeGuard article (Dr. Dobb's, 2000) summarised, covering dismiss/commit and exception-safety use. Course proceeds: L09 cites S013 E.19 for the tested claims."
resolution: "S031 (original article), S032 (GSL/TS/Boost.Scope)"

## RR-005
status: done
requested_by: topic-analyst (L08 writer)
subtopic: ST14 Creational patterns (builder vs designated initializers)
need: "A docs source (e.g. cppreference 'Aggregate initialization', designated initializers section) for C++20 designated initializers: aggregates only, designators in declaration order, omitted members use default member initializers. L08 marks these rules [unsourced] (<!-- S017+ pending --> comment) and its checks do not test them; note that the Q-L08 quiz plans a builder-vs-designated-initializers item."
resolution: "S033"

## RR-006
status: done
requested_by: topic-analyst (L01 writer)
subtopic: ST01 Value categories and move semantics (returning an X&& parameter)
need: "A source (cppreference 'return statement' / automatic move from local variables and parameters, or the P1825R0 'More implicit moves' paper) confirming that since C++20 `return w;` moves implicitly when `w` is an rvalue-reference parameter. S007 states std::move is needed there (pre-C++20 rule). Course proceeds: L01 section 3 marks the C++20 behaviour [unsourced], keeps `return std::move(w);` as correct, and no item tests it."
resolution: "S034"
