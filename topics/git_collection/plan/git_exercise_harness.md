# Harness for runnable Git exercises

The Run button has no shell language, so exercises are `language: python` programs that drive the real `git`
in a temporary directory. Verified 2026-12-11 with Python 3.12 and git 2.56.0.windows.4: output is identical on
every run, commit hashes included (fixed identity and dates), about 1.4 s for 13 commands (the app stops Python programs after 20 s; aim for < 3 s).

```python
import os, subprocess, tempfile
os.environ.update(GIT_AUTHOR_NAME="Student", GIT_AUTHOR_EMAIL="student@example.com",
                  GIT_COMMITTER_NAME="Student", GIT_COMMITTER_EMAIL="student@example.com",
                  GIT_AUTHOR_DATE="2026-01-01T12:00:00Z", GIT_COMMITTER_DATE="2026-01-01T12:00:00Z",
                  GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1", GIT_EDITOR="true")

def run(script):
    for line in script.strip().splitlines():
        r = subprocess.run(line, shell=True, capture_output=True, text=True)
        out = (r.stdout + (r.stderr if r.returncode else "")).strip()
        if out:
            print(out)

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
    os.chdir(d)
    run("""
git init -q -b main
echo one> a.txt
git add a.txt
git commit -q -m "one"
git log --oneline --format=%s
""")
    os.chdir(os.path.dirname(d))
```

Rules: the student edits only the Git commands inside `run("""...""")`; lines run in cmd.exe on Windows, so use
double quotes, `echo text> file`, and no Bash syntax. Never touch a path outside `d`, the network, or global
config; a "remote" is a bare repository inside `d`. Keep to about 25 commands. Prefer `--format=%s` and similar so
expected output doesn't depend on the Git version. Every commit has the same timestamp, so don't let an expected
output depend on date order (use `--topo-order` or distinct dates). The phone has no Run button: questions must
still make sense when only read.
