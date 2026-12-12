# Harness for runnable CMake exercises

**The binding harness is in `lesson_specs.md`, section 2.** An earlier version stood here; it needed `ninja` on PATH, which a
plain terminal doesn't have. The current one finds Visual Studio's copy and adds a pretend compiler, so nothing is compiled.
All 33 exercises were run on 2026-12-11 in a clean environment (no `cl`, no `ninja` on PATH): 0.2-1.6 s each.

Why no real builds in the Run button (cmake 4.4.4, MSVC 19.51): about 3 s when idle with Ninja, but 28-60 s on a busy PC, and
70-120 s with the Visual Studio generator. The app stops Python programs after 20 s.
