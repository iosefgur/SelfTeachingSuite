---
id: L02
title: "Precise commits, ignore rules and reading history"
subtopics: [ST04, ST05, ST06]
minutes: 60
prerequisites: [L01]
---
## Objectives
By the end you can:
- **read** `git status -s` and **choose** the right `git diff`;
- **commit** one part of a file and leave the rest for later;
- **write** ignore rules and **untrack** files that should never have been committed;
- **react** correctly to a committed secret;
- **use** `^`, `~`, `..`, `...` and `-S` to find commits.

## Theory

### 1. The index is the next commit (7 min)
`git add` copies the content **of this moment** into the index. If you edit the file again, the new edit is not staged
[S002]. `git commit` records the index, not the working tree [S002].

`git status -s` prints two columns before each name [S002]:

| Left column: index against HEAD | Right column: working tree against index |
|---|---|
| `M ` staged | ` M` edited, not staged |

`??` marks an untracked file. A letter in both columns means that both comparisons found a difference.

The three diffs compare the same areas [S002][S007]:

```text
HEAD commit <--- git diff --staged ---> index <--- git diff ---> working tree
     <------------------------ git diff HEAD ------------------------>
```

So an empty `git diff` means "nothing **unstaged**", not "nothing changed".

Two short forms of commit:
- `git commit -a` first stages every modified or deleted **tracked** file. New files are left out [S002].
- `git commit <paths>` records the **working tree** version of these paths. Other staged changes stay staged and are not
  in the commit [S002].

▶ Check question: L02-Q1 asks for the meaning of `MM`. Then do L02-Q3.

### 2. Small commits, good messages (6 min)
Put one logical change in each commit. Small, complete commits are easier to review, to search with bisect, and to
revert one by one [S018][S019].

Often one file holds two unrelated edits. `git add -p` shows the edits **hunk** by hunk (a hunk is one continuous block
of changes) and asks what to do [S002]:

| Key | Meaning |
|---|---|
| `y` / `n` | stage this hunk / do not |
| `s` | split it into smaller hunks |
| `e` | edit the hunk by hand |
| `?` | show all keys |

The exercise programs have no keyboard. There, `echo y| git add -p f.c` answers the first hunk with `y`; then the input
ends, and the other hunks stay unstaged.

Before you commit, run `git diff --staged`. `git diff --check` finds whitespace errors and forgotten conflict markers
[S007].

A message has a fixed shape [S002]:

```text
Reject empty host names

The resolver waited 30 s for an empty name.
Return an error at once instead.
```

Summary of about 50 characters in the imperative, a blank line, then a body of about 72 characters per line. The body
gives the **reason**; the diff already shows what changed.

▶ Check question: L02-Q2 makes two commits from one file.

### 3. Ignore rules and secrets (7 min)
Ignore rules affect **untracked files only**. A tracked file stays tracked, even if a pattern matches. To stop tracking
it and keep it on disk, use `git rm --cached <file>`, then commit [S002][S003].

Patterns [S003]:

| Pattern | Matches |
|---|---|
| `*.obj` | at any depth, because it has no slash |
| `/todo.txt` | only next to this `.gitignore`: a slash at the start or in the middle anchors the pattern |
| `gen/` | directories only, because of the slash at the end |
| `docs/**/x.pdf` | `**` crosses directories; `*` never matches a slash |
| `!main.obj` | includes a file again |

Two rules decide conflicts. Within one file the **last** matching line wins. And `!` cannot rescue a file whose
**parent directory** is excluded [S003].

Git can explain its decision: `git check-ignore -v <path>` prints file, line and pattern [S029].

Rules live in three places: `.gitignore` (committed, for the team), `.git/info/exclude` (this clone only), and the file
in `core.excludesFile` (you, in all repositories) [S003].

**You committed a secret.** Do this in order:
1. **Revoke or rotate it first.** Once it opens nothing, rewriting history is usually not needed [S026].
2. Then remove it from the current files and add an ignore rule. This does **not** remove it from history: the old
   commits still hold the blob [S026].
3. A history rewrite, with the tool git-filter-repo, is for data that you cannot revoke, such as personal data. The
   commit IDs change, and everyone must clone again [S026].

▶ Check question: L02-Q4 is about a tracked file that "ignores" the ignore rule. Then do L02-Q5.

### 4. Naming commits and ranges (8 min)
`~` and `^` start from any commit [S006]:
- `X~n` goes back n generations, always through the **first** parent.
- `X^n` is the n-th **parent** of X. This matters only for merges. `X^` is the same as `X^1` and `X~1`.

The first parent of a merge is the branch that you were on when you merged [S006].

```text
A---B-------C---M   main, HEAD
     \         /
      D---E---F     fix
```

Here `HEAD~1` = `HEAD^1` = C, `HEAD^2` = F and `HEAD~2` = B. The forms combine: `HEAD^2~2` is D. `HEAD^3` does not
exist, because M has only two parents.

Ranges select sets of commits in `git log` [S006]:

| Form | Commits reachable from |
|---|---|
| `A..B` | B, but not A |
| `A...B` | A or B, but not both |

`git diff` compares two snapshots, not sets, and reads the dots differently [S006][S007]:

| Form | Compares |
|---|---|
| `git diff A..B` | tip A with tip B |
| `git diff A...B` | the **merge base** (best common ancestor) with B |

`<revision>:<path>` names a file in a commit, for example `git show HEAD~3:readme.txt` [S006].

Windows detail: quote names with `^` in cmd.exe, and names with `@{…}` in PowerShell [S006].

▶ Check question: L02-Q7 asks for `HEAD~2`. Then do L02-Q6.

### 5. Searching history (4 min)
| You ask | Command [S007] |
|---|---|
| What does the graph look like? | `git log --oneline --graph --all` |
| Which commits added or removed this text? | `git log -S"text"` (the number of occurrences changed) |
| Which diffs contain a line that matches? | `git log -G"regex"` |
| How did these lines develop? | `git log -L 10,20:f.c` |
| What happened to the file before its rename? | `git log --follow -- f.c` |
| Who last changed these lines? | `git blame -L 10,20 -w f.c` (`-w` ignores whitespace) |

If one commit reformatted everything, skip it with `git blame --ignore-rev <commit>` [S007].

Blame shows only lines that still exist. For deleted code, use `-S` [S007].

▶ Check question: L02-Q8 looks for a function that is gone.

## Worked examples

### P1. One file, three diffs
One line is staged; two more lines are added later.

```python
import os, subprocess, tempfile
os.environ.update(GIT_AUTHOR_NAME="Student", GIT_AUTHOR_EMAIL="student@example.com",
                  GIT_COMMITTER_NAME="Student", GIT_COMMITTER_EMAIL="student@example.com",
                  GIT_AUTHOR_DATE="2026-01-01T12:00:00Z", GIT_COMMITTER_DATE="2026-01-01T12:00:00Z",
                  GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1", GIT_EDITOR="true")

def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", newline="\n") as f:
        f.write(text)

def run(script):
    for line in script.strip().splitlines():
        r = subprocess.run(line.strip(), shell=True, capture_output=True, text=True)
        out = (r.stdout + (r.stderr if r.returncode else "")).rstrip()
        if out:
            print(out)

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
    os.chdir(d)
    write("recipe.txt", "flour\nwater\n")
    run("""
    git init -q -b main
    git add .
    git commit -q -m "add recipe"
    """)
    write("recipe.txt", "flour\nwater\nsalt\n")
    run("git add recipe.txt")                                   # salt is staged
    write("recipe.txt", "flour\nwater\nsalt\nyeast\nsugar\n")  # two more lines, not staged
    run("git status -s")
    for command in ("git diff", "git diff --staged", "git diff HEAD"):
        print("---", command)
        run(command + " --stat")
    os.chdir(os.path.dirname(d))
```

Output:

```text
MM recipe.txt
--- git diff
 recipe.txt | 2 ++
 1 file changed, 2 insertions(+)
--- git diff --staged
 recipe.txt | 1 +
 1 file changed, 1 insertion(+)
--- git diff HEAD
 recipe.txt | 3 +++
 1 file changed, 3 insertions(+)
```

2 + 1 = 3: the first two diffs are the two steps, and `git diff HEAD` is the whole way. A plain `git commit` would
record one new line, `salt`.

### P2. Ask Git why a file is ignored
```python
import os, subprocess, tempfile
os.environ.update(GIT_AUTHOR_NAME="Student", GIT_AUTHOR_EMAIL="student@example.com",
                  GIT_COMMITTER_NAME="Student", GIT_COMMITTER_EMAIL="student@example.com",
                  GIT_AUTHOR_DATE="2026-01-01T12:00:00Z", GIT_COMMITTER_DATE="2026-01-01T12:00:00Z",
                  GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1", GIT_EDITOR="true")

def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", newline="\n") as f:
        f.write(text)

def run(script):
    for line in script.strip().splitlines():
        r = subprocess.run(line.strip(), shell=True, capture_output=True, text=True)
        out = (r.stdout + (r.stderr if r.returncode else "")).rstrip()
        if out:
            print(out)

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
    os.chdir(d)
    write(".gitignore", "*.tmp\n!golden.tmp\ncache/\ndocs/**/*.pdf\n")
    run("git init -q -b main")
    for path in ("a.tmp", "tests/golden.tmp", "cache/golden.tmp", "docs/api/v2/manual.pdf", "src/main.c"):
        print("---", path)
        run(f"git check-ignore -v {path}")
    os.chdir(os.path.dirname(d))
```

Output:

```text
--- a.tmp
.gitignore:1:*.tmp	a.tmp
--- tests/golden.tmp
.gitignore:2:!golden.tmp	tests/golden.tmp
--- cache/golden.tmp
.gitignore:3:cache/	cache/golden.tmp
--- docs/api/v2/manual.pdf
.gitignore:4:docs/**/*.pdf	docs/api/v2/manual.pdf
--- src/main.c
```

- `tests/golden.tmp` matches lines 1 and 2. The last one wins, and it starts with `!`: the file is **not** ignored.
- `cache/golden.tmp` has the same name, but its directory is excluded by line 3. Line 2 cannot rescue it.
- `docs/api/v2/manual.pdf` needs `**`, because two directories lie between `docs` and the file.
- `src/main.c` prints nothing: no rule matches.

### P3. Parents of a merge
```python
import os, subprocess, tempfile
os.environ.update(GIT_AUTHOR_NAME="Student", GIT_AUTHOR_EMAIL="student@example.com",
                  GIT_COMMITTER_NAME="Student", GIT_COMMITTER_EMAIL="student@example.com",
                  GIT_AUTHOR_DATE="2026-01-01T12:00:00Z", GIT_COMMITTER_DATE="2026-01-01T12:00:00Z",
                  GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1", GIT_EDITOR="true")

def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", newline="\n") as f:
        f.write(text)

def run(script):
    for line in script.strip().splitlines():
        r = subprocess.run(line.strip(), shell=True, capture_output=True, text=True)
        out = (r.stdout + (r.stderr if r.returncode else "")).rstrip()
        if out:
            print(out)

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
    os.chdir(d)
    run("""
    git init -q -b main
    git commit -q --allow-empty -m "start game"
    git commit -q --allow-empty -m "add menu"
    git switch -q -c sound
    git commit -q --allow-empty -m "load samples"
    git commit -q --allow-empty -m "mix channels"
    git switch -q main
    git commit -q --allow-empty -m "draw score"
    git merge -q --no-ff -m "merge sound" sound
    """)
    for name in ("HEAD^1", "HEAD^2", "HEAD~2"):
        print(name, "=", end=" ", flush=True)
        run(f'git log -1 --format=%s "{name}"')
    os.chdir(os.path.dirname(d))
```

Output:

```text
HEAD^1 = draw score
HEAD^2 = mix channels
HEAD~2 = add menu
```

The merge was made on `main`, so parent 1 is the old tip of `main`, and parent 2 is the tip of `sound`. `HEAD~2` follows
first parents only: merge → `draw score` → `add menu`. It never enters `sound`.

### Ranges on one graph
```text
A---B---C---D        main
     \
      E---F---G      topic
```

| Command | Result | Why |
|---|---|---|
| `git log main..topic` | G, F, E | reachable from `topic`, not from `main` |
| `git log main...topic` | C, D, E, F, G | on one side only; A and B are on both |
| `git diff main...topic` | the changes of E, F and G | from the merge base B to G |
| `git diff main..topic` | E, F, G **and the reverse of C and D** | from snapshot D to snapshot G |

The last row surprises people in reviews: work that `main` added looks as if `topic` had deleted it. The
results in this table were checked on Git 2.56 for this course.

## Common misconceptions
- **"An empty `git diff` means nothing changed."** Everything may be staged. Look at `git diff --staged` [S002].
- **"`.gitignore` untracks a file."** It affects untracked files only; use `git rm --cached` [S003].
- **"`HEAD^3` is `HEAD~3`."** The first is the third parent of one merge, the second is three generations back [S006].
- **"Deleting the file removes the secret."** The old commits still contain it. Revoke the secret [S026].
- **"`...` means the same in `log` and `diff`."** In `log` it is a set of commits; in `diff` it starts at the merge base
  [S006][S007].

## Summary
- The index is the next commit. `git diff` shows what is not staged, `git diff --staged` what is.
- `git add -p` splits a file into several focused commits; the message gives the reason.
- Ignore rules affect untracked files only; `git check-ignore -v` explains them.
- A leaked secret is revoked first. Deleting the file does not clean the history.
- `~` follows first parents, `^n` picks a parent, `..` is one side, `...` is both sides (in `log`).

## Optional lab (ungraded, 10–15 min, outside the 75 minutes)
Use only this folder, never one of your own repositories. Check with `git rev-parse --show-toplevel` before each command
that discards something.

Open **Git Bash**:

```bash
mkdir -p "$TEMP/git-lab/L02" && cd "$TEMP/git-lab/L02" && git init -b main
git rev-parse --show-toplevel
for i in $(seq 1 40); do printf 'line %s\n' "$i"; done > story.txt
git add story.txt
git commit -m "Add story"
```

Now open `story.txt` in your editor and change about 30 lines: some next to each other, some with one or two unchanged
lines between them, and some far away. Then run:

```bash
git add -p story.txt
git diff --staged
git diff
```

What to look for:
- Use `s` on a large hunk. Git can split only where unchanged lines lie between the changes.
- Use `e` on a hunk without such a gap. The editor explains how to leave out a line: delete a `+` line, or turn a `-` at
  the start of a line into a space.
- `git diff --staged` and `git diff` together show all your edits; no edit is lost.
- Commit the first part, and then the rest with a second message.
- You may see a warning about LF and CRLF. It comes from `core.autocrlf=true` in your system config.

You may delete the folder `git-lab` in Explorer.

## Check questions

### L02-Q1
- subtopic: ST04
- type: mcq
- difficulty: 1
- question: `git status -s` prints `MM util.c`. What does `MM` mean?
- options: A) The file has a merge conflict B) The file was modified in the last two commits C) The file was modified and staged, then modified again D) The file was modified and moved to another directory
- answer: C
- hint: The two columns are two comparisons: index against HEAD, and working tree against index.
- grading: 1 = C: left `M` = the index differs from HEAD, right `M` = the working tree differs from the index [S002]. A, B and D read the two letters as one code; they are two independent comparisons of the current state. 0 = any other option.

### L02-Q2
- subtopic: ST04
- type: exercise
- difficulty: 2
- language: python
- question: `notes.txt` has 20 lines and two unrelated edits, not staged: line 2 was fixed and line 18 was extended. Make **two** commits: first only the edit in line 2, with the message `fix line 2`; then the edit in line 18, with the message `extend line 18`. Stage the first hunk with `git add -p`. There is no keyboard here, so pipe the answer: `echo y| git add -p notes.txt >nul`. The check prints the subjects, the edited lines in the first of your two commits, and the status.
- starter:
  ```python
  import os, subprocess, tempfile
  os.environ.update(GIT_AUTHOR_NAME="Student", GIT_AUTHOR_EMAIL="student@example.com",
                    GIT_COMMITTER_NAME="Student", GIT_COMMITTER_EMAIL="student@example.com",
                    GIT_AUTHOR_DATE="2026-01-01T12:00:00Z", GIT_COMMITTER_DATE="2026-01-01T12:00:00Z",
                    GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1", GIT_EDITOR="true")

  def write(path, text):
      os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
      with open(path, "w", newline="\n") as f:
          f.write(text)

  def run(script):
      for line in script.strip().splitlines():
          r = subprocess.run(line.strip(), shell=True, capture_output=True, text=True)
          out = (r.stdout + (r.stderr if r.returncode else "")).rstrip()
          if out:
              print(out)

  with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
      os.chdir(d)
      # setup (given)
      lines = [f"line {i}" for i in range(1, 21)]
      write("notes.txt", "\n".join(lines) + "\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      """)
      lines[1] = "line 2 FIXED"
      lines[17] = "line 18 NEW"
      write("notes.txt", "\n".join(lines) + "\n")

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s
      git grep -h -E "FIXED|NEW" HEAD~1
      git status -s
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  extend line 18
  fix line 2
  base
  line 2 FIXED
  ```
- solution:
  ```python
  import os, subprocess, tempfile
  os.environ.update(GIT_AUTHOR_NAME="Student", GIT_AUTHOR_EMAIL="student@example.com",
                    GIT_COMMITTER_NAME="Student", GIT_COMMITTER_EMAIL="student@example.com",
                    GIT_AUTHOR_DATE="2026-01-01T12:00:00Z", GIT_COMMITTER_DATE="2026-01-01T12:00:00Z",
                    GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1", GIT_EDITOR="true")

  def write(path, text):
      os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
      with open(path, "w", newline="\n") as f:
          f.write(text)

  def run(script):
      for line in script.strip().splitlines():
          r = subprocess.run(line.strip(), shell=True, capture_output=True, text=True)
          out = (r.stdout + (r.stderr if r.returncode else "")).rstrip()
          if out:
              print(out)

  with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
      os.chdir(d)
      # setup (given)
      lines = [f"line {i}" for i in range(1, 21)]
      write("notes.txt", "\n".join(lines) + "\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      """)
      lines[1] = "line 2 FIXED"
      lines[17] = "line 18 NEW"
      write("notes.txt", "\n".join(lines) + "\n")

      # --- your Git commands ---
      run("""
      echo y| git add -p notes.txt >nul
      git commit -q -m "fix line 2"
      git commit -q -a -m "extend line 18"
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s
      git grep -h -E "FIXED|NEW" HEAD~1
      git status -s
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `echo y| git add -p notes.txt >nul`, `git commit -q -m "fix line 2"`, `git commit -q -a -m "extend line 18"`. The `y` stages the first hunk; the input then ends, and the second hunk stays in the working tree. The first commit records the index only, so line 18 is not in it [S002].
- hint: After `add -p`, commit **without** `-a`. Where is the second edit then?
- grading: 1 = two commits, the first contains only line 2, the second line 18, and the status is clean (`git add` + `git commit` for the second one is fine). 0.5 = two commits, but both edits are in the first or the messages are swapped. 0 = one commit with both edits.

### L02-Q3
- subtopic: ST04
- type: short
- difficulty: 2
- question: Which `git diff` command shows exactly what the next plain `git commit` will record?
- answer: `git diff --staged` (the same as `--cached`). It compares the index with HEAD, and a plain commit records the index [S002][S007].
- accept: git diff --staged | git diff --cached | diff --staged | diff --cached | --staged | --cached
- hint: A commit records the index. Compare the index with the last commit.
- grading: 1 = `git diff --staged` or `--cached`. 0 = `git diff` (unstaged edits only) or `git diff HEAD` (staged and unstaged together).

### L02-Q4
- subtopic: ST05
- type: mcq
- difficulty: 2
- question: `build/app.o` was committed long ago. You add `*.o` to `.gitignore`, but after each build `git status` still shows the file as modified. What is the cause, and what is the fix?
- options: A) Ignore rules affect untracked files only; run `git rm --cached build/app.o` and commit B) The pattern has no slash, so it works only in the top directory; write `build/*.o` C) `.gitignore` takes effect only after it is pushed; push it D) The index is out of date; run `git add build/app.o` once more
- answer: A
- hint: Is the file tracked or untracked?
- grading: 1 = A: a tracked file stays tracked whatever the patterns say [S003]. B is wrong because a pattern without a slash matches at any depth. C is wrong because Git reads the local file. D stages the unwanted file again. 0 = any other option.

### L02-Q5
- subtopic: ST05
- type: true-false
- difficulty: 2
- question: `.gitignore` contains the two lines `build/` and `!build/keep.txt`, in this order. A new file `build/keep.txt` is then **not** ignored.
- answer: False
- hint: Two rules apply here. One is about the last line. The other is about the parent directory.
- grading: 1 = False: the file **is** ignored. Its parent directory is excluded, and `!` cannot include a file again inside an excluded directory [S003]. 0 = True.

### L02-Q6
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: python
- question: The branches `main` and `topic` have diverged after a common commit. `topic` has two own commits, `main` has one. You are on `main`. Print the **subjects** (`--format=%s`) of: first the commits that are only on `topic`, then the commits that are only on `main`, then the one commit where the branches fork. Change nothing.
- starter:
  ```python
  import os, subprocess, tempfile
  os.environ.update(GIT_AUTHOR_NAME="Student", GIT_AUTHOR_EMAIL="student@example.com",
                    GIT_COMMITTER_NAME="Student", GIT_COMMITTER_EMAIL="student@example.com",
                    GIT_AUTHOR_DATE="2026-01-01T12:00:00Z", GIT_COMMITTER_DATE="2026-01-01T12:00:00Z",
                    GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1", GIT_EDITOR="true")

  def write(path, text):
      os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
      with open(path, "w", newline="\n") as f:
          f.write(text)

  def run(script):
      for line in script.strip().splitlines():
          r = subprocess.run(line.strip(), shell=True, capture_output=True, text=True)
          out = (r.stdout + (r.stderr if r.returncode else "")).rstrip()
          if out:
              print(out)

  with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
      os.chdir(d)
      # setup (given)
      run("""
      git init -q -b main
      git commit -q --allow-empty -m "base"
      git switch -q -c topic
      git commit -q --allow-empty -m "topic 1"
      git commit -q --allow-empty -m "topic 2"
      git switch -q main
      git commit -q --allow-empty -m "main 1"
      """)

      # --- your Git commands ---
      run("""
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  topic 2
  topic 1
  main 1
  base
  ```
- solution:
  ```python
  import os, subprocess, tempfile
  os.environ.update(GIT_AUTHOR_NAME="Student", GIT_AUTHOR_EMAIL="student@example.com",
                    GIT_COMMITTER_NAME="Student", GIT_COMMITTER_EMAIL="student@example.com",
                    GIT_AUTHOR_DATE="2026-01-01T12:00:00Z", GIT_COMMITTER_DATE="2026-01-01T12:00:00Z",
                    GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1", GIT_EDITOR="true")

  def write(path, text):
      os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
      with open(path, "w", newline="\n") as f:
          f.write(text)

  def run(script):
      for line in script.strip().splitlines():
          r = subprocess.run(line.strip(), shell=True, capture_output=True, text=True)
          out = (r.stdout + (r.stderr if r.returncode else "")).rstrip()
          if out:
              print(out)

  with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
      os.chdir(d)
      # setup (given)
      run("""
      git init -q -b main
      git commit -q --allow-empty -m "base"
      git switch -q -c topic
      git commit -q --allow-empty -m "topic 1"
      git commit -q --allow-empty -m "topic 2"
      git switch -q main
      git commit -q --allow-empty -m "main 1"
      """)

      # --- your Git commands ---
      run("""
      git log --format=%s main..topic
      git log --format=%s topic..main
      git log -1 --format=%s topic~2
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git log --format=%s main..topic`, `git log --format=%s topic..main`, `git log -1 --format=%s topic~2`. `A..B` means reachable from B but not from A [S006]. The fork is two steps before `topic` (`main~1` is the same commit).
- hint: `A..B` reads "on B, not on A". For the last line, count the steps back from a tip and use `-1` to print one commit.
- grading: 1 = three read-only commands with the correct sets (`main~1` or `git merge-base main topic` for the last one is fine). 0.5 = the two ranges are swapped, or the fork is missing. 0 = no range is used and the output is wrong, or the subjects are printed with `echo`.

### L02-Q7
- subtopic: ST06
- type: short
- difficulty: 1
- question: The history is linear: A-B-C-D-E, where A is the oldest commit and HEAD = E. Which commit is `HEAD~2`?
- answer: C. `HEAD~1` is D, `HEAD~2` is C [S006].
- accept: C | commit C
- hint: `HEAD~0` is E itself.
- grading: 1 = C. 0 = any other commit (D is `HEAD~1`, B is `HEAD~3`).

### L02-Q8
- subtopic: ST06
- type: mcq
- difficulty: 1
- question: The function `parse_hdr` no longer exists in the code. Which command lists the commits that added or removed its name?
- options: A) `git blame parser.c` B) `git log --grep="parse_hdr"` C) `git diff --stat HEAD~10 HEAD` D) `git log -S"parse_hdr"`
- answer: D
- hint: You need a search in the content of the changes, not in the messages.
- grading: 1 = D: `-S` finds commits that change the number of occurrences of a text [S007]. A shows only lines that still exist. B searches the commit messages. C counts changed lines per file. 0 = any other option.
