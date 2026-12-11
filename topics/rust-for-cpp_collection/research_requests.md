# Research requests — rust-for-cpp

Format: see `.claude/skills/source-research/SKILL.md` §5. Handle open requests oldest first. Never delete a
request; only change its `status`.

## RR-001
status: done
requested_by: topic-researcher
subtopic: D04 Drop order; D07 smart pointers; D10 concepts vs traits; D03 moves (C++ side of comparisons)
need: "Authoritative C++ citations (cppreference or the working draft) for the C++ facts the lessons compare against: (a) non-static members are destroyed in reverse declaration order; (b) C++20 concepts constrain a template's interface but the body is still checked only at instantiation; (c) std::shared_ptr's control-block reference count is updated atomically (thread-safe), so it isn't a plain analogue of Rust's non-atomic Rc; (d) C++17 guaranteed copy elision vs NRVO; (e) the 'valid but unspecified' moved-from state of std library types. First check whether topics/cpp-for-c-programmers_collection or topics/cpp-concurrency_collection already hold suitable cppreference sources (cite them by path rather than duplicating)."
resolution: "(a), (d), (e): S028 (cppreference destructor, copy elision, std::move pages; fetched 2026-12-11, summarized via fetch, rated B). (b), (c): by path cpp-for-c-programmers/S010, S023, S007. Recommended: confirm member order with a one-file MSVC test before grading it."
analyst_note: "topic-analyst 2026-12-04: (b) and (c) are answered by path: cpp-for-c-programmers/S010 (concepts: call-site diagnostics) + S023 (no code until instantiation); cpp-for-c-programmers/S007 (shared_ptr counts are atomic). Also usable by path: S006 (RAII, rule of 3/5/0), S008 (iterator invalidation), S011, S012, S014, S027, S031; cpp-concurrency/S006, S011 (memory model). Still needed, NON-BLOCKING: (a) members destroyed in reverse declaration order (S006 covers it only for a throwing constructor / reverse order of acquisition), (d) C++17 guaranteed copy elision vs NRVO, (e) the valid-but-unspecified moved-from state of std library types. One cppreference summary (destructor page; copy elision page; std::move / moved-from note in the library requirements) is enough. Until then these three are prose-only, never tested."

## RR-002
status: done
requested_by: topic-researcher
subtopic: D18 Capstone (port an LRU cache or ring buffer)
need: "std docs for VecDeque (ring-buffer semantics, capacity, push/pop at both ends) and HashMap/entry API; plus one open source showing an index- or arena-based doubly-linked structure in safe Rust (e.g. an LRU built on Vec + indices or VecDeque + HashMap) to back the capstone design. Only needed once the analyst picks the component."
resolution: "S027 (std docs); S003, S015 (arena/index)"
analyst_note: "topic-analyst 2026-12-04: component chosen = fixed-capacity ring buffer (std-only, auto-graded); optional stretch = LRU cache on HashMap + an index arena. Synthesis accepted. Still wanted, NON-BLOCKING (before L18 is written): std docs for VecDeque (ring-buffer semantics, capacity, push/pop at both ends) and HashMap entry API; the arena/index source is already covered by S003 case study 2 and S015."
resolution_note: "topic-study-programmer 2026-12-04: std docs added as S027 (std::collections overview + VecDeque + HashMap). The arena/index part stays covered by S003 case study 2 and S015."

## RR-003
status: done
requested_by: topic-researcher
subtopic: D14 Performance ("show the assembly / zero overhead" tip)
need: "An authoritative source on (a) benchmarking in stable Rust (cargo bench status on stable; criterion crate docs) and (b) inspecting generated assembly (rustc --emit asm, Compiler Explorer support for Rust) to support the outline's 'show the assembly/memory layout' teaching tip on MSVC. size_of-based demos are already covered by S009/S010."
resolution: ""
analyst_note: "topic-analyst 2026-12-04: decided without new sources. Zero overhead is shown with guaranteed size_of comparisons in the Run button (S009/S010) plus an optional --emit asm evidence step (probe: Option<&u64> compiles to a single null test). Benchmarking is concept-only: #[bench] needs nightly (E0554 probed on stable), criterion is a crate; no timing is ever graded. The remaining citation need (rustc command-line and codegen options) moved to RR-005."

## RR-004
status: done
requested_by: topic-researcher
subtopic: D03 Lab 1 (port a small C CLI tool: word counter or hex dump)
need: "Summaries of the std APIs Lab 1 needs: std::env::args, std::io::{stdin, Read, BufRead, Write}, std::fs::File, formatting with {:02x}/{:08x} and width/alignment (std::fmt). Book ch. 12 (I/O project) and Rust By Example std_misc are candidate sources. Low priority: the lab can be written from the std docs directly."
resolution: "S029 (std::fmt, env::args, io, fs::File). Not covered by a page read: stdin/stdout flush and read_line details (marked UNVERIFIED in S029)."
analyst_note: "topic-analyst 2026-12-04: NON-BLOCKING. Lab 1's graded core embeds its input as const INPUT, so it needs only slices, iterators and std::fmt width/hex specifiers ({:08x}, {:02x}, {:>8}); env::args / File / BufRead appear only in the optional Cargo evidence part. A std::fmt summary is the most useful piece if the researcher does this."

## RR-005
status: done
requested_by: topic-analyst
subtopic: ST02 overflow in the Run button; ST09 assembly evidence; ST19 profiles
need: "The rustc book pages 'Command-line arguments' (--emit asm, --edition, -o) and 'Codegen options' (-C opt-level, -C debug-assertions with its default 'on when opt-level is 0', -C overflow-checks defaulting to debug-assertions). They back two probe-verified facts the lessons state: the Study App Run button (rustc -C opt-level=0) panics on overflow, and `--emit asm` shows the generated code. NON-BLOCKING: until then cite the probe (index.md, Analyst decisions) plus S021 for the Cargo-profile side."
resolution: "S026 (rustc book: Command-line Arguments + Codegen Options, fetched 2026-12-04 by topic-study-programmer)"
