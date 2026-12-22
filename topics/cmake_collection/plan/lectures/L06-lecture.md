---
id: L06
title: "Tests with CTest, and presets"
minutes: 18
sources: [S004, S005, S007, S020, S021, S024, S025]
---
## Two habits of a healthy project

Welcome to lesson six. So far we have built things. Today we make the build trustworthy and repeatable. The first half is about tests: how CMake's own test runner, CTest, registers tests, picks some of them, and decides whether a test passed. The second half is about presets: a file that writes down the long command lines every developer types, so that the whole team, and the CI server, configure, build and test the same way.

There are four parts. First, CTest basics. Second, test properties and fixtures. Third, presets. And fourth, one command that runs configure, build and test in a row, plus the one thing a preset cannot do for you. Both halves have the same goal: a result that does not depend on who runs the commands, or on which machine. Keep that goal in mind, because it explains most of the rules you will hear today, from the exit code convention of tests to the choice of a schema version for the presets file.

## CTest basics

CTest is the test runner that comes with CMake. Tests exist only after `enable_testing` has been called in the top CMakeLists file. The usual way to get that is not to call it directly, but to write `include(CTest)`. That module adds an option called `BUILD_TESTING` and calls `enable_testing` for you, unless the option is switched off [S020]. So the typical pattern is: include CTest, then an if block on `BUILD_TESTING`, and inside it you create the test program and register its tests. Somebody who only wants to use your library can turn the option off and never compile a single test.

Inside that block, the lesson's example creates an executable called `test_parser`, links it to the `parser` library, and then registers a test with `add_test`. The test gets a name, `parser.basic`, and a command: the program `test_parser` with an argument for a quick run. Here is a useful detail. If the first word of the command is the name of an executable target, CMake puts in the full path of the built program [S020]. You do not have to know where the build tree put it, or what extension it has.

How does CTest decide pass or fail? With no property set, the rule is as simple as it gets: a test passes when its command ends with exit code zero [S020]. That is the same convention a C programmer knows from returning zero from main.

To run the tests you call `ctest`, either from inside the build tree or with the option `--test-dir` naming the build folder [S020]. A handful of options cover daily work. `-R` followed by a regular expression runs only the tests whose names match; `-E` excludes the names that match. `-L` selects by label. Be careful with repeated labels: `-L fast -L net` means tests that carry both labels, not either one. If you want either, give one regular expression with a vertical bar between the two names [S020]. `-N` lists the tests and runs nothing, which is a good way to check that your selection is right. And `--output-on-failure` prints the output only of the tests that failed, which keeps a long log readable [S020].

On a multi-config build tree, the kind that Visual Studio or Ninja Multi-Config produce, you must also say which configuration to test, with `-C` and a name such as Debug. Forget it, and CTest cannot tell which build of the tests you mean; read its message when you see it.

And now the most common surprise of all: `ctest` does not build. It runs whatever program is currently in the build tree, old or new [S020]. So the order of your steps matters; the workflow command at the end of this lesson takes care of it.

## Properties and fixtures

The exit code rule is a default, and test properties change it. You set them with `set_tests_properties`, naming one or more tests, in the same directory as the `add_test` call [S020]. Let me group the useful ones.

Three properties organise tests. `LABELS` attaches tags that `-L` can select. `TIMEOUT` gives the number of seconds after which a hanging test is stopped. And `ENVIRONMENT` sets environment variables for this one test only [S020].

The other properties change the verdict. `WILL_FAIL` set to true inverts the result: a non-zero exit code now counts as a pass [S020]. The lesson's first worked example shows why you would want that. There are two tests of a little program. The first loads valid data and ends with exit code zero. The second feeds the program bad input and checks that it is refused, so the program correctly ends with exit code one. Without any property, that second test is reported as a failure, and `ctest` itself ends with a non-zero exit code, which would stop a CI job. With `WILL_FAIL` on the second test, the same exit code one counts as a pass [S020][S025]. Then there are three properties that decide by the printed output instead of the exit code: a pass regular expression, a fail regular expression and a skip regular expression [S020]. With them, what the test prints decides, not how it ends.

Now fixtures, which solve a real problem. Many tests need some setup first, such as creating a database or starting a server, and a cleanup afterwards. You could write three tests and hope they run in order. Fixtures make the relationship explicit. A test with the property `FIXTURES_SETUP` and a fixture name runs before every test that has `FIXTURES_REQUIRED` with the same name. A test with `FIXTURES_CLEANUP` and that name runs after them [S020]. The best part is selection. When you run only one test with `-R`, CTest adds its setup and cleanup tests by itself [S020]. And if the setup test fails, the tests that need it are skipped instead of failing for confusing reasons [S020].

Let us put the options and properties together in a few small scenarios, and you can answer each one before I do.

Scenario one. Your build tree came from plain Ninja, and you add `-C Release` to the `ctest` command. Does it matter? No: on a single-config tree the option has nothing to choose [S020].

Scenario two. Your tests carry the labels unit and db, and you want the tests that have either label. Give one regular expression with a bar between the two words, as we heard a minute ago [S020].

Scenario three. You want to see which tests a long `-R` expression selects, without waiting for them to run. Add `-N`, and CTest lists the selection and runs nothing [S020].

Scenario four. Your project has a test that starts a server, marked as the setup of a fixture named server, a test that stops it, marked as the cleanup, and twenty tests that require the fixture. You run one of the twenty with `-R`. Which tests run, and in which order? Work it out from the fixture rule we just heard. And if the server fails to start, the required test is skipped rather than reported as a confusing failure [S020].

Most real projects use a test framework, and GoogleTest fits into this picture neatly [S021]. You link your test program to the target `GTest::gtest_main`, which brings its own main function, so your file contains only test cases. Then you include the module `GoogleTest` and call `gtest_discover_tests` on the test program. That function runs the program after the build with the option that lists its test cases, and it creates one CTest test for each case, named after the suite and the case with a dot between them [S021]. A nice consequence: when you add a new test case to the C++ file, you do not have to run CMake again. Getting GoogleTest itself onto your machine is a topic of the next lesson.

## Presets: write the command line down once

Let us change the subject. Every developer on a team types long command lines to configure a project: a generator, a build folder, a build type, a few options. And every developer types them a little differently. Presets write them down once, in a file [S007].

There are two files. `CMakePresets.json` sits in the root of the source tree. It holds the project's presets, and it is committed to version control. `CMakeUserPresets.json` sits next to it and holds personal presets, such as the path of your own toolchain or an experiment. It is ignored by Git. The user file can see the project file and may inherit from its presets [S007].

What does a presets file contain? Let me describe the lesson's example in words. At the top there is a version number, here six. Then a list of configure presets. The first is called `common`, it is marked hidden, it chooses the Ninja generator, and it sets the binary directory to a folder inside the source tree's build folder, named after the preset itself, using two macros: one for the source directory and one for the preset name. The second configure preset is called `debug`. It inherits from `common` and adds one cache variable, the build type Debug. Then there is a build preset called `debug` that names the configure preset `debug`, and a test preset called `debug` that names the same configure preset and switches on output on failure [S007].

Let me go through the fields [S007]. The version is the schema of the file. Version six needs CMake 3.25 and is the first that has workflow presets; twelve is the newest that CMake 4.4 reads. A file with a newer schema than the running CMake understands is an error [S007][S024]. That leads to a piece of advice: the highest version is not the best. It locks out everyone with an older CMake, so take the lowest version that has the fields you use [S024].

The `hidden` flag means the preset is only a parent for others. The list command does not show it, and if you name it with `--preset`, CMake refuses it [S007][S025]. `inherits` takes the fields from a parent, and a child may override single cache variables. The lesson's second worked example shows exactly that. A hidden parent holds the generator, the folder and two cache variables. One child inherits everything. A grandchild inherits from that child and overrides one of the two variables. The result: the hidden parent is not listed, each preset gets its own build tree named after it, and the grandchild keeps one variable from the top parent while replacing only the other [S007][S025]. Build and test presets do not repeat the folder; they name a configure preset and take the build tree from it.

You use presets with four commands: `cmake --preset` with a name to configure, `cmake --build --preset` with a name to build, `ctest --preset` with a name to test, and `cmake --list-presets` to see what is there [S007]. Two practical warnings. A `-D` option on the command line still wins over the cache variables of a preset; that was measured on CMake 4.4.4 [S025]. And JSON has no comments and no trailing commas, so a stray comma after the last entry breaks the whole file.

The lesson walks through turning a team's wiki page into a presets file, and the method is worth remembering as three questions. Step one: what do the lines share? In the example, the Ninja lines share the generator, the folder pattern and the request for a compile commands file. That becomes a hidden parent. Step two: what differs? The build type, and one project option. Those go into the children. Step three: does any line not fit? The Visual Studio line has its own generator and platform, and since its configuration is chosen at build time, its build preset names one [S007][S005]. After that, the wiki page shrinks to two short commands. Schema six is enough for every field used, so colleagues with CMake 3.25 or newer can read it [S007]. And settings that exist only on one developer's PC do not belong in the committed file; the file for personal presets from the start of this part is meant for them.

## One command, and what it cannot do

The last kind of preset is the workflow preset. It lists steps in order: configure first, then build and test, and optionally package [S007]. Then a single command, `cmake --workflow --preset` followed by the name, runs all of them in order [S004][S007]. This also solves the "ctest does not build" problem from earlier, because the build step is part of the workflow. And it has a social benefit: a CI server runs the same line as you do, so "works on my machine" and "works on the server" finally mean the same thing [S024].

What a preset does not do is open the developer prompt. If your preset uses Ninja with the MSVC compiler, you still have to start from Developer PowerShell for Visual Studio, or work inside Visual Studio, which sets up the environment itself. The Visual Studio generator needs nothing extra [S024]. A preset records settings; it does not set up a compiler.

In the optional lab, you add tests and a presets file to the `logstat` project and run configure, build and test through presets, so you can feel the difference between typing it all out and naming one preset.

## Misconceptions to drop

Five beliefs to leave behind. "`ctest` builds first": no, it runs what is in the build tree, so build first or use a workflow preset [S020]. "Repeated `-L` means one or the other": no, it means both; one regular expression with a bar means either [S020]. "A hidden preset can be used if I name it": no, `--preset` refuses it, it exists only to be inherited [S007][S025]. "A preset replaces the developer prompt": no, it does not set up MSVC for Ninja [S024]. And "the highest schema version is the best": no, it locks out older CMake versions; take the lowest one that has what you need [S024].

## Recap

Include the CTest module, guard your tests with `BUILD_TESTING`, and register them with `add_test`; with no properties, exit code zero means pass, and `ctest` runs what is already built, it never builds [S020]. Select tests with `-R`, `-E` and `-L`, remembering that repeated labels mean both, and use `-C` on multi-config trees [S020]. Properties such as `WILL_FAIL` and the output regular expressions change the verdict, and fixtures pull in setup and cleanup even when you select a single test [S020]. `CMakePresets.json` is committed and `CMakeUserPresets.json` is personal; hidden presets are parents only, and a `-D` on the command line still wins [S007][S025]. A workflow preset runs configure, build and test with one command, but the compiler environment for Ninja still comes from the developer prompt [S007][S024].
