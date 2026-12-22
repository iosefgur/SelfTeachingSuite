---
id: L18
title: "Capstone: porting a C++ ring buffer to idiomatic Rust"
minutes: 16
sources: [S003, S004, S005, S007, S009, S010, S015, S016, S022, S023, S024, S027]
---
## The last step: a real port

Welcome to the final lecture of the course. In the capstone you do the thing this whole course has been preparing you for: you take a piece of C++ written in a typical C++ style, with manual memory management, and port it to idiomatic Rust. Not a line-by-line translation, but a redesign that uses what Rust gives you. Along the way we will meet almost every big idea of the course again: generics, ownership and drop, Option instead of exceptions and null, borrowing iterators, and the API guidelines.

There are five parts. First, the C++ component and what is fragile about it. Second, the idiom map, one C++ feature at a time. Third, the Rust design and how its behaviour shows up in the exercise. Fourth, when to use the standard library's VecDeque instead. And fifth, a stretch topic, an LRU cache built without reference counting.

## The C++ ring buffer

The component is a fixed-capacity ring buffer that overwrites its oldest element when it is full. It is our own code, the kind of helper you find in embedded systems or logging. Let me describe it in words.

It is a class template over an element type. The constructor takes a capacity and allocates raw, uninitialised storage for that many elements with the global operator new. So the memory is there, but no objects live in it yet. Pushing an element works in two ways. If the buffer is not full, the push constructs a copy of the value in the next free slot with placement new, and increases the size. If the buffer is full, the push explicitly calls the destructor of the oldest element, constructs the new value in its place with placement new, and moves the head index forward, wrapping around with the modulo of the capacity. Pop throws an out-of-range exception when the buffer is empty; otherwise it moves the oldest element out, destroys what is left in the slot, advances the head, decreases the size and returns the value. There is an index operator that returns a reference to an element, counting from the head, with no range check at all. The copy constructor and copy assignment are deleted, which the lesson describes as the rule of three, done badly. And the destructor pops every remaining element, to run their destructors, before freeing the raw storage.

Four things should worry you as a reviewer. Push evicts the oldest element silently; the caller never learns that data was lost. The index operator does not check its index. The destructor has to know exactly which slots hold live objects. And placement new together with explicit destructor calls is easy to get wrong, especially when the element's copy constructor can throw halfway through.

## The idiom map

Now let us go through the class one feature at a time and say what each becomes in Rust.

The class template becomes a generic struct, a ring buffer over a type T, with its methods in a generic impl block, as in lesson ten [S004].

The raw storage with placement new becomes a vector of Option of T [S003, S024]. This is the central design decision. Every slot always holds a valid value: either Some element, or None, which marks an empty slot. There is no uninitialised memory anywhere, so the port needs no unsafe at all.

The destructor becomes nothing. You do not write one. When the buffer is dropped, its vector is dropped, and the vector drops each of its slots; a None slot has nothing to drop, and a Some slot drops its element. Ownership does exactly what the hand-written destructor did, and cannot get it wrong [S004]. This is lesson four paying off.

The deleted copy operations also become nothing. Rust types are move-only unless they implement Clone, so you simply do not implement Clone, or you derive it when T is cloneable [S007].

Pop, which threw on empty, becomes a method returning an Option of T. Absence is an ordinary value in Rust, not an exceptional event, as in lesson eleven [S005].

The silent eviction becomes visible in the signature. Push returns an Option of T: None when there was room, and Some of the evicted element when the buffer was full. The caller now decides what happens to the old value; nothing is lost silently [S023].

The unchecked index operator becomes a `get` method that returns an Option of a shared reference, so an out-of-range index gives None. If you want square-bracket indexing as well, you can implement the Index trait, which panics on a bad index; either way the access is checked [S005].

The const size and full methods become methods taking a shared reference to self, named `len` and `is_full`, and you add `is_empty` too. A method taking a shared self reference plays the role of a const member function. The names follow the API guidelines, and Clippy has a lint, `len_without_is_empty`, that reminds you to provide `is_empty` whenever you provide `len` [S023, S022].

The begin and end iterators become one `iter` method that returns an iterator over shared references, borrowing the buffer, as in lesson twelve [S005]. While that borrow is alive, nobody can push or pop, so iterator invalidation, a classic C++ bug, cannot happen.

And the head and size index arithmetic stays exactly the same: the next slot is head plus i, modulo the capacity. Indices are not pointers, so nothing can dangle [S015].

## The Rust design in action

In the exercise you write this struct with three fields: the vector of optional slots, the head index of the oldest element, and the current length. The constructor `with_capacity` panics with a message if the capacity is zero, which is documented, and fills the vector with None values. The capacity is simply the length of the slot vector.

The interesting methods lean on two small Option helpers, `replace` and `take`, which stand in for placement new and explicit destructor calls in the C++ version. Where each one belongs in `push` and `pop`, and how the head and the length change, is for you to work out; iteration walks the indices and maps each one to its slot [S003, S024].

The exercise's main program exercises overwriting, iteration order, length and popping on a small buffer. Predict what each line prints before you run it.

The second half of the main program uses a type called Noisy, whose drop prints a message, so you can see exactly when elements are destroyed. Predicting the order of those messages is part of the exercise. The rule to apply is that locals are dropped in reverse order of declaration, and a vector drops the elements it still holds [S004, S010]. Notice that the buffer itself has no Drop implementation at all. Every destruction you see is done by ownership.

A word on performance, since C++ programmers will ask. Is an Option per slot a waste? Sometimes Option of T needs a separate tag; it is free only for types with a spare bit pattern, a niche, such as references and Box [S009]. In general the safe slots are usually cheap, and the design patterns guidance is to reach for uninitialised storage with unsafe code only after measuring shows you need it [S024, S016].

## VecDeque: the standard ring buffer

The standard library already has a ring buffer: VecDeque, a double-ended queue implemented with a growable ring buffer [S027]. But it has a different contract from our component. When it is full, it grows instead of overwriting. Its `with_capacity` gives room for at least that many elements; it is a hint, not a limit. And its storage is not necessarily contiguous: it may be split into two slices at an implementation-defined point [S027].

The first worked example demonstrates both points. It creates a VecDeque with capacity three, pushes one to five onto the back, and prints all five values with length five: it simply grew. Then it builds an overwrite-oldest buffer on top of a VecDeque: before each push to the back, if the length already equals three, it pops from the front. After pushing one to five, it holds three, four, five, with front three and back five.

So the advice is this. For production code that needs a queue, use VecDeque. If you need a hard bound, wrap it as just shown, or keep your own small type like the capstone's. Do not reimplement a general-purpose deque. And when costs are otherwise equal, the standard collections documentation notes that Vec is generally faster than VecDeque, which is faster than a linked list [S027].

## Stretch: an LRU cache without Rc of RefCell

The stretch topic is a least-recently-used cache. In C++ the usual design is a doubly linked list of nodes, for the recency order, plus an unordered map from key to list iterator, for constant-time lookup. In Rust you could build the list from Rc of RefCell nodes with Weak back links. It works, but it is noisy, and it adds reference counting and run-time borrow checking, as we saw in lesson eight. The Too Many Lists tutorial describes such lists as verbose, slow and still easy to get wrong [S015].

The idiomatic alternative is an arena [S003, S015, S027]. All nodes live in one vector. A node holds its key, its value, and the indices of its previous and next nodes, with the largest possible index used as a "nil" marker. The cache itself holds a HashMap from key to node index, the vector of nodes, the head index for the most recently used node, the tail index for the least recently used one, and the capacity.

Two helper methods do the list work. Unlink takes a node out of the list by connecting its neighbours to each other, updating head or tail when the node was at an end. Push-front puts a node at the head. Getting a key looks up its index in the map, unlinks that node, pushes it to the front, and returns its value. Putting a key either updates an existing node and moves it to the front, or, if the cache is not yet full, pushes a new node into the vector. If the cache is full, it reuses the tail node's slot: it unlinks it, removes the old key from the map, records that key as evicted, and stores the new key and value in that slot. The worked example with capacity two puts one and two, gets one, which makes two the least recently used, puts three, which evicts two, and then finds that getting two gives None while getting three succeeds. The order from most to least recent is three, then one.

There is one detail worth noticing. The program never iterates over the HashMap, because a HashMap's iteration order is arbitrary [S027]. The printed order comes from following the linked indices. A few more HashMap facts from the standard documentation are useful here. Its default hasher is randomly seeded, to resist attacks that feed a server many colliding keys, which is the reason the order can change from run to run. Keys must implement Eq and Hash, and equal keys must hash equally. And the insert method returns the previous value for that key as an Option, while the entry interface lets you look up and insert in one step, much like `try_emplace` in C++ [S027]. And the whole structure has a single owner, the cache, which the borrow checker understands completely.

## Reviewing the port

Before you call a port done, review it against the API guidelines [S023, S024]. Check the names: `len`, `is_empty`, `is_full`, `iter` and `get`. Check that expected absence is an Option rather than a panic. Check that there is no unsafe. Make sure Debug is derived or implemented where T is Debug, that the `with_capacity` constructor documents its panic on zero, as the constructor guideline asks, that public items have doc comments, and that the eviction policy is visible in the signature. One of the check questions asks you to name at least four differences between the C++ interface and your Rust one, and the bug each removes. Two more guideline items connect directly to the original C++ class. The guidelines ask that destructors never fail, and our port has no hand-written destructor that could fail in the first place. And they ask that types implement the common traits eagerly, such as Debug, Clone and Default, wherever that makes sense, so a user of your buffer can print it while debugging, and copy it when the element type allows [S023].

The misconceptions to drop are these. The port does not need uninitialised storage and unsafe to match C++; optional slots are safe and usually cheap [S024]. You do not need to write a Drop implementation to destroy the remaining elements [S004]. A VecDeque created with capacity three does not hold at most three elements; it grows [S027]. And an LRU cache does not need Rc of RefCell links; arena indices are simpler [S015, S003].

## Recap

The capstone replaces raw storage and placement new with a vector of optional slots, so every slot is always valid, there is no uninitialised memory and no unsafe. Push returns the evicted value, pop and get return Options, iter borrows the buffer, and no destructor is written, because dropping the vector drops exactly the live elements. Option's `replace` and `take` move values in and out of slots, replacing placement new and explicit destructor calls. For production queues, use VecDeque, which grows rather than overwrites, and wrap it if you need a hard bound. And graph-like structures such as an LRU cache are best built as an arena of nodes linked by indices, with a HashMap for lookup, instead of Rc and RefCell. Congratulations on reaching the end of the course.
