---
id: L17
title: "FFI and interop: calling C, being called by C, and where C++ fits"
subtopics: [ST22]
minutes: 75
prerequisites: [L16]
---
# FFI and interop: calling C, being called by C, and where C++ fits

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **declare** C functions in edition-2024 `unsafe extern "C"` blocks, marking trivially safe ones as `safe fn`;
- **lay out** shared data with `#[repr(C)]` (and know `repr(transparent)` and `repr(u8)`);
- **convert** strings at the boundary with `CStr`, `CString` and `c"…"` literals;
- **pass** Rust callbacks to C, and use `Option<extern "C" fn>` for nullable function pointers;
- **export** Rust functions to C with `#[unsafe(no_mangle)] pub extern "C" fn`, and link both directions with MSVC (Lab 4);
- **choose** between hand-written FFI, bindgen, cbindgen and cxx, and explain why Rust can't move C++ objects.

## Theory

### Declaring foreign functions (edition 2024)
```text
unsafe extern "C" {
    fn strlen(s: *const c_char) -> usize;   // unsafe to call (the default)
    safe fn labs(x: c_long) -> c_long;      // you assert it's safe for every input
}
```
- The block itself is `unsafe extern`, because **you** promise the signatures match the C side; the
  compiler can't check a header it never sees [S011, S016]. In edition 2024, plain `extern "C" { … }`
  is rejected with "extern blocks must be unsafe" (no E-code, probe-verified). Older code and many
  tutorials still use the 2021 form [S003], so read it, but don't write it.
- Items are `unsafe fn` by default, so calling them needs `unsafe { }` (E0133). Marking an item
  `safe fn` makes calls ordinary. Do it only when no argument value can cause UB, as for `abs` and
  `labs` (Rust 1.82) [S011, S012].
- Use the C type aliases from `std::ffi` (`c_int`, `c_long`, `c_char`, `c_void`). `c_long` is 32-bit
  on Windows and 64-bit on Linux, exactly like C's `long` [S009].
- Libraries other than the C runtime are linked with `#[link(name = "foo")]` or from `build.rs`
  (`cargo:rustc-link-lib`, Lab 4) [S016].

### Data across the boundary: `repr`
- `#[repr(C)]`: fields in declaration order with C alignment and padding, so the layout is defined by
  the Reference [S010]. `{u8, u32, u8}` is **12** bytes (probe-verified), and that's guaranteed, unlike
  the default `repr(Rust)` (L07).
- `#[repr(transparent)]`: a single-field newtype with exactly its field's ABI, so you can pass
  `Meters(f64)` where C expects a `double` [S010].
- `#[repr(u8)]` / `#[repr(i32)]` on a field-less enum fixes the tag type. But a C function can
  return a value that isn't a valid variant, which would be UB for a Rust enum. Receive C enums as
  integers and convert with `TryFrom` [S010, S016].
- Function pointers can't be null in Rust. A nullable C callback is
  `Option<extern "C" fn(…) -> …>`, which has the same size as the pointer thanks to the null-pointer
  optimization [S016, S009].

### Strings: `CStr`, `CString`, `c"…"`
Rust strings aren't NUL-terminated, and a `&str` may contain interior NULs [S003, S016]:

| Direction | Type | C++ analogue |
|---|---|---|
| C gives you a `char*` | `unsafe { CStr::from_ptr(p) }` → `&CStr` (borrowed) → `.to_str()` (UTF-8 check) | `std::string_view(p)` |
| You need a `char*` for C | `CString::new(text)?` (fails on an interior NUL) → `.as_ptr()` | `std::string::c_str()` |
| Literal | `c"hello"`: a `&'static CStr` (Rust 1.77) | `"hello"` |

`String::as_ptr()` returns `*const u8`, not `*const c_char`, and there's no terminating NUL, so
passing it to C is a type error (E0308, probe-verified) and would be a bug anyway. Keep a `CString`
alive while C uses its pointer. `CString::new(s).unwrap().as_ptr()` in one expression dangles at the
end of the statement [S016].

▶ Check: L17-Q1, L17-Q2

### Callbacks and exports
- A Rust `extern "C" fn` has the C calling convention and can be handed to C as a function pointer,
  e.g. a `qsort` comparator. C then calls back into Rust [S016, S002].
- **Exporting** to C: `#[unsafe(no_mangle)] pub extern "C" fn rust_sum(…)`. The attribute is
  `unsafe(...)` in edition 2024, because an unmangled symbol can clash with another symbol of the same
  name. The 2021 form `#[no_mangle]` fails with "unsafe attribute used without unsafe" (no E-code,
  probe-verified) [S011]. Build the crate as `crate-type = ["staticlib"]` (or `cdylib`) and write or
  generate a C header for it.
- **Panics must not unwind through `extern "C"`.** Use the `"C-unwind"` ABI when a Rust panic or a C++
  exception may cross the boundary, or catch the panic at the boundary [S016].

### C++: what changes
- C++ has no stable ABI for classes, templates or exceptions, so plain FFI talks to C++ only through
  `extern "C"` shims [S002, S019].
- **Every Rust move is a `memcpy`.** C++ objects may hold pointers to themselves and have move
  constructors with side effects, so Rust code **can't move a C++ object by value**. Keep it on the C++
  heap behind a `UniquePtr`, or pin it [S002]. That's also why `cxx` refuses `CxxString` and
  `CxxVector` by value [S019].
- **Which tool:**
  - **bindgen** generates Rust declarations from C (or simple C++) headers. It needs libclang (LLVM)
    [S020].
  - **cbindgen** generates a C/C++ header from your `extern "C"` Rust API.
  - **cxx** defines one safe bridge module for both sides, with mapped types such as
    `UniquePtr<T>` ↔ `std::unique_ptr<T>`, `rust::String`, `CxxVector` [S019]. This is the approach
    Chromium and Android use [S002].
  - All three are crates or external tools, so this course covers them as concepts only.

▶ Check: L17-Q3

## Worked examples

### 1. Lab 4 core: the C runtime from the Run button
```rust
use std::ffi::{c_char, c_int, c_long, c_void, CStr};
use std::mem::size_of;

unsafe extern "C" {
    safe fn labs(x: c_long) -> c_long; // no input can cause UB, so callers need no unsafe
    fn abs(x: c_int) -> c_int;
    fn strlen(s: *const c_char) -> usize;
    fn qsort(
        base: *mut c_void,
        n: usize,
        size: usize,
        cmp: Option<unsafe extern "C" fn(*const c_void, *const c_void) -> c_int>,
    );
}

extern "C" fn cmp_i32(a: *const c_void, b: *const c_void) -> c_int {
    // SAFETY: qsort passes pointers to elements of the i32 array we gave it.
    let (x, y) = unsafe { (*(a as *const i32), *(b as *const i32)) };
    x.cmp(&y) as c_int
}

#[repr(C)]
struct Header {
    tag: u8,
    len: u32,
    flags: u8,
}

fn main() {
    println!("{}", labs(-123));
    // SAFETY: abs is defined for this value (not INT_MIN).
    println!("{}", unsafe { abs(-7) });
    let s = c"hello";
    // SAFETY: c"..." literals are NUL-terminated and 'static.
    println!("{}", unsafe { strlen(s.as_ptr()) });
    println!("{:?}", CStr::from_bytes_with_nul(b"hi\0").map(|c| c.to_str()));

    let mut v = [5i32, -1, 3, 0];
    // SAFETY: base, count and size describe `v`; cmp_i32 reads i32s only.
    unsafe { qsort(v.as_mut_ptr().cast(), v.len(), size_of::<i32>(), Some(cmp_i32)) };
    println!("{:?}", v);

    let h = Header { tag: 1, len: 2, flags: 3 };
    println!("repr(C) size = {} (fields {} {} {})", size_of::<Header>(), h.tag, h.len, h.flags);
}
```
The comparator is a safe `extern "C" fn`. It coerces to the `unsafe extern "C" fn` pointer type
`qsort` expects. `labs` is declared `safe`, so it's called without `unsafe`.

### 2. Strings both ways and a nullable callback
```rust
use std::ffi::{c_char, c_int, CStr, CString};

unsafe extern "C" {
    fn atoi(s: *const c_char) -> c_int;
    safe fn toupper(c: c_int) -> c_int;
}

type Callback = Option<extern "C" fn(c_int) -> c_int>;

extern "C" fn triple(x: c_int) -> c_int {
    x * 3
}

fn call_maybe(cb: Callback, x: c_int) -> c_int {
    match cb {
        Some(f) => f(x),
        None => x, // a NULL function pointer from C arrives as None
    }
}

fn parse_c(text: &str) -> Option<i32> {
    let c = CString::new(text).ok()?; // fails if `text` contains a NUL byte
    // SAFETY: `c` is NUL-terminated and lives until the end of this function.
    Some(unsafe { atoi(c.as_ptr()) })
}

fn shout(s: &CStr) -> String {
    s.to_bytes().iter().map(|&b| toupper(b as c_int) as u8 as char).collect()
}

fn main() {
    println!("{:?} {:?} {:?}", parse_c("42"), parse_c("17abc"), parse_c("a\0b"));
    println!("{} {}", call_maybe(Some(triple), 5), call_maybe(None, 5));
    println!("{}", shout(c"ffi ok"));
}
```

## Lab 4: linking C and Rust with MSVC (25 min)
The **runnable core** is worked example 1: run it, then change it in check question L17-Q3. The
**evidence part** needs the *x64 Native Tools Command Prompt for VS* (for `cl.exe` and `lib.exe`).
Work in `%USERPROFILE%\rust-labs\lab-4`.

**(a) C → Rust, linked from `build.rs`, std only.**
1. `cargo new c2rust`, then create `csrc\mathc.c` containing:
   - `int add_c(int a, int b) { return a + b; }`
   - `int apply_c(int (*f)(int), int x) { return f(x) * 10; }`
2. In `csrc`: `cl /nologo /c /MD mathc.c`, then `lib /nologo mathc.obj` (this gives `mathc.lib`).
   `/MD` selects the same C runtime that Rust links. Without it the build still works, but shows the
   linker warning LNK4098 about `LIBCMT` (observed).
3. `build.rs`:
   ```text
   fn main() {
       let dir = std::env::var("CARGO_MANIFEST_DIR").unwrap();
       println!("cargo:rustc-link-search=native={dir}/csrc");
       println!("cargo:rustc-link-lib=static=mathc");
   }
   ```
4. In `main.rs`:
   - declare `unsafe extern "C" { safe fn add_c(a: c_int, b: c_int) -> c_int; fn apply_c(f: extern "C" fn(c_int) -> c_int, x: c_int) -> c_int; }`;
   - pass `extern "C" fn plus_one(x: c_int) -> c_int`;
   - print `add_c(2, 3)` and `apply_c(plus_one, 4)`.

   `cargo run` prints `add_c(2, 3) = 5` and `apply_c(plus_one, 4) = 50` (observed).

**(b) Rust → C, a static library linked into a C program.**
1. `cargo new --lib rust2c`; add `[lib] crate-type = ["staticlib"]` to `Cargo.toml`.
2. In `lib.rs`: `#[unsafe(no_mangle)] pub unsafe extern "C" fn rust_sum(p: *const i32, n: usize) -> i32`,
   with a `# Safety` doc and a body that builds a slice with `std::slice::from_raw_parts` and sums it.
3. `cargo build --release`, then `cargo rustc --release -- --print native-static-libs`. This prints the
   system libraries the static library needs (observed: `kernel32.lib ntdll.lib userenv.lib ws2_32.lib
   dbghelp.lib synchronization.lib /defaultlib:msvcrt`).
4. Write `main.c`, which declares `int rust_sum(const int* p, size_t n);` and prints the sum of
   `{1, 2, 3, 4}`. Then build it:
   `cl /nologo /MD main.c target\release\rust2c.lib <those libs> /Fe:main.exe`.
   Running `main.exe` prints `rust_sum = 10` (observed).

Answer in L17-Q4.

## Common misconceptions
- "`extern \"C\" { }` is still fine in 2024." It's rejected: "extern blocks must be unsafe" [S011].
- "A `&str` can be passed to C as a `char*`." It's not NUL-terminated and may contain NULs; use `CString` or `c"…"` [S016].
- "`#[repr(C)]` and the default layout are the same." Only `repr(C)` is defined to match C [S010].
- "A Rust panic propagates through C frames like an exception." Not through `extern "C"`; use `"C-unwind"` or catch it [S016].
- "Rust can hold a `std::string` by value." Rust moves are `memcpy`s; C++ objects stay behind pointers (`UniquePtr`, `CxxString` by reference) [S002, S019].

## Summary
- Edition 2024: `unsafe extern "C" { … }` with optional `safe fn` items; `#[unsafe(no_mangle)]` for exports.
- `repr(C)` for shared structs, `repr(transparent)` for newtypes, integers for incoming C enums.
- `CStr` borrows C strings, `CString` owns NUL-terminated ones, `c"…"` literals are `&'static CStr`.
- Callbacks are `extern "C" fn`s; nullable ones are `Option<extern "C" fn>`; unwinding needs `"C-unwind"`.
- Link C into Rust from `build.rs`; link Rust into C as a `staticlib` with the printed native libs. bindgen, cbindgen and cxx are the tools at scale.

## Check questions

### L17-Q1
- subtopic: ST22
- type: mcq
- difficulty: 1
- question: Edition 2024. An older tutorial declares `extern "C" { fn abs(x: i32) -> i32; }`. What happens when you compile it today, and what do you write instead?
- options: A) It compiles; edition 2024 changed nothing about FFI B) It's rejected with "extern blocks must be unsafe" (no E-code); write `unsafe extern "C" { … }`, optionally marking `abs` as `safe fn` C) It's E0133; wrap the block in `unsafe { }` D) It compiles, but calling `abs` now needs `#[unsafe(no_mangle)]`
- answer: B
- grading: 1 = B: edition 2024 requires `unsafe extern`, because the declarations are unchecked promises (probe-verified; the same code compiles under 2021) [S011]. C is the error for *calling* an unsafe function outside `unsafe`. D confuses imports with exports.

### L17-Q2
- subtopic: ST22
- type: true-false
- difficulty: 2
- question: To pass the Rust string `name: String` to a C function taking `const char*`, writing `name.as_ptr()` is correct, because Rust strings are stored like C strings.
- answer: False
- grading: 1 = False: a `String` has no terminating NUL and may contain interior NULs; `as_ptr()` gives `*const u8`, so passing it where `*const c_char` is expected doesn't even type-check (E0308, probe-verified). Use `let c = CString::new(name)?;` and pass `c.as_ptr()` while `c` is alive [S016, S003]. 0 = True.

### L17-Q3
- subtopic: ST22
- type: exercise
- difficulty: 2
- language: rust
- question: Lab 4 core. Using only the C runtime: declare `labs` as a `safe fn` and `abs`, `strlen` and `qsort` as unsafe items in one `unsafe extern "C"` block. Sort `[9, -4, 7, 0, -4]` with `qsort` and an `extern "C"` comparator that sorts in **descending** order. Print `labs(-40) + abs(-2)`, the `strlen` of `c"rustacean"`, the sorted array, and the size of `#[repr(C)] struct Rec { a: u8, b: u16, c: u8 }`.
- starter:
  ```rust
  use std::ffi::{c_char, c_int, c_long, c_void};
  use std::mem::size_of;

  // unsafe extern "C" { safe fn labs ...; fn abs ...; fn strlen ...; fn qsort ...; }

  // extern "C" fn desc(a: *const c_void, b: *const c_void) -> c_int

  #[repr(C)]
  struct Rec {
      a: u8,
      b: u16,
      c: u8,
  }

  fn main() {
      // print labs(-40) + abs(-2) as i64, strlen(c"rustacean"), the sorted array, size_of::<Rec>()
  }
  ```
- expected:
  ```
  42
  9
  [9, 7, 0, -4, -4]
  6
  ```
- solution:
  ```rust
  use std::ffi::{c_char, c_int, c_long, c_void};
  use std::mem::size_of;

  unsafe extern "C" {
      safe fn labs(x: c_long) -> c_long;
      fn abs(x: c_int) -> c_int;
      fn strlen(s: *const c_char) -> usize;
      fn qsort(
          base: *mut c_void,
          n: usize,
          size: usize,
          cmp: Option<unsafe extern "C" fn(*const c_void, *const c_void) -> c_int>,
      );
  }

  extern "C" fn desc(a: *const c_void, b: *const c_void) -> c_int {
      // SAFETY: qsort passes pointers to elements of our i32 array.
      let (x, y) = unsafe { (*(a as *const i32), *(b as *const i32)) };
      y.cmp(&x) as c_int
  }

  #[repr(C)]
  #[allow(dead_code)] // only the layout matters here
  struct Rec {
      a: u8,
      b: u16,
      c: u8,
  }

  fn main() {
      // SAFETY: abs is defined for -2.
      println!("{}", labs(-40) as i64 + unsafe { abs(-2) } as i64);
      // SAFETY: c"..." is NUL-terminated.
      println!("{}", unsafe { strlen(c"rustacean".as_ptr()) });
      let mut v = [9i32, -4, 7, 0, -4];
      // SAFETY: base, count and element size describe `v`; desc reads i32s only.
      unsafe { qsort(v.as_mut_ptr().cast(), v.len(), size_of::<i32>(), Some(desc)) };
      println!("{:?}", v);
      println!("{}", size_of::<Rec>());
  }
  ```
- answer: `labs` is callable without `unsafe` because it's declared `safe fn`; `abs` and `strlen` aren't [S011]. Descending order is the reversed comparison `y.cmp(&x)`. `repr(C)` `{u8, u16, u8}` = 1 + 1 padding + 2 + 1 + 1 tail padding = 6 bytes, defined by the C layout rules [S010].
- grading: 1 = exact output with `unsafe extern`, a `safe fn`, an `extern "C"` comparator, `repr(C)`. 0.5 = exact output but sorted in Rust (`sort_by`) instead of `qsort`, or missing `safe fn`. 0 = wrong output or doesn't compile.

### L17-Q4
- subtopic: ST22
- type: exercise
- difficulty: 3
- question: Lab 4 evidence. Paste (a) your `build.rs`, the `cl`/`lib` commands and the `cargo run` output of `c2rust`, and (b) `rust2c`'s `lib.rs`, the `--print native-static-libs` line, the `cl` link command and `main.exe`'s output. Then explain in 3–5 sentences: what `cargo:rustc-link-lib=static=mathc` and `rustc-link-search` tell Cargo; why the export needs `#[unsafe(no_mangle)]` and `extern "C"`; why the C program needs the extra system libraries; and why `/MD` matters.
- answer: (a) `build.rs` printing `cargo:rustc-link-search=native=<dir>/csrc` and `cargo:rustc-link-lib=static=mathc`; `cl /c /MD mathc.c` + `lib mathc.obj`; output `add_c(2, 3) = 5`, `apply_c(plus_one, 4) = 50`. (b) `#[unsafe(no_mangle)] pub unsafe extern "C" fn rust_sum(p: *const i32, n: usize) -> i32` with a `# Safety` doc; a `native-static-libs:` line listing `kernel32.lib ntdll.lib userenv.lib ws2_32.lib …`; `cl /MD main.c target\release\rust2c.lib …`; output `rust_sum = 10`. Interpretation: the link-search line adds a library directory and the link-lib line links `mathc.lib` statically into the Rust binary [S016]. `extern "C"` fixes the calling convention and `no_mangle` keeps the symbol name `rust_sum` for the C linker; it's an `unsafe` attribute in 2024 because it can clash with other symbols [S011]. A staticlib contains Rust's std, which depends on Windows system libraries that the C link must name. `/MD` matches the dynamic C runtime Rust uses, avoiding the LNK4098 `LIBCMT` conflict.
- grading: Lab rubric (lesson_specs.md). 1 = both parts with consistent commands and outputs, and the four explanations. 0.5 = one part missing, or explanations incomplete. 0 = no evidence or outputs that don't match the code.
