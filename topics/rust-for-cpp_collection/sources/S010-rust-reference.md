---
id: S010
title: "The Rust Reference - Type layout; Destructors; Lifetime elision; Behavior considered undefined; Behavior not considered unsafe; Traits (dyn compatibility)"
authors: "The Rust Project (rust-lang/reference)"
type: docs
location: "https://doc.rust-lang.org/reference/type-layout.html ; .../expressions/operator-expr.html (overflow, numeric casts) ; .../destructors.html ; .../lifetime-elision.html ; .../behavior-considered-undefined.html ; .../behavior-not-considered-unsafe.html ; .../items/traits.html#dyn-compatibility (raw sources from github.com/rust-lang/reference master, 2026-12-04)"
published: "living"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (repo has LICENSE-MIT and LICENSE-APACHE)."
subtopics: ["D02 Integer overflow", "D04 Drop order", "D06 Elision rules", "D07 Layout, fat pointers, ZSTs", "D10 dyn compatibility", "D16 UB list", "D17 repr(C)/transparent/packed"]
---
## Overview
The language specification-style reference (Rust has no ISO standard). It's the authority for layout,
drop order, elision and UB.

## Key concepts
- **Default `repr(Rust)`** guarantees only that fields are aligned and the type's alignment is at least
  the maximum field alignment. **The compiler may reorder fields.** Everything else is unspecified, and
  layout may change between compilations.
- **`repr(C)`**: fields are kept in declaration order with C padding rules (the reference gives the
  algorithm). Unions put all fields at offset 0. A field-less `repr(C)` enum matches the C enum (best
  guess per C compiler; use a primitive repr for portability). A `repr(C)` enum with fields is a
  `repr(C)` struct of a tag plus a `repr(C)` union of per-variant structs. **`repr(u8)`** etc. apply to
  enums; `repr(C, u8)` differs from `repr(u8)`. **`repr(transparent)`**: same layout *and* ABI as the
  single non-ZST field. **`align(n)`** raises and **`packed(n)`** lowers alignment. Taking a
  reference to a packed, unaligned field is UB; copy it or use `&raw const` + `read_unaligned`.
- **Pointers**: thin pointers are the size of `usize`; pointers to unsized types (slices, `str`,
  `dyn Trait`) are "fat" - currently 2 words, but this isn't guaranteed. ZSTs: empty structs, `()`
  (size 0, align 1).
- **Destructors**: the drop runs `Drop::drop` (if implemented) and then drops the fields recursively.
  Struct and tuple fields drop in **declaration order**, arrays from first to last, and closure captures
  in unspecified order. Assigning to an initialized place drops the old value. Moved-out and
  uninitialized variables aren't dropped, and after a partial move only the remaining fields are.
  Variables in a scope drop in **reverse declaration order**. `ptr::drop_in_place` runs a destructor manually.
- **Lifetime elision** (fn signatures): each elided input lifetime becomes a distinct parameter. If
  there is exactly one input lifetime, it is assigned to all elided outputs. If the receiver is
  `&self`/`&mut self`, its lifetime goes to all elided outputs. Otherwise eliding an output lifetime is an
  error. `'_` requests inference explicitly. Trait objects have separate default-lifetime rules.
- **UB (not exhaustive)**: data races; dangling or misaligned loads/stores; out-of-bounds place
  projections; breaking aliasing rules (`&T` mutated while live outside `UnsafeCell`; `&mut T` accessed
  through another pointer; `Box` treated like `&'static mut`); mutating immutable bytes; wrong call ABI or
  unwinding through a frame that forbids it; producing invalid values (bool not 0/1, null fn pointer,
  invalid `char`, invalid enum discriminant, uninitialized integers/floats/pointers, null/dangling/
  misaligned references or `Box`, out-of-range `NonNull`/`NonZero`); incorrect inline asm; deallocating a
  frame without running destructors (e.g. `longjmp`).
- **Not unsafe**: deadlocks, leaks, exiting without running destructors, exposing addresses.
  **Integer overflow** is a programmer error but **not UB**. With debug assertions enabled,
  implementations must panic on overflow. Other builds may panic or wrap "at the implementation's
  discretion", and wrapping must use two's complement. Explicit `wrapping_*` methods and `Wrapping<T>` exist.
- **Operator overflow** (expressions/operator-expr.html#overflow): in debug mode `+ - *` overflow,
  negating the most negative value, and over-wide shifts panic; `-C overflow-checks` / `-C debug-assertions`
  control it. `MIN / -1` and `MIN % -1` are checked *even when overflow checks are off*.
- **Numeric casts** (`as`): int-to-int truncates or extends. **Float-to-int saturates** (NaN -> 0,
  too large -> MAX, too small -> MIN), so it's never UB, which differs from C. That makes
  "`as` behaves exactly like a C cast" (S018) only approximately true.
- **Dyn compatibility** (formerly "object safety"): only dyn-compatible traits can be used as `dyn Trait`
  (all supertraits must be dyn compatible too). Other conditions: no `Sized` supertrait, no associated
  constants, and no generic associated types. Dispatchable methods have no type parameters, use `Self`
  only in the receiver (`&self`, `&mut self`, `Box<Self>`, `Rc<Self>`, `Arc<Self>`, `Pin<P>`), and have no
  `impl Trait`/`async fn` return. Methods bounded by `where Self: Sized` are excluded from the vtable.

## Definitions
| Term | Definition |
|---|---|
| fat (wide) pointer | Pointer + metadata (length for slices, vtable pointer for `dyn Trait`) |
| ZST | Zero-sized type |
| dyn compatible | A trait usable as a trait object (old name: object safe) |

## Worked examples
- `PrintOnDrop` examples in the destructors chapter (overwrite drops the old value; moved values are
  not dropped again) - adapt for "predict the output" questions on drop order.
- `repr(C)` vs `repr(C, u8)` enum sizes (8 vs 2 bytes in the reference's example).

## Common misconceptions / pitfalls
- "Rust struct layout = declaration order" - only with `repr(C)`.
- "Fields drop in reverse order like C++ members" - Rust drops fields in declaration order.
- "Overflow is UB like in C" - it's never UB in Rust.

## Notable quotes (≤ 2, attributed, with page/section)
- "The following list is not exhaustive; it may grow or shrink." (behavior-considered-undefined)

## Conflicts with other sources
- Overflow: the most precise statement; see index Conflicts #1 (S001, S018, S021).

## Usefulness for teaching
The authority for D07 (layout), D04 (drop order), D06 (elision), D16 (UB) and D17 (repr). Too dense to
teach from directly; use it for exact answer keys.
