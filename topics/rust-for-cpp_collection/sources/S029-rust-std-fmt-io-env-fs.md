---
id: S029
title: "Rust std docs - std::fmt format parameters, std::env::args, std::io, std::fs::File"
authors: "The Rust Project"
type: docs
location: "https://doc.rust-lang.org/std/fmt/index.html ; https://doc.rust-lang.org/std/env/fn.args.html ; https://doc.rust-lang.org/std/io/index.html ; https://doc.rust-lang.org/std/fs/struct.File.html"
published: "stable docs, current with Rust 1.100.x"
accessed: 2026-12-11
reliability: A
license: "MIT OR Apache-2.0 (rust-lang/rust)."
subtopics: ["D03 Lab 1 (port a small C CLI tool)", "ST04 strings/slices", "ST15 io::Result and ?"]
---
## Overview
The std API pages Lab 1 (word counter / hex dump) needs (RR-004). Read through a page-summarizing fetch;
`fs::File` page read up to its last ~4.5k characters (not material here). Examples below are paraphrased.

## Key concepts
- **Format spec grammar** (std::fmt): `{[arg][:[[fill]align][sign]['#']['0'][width]['.' precision][type]]}`.
  Alignment `<` `^` `>`; default is left for non-numbers and right for numbers. `width$` / `name$` read the width from a
  `usize` argument; inline capture of a variable in scope (`{width}`) works.
- **Hex and friends**: `x`/`X` (LowerHex/UpperHex), `b`, `o`, `e`; `#` adds `0x`/`0b`/`0o`.
  `{:02x}` of 10 gives `0a`; `{:08x}` of 27 gives `0000001b`; `{:#010x}` of 27 gives `0x0000001b` (the prefix counts toward the width).
- **`0` flag**: for integers, zero-pads after the sign/prefix, counts the sign in the width, and overrides fill/alignment.
  So `{:08}` of -1 is `-0000001`. `#` does nothing for decimal. Precision is ignored on integers; on strings it truncates.
- **Debug alignment**: width/alignment is not reliably honored for `{:?}`; format to a String first.
- **`{{` / `}}`** escape braces; every argument must be used.
- **`env::args()`**: an iterator of `String`; the first item is conventionally the program path but may be anything.
  It **panics** during iteration on non-Unicode arguments; use `args_os` to avoid that. On Windows no glob expansion occurs
  (the C shell tool you are porting may rely on the shell doing it on Unix).
- **`std::io`**: `Read` (`read` may return fewer bytes than asked; 0 at EOF), `Write` (`write_all` for the full buffer),
  `BufRead` (`read_line`, `lines()` yielding `io::Result<String>`), `BufReader`/`BufWriter` for buffering,
  `io::Result<T>` = `Result<T, io::Error>` used with `?`. `BufWriter` flushes on drop but ignores errors then; call `flush()` when errors matter.
  `use std::io::prelude::*` brings the traits into scope.
- **`File`**: `File::open` (read-only, error if missing), `File::create` (truncates), closes on drop (close errors ignored;
  `sync_all()` surfaces them). Reads/writes are unbuffered: wrap in `BufReader`/`BufWriter`. For whole contents prefer
  `fs::read_to_string` / `fs::read`. This replaces C's explicit `fclose`: no leak, RAII like `std::ifstream` [C++: cpp-for-c-programmers/S006].
- UNVERIFIED on the fetched pages (reported by the fetch tool from general knowledge): stdout line buffering and needing
  `flush()` for a prompt; `stdin().lock()`; `read_line` keeping the trailing newline and returning `Ok(0)` at EOF. Check the
  `Stdin`/`Stdout` pages before testing these.

## Definitions
| Term | Definition |
|---|---|
| `Args` | Iterator over `String` command-line arguments from `env::args()`. |
| `io::Result<T>` | Alias for `Result<T, io::Error>`. |
| `BufRead` | Reader trait with buffered line helpers; `BufReader` adds it to any `Read`. |

## Worked examples
- Echo args: loop over `env::args()` printing each (std docs example). Hex dump row: format each byte with `{:02x}` and the offset with `{:08x}` (our own combination of the rules above).
- Read lines: `for line in BufReader::new(File::open(p)?).lines() { ... line? ... }` in a function returning `io::Result<()>`.

## Common misconceptions / pitfalls
- `{:08}` on a negative number has one fewer zero than on a positive one.
- Expecting `printf("%02x")` semantics on `char`: Rust formats the integer type given; cast `u8` bytes, no sign-extension surprise.
- Unbuffered `File` byte-at-a-time reads are slow, unlike buffered `FILE*`.

## Notable quotes
none.

## Conflicts with other sources
none found.

## Usefulness for teaching
Backs Lab 1's graded core (fmt specifiers on a const input) and its optional Cargo part (args/File/BufRead). Cited as [S029].
