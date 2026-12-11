"""Compile & run student code locally (the "Run" button).

Toolchains, in order of preference:
  1. STUDYAPP_CXX / STUDYAPP_CC environment variables (GCC/Clang-style command)
  2. g++ / clang++ (and gcc / clang) on PATH
  3. MSVC: `cl` already on PATH (Developer prompt), else the newest Visual Studio found by vswhere,
     whose environment is captured once from vcvars64.bat
Rust: STUDYAPP_RUSTC, else rustc on PATH, else rustup's default %USERPROFILE%/.cargo/bin (or
$CARGO_HOME/bin) — that folder is often missing from PATH of processes started before rustup was installed.
Single-file programs only (no Cargo, no crates); the MSVC target finds the Visual Studio linker itself.
Python always uses the interpreter running the app.

Safety: code runs as the local user, in a fresh temp directory, with compile/run timeouts, output caps
and at most 2 concurrent runs. The server only accepts same-origin requests from 127.0.0.1/localhost.
"""
from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from dataclasses import dataclass, field
from pathlib import Path

LANG_ALIASES = {"cpp": "cpp", "c++": "cpp", "cxx": "cpp", "cc": "cpp", "c": "c", "python": "python", "py": "python",
                "python3": "python", "rust": "rust", "rs": "rust"}
LANG_LABEL = {"cpp": "C++", "c": "C", "python": "Python", "rust": "Rust"}
SOURCE_FILE = {"cpp": "main.cpp", "c": "main.c", "python": "main.py", "rust": "main.rs"}
RUST_EDITION = "2024"
MAX_CODE = 100_000
MAX_OUTPUT = 20_000
COMPILE_TIMEOUT = 60
RUN_TIMEOUT = 5
# Python programs may start many processes (the git course drives real `git`), which is slow on a busy PC
RUN_TIMEOUTS = {"python": 20}

ENABLED = True                      # set by the server (serve --no-run disables)
_detect_lock = threading.Lock()
_run_slots = threading.Semaphore(2)
_cache: dict | None = None


@dataclass
class Toolchain:
    kind: str                       # gnu | msvc | python | rust
    name: str                       # human readable incl. version
    cxx: str = ""
    cc: str = ""
    env: dict = field(default_factory=dict)


def normalize_language(lang: str | None) -> str | None:
    return LANG_ALIASES.get((lang or "").strip().lower())


# ---------------------------------------------------------------- detection

def _version(cmd: list[str], env=None) -> str:
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, errors="replace", env=env, timeout=20)
        lines = [l.strip() for l in (r.stderr + "\n" + r.stdout).strip().splitlines() if l.strip()]
        return next((l for l in lines if "version" in l.lower()), lines[0] if lines else "")
    except (OSError, subprocess.TimeoutExpired):
        return ""


def _msvc_env() -> dict | None:
    if shutil.which("cl"):
        return dict(os.environ)
    vswhere = Path(os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)")) / "Microsoft Visual Studio" / "Installer" / "vswhere.exe"
    if not vswhere.exists():
        return None
    try:
        path = subprocess.run([str(vswhere), "-latest", "-products", "*", "-requires",
                               "Microsoft.VisualStudio.Component.VC.Tools.x86.x64", "-property", "installationPath"],
                              capture_output=True, text=True, timeout=30).stdout.strip().splitlines()
    except (OSError, subprocess.TimeoutExpired):
        return None
    if not path:
        return None
    vcvars = Path(path[0]) / "VC" / "Auxiliary" / "Build" / "vcvars64.bat"
    if not vcvars.exists():
        return None
    with tempfile.TemporaryDirectory(prefix="studyapp-vc-") as d:
        script = Path(d) / "env.cmd"
        script.write_text(f'@call "{vcvars}" >nul\r\n@set\r\n', encoding="ascii")
        try:
            out = subprocess.run(["cmd", "/d", "/c", str(script)], capture_output=True, text=True, errors="replace",
                                 timeout=120).stdout
        except (OSError, subprocess.TimeoutExpired):
            return None
    env = dict(line.split("=", 1) for line in out.splitlines() if "=" in line and not line.startswith("="))
    return env if "INCLUDE" in env else None


def _which_in(env: dict, exe: str) -> str | None:
    return shutil.which(exe, path=env.get("PATH") or env.get("Path"))


def _find_rustc() -> str | None:
    """STUDYAPP_RUSTC → rustc on PATH → rustup's cargo bin folder (not on PATH for older processes)."""
    if os.environ.get("STUDYAPP_RUSTC"):
        return os.environ["STUDYAPP_RUSTC"]
    found = shutil.which("rustc")
    if found:
        return found
    homes = [Path(os.environ["CARGO_HOME"])] if os.environ.get("CARGO_HOME") else []
    homes.append(Path.home() / ".cargo")
    exe = "rustc.exe" if os.name == "nt" else "rustc"
    return next((str(h / "bin" / exe) for h in homes if (h / "bin" / exe).is_file()), None)


def detect(force: bool = False) -> dict[str, Toolchain | None]:
    global _cache
    with _detect_lock:
        if _cache is not None and not force:
            return _cache
        found: dict[str, Toolchain | None] = {"cpp": None, "c": None,
                                              "python": Toolchain("python", f"Python {sys.version.split()[0]}", cxx=sys.executable),
                                              "rust": None}
        rustc = _find_rustc()
        if rustc:
            ver = _version([rustc, "--version"])
            m = re.match(r"rustc\s+(\S+)", ver)
            found["rust"] = Toolchain("rust", f"rustc {m.group(1)}" if m else (ver or Path(rustc).name), cxx=rustc)
        cxx = os.environ.get("STUDYAPP_CXX") or shutil.which("g++") or shutil.which("clang++")
        cc = os.environ.get("STUDYAPP_CC") or shutil.which("gcc") or shutil.which("clang")
        if cxx:
            found["cpp"] = Toolchain("gnu", _version([cxx, "--version"]) or Path(cxx).name, cxx=cxx)
        if cc:
            found["c"] = Toolchain("gnu", _version([cc, "--version"]) or Path(cc).name, cc=cc)
        if (not cxx or not cc) and os.name == "nt":
            env = _msvc_env()
            cl = _which_in(env, "cl") if env else None
            if env and cl:
                env = {**env, "VSLANG": "1033"}
                ver = _version([cl], env)
                m = re.search(r"Version\s+([\d.]+)", ver)
                tc = Toolchain("msvc", f"MSVC {m.group(1) if m else ''}".strip(), cxx=cl, cc=cl, env=env)
                found["cpp"] = found["cpp"] or tc
                found["c"] = found["c"] or tc
        _cache = found
        return found


def info() -> dict:
    if not ENABLED:
        return {"enabled": False, "languages": {}}
    tcs = detect()
    return {"enabled": True, "languages": {k: v.name for k, v in tcs.items() if v}}


# ---------------------------------------------------------------- run

def _cap(s: str) -> str:
    return s if len(s) <= MAX_OUTPUT else s[:MAX_OUTPUT] + f"\n… [output truncated at {MAX_OUTPUT} characters]"


def _clean(out: str, workdir: str, src_name: str) -> str:
    lines = [l for l in out.replace("\r\n", "\n").splitlines() if l.strip() != src_name]   # MSVC echoes the file name
    text = "\n".join(lines)
    for p in {workdir, workdir.replace("\\", "/"), os.path.realpath(workdir)}:
        text = text.replace(p + os.sep, "").replace(p + "/", "").replace(p, "")
    return _cap(text.strip())


def _compile_cmd(tc: Toolchain, language: str, src: str, exe: str) -> list[str]:
    if tc.kind == "rust":
        return [tc.cxx, "--edition", RUST_EDITION, "-C", "debuginfo=0", "-C", "opt-level=0", src, "-o", exe]
    if tc.kind == "msvc":
        std = "/std:c++20" if language == "cpp" else "/std:c17"
        extra = ["/EHsc", "/permissive-", "/Zc:__cplusplus"] if language == "cpp" else []
        return [tc.cxx, "/nologo", std, "/W4", "/utf-8", "/Od", "/D_CRT_SECURE_NO_WARNINGS", *extra, src, f"/Fe:{exe}"]
    compiler = tc.cxx if language == "cpp" else tc.cc
    std = "-std=c++20" if language == "cpp" else "-std=c17"
    return [compiler, std, "-Wall", "-Wextra", "-pedantic", "-g", "-O0", src, "-o", exe]


def _sweep_leftovers(max_age_s: int = 600) -> None:
    root = Path(tempfile.gettempdir())
    for d in root.glob("studyapp-run-*"):
        try:
            if time.time() - d.stat().st_mtime > max_age_s:
                shutil.rmtree(d, ignore_errors=True)
        except OSError:
            pass


def outputs_match(actual: str, expected: str) -> bool:
    norm = lambda s: "\n".join(l.rstrip() for l in s.replace("\r\n", "\n").strip().splitlines())
    return norm(actual) == norm(expected)


def run_code(language: str, code: str, stdin: str = "", run_timeout: int | None = None) -> dict:
    lang = normalize_language(language)
    run_timeout = run_timeout or RUN_TIMEOUTS.get(lang, RUN_TIMEOUT)
    base = {"language": lang or language, "compiler": None, "status": "unavailable", "compile_output": "",
            "stdout": "", "stderr": "", "exit_code": None, "duration_ms": 0}
    if not ENABLED:
        return {**base, "stderr": "Running code is disabled on this server."}
    if lang is None:
        return {**base, "stderr": f"Unsupported language '{language}'."}
    if len(code) > MAX_CODE:
        return {**base, "status": "rejected", "stderr": "Code is too long."}
    tc = detect().get(lang)
    if tc is None:
        if lang == "rust":
            return {**base, "stderr": "No Rust compiler found. Install Rust (winget install Rustlang.Rustup, then "
                                      "rustup default stable), or set STUDYAPP_RUSTC to the path of rustc."}
        return {**base, "stderr": f"No {lang} compiler found. Install GCC/Clang or Visual Studio with C++ tools, "
                                  "or set STUDYAPP_CXX / STUDYAPP_CC."}
    base["compiler"] = tc.name
    t0 = time.monotonic()
    _sweep_leftovers()
    # ignore_cleanup_errors: on Windows antivirus may still hold the fresh .exe; _sweep_leftovers retries later
    with _run_slots, tempfile.TemporaryDirectory(prefix="studyapp-run-", ignore_cleanup_errors=True) as wd:
        ext = SOURCE_FILE[lang]
        Path(wd, ext).write_text(code, encoding="utf-8")
        env = tc.env or None
        if lang == "python":
            cmd = [tc.cxx, "-I", "-X", "utf8", ext]
        else:
            exe = "prog.exe" if os.name == "nt" else "prog"
            try:
                c = subprocess.run(_compile_cmd(tc, lang, ext, exe), cwd=wd, capture_output=True, text=True,
                                   errors="replace", env=env, timeout=COMPILE_TIMEOUT)
            except subprocess.TimeoutExpired:
                return {**base, "status": "timeout", "compile_output": "Compilation timed out.",
                        "duration_ms": int((time.monotonic() - t0) * 1000)}
            base["compile_output"] = _clean(c.stdout + c.stderr, wd, ext)
            if c.returncode != 0 or not Path(wd, exe).exists():
                return {**base, "status": "compile_error", "exit_code": c.returncode,
                        "duration_ms": int((time.monotonic() - t0) * 1000)}
            cmd = [str(Path(wd, exe))]
        try:
            r = subprocess.run(cmd, cwd=wd, input=stdin or "", capture_output=True, text=True, encoding="utf-8",
                               errors="replace", env=env, timeout=run_timeout)
        except subprocess.TimeoutExpired as e:
            out = e.stdout.decode("utf-8", "replace") if isinstance(e.stdout, bytes) else (e.stdout or "")
            return {**base, "status": "timeout", "stdout": _cap(out),
                    "stderr": f"Program did not finish within {run_timeout} s (infinite loop or waiting for input?).",
                    "duration_ms": int((time.monotonic() - t0) * 1000)}
        status = "ok" if r.returncode == 0 else "runtime_error"
        return {**base, "status": status, "stdout": _cap(r.stdout), "stderr": _clean(r.stderr, wd, ext),
                "exit_code": r.returncode, "duration_ms": int((time.monotonic() - t0) * 1000)}


def warm_up() -> None:
    """Detect toolchains in the background so the first Run click is fast."""
    if ENABLED:
        threading.Thread(target=detect, daemon=True).start()
