---
id: L02
title: "The language in one sitting, and the cache"
minutes: 19
sources: [S001, S002, S003, S004, S006, S008, S025, S026]
---
## A small language with strong opinions

Welcome to the second lecture. Today we learn the CMake language in one sitting. That sounds ambitious, but the language is small. What makes it tricky is not its size; it is a handful of rules that differ from C, Python or the shell, and that produce silent surprises when you do not know them. We will cover four parts: strings, lists and quoting; the `if` command; functions, macros and scope; and finally the cache, the memory of a build tree, which explains why a value you pass on the command line sometimes seems to be ignored.

A tip before we start. You can try every rule of today without a project, a build tree or a compiler. The command `cmake -P` followed by a script file runs that script directly, in script mode [S004]. That is the ideal playground for the language.

## Strings, lists and quoting

Every value in CMake is a string. There is no integer type and no array type. A list is simply a string whose elements are separated by semicolons [S001]. So if you set a variable `L` to the three words a, b and c, written as three separate arguments, and you set another variable to the single quoted text "a semicolon b semicolon c", the two variables hold exactly the same value [S001][S026]. And the opposite also holds: a quoted text with spaces, such as "a space b space c", is one element, not three, because lists are separated by semicolons, not by spaces [S001].

Now the rule that decides how many arguments a command receives [S001]. A quoted reference, a dollar sign and the name in braces, surrounded by double quotes, is always exactly one argument, semicolons included. An unquoted reference is split at every semicolon, and empty elements vanish. An empty variable, unquoted, gives no argument at all [S001][S025]. A C programmer can picture the unquoted form as a macro that expands into several comma-separated arguments.

The lesson's first program makes this concrete. It defines a small function that prints how many arguments it received, and calls it four times. With an unquoted list of three elements, the function counts three. With the same list in quotes, it counts one. With an empty variable, unquoted, it counts zero. And with the same empty variable in quotes, it counts one, an empty argument [S001]. Three, one, zero, one: if you can predict that sequence, you understand quoting in CMake.

So the rule of thumb is: quote paths and single values. Leave a list unquoted only where you really want many arguments, for example when you pass the sources of a target [S026]. Quotes are not decoration in CMake; they decide whether a value is one argument or many [S001].

The list and string commands follow one pattern: they write their result into a variable that you name [S002]. With `list` you can append an element, ask for the length, join the elements into one string with a separator, filter out elements that match a regular expression, and transform every element, for example by appending a file extension. With `string` you can turn a text into upper case or replace one character by another [S002]. In each case you pass the name of an output variable, not a place to receive a return value.

Loops use `foreach`. The form with the words "IN LISTS" walks over the elements of a list variable. The form with the word RANGE counts, and note that the range includes its end, so a range of three gives zero, one, two and three. And since CMake 3.17 the form "IN ZIP_LISTS" walks several lists side by side, one variable per list; if one list is shorter, its variable is simply empty in the extra rounds [S002]. Before 3.17 people did the same with an index loop that read each element by position.

There is a third kind of argument besides quoted and unquoted: the bracket argument. It starts with two opening square brackets, possibly with equals signs between them, and ends with the matching closing brackets. Inside it there are no escapes and no variable references, and it is always exactly one argument [S001]. That makes it handy for regular expressions full of backslashes. In a quoted argument, a regular expression that wants a literal backslash needs it doubled, while the bracket form avoids that [S001]. And if you ever need a semicolon that does not split a list, a backslash before it stops the splitting [S001].

Lists also flatten. If you set a variable to the word a followed by the quoted text "b semicolon c", you do not get a list of two elements with a nested list inside. You get three elements, a, b and c, because a list is only a string with separators [S001].

One small detail about output. `message` with the mode STATUS prints to standard output with two dashes in front. `message` without any mode prints to standard error [S008]. That matters when a script's output is captured.

## The if command

Inside `if`, a bare word that names a variable is replaced by its value; a quoted text is not looked up [S001]. So you write `if` with just the variable's name, or `if` with the name, the word STREQUAL and a quoted text. You do not write the dollar-and-braces form inside `if`, because that form is expanded before `if` sees anything, and then `if` looks at the value as if it were another name [S001].

Which values are false? Zero, OFF, NO, FALSE, the letter N, IGNORE, NOTFOUND, the empty string, and anything that ends in "dash NOTFOUND". One, ON, YES, TRUE, the letter Y and other numbers are true [S001]. Notice how long the false list is: words such as OFF and NOTFOUND count as false, so a test on a variable that holds them fails, just as a test on an empty variable does.

Compare version numbers with the version operators, such as VERSION_LESS, VERSION_GREATER and VERSION_EQUAL. The plain LESS and GREATER compare numbers, and they fail on a case like 1.10 against 1.9, where the version 1.10 is the larger one [S001][S025]. And `if` with the word MATCHES and a regular expression stores the first captured group in a variable called `CMAKE_MATCH_1` [S025].

The source manual has a neat example of the dollar-and-braces trap [S001]. Say a variable `var1` holds OFF, and a variable `var2` holds the text "var1", the name of the first variable. Now `if` with the dollar-and-braces form of `var2` first expands into `if` of `var1`, and `if` then looks up `var1`, finds OFF, and gives false. But `if` with the bare name `var2` looks up `var2`, finds the non-false text "var1", and gives true. Same variable, opposite answers, only because of the dollar sign.

Three more rules of `if` that C programmers trip over. AND and OR are evaluated from left to right, and they do not short-circuit, so every part is evaluated [S001]. Environment variables are not looked up automatically: an `if` on the ENV form of a name is always false, so compare the quoted value instead [S001]. And the test DEFINED tells you that a variable exists, but in its plain form it cannot tell a normal variable from a cache entry [S001].

## Functions, macros and scope

A function has its own scope. Variables set inside it are gone when it returns [S001]. A function has no return value either. Instead, the caller passes the name of an output variable, and the function sets that variable one level up with the word PARENT_SCOPE [S001][S026]. The lesson's example is a function called `make_label` that takes an output name and a text, and sets the output, in the parent scope, to the text in square brackets. You call it with the name `title` and the text "beta", and afterwards `title` holds "beta" in brackets. A subtle point: PARENT_SCOPE sets the variable only in the caller; inside the function itself the variable stays as it was [S025].

A macro is different. A macro is pasted text, like a C preprocessor macro [S001]. That has three consequences [S001][S025]. First, its parameters are not variables, only text replacements, so an `if` that tests a parameter by name does not see it. Second, a `set` in its body writes into the caller's scope. Third, a `return` in its body leaves the caller, not just the macro.

The lesson's second program shows the second consequence side by side. The same body, which sets a variable `colour` to blue, is written once as a function and once as a macro. The caller's `colour` starts as red. After the function call it is still red, because the function changed its own copy. After the macro call it is blue, because the macro's body was pasted into the caller [S001]. So a macro is not a faster function. It is a different thing with different rules, and the advice of the lesson is to prefer functions, and to use a macro only when you really want to change the caller.

Two more tools. Arguments that have no parameter name land in a list called ARGN. For keyword arguments, in the style "NAME x FILES a b", use `cmake_parse_arguments`: you give it a prefix and three lists, for flags, for single values and for multi-value keywords, and it sets one variable per keyword, named with your prefix, an underscore and the keyword [S001][S026]. And the command `block` opens a scope without defining a function at all [S006].

The macro trap with parameters is worth one more example. Inside a function, the arguments ARGN, ARGC and the numbered ARGV names are real variables. Inside a macro they are only text replacements. So in a macro, a `foreach` over the list ARGN, or an `if` that asks whether the second argument is defined, misbehaves; the manual's advice is to copy ARGN into a real variable first [S001]. Another reason to prefer functions.

Since CMake 3.25, which is our minimum, there is also a tidier way to hand a value back from a function: `return` with the word PROPAGATE and the names of the variables to pass on. It behaves like setting each of them in the parent scope, but it also passes through any `block` scopes you opened in between [S001]. It works only when policy CMP0140 has its NEW behaviour, which our version line guarantees [S001][S006]. And one more detail about `return` in general: in a function it returns to the caller, in an included file it stops that file, and in a CMakeLists.txt it goes back to the parent directory [S001].

## The cache and options

Now the part that explains many puzzling builds. There are two kinds of variables [S003]. A normal variable lives for one run of CMake. A cache entry is stored in the file `CMakeCache.txt` of the build tree, and it survives into the next run.

When you write a reference with dollar and braces, CMake looks for a normal variable first, and only then for a cache entry [S001][S003]. If you want to read only the cache, write a dollar sign, the word CACHE, and the name in braces [S003].

Here is the key sentence: `set` with the word CACHE is only a default. It creates the entry if it does not exist, and never overwrites one that does [S003][S026]. Three consequences follow. First, a `-D` on the command line creates the entry before your CMakeLists.txt runs, so the user wins. Second, if you edit the default in CMakeLists.txt, an existing build tree keeps the old value. Third, the word FORCE overwrites the entry on every run, and with it every `-D` the user gave [S003][S026].

The command `option` creates a boolean cache entry with a default. With the policies of our version range, where policy CMP0077 has its new behaviour, `option` does nothing if a normal variable of that name already exists [S003].

The lesson's third program shows a cache entry hidden by a normal variable. A project offers a cache entry `POOL_THREADS` with the default four. You configure with a `-D` that sets it to eight, and eight wins over the default. Then the project contains a plain `set` of the same name to two. From that line on, the normal reference gives two, while the cache still holds eight [S003]. Both values exist at once, and the normal variable hides the cache entry.

To repair a cache you have three tools [S004][S003]. A `-D` with the name and a value sets the entry. A `-U` with the name removes the entry, so the default from CMakeLists.txt applies again on the next run. And `--fresh` throws the whole cache away and configures from the start.

What can you do when a normal variable hides a cache entry? An `unset` of the normal variable exposes the cache entry again. Be careful with the opposite move: setting the normal variable to an empty text keeps it defined, just empty, and it still hides the cache [S003]. And remember that `option` is for booleans only; it is not a general setter for strings or paths [S003].

Why does the policy CMP0077 matter in practice? Picture a parent project that sets a normal variable and then adds a third-party subdirectory whose CMakeLists.txt declares an option of the same name. Under the old behaviour, the option would create its cache entry and remove the parent's normal variable, so the parent's choice was lost. Under the new behaviour, which our version line gives us, the option leaves the parent's variable alone [S003]. That is how a parent project configures a library it embeds.

A small detail about `-D` values for paths. If an entry has the type PATH or FILEPATH and you give a relative value on the command line, CMake turns it into an absolute path, relative to the folder you started CMake from [S003]. And in script mode, every `-D` must come before `-P`; a `-D` after `-P` is not read as a definition [S004].

## When your -D seems to be ignored

The lesson ends with a checklist for a `-D` that seems to be ignored. It follows from the cache rules above: ask what can differ between the name you typed and the name the project reads, between your value and the value that is actually used, and between the build tree you configured and the one you built. Build your own list first, with a way to check each item, and then compare it with the lesson's checklist [S004][S003].

In the optional lab, the logstat project from lesson one gets a cache entry for the word it counts, with the default ERROR, and a small helper function that prints the settings. You configure with the word set to WARN, and the program counts one line. Then you configure again without any `-D`, and the summary still says WARN, because the value now comes from the cache. After a `-U` for that name, the default is back and the program counts two error lines. And you will notice that the build type says Debug, although nobody set it: that is the MSVC platform default from lesson one.

## Recap

Every CMake value is a string, and a list is a string with semicolons; an unquoted reference splits into many arguments and drops empty ones, while a quoted reference is always exactly one argument. Inside `if`, write bare variable names, and compare versions with the version operators. Functions have their own scope and return values through an output name set with PARENT_SCOPE, while macros paste their text into the caller. A cache entry lives in `CMakeCache.txt`, a cache `set` or an `option` only gives a default, and when a value seems stuck, repair it with `-D`, `-U` or `--fresh` after checking for typos, hiding variables, FORCE and the wrong build tree.
