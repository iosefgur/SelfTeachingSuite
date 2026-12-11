# C++ for C programmers — Research Requests

Requests are appended here by `topic-analyst` using the `source-research` skill format
(`## RR-###`, `status`, `requested_by`, `subtopic`, `need`, `resolution`).
`topic-researcher` handles them oldest first and only changes their status — requests are never deleted.

<!-- No requests yet. -->

## RR-001
status: done
requested_by: topic-analyst
subtopic: ST16 Compilation model & C interop (also ST15)
need: "C ABI & layout for C/C++ interop: standard-layout and trivially-copyable types (cppreference type traits / Core Guidelines), which C++ structs can be shared with C, and the rule that exceptions must not propagate through C frames (extern \"C\" + noexcept). 1–2 authoritative sources with a worked example. Course proceeds without it (flagged [unsourced], untested in L13)."
resolution: "S033 (standard-layout, trivially copyable, layout rules, exceptions at extern \"C\" boundary). Caveats: no page explicitly states standard-layout == C struct ABI; 'exception into C = UB' rests on Microsoft guidance plus noexcept->terminate, ISO text not read."

## RR-002
status: done
requested_by: topic-analyst
subtopic: ST15 UB, aliasing, lifetime & detection tools
need: "MSVC warning/sanitizer flags (/W4, /permissive-, /fsanitize=address, /analyze) from Microsoft Learn, and clang-tidy cppcoreguidelines-*/modernize-* checks from the clang-tidy docs. Course proceeds with GCC/Clang flags only."
resolution: "S034 (MSVC /W4, /permissive-, /fsanitize=address, /analyze; clang-tidy check families, first ~25 cppcoreguidelines-/modernize- names only)."

## RR-003
status: done
requested_by: topic-analyst
subtopic: ST12 Inheritance, virtual functions & vtables
need: "A-rated corroboration of devirtualization behaviour (final, internal linkage, LTO/whole-program, speculative devirtualization) — e.g. GCC/Clang docs for -fdevirtualize, -fwhole-program-vtables. S030 is C-rated (2021). Course teaches it qualitatively only."
resolution: "S035 (GCC -fdevirtualize, -fdevirtualize-speculatively, -fwhole-program, -flto; Clang LTO Visibility). Caveat: Clang -fwhole-program-vtables flag text itself not found in pages read; final/internal linkage via S029 + S035."

## RR-004
status: done
requested_by: topic-analyst
subtopic: ST08 Strings / ST09 Containers & span / ST10 Algorithms
need: "cppreference std::basic_string (core API: find, substr, append, c_str, SSO not required), std::span (construction, subspan, dynamic vs static extent, worked example), and the algorithms/ranges overview page. Course keeps string API minimal and ranges untested."
resolution: "S036 (std::basic_string, span, algorithms, ranges). Caveat: span constructor list not on the fetched page."

## RR-005
status: done
requested_by: topic-analyst (L04 writer)
subtopic: ST05 Classes & RAII
need: "Source for default member access and default base-class access: `class` defaults to private, `struct` to public (cppreference 'Access specifiers' / 'Classes'). L04 states it as [unsourced] and does not test it."
resolution: "S037"

## RR-006
status: done
requested_by: topic-analyst (L07/L08 writer)
subtopic: ST08 Strings / ST10 Algorithms
need: "Sources for: (a) the pointer from std::string::c_str()/data() is invalidated by non-const operations on the string; (b) function objects/lambdas let the compiler see the call target (inlining) vs function pointers. Both are [unsourced] in L07/L08 and not tested."
resolution: "(a) S036 c_str invalidation rule; (b) S038 - Core Guidelines T.40 (performance) and A Tour of C++ 3rd ed. §7.3.2 (inlining a simple function object is simple; cheaper than an indirect call)."
