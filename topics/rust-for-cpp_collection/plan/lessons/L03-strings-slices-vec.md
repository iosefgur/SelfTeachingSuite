---
id: L03
title: "Strings, slices, arrays and Vec (Lab 1: port a C tool)"
subtopics: [ST04, ST02, ST03]
minutes: 60
prerequisites: [L02]
---
# Strings, slices, arrays and Vec (Lab 1: port a C tool)

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **map** `std::string`, `std::string_view`, `const char*`, `std::span`, `std::array` and `std::vector` to `String`, `&str`, `&[T]`, `[T; N]` and `Vec<T>`;
- **explain** why Rust strings can't be indexed by integer and how to get bytes or characters instead;
- **choose** the borrowed type (`&str`, `&[T]`) for function parameters;
- **use** bounds-checked indexing and `get` and say what happens out of bounds;
- **port** a small C utility (word counter + hex dump) to idiomatic Rust.

## Theory

### `String` and `&str`
Rust has two main string types [S001, S005]:
- **`String`** owns a growable, heap-allocated buffer, like `std::string`.
- **`&str`** is a borrowed view of UTF-8 bytes someone else owns, like `std::string_view`, except it
  is **always valid UTF-8** [S001]. A string literal `"hi"` is a `&'static str`: a view into the
  program's read-only data.

The `&` means *borrow*: a reference that doesn't own. L05 covers the rules; for now, a borrow can't
outlive what it points to, and the compiler checks that.

What C and C++ habits no longer hold [S001, S018]:
- **No NUL terminator.** A `&str` is a pointer plus a length, a *fat pointer*; `len()` is the
  **byte** length, not the number of characters (`"élan".len()` is 5, probe-verified).
- **No integer indexing.** `s[0]` doesn't compile (E0277, "the type `str` cannot be indexed by
  `{integer}`", probe-verified), because byte 0 might be half of a multi-byte character. Ask for
  what you mean: `s.as_bytes()[0]` (a byte), `s.chars().next()` (the first `char`, a Unicode scalar
  value), or `s.chars().count()` (characters).
- **Byte-range slicing** `&s[0..2]` is allowed, but it must fall on character boundaries; otherwise it
  panics at run time (probe-verified with `&"élan"[0..1]`).
- Concatenate with `push_str`, `format!`, or `a + &b` (which moves `a`).

**Take `&str`, not `&String`, as a parameter.** A `&String` derefs to `&str`, so a `&str` parameter
accepts string literals, `String`s and sub-slices alike. Design Patterns lists this as the idiom
"use borrowed types for arguments" [S024]. It's the `std::string_view` parameter advice in C++.

▶ Check: L03-Q1

### Arrays and slices
- **`[T; N]`** is a fixed-size array whose length is part of the type, like `std::array<T, N>`. It's
  `Copy` if `T` is. It never decays to a pointer [S001].
- **`&[T]`** (and `&mut [T]`) is a **slice**: a fat pointer (data pointer + length) to a run of
  elements inside an array, a `Vec` or another slice. It's Rust's `std::span` [S004, S018].
  `&v[1..3]` borrows elements 1 and 2; `&v[..]` borrows all of them.
- **Indexing is bounds-checked.** `v[10]` on a 3-element collection panics (an "index out of bounds"
  panic) instead of reading past the end. If out-of-range is a normal outcome, use `v.get(i)`, which
  returns `Option<&T>`: `Some(&x)` or `None` [S001, S004]. Microsoft's best-practice chapter calls
  unchecked indexing something to avoid in favour of `get` and iterators [S004].

A function that only reads a sequence should take `&[T]`: it accepts `&array`, `&vec` and sub-slices,
just as a `std::span` parameter accepts any contiguous range.

▶ Check: L03-Q2

### `Vec<T>` and the container map
`Vec<T>` is `std::vector<T>`: a heap buffer with length and capacity, amortized O(1) `push`, and
O(n−i) insert/remove at index i [S027]. Create one with `Vec::new()`, `Vec::with_capacity(n)` or the
`vec![1, 2, 3]` macro. A `&Vec<T>` coerces to `&[T]`. Iterate with `for x in &v` (borrows each
element), `for x in &mut v` (mutable borrows) or `for x in v` (moves the elements out and consumes
the vector) [S005].

The rest of the STL maps directly [S004, S027]:

| C++ | Rust |
|---|---|
| `std::vector<T>` | `Vec<T>` |
| `std::array<T, N>` | `[T; N]` |
| `std::span<T>` | `&[T]` / `&mut [T]` |
| `std::deque<T>` | `VecDeque<T>` (a growable ring buffer) |
| `std::unordered_map` / `unordered_set` | `HashMap` / `HashSet` (SipHash by default; iteration order arbitrary) |
| `std::map` / `std::set` | `BTreeMap` / `BTreeSet` (sorted) |
| `std::priority_queue` | `BinaryHeap` (a max-heap) |
| `std::list` | `LinkedList`: "rarely right", per the std docs and S004 |

▶ Check: L03-Q3

### Formatting output for a port
The C utilities you'll port use `printf("%08zx", off)` and `printf("%02x ", byte)`. Rust's `format!`
and `println!` use `{}` placeholders with a format spec after a colon: `{:08x}` (hex, zero-padded to
8), `{:02x}`, `{:>8}` (right-aligned in 8 columns), `{:<47}` (left-aligned), `{:?}` (debug output).
The format string is checked at compile time against the arguments. That's the whole family of `printf`
format-string bugs gone (Microsoft's macros chapter covers format strings and `{name}` capture [S004]). The lab starter shows each spec it needs.

## Worked examples

### 1. Bytes, chars and borrowed parameters
```rust
fn count_vowels(text: &str) -> usize {
    let mut n = 0;
    for c in text.chars() {
        if matches!(c, 'a' | 'e' | 'i' | 'o' | 'u' | 'é') {
            n += 1;
        }
    }
    n
}

fn main() {
    let owned = String::from("élan vital");
    let literal = "rust";
    println!("bytes={} chars={}", owned.len(), owned.chars().count());
    println!("first char = {:?}", owned.chars().next());
    println!("first byte = {:#04x}", owned.as_bytes()[0]);
    // the same &str parameter takes a &String, a literal and a sub-slice
    println!("{} {} {}", count_vowels(&owned), count_vowels(literal), count_vowels(&owned[6..]));
}
```

### 2. Slices are spans
```rust
fn sum(xs: &[i32]) -> i32 {
    let mut total = 0;
    for x in xs {
        total += x;
    }
    total
}

fn main() {
    let arr = [1, 2, 3, 4, 5];
    let mut v = Vec::with_capacity(4);
    v.push(10);
    v.push(20);
    v.push(30);
    println!("{} {} {}", sum(&arr), sum(&v), sum(&arr[1..4]));
    println!("{:?} {:?}", v.get(1), v.get(7));
    let last = v[v.len() - 1]; // bounds-checked
    println!("last = {last}, len = {}", v.len());
}
```
Output: `15 60 9`, `Some(20) None`, `last = 30, len = 3`. Replace `v.len() - 1` by `7` in Try it to see the
out-of-bounds panic.

## Common misconceptions
- "`s.len()` counts characters." It counts bytes [S001].
- "`&str` is a `const char*`." It's a pointer + length, has no NUL, and is always UTF-8 [S001, S018].
- "`v[i]` out of bounds is UB like `operator[]`." It panics; use `get` for a fallible lookup [S004].
- "Pass `&String` / `&Vec<T>` to functions." Prefer `&str` / `&[T]` [S024].
- "A `VecDeque` is contiguous like a vector." Not necessarily: it's a ring buffer [S027].

## Summary
- `String` owns, `&str` borrows; both are UTF-8 with no NUL; `len()` is bytes.
- No integer indexing of strings (E0277); use `as_bytes()`, `chars()` or boundary-correct byte ranges.
- `[T; N]` = `std::array`, `&[T]` = `std::span`, `Vec<T>` = `std::vector`.
- Indexing is bounds-checked (panic); `get` returns an `Option`.
- Parameters take borrowed types: `&str`, `&[T]`.

## Lab 1: Port a C word counter and hex dump (~25 min)
The C program below counts lines, words and bytes like `wc`, then prints a 16-bytes-per-line hex dump.
Port it to idiomatic Rust in the L03-Q3 editor. The input is embedded as `const INPUT: &str`, so the
output is auto-gradable.

```text
/* wcdump.c */
#include <ctype.h>
#include <stdio.h>
#include <string.h>
static const char *INPUT = "Rust for C++\nprogrammers: hello, world!\n\tbye\n";
int main(void) {
    size_t lines = 0, words = 0, len = strlen(INPUT);
    int inword = 0;
    for (size_t i = 0; i < len; ++i) {
        unsigned char c = (unsigned char)INPUT[i];
        if (c == '\n') lines++;
        if (isspace(c)) inword = 0;
        else if (!inword) { inword = 1; words++; }
    }
    printf("%zu %zu %zu\n", lines, words, len);
    for (size_t off = 0; off < len; off += 16) {
        char hex[64] = "", ascii[17] = "";
        size_t n = len - off < 16 ? len - off : 16;
        for (size_t j = 0; j < n; ++j) {
            unsigned char c = (unsigned char)INPUT[off + j];
            sprintf(hex + strlen(hex), j ? " %02x" : "%02x", c);
            ascii[j] = isprint(c) ? c : '.';
        }
        printf("%08zx  %-47s  |%s|\n", off, hex, ascii);
    }
    return 0;
}
```

Rules for the port:
1. No index arithmetic for the dump: use `INPUT.as_bytes().chunks(16)` (an iterator over sub-slices of
   up to 16 bytes; iterators get their own lesson in L12) with a running offset.
2. Count words with `split_whitespace()` and lines by counting `b'\n'` bytes.
3. Build each hex line as a `String` (`push_str`, `format!`); print it with `{:<47}` for the padding.
4. A byte prints as itself in the ASCII column if it's a graphic ASCII character or a space
   (`b.is_ascii_graphic() || b == b' '`), else `.`.

**Optional evidence part (L03-Q4, Cargo):** in `%USERPROFILE%\rust-labs\lab-1` run `cargo new wcdump`,
paste your port into `src\main.rs`, and replace `INPUT` by the contents of a file named on the command
line: `let path = std::env::args().nth(1).expect("usage: wcdump <file>");` and
`let data = std::fs::read(&path).expect("cannot read file");` (a `Vec<u8>`; count words with
`String::from_utf8_lossy(&data).split_whitespace().count()`). Run
`cargo run --release -- Cargo.toml` and compare the first line with what you expect from the file. Clean up
afterwards with `Remove-Item -Recurse -Force $env:USERPROFILE\rust-labs\lab-1`.

## Check questions

### L03-Q1
- subtopic: ST04
- type: mcq
- difficulty: 1
- question: You port `size_t count_vowels(std::string_view text)` to Rust. Which parameter type is the idiomatic equivalent, accepting string literals, `String`s and sub-slices without copying?
- options: A) `text: String` B) `text: &String` C) `text: &str` D) `text: *const u8`
- answer: C
- grading: 1 = C. `&str` is the borrowed UTF-8 view like `std::string_view`, and `&String` coerces to it, so one signature takes every kind of string [S001, S024]. A takes ownership (the caller must give up or clone its string); B rejects literals and sub-slices; D is a raw pointer that needs `unsafe` (L16).

### L03-Q2
- subtopic: ST04
- type: explain
- difficulty: 2
- question: Edition 2024. Does this compile? If not, give the error code, explain why Rust refuses it when C++ `std::string::operator[]` would happily return a `char`, and show two ways to get "the first letter" depending on whether you want a byte or a character.
  ```text
  fn main() {
      let s = String::from("héllo");
      let c = s[0];
      println!("{c}");
  }
  ```
- answer: It doesn't compile: **E0277**, "the type `str` cannot be indexed by `{integer}`" (probe-verified). Rust strings are UTF-8, and a character can take several bytes (`é` is two), so "the element at index 0" is ambiguous and could split a character [S001, S005]. Options: `s.as_bytes()[0]` gives the first **byte** (`b'h'`, a `u8`); `s.chars().next()` gives the first **character** as `Option<char>` (`Some('h')`). Byte-range slices like `&s[0..1]` compile but panic unless they end on a character boundary.
- grading: 1 = E0277, the UTF-8/multi-byte reason, and both alternatives. 0.5 = reason and one alternative, or the code with only a vague reason. 0 = says it compiles and returns 'h'.

### L03-Q3
- subtopic: ST04
- type: exercise
- difficulty: 3
- language: rust
- question: **Lab 1 core.** Port `wcdump.c` (see the lab section) to idiomatic Rust following the four port rules. The program must print the counts line and the hex dump exactly as the C version does.
- starter:
  ```rust
  const INPUT: &str = "Rust for C++\nprogrammers: hello, world!\n\tbye\n";

  fn main() {
      let bytes = INPUT.as_bytes();
      // 1. counts: lines (b'\n'), words (split_whitespace), bytes (len)
      // println!("{lines} {words} {}", bytes.len());

      // 2. dump: for chunk in bytes.chunks(16) { ... }
      //    hex part: "{:02x}" per byte, separated by one space, padded with "{:<47}"
      //    line:     println!("{:08x}  {:<47}  |{}|", offset, hex, ascii);
      let _ = bytes;
  }
  ```
- expected:
  ```
  3 7 45
  00000000  52 75 73 74 20 66 6f 72 20 43 2b 2b 0a 70 72 6f  |Rust for C++.pro|
  00000010  67 72 61 6d 6d 65 72 73 3a 20 68 65 6c 6c 6f 2c  |grammers: hello,|
  00000020  20 77 6f 72 6c 64 21 0a 09 62 79 65 0a           | world!..bye.|
  ```
- solution:
  ```rust
  const INPUT: &str = "Rust for C++\nprogrammers: hello, world!\n\tbye\n";

  fn main() {
      let bytes = INPUT.as_bytes();
      let mut lines = 0;
      for &b in bytes {
          if b == b'\n' {
              lines += 1;
          }
      }
      let words = INPUT.split_whitespace().count();
      println!("{lines} {words} {}", bytes.len());

      let mut offset = 0;
      for chunk in bytes.chunks(16) {
          let mut hex = String::new();
          let mut ascii = String::new();
          for (j, &b) in chunk.iter().enumerate() {
              if j > 0 {
                  hex.push(' ');
              }
              hex.push_str(&format!("{b:02x}"));
              ascii.push(if b.is_ascii_graphic() || b == b' ' { b as char } else { '.' });
          }
          println!("{offset:08x}  {hex:<47}  |{ascii}|");
          offset += chunk.len();
      }
  }
  ```
- answer: Counting: `bytes.iter().filter(|&&b| b == b'\n').count()` or a loop; `split_whitespace().count()`; `bytes.len()`. Dump: `chunks(16)` yields `&[u8]` sub-slices (no index arithmetic, no buffer overrun possible), a `String` per line, `{:08x}`/`{:02x}`/`{:<47}` specs. `b as char` is fine for an ASCII byte [S001, S004].
- grading: 1 = exact output, slices/`chunks` instead of index arithmetic, no `unsafe`, no fixed-size char buffers. 0.5 = exact output but C-style index loops with manual bounds (`for off in (0..len).step_by(16)` plus slicing is acceptable for 1), or a small formatting difference. 0 = wrong counts or doesn't compile.

### L03-Q4
- subtopic: ST04
- type: exercise
- difficulty: 2
- question: **Lab 1 optional evidence.** Paste (a) the part of your `src\main.rs` that reads the file name and the file, (b) the output of `cargo run --release -- Cargo.toml` (counts line and the first two dump lines), (c) what `cargo run --release` prints with no argument. Then explain in 2–4 sentences how the `&str` vs `&[u8]` distinction showed up when the input came from a file instead of a string literal, and what replaces C's `argc`/`argv` checks.
- answer: (a) `std::env::args().nth(1)` (an `Option<String>`, the first argument after the program name) and `std::fs::read(&path)` returning bytes. (b) A counts line consistent with the file (a Cargo.toml has a handful of lines, ~10 words, ~80 bytes) and dump lines starting `00000000  5b 70 61 63 6b 61 67 65 5d` (`[package]`). (c) The `expect` message as a panic (exit code 101) instead of a crash or garbage. Interpretation: a file is arbitrary bytes, not guaranteed UTF-8, so the dump works on `&[u8]` and words need a lossy (or checked) UTF-8 conversion first; `args().nth(1)` returns an `Option`, so "argument missing" must be handled, unlike reading `argv[1]` unchecked [S001, S005].
- grading: Lab rubric. 1 = all three items consistent with each other and the file, plus the bytes-vs-UTF-8 point and the Option/argv point. 0.5 = items present but interpretation missing or partly wrong. 0 = missing or inconsistent output (e.g. dump bytes that don't spell the file's first characters).
