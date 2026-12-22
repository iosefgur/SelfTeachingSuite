---
id: L04
title: "From SFINAE to concepts; type traits; ranges and views"
minutes: 18
sources: [S008, S009, S010, S013, S017, S018]
---
## Constraints and pipelines

Welcome to lecture four. The previous course showed you `std::integral auto` and a first `requires` clause, and lecture three added `if constexpr`. Today we look at why concepts were needed in the first place. We will meet the machinery they replace, called SFINAE, which you will still find in older libraries. Then we write our own requirements and see how the compiler orders overloads by them. The second half of the lecture is about C++20 ranges: algorithms that take a whole range, projections, and lazy views composed into pipelines, together with the lifetime and laziness rules that make them safe or surprising.

If you come from C, here is a picture for the second half. A view is not an array. Think of it as a smart, typed pair of iterators plus a recipe for producing each element when you ask for it.

There are five parts: SFINAE; concepts and subsumption; requires-expressions and type traits; ranges, views and pipelines; and finally laziness, lifetimes and const iteration.

## SFINAE: how templates were constrained before C++20

When the compiler considers a function template for a call, it substitutes the deduced types into the template's declaration. If that substitution produces an invalid type or expression in the immediate context, the candidate is silently removed from the overload set. The immediate context means the function's signature: its parameter types, its return type and its template parameters. This rule is called "substitution failure is not an error", or SFINAE for short [S008]. Errors outside the immediate context, inside the function body, or inside some other template that gets instantiated as a side effect, are hard errors that stop compilation [S008].

The standard tool for using this rule on purpose is `std::enable_if_t`. It takes a boolean condition and a type. If the condition holds, it is that type; if not, it is invalid, and the candidate disappears [S008].

There is a classic pitfall. Suppose you write two overloads that differ only in a default template argument: one whose hidden extra template parameter defaults to `enable_if_t` of some condition, and another with the negated condition. They look different, but default template arguments are not part of a template's signature, so the two are redeclarations of one and the same template, and the program does not compile [S008]. The working form puts the condition into a non-type template parameter, or into the return type.

The lesson's first example writes a function `twice` three ways. Version a uses SFINAE: one overload is enabled only for arithmetic types and multiplies by two; the other is enabled only for non-arithmetic types and adds the value to itself. Version b uses a C++20 `requires` clause on the arithmetic overload and leaves the other unconstrained. Version c is a single template with an `if constexpr` branch. All three print the same line: forty-two for the integer, two point five for the double, and the string "abab" for the string "ab".

Let us follow version a for the string call, because it shows SFINAE at work. The compiler finds two templates named `twice_a`. For the first, it substitutes `std::string` into the condition "is arithmetic", gets false, and the `enable_if` type becomes invalid. That invalid type sits in a template parameter, inside the immediate context, so the first template silently drops out. For the second, the negated condition is true, the type is valid, and that template is chosen. Now imagine the multiplication by two had been the only check, buried inside a single function body: calling it with a string would not remove a candidate, it would produce a hard error from inside the body [S008]. That difference, signature versus body, is the whole of SFINAE.

Version a is what pre-C++20 libraries look like. SFINAE code is hard to read and gives poor error messages, so the Core Guidelines, in rule T.48, say: use concepts, and fall back to `enable_if` only where concepts are not available [S013][S008].

## Concepts, requires-clauses and subsumption

A concept is a named compile-time predicate on template arguments [S008]. You define it as a template followed by the keyword `concept`, a name, and a boolean expression. You can apply it in three equivalent ways: in place of `class` in the template parameter list, in a requires-clause after the template header, or in the abbreviated form where the function parameter is written as the concept name followed by `auto` [S008]. When a constraint fails, the compiler reports which atomic constraint was not satisfied, instead of an error from deep inside the function body [S008].

If several constrained overloads match a call, subsumption decides between them. The overload whose constraints imply the other's is more constrained, and it wins [S008]. The lesson's third example makes this concrete. The standard concept `signed_integral` is defined as `integral` plus a signedness check. Two overloads of `f` exist, one for any integral type and one for signed integral types. Calling `f` with minus one matches both, and the signed version wins because it subsumes the other. Calling `f` with an unsigned one matches only the integral version. Calling it with a `long` seven picks the signed version again. And in general, an unconstrained overload loses to a constrained one that also matches, which is exactly what version b of the `twice` example relied on.

## Requires-expressions, type traits and the guidelines

A requires-expression checks that code would compile, without running it [S008]. Inside it you write requirements of three kinds. A simple requirement is just an expression, such as calling `clear` on a container, and it says this expression must be valid. A type requirement starts with `typename` and says that a nested type, such as `value_type`, must exist. A compound requirement puts an expression in braces, followed by an arrow and a concept, and says both that the expression is valid and that its result satisfies the concept, for example that calling `size` gives something convertible to `std::size_t` [S008].

The lesson's second example defines a concept `HasArea`: a type satisfies it if, for a const object of that type, calling `area` gives something convertible to `double`. A square and a rectangle satisfy it; a label and a plain `int` do not, and `static_assert` checks both facts. A variadic function `total_area` accepts any number of shapes that satisfy the concept and sums their areas with a fold starting at zero point zero. For a square of side two and a rectangle of one and a half by two, the total is seven. If you try to pass a label, the error message names the failed requirement: the label does not satisfy `HasArea`, because calling `area` on it would be invalid [S008]. The message points at the interface, not at a line inside the body.

Remember one limit. Concepts check syntax only. Whether the operation means what you think is a promise you document. Rule T.20 asks for concepts with meaningful semantics, not "has a plus operator" but "is a number-like type", and rule T.10 says to constrain every template argument [S013].

Type traits from the header `type_traits` are the building blocks under many concepts [S008]. Some traits are queries that answer yes or no: is this the same type as that, is this an integral type, is this constructible from these arguments. Others are transformations that compute a type: removing const and reference from `const int&` gives `int`; decaying an array of three ints gives a pointer to `int`; and `conditional_t` picks one of two types depending on a boolean. The helpers ending in underscore v and underscore t spare you from writing `::value` and `typename ... ::type` [S008]. You will often see traits inside concept definitions, for example a requirement that a type is arithmetic.

Here is one way to think about the three tools from today and lecture three, so you can choose among them. A concept answers the question "may this template be called with this type at all?" and it does so at the interface, where the caller sees the error. Constrained overloads answer "which of several implementations fits this type best?", with subsumption breaking ties. And `if constexpr` answers "inside one implementation, which code path should this type take?". The lesson's first example deliberately solves one problem all three ways so you can compare them; in new code, prefer a concept on the interface, and use `if constexpr` for small differences inside a body that is otherwise shared [S008][S013].

Traits are the vocabulary for all three. A transformation such as removing const and reference is what you need when a forwarding reference has deduced `T` as `const Person&` and you want to compare it with plain `Person`, exactly the constraint we used on the greedy constructor in lecture one. And `decay_t` mimics what happens to a by-value parameter: arrays turn into pointers, and const and references disappear [S008].

## Ranges, views and pipelines

A range is anything with a `begin` and an `end` [S009]. Stroustrup adds that a range may also be described as a beginning plus a count, or a beginning plus a predicate, which makes infinite and generated sequences possible [S017]. The algorithms in the `std::ranges` namespace take the whole range, as in sorting a vector by passing the vector itself, which removes a whole class of bugs where the begin and end iterators come from different containers [S009][S017].

These algorithms also accept a projection: a function applied to each element before comparing. The lesson's fifth example sorts a vector of people by age, by passing empty braces for the default comparison and a pointer to the `age` member as the projection. Four people with ages forty-one, twenty-nine, thirty-five and fifty-two come out in age order. Then it finds the alphabetically last person with `std::ranges::max`, projecting on the name, and the answer is Zoe. The empty braces mean the default comparison, `std::ranges::less`, and the projection is applied to both operands [S009].

A view is a lightweight range that is cheap to copy and move, does not own its elements, and is evaluated lazily: nothing is computed until you iterate [S009][S017]. Range adaptors turn a range into a view; the common ones are filter, transform, take, drop, take while, reverse, keys, values, join and split. Range factories generate elements; `views::iota` from a to b counts from a up to but not including b, and `iota` with only one argument is infinite, so you pair it with `take` [S009][S017]. You compose them with the pipe symbol, which reads left to right and needs no temporary containers [S009][S017].

The lesson's fourth example builds a pipeline in words like this: count from one up to thirty, keep only multiples of three, square each one, and take the first four. Nothing is computed when the pipeline object is built. When a loop walks it, it prints nine, thirty-six, eighty-one and one hundred forty-four. To store the results in a vector in C++20, the example first adds `views::common`, which gives the begin and end the same type, and then uses the vector's constructor that takes an iterator pair [S009][S017].

It helps to trace what happens when the loop asks for the first element. The take adaptor asks the transform for an element; the transform asks the filter; the filter asks iota for one, gets one, rejects it, asks for two, rejects it, asks for three and accepts it. The transform squares three into nine and hands it up, and the loop prints nine. Only then is the next element requested, starting from four. No intermediate list of multiples of three, and no list of squares, ever exists in memory. That pull model, one element at a time on demand, is what lazy means [S009][S017].

Lazy does not mean free. Long pipelines inflate compile times and error messages, and Stroustrup advises measuring against a plain loop [S009][S017].

## Laziness, lifetimes and const iteration

Now the rules that make views safe or surprising. There are five.

First, re-evaluation. A view stores no results, so iterating it twice runs the lambdas twice [S009]. The lesson's sixth example counts calls: a transform view squares the numbers zero to four, and the program walks it twice, summing everything. The total is sixty, and the lambda ran ten times, not five. If a lambda is expensive and you need the values more than once, materialise them once. The example uses only a transform so the count is fixed; a filter would add its own predicate calls.

Second, cached begin. A filter view remembers its first matching position after the first call to `begin`, so that later calls are cheap. That means `begin` modifies the view, and so a filter view is in general not const-iterable [S009][S018]. A function that takes its range as a const reference will reject it. Take the range as a forwarding reference instead, or by value [S018]. That is why the `show` function in the pipeline example takes `R&&`, not `const R&`. Copying a view also copies its cache [S018].

Third, do not modify the source. Changing the underlying container while a view over it exists, especially after that cached begin, leaves the view stale [S009][S018]. Views are also not meant to be iterated from several threads at once [S009].

Fourth, dangling. If you call a ranges algorithm such as `find` on a temporary container, the iterator it would return points into an object that dies at the end of the statement. So instead of a real iterator, the algorithm returns a special empty type, `std::ranges::dangling`, which cannot be dereferenced. The use-after-free becomes a compile error [S009]. The lesson's seventh example checks this with a `static_assert` on the return type, and then shows the fix: give the container a name, so that it outlives the iterator. Searching a named vector of one to four for three finds it at index two.

Fifth, materialising. C++20 has no single call that turns a view into a vector. Loop and push back, or use the iterator-pair constructor, going through `views::common` when the view's end has a different type from its begin [S009]. The convenient `std::ranges::to` is C++23 [S009]; this course mentions it only as a preview and does not use it. The bridge between generators and ranges, where `std::generator` is itself a view, is also C++23, and comes up in the next lecture on coroutines [S010].

## Common misconceptions

"SFINAE catches any error in the template": no, only failures in the immediate context remove a candidate; errors in the body are hard errors [S008]. "Concepts check semantics": no, they check that expressions compile, and meaning is your documented promise [S008][S013]. "A view is a container": no, it owns nothing and stores no results [S009][S017]. "Views are always free": no, lambdas re-run on every traversal and big pipelines cost compile time [S009][S017]. "I can iterate a const filter view": no, its begin caches and is non-const [S009][S018]. And "`std::ranges::to` is how C++20 collects a view": that is C++23 [S009].

## Recap

SFINAE removes a candidate only when substitution fails in the immediate context, and `enable_if` is legacy code that rule T.48 tells you to replace with concepts [S008][S013]. Concepts and requires-expressions state requirements at the interface, and subsumption picks the more constrained overload [S008]. Type traits give you queries ending in underscore v and transformations ending in underscore t [S008]. Ranges algorithms take whole ranges and projections, and views are non-owning, cheap and lazy [S009][S017]. Watch lifetimes: `dangling` for temporaries, no edits under a live view, and filter views taken by forwarding reference [S009][S018].
