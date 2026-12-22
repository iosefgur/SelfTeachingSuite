---
id: L01
title: "What cmake really does: configure, generate, build"
minutes: 19
sources: [S004, S005, S006, S007, S008, S025, S026, S027, S031, S032]
---
## Why start with the build model

Welcome to the first lecture of the CMake course. Many people meet CMake as a pile of commands copied from somewhere else, and they are lost the first time a setting is ignored or a build behaves differently on a colleague's machine. We will go the other way round. Today we look at what CMake actually does when you run it, which files it writes, and which program finally calls the compiler. Once you can picture those steps, most of the surprises of the following lessons become easy to explain.

There are three parts today. First, the three steps and the two trees, which together are the model of everything CMake does. Second, generators and configurations, and why the terminal you open on Windows matters. Third, the very first line of every project, the version line, and what its two numbers really mean.

## Three steps, two trees

The first sentence to remember is this: CMake is a build-system generator, not a build system [S027]. It never calls the compiler itself. It writes files for a native build tool, such as Ninja, MSBuild or Make, and that tool calls the compiler [S004][S027]. If you come from C and hand-written makefiles, think of CMake as a program that writes the makefile for you, and then steps aside.

Two commands do all the work [S004]. The first one is `cmake` with the option `-S`, a dot for the current folder, then `-B` and the name `build`. That command runs two steps. The configure step runs your CMakeLists.txt from top to bottom. Then the generate step writes the native files: a file called `build.ninja` for Ninja, or a solution and project files for Visual Studio. It also writes the cache file, `CMakeCache.txt`, into the build folder. Notice what is not in the build folder after this command: no object files, no library, no program. Nothing has been compiled yet [S004][S027].

The second command is `cmake --build` followed by the folder name. That is the build step. CMake simply asks the native tool in that folder to do its job, and the native tool produces the object files, the libraries and the programs [S004].

The option `-S` names the source tree, the folder where your CMakeLists.txt lives. The option `-B` names the build tree [S004]. Keep them apart; this is called an out-of-source build. The reward is a simple promise: the build tree holds nothing you need to keep. Everything in it can be made again from the source tree and your configure options [S004][S026]. If a build tree gets into a strange state, you may delete it and configure again.

Here is a small fact that saves a lot of typing. You do not have to configure again by hand after you edit a CMakeLists.txt. The generated build files remember which CMakeLists.txt files they came from, and the build step notices the change and re-runs CMake by itself. The course measured this on CMake 4.4.4 with Ninja [S025]. So if you ever see the line "Configuring done" in the middle of a build, that is the reason: a CMakeLists.txt changed, and the build ran CMake for you [S025].

How do you look inside when something is unclear? There are four tools worth knowing. Building with the option `-v`, for verbose, prints the real compiler and linker command lines [S004][S025]. Running `cmake` with the options `-N` and `-LA` on the build tree lists the cache entries without configuring again [S004]. The cache variable `CMAKE_EXPORT_COMPILE_COMMANDS`, set to ON, makes CMake write a file called `compile_commands.json`, with one entry per source file and its full command line. Only the Ninja and Makefile generators write that file; the Visual Studio generators do not [S008][S031]. And the option `--trace-expand` prints every CMake command as it runs, with the variables already replaced by their values [S004][S008].

The lesson has a short transcript that shows all three steps in order, and it is worth walking through it in words. You run the configure command with Ninja in the Developer PowerShell. The first lines say which C++ compiler was identified, MSVC, and that the compiler's ABI was detected. That is the configure step doing its work for the first time: CMake looks at the compiler once and stores what it learned in the cache [S004][S025]. Then comes the line "Configuring done". At that moment every CMakeLists.txt has run, and every `message` you wrote has been printed [S004]. Then "Generating done", and a line saying the build files have been written. That is the generate step, and `build.ninja` now exists [S004]. Then you run the build command, and you see numbered lines like "one of two, building C++ object main.cpp" and "two of two, linking executable app.exe". Those lines do not come from CMake at all. They come from Ninja, which calls `cl.exe` and then the linker [S004][S027].

The lesson also uses a trick that returns many times in this course: a pretend compiler. The program sets up a small toolchain file that tells CMake the compiler is MSVC, but points the compiler at a harmless program, so CMake writes all the real command lines into `compile_commands.json`, while nothing is ever compiled [S031]. The project in that example is a program called `tuner` with two compile definitions, `BAND=FM` and `STEREO`. A helper reads the JSON file and prints the interesting options for each source file, and you see that `tuner.cpp` would get exactly the two options "minus D BAND equals FM" and "minus D STEREO". That is what `cl.exe` would see. This trick lets the course show you real compile lines quickly, without waiting for a compiler.

## Generators and configurations

The generator decides which native files are written. You choose it with the option `-G` the first time you configure a build tree [S004][S005]. A configuration is a build variant, such as Debug or Release [S005]. And the most important split in this whole lesson is between single-config and multi-config generators.

A single-config generator, such as plain `Ninja`, writes the rules for one configuration only. You choose that configuration at configure time, with the cache variable `CMAKE_BUILD_TYPE`, for example set to Release. A multi-config generator, such as `Ninja Multi-Config` or `Visual Studio 18 2026`, writes the rules for all configurations at once. You choose one when you build, with the option `--config`, for example `--config Release` [S004][S005][S031].

Now the rule to remember, because it causes more confusion than anything else on this day. A single-config generator uses `CMAKE_BUILD_TYPE` and ignores `--config`. A multi-config generator uses `--config` and ignores `CMAKE_BUILD_TYPE`. And neither of them complains [S004][S005]. So if you pass Release as the build type to a Visual Studio build tree, you do not get an error; you simply get a Debug build, and you may not notice for a long time. Ninja Multi-Config keeps a list of configurations, Debug, Release and RelWithDebInfo, and if you give no `--config` it picks one by a rule that you can look up in the manual [S031].

What happens if you give no build type at all to plain Ninja? It depends on the compiler set-up. With MSVC you get Debug, because a platform file of CMake for MSVC sets it. With GCC or Clang on Linux the build type stays empty, and then no optimisation flags are added at all [S025][S005]. This is a property of the compiler set-up, not of the CMake version [S005].

The lesson's first program shows the difference directly. It writes a tiny project with no languages at all, so no compiler is needed. The project reads the global property `GENERATOR_IS_MULTI_CONFIG`, which is the way to ask in CMake code whether the generator is multi-config [S005], and it prints that value, together with the build type and the list of configuration types. The program configures this project twice, into two separate build trees: once with Ninja and once with Ninja Multi-Config. For Ninja you see zero, not multi-config, and an empty list of configurations. For Ninja Multi-Config you see one, and the list of three configurations [S031]. The build type is empty in both, and there is a reason: because the project uses no languages, the MSVC platform file that would set Debug is never loaded; the course measured this on CMake 4.4.4. And at the end the program lists two build trees, because two generators need two build trees [S005].

That leads to the next point. The generator and the platform are fixed for a build tree. CMake stores them in the cache and refuses another generator in the same folder. If you want another generator, use another folder, or use the option `--fresh`, which throws the old cache away [S004][S005]. On the other hand, you do not need a new folder just because you edited CMakeLists.txt; as we heard, the build re-runs CMake for you [S025][S004].

Now the terminal, which matters on Windows. The Visual Studio generators find the compiler on their own, so any terminal works with them. Ninja is different. Ninja calls `cl.exe` directly, so it needs the MSVC environment variables, such as PATH, INCLUDE and LIB, that the Developer PowerShell for Visual Studio, or the batch file `vcvarsall.bat`, sets up [S031][S005]. In a plain terminal on this course's PC, configuring with Ninja stops at once, because neither `ninja` nor `cl` is found; the course measured this on CMake 4.4.4. So when Ninja works on one machine and fails on another, the first question to ask is: which terminal was opened on each? The lesson's questions ask you to name the ways out.

One small Windows detail from the lab: the default Developer PowerShell builds 32-bit programs, for x86 [S031]. That is fine for learning, but do not mix its build trees with those of a 64-bit prompt.

## Version and policies

The first command of the top CMakeLists.txt is `cmake_minimum_required`, and it comes before `project` [S006]. Every project of this course starts with the same line: minimum required, version three point twenty-five, three dots, four point four. The two numbers mean different things, and that is the point of this section [S006].

The first number, 3.25, is the minimum. An older CMake stops with an error. The course chose 3.25 because it is the first version with the `block` command, with `return` that can propagate values, and with presets schema version 6 including workflow presets [S006][S007], and also because Debian 12 ships it [S026].

The second number, 4.4, is the policy maximum. All policies known up to version 4.4 get their new behaviour. It does not forbid newer versions. CMake 4.5 still runs the project. The upper number simply says which version you tested with [S006]. Many people read the three dots as a range of allowed versions, like a lower and upper bound on a dependency. That reading is wrong, and an exam question checks it.

So what is a policy? A policy is a switch with an OLD and a NEW behaviour, named with the letters CMP and a number. It exists for a transition: old projects keep working while new projects get the fixed behaviour. It is not a feature switch that you turn on and off as you like, and the OLD behaviour is deprecated from the day the policy appears [S006]. A C programmer can think of it like a compiler's compatibility mode for an old language standard: useful during a move, but not a place to stay.

And transitions end. CMake 4.0 removed the OLD behaviour of the policies CMP0000 to CMP0065 [S032]. Therefore a minimum below 3.5 is now an error, and a minimum below 3.10 gives a deprecation warning [S006][S025]. What do you do with a foreign project that you cannot edit, whose first line asks for a version that CMake 4 refuses? There is an escape hatch: a cache variable named `CMAKE_POLICY_VERSION_MINIMUM`, given on the command line with a suitable version number; it is new in 4.0 [S006]. Which number is suitable follows from the removal rule above. In your own projects, do not use that escape hatch. Raise the version in the first line instead.

Two more facts about policies help you read old projects calmly. First, raising the minimum is not a harmless edit: it silently switches every policy up to the new version to its NEW behaviour, so test after you raise it [S006]. Second, setting a policy to OLD just to silence a warning only postpones the problem [S006]. The removal schedule is slow but certain. The policy documentation describes a warning for the OLD behaviour at least about two years after a policy appears, and an error for anything but NEW at least about six years later, in a major version [S006]. CMake 4.0 was exactly such a major version.

## A few more command-line habits

Let us add a handful of command-line details that make daily work smoother. The form with `-S` and `-B` has existed since CMake 3.13, and it is the unambiguous one. The older form, `cmake` followed only by a source folder, uses your current folder as the build tree, which is an easy way to fill a source tree with generated files by accident [S004].

If you give no `-G`, CMake looks at the environment variable `CMAKE_GENERATOR`, and only then falls back to a built-in default [S004]. The option `-A` chooses the platform, and `-T` the toolset [S004]. Like the generator, the platform is fixed for a build tree once it is chosen [S004][S005].

The build command has its own useful options. With `-t` and a name you build only one target. With `-j` and a number you choose how many jobs run in parallel. With `--clean-first` everything is rebuilt, and with `-v`, as we heard, you see each command [S004]. And remember the earlier rule from the other side: `--config` matters only for multi-config generators; on plain Ninja it has no effect [S004].

There is in fact a third command besides configure and build: `cmake --install` with the build folder, which copies the finished files to their final place [S004]. We will use it near the end of the course.

## Five misconceptions to drop

Let us close with the five wrong beliefs the lesson warns about, because each of them costs real time.

First, "cmake compiles my code." No. The configure and generate steps only write files; Ninja or MSBuild runs the compiler [S027][S004].

Second, "passing Release as `CMAKE_BUILD_TYPE` gives a Release build with Visual Studio." The variable is silently ignored by multi-config generators; use `--config Release` when you build [S005].

Third, "the version range up to 4.4 forbids CMake 4.5." The upper number only sets the policies; a newer CMake runs the project [S006].

Fourth, "after changing CMakeLists.txt I need a new build folder." The build re-runs CMake by itself; a new folder is needed only for another generator or platform [S025][S004].

Fifth, "a plain terminal is enough for Ninja." Ninja needs the MSVC environment from the developer prompt; only the Visual Studio generator works from any terminal [S031].

In the optional lab you start a small project called logstat, which counts the lines of a log file that contain a keyword. You build it twice, once with Ninja in Release and once with the Visual Studio generator using `--config Release`. You will see that the Ninja program lies directly in the build folder, while the Visual Studio program lies in a subfolder called Release, one folder per configuration. And with a verbose rebuild you look for the real optimisation option and the C++20 option on the compiler's command line.

## Recap

CMake writes build files and steps aside: the first command configures and generates, the second asks Ninja or MSBuild to build, and the build tree can always be deleted and made again. A single-config generator chooses the configuration at configure time with `CMAKE_BUILD_TYPE`, a multi-config generator chooses it at build time with `--config`, and each silently ignores the other one. One build tree has one generator, and Ninja on Windows needs the Developer PowerShell. Every project starts with `cmake_minimum_required`: the lower number is a hard minimum, the upper number only switches policies to their new behaviour, and newer CMake versions remain welcome.
