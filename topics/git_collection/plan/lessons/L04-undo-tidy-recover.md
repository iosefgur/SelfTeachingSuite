---
id: L04
title: "Undo, tidy up, recover"
subtopics: [ST10, ST11, ST12]
minutes: 60
prerequisites: [L02, L03]
---
## Objectives
By the end you can:
- choose between restore, reset and revert from the situation;
- predict which of the three areas a command changes;
- fold fixes into local commits before you share them;
- recover commits and branches with the reflog;
- use the stash without losing files.

## Theory

### 1. Undo: which tool? (ST10, 10 min)

Ask two questions. **Where is the mistake:** in a file, in the index, or in a commit? If it is in a commit: **has anybody else got this commit?**

| Situation | Command | Changes |
|---|---|---|
| Edit not staged, not wanted | `git restore f` | working tree, from the index; **permanent** [S013] |
| Staged by mistake | `git restore --staged f` | index, from HEAD; your edit stays [S013] |
| Old version of one file wanted | `git restore --source=<commit> f` | working tree, from that commit [S013] |
| Last local commit wrong, keep the work | `git reset --soft HEAD~1` or `--mixed` | branch ref (and index) [S012] |
| Local commit not wanted at all | `git reset --hard HEAD~1` | branch ref, index, files [S012] |
| A **pushed** commit is wrong | `git revert <commit>` | adds a new commit [S014] |

**Restore** works on files and never moves a branch. `--staged` and `--worktree` name the area to write; you can give both. The default is the working tree only [S013]. `git restore f` throws away content that was never stored in Git, so the reflog cannot help [S013].

**Reset** moves the ref of the current branch. The mode says how far it continues [S012]:

| Mode | Branch ref | Index | Files | The change is then |
|---|---|---|---|---|
| `--soft` | moves | – | – | staged |
| `--mixed` (default) | moves | reset | – | in the files, not staged |
| `--hard` | moves | reset | overwritten | gone from all three areas |

Only `--hard` can destroy uncommitted work [S012]. Run `git status` before it. Do not reset a branch that others use: reset rewrites history [S012].

**Revert** creates a new commit with the opposite change. The old commit stays in the history, so this is safe for shared branches. Revert needs a clean working tree [S014].

```text
before          A---B---C          main     (B is bad, all pushed)

git revert B    A---B---C---R      main     (R = the opposite of B)
```

**Reverting a merge** has two special points. A merge commit has two parents, so Git asks which side is the main line: `git revert -m 1 <merge>` stays on the first parent, usually `main` [S014]. And the revert removes the *changes*, not the merge from the history. If you merge the same topic again later, these changes do not come back [S014]. To get them back, you revert the revert (checked on Git 2.56 for this course).

▶ Check: L04-Q2

### 2. Tidy up local commits (ST11, 9 min)

Everything in this section rewrites history. Do it only with commits that you have not shared; the golden rule of L03 applies [S010].

**The last commit.** `git commit --amend` replaces the tip with a new commit that has the same parent. It takes the current index and lets you edit the message; with `--no-edit` the message stays [S002]. The old commit is not changed.

**An older commit.** Stage the fix and record it as a *fixup* for its target:

```text
git commit --fixup=<target>
git rebase -i --autosquash <target>~1
```

The first command makes a commit with the subject `fixup! <old subject>`. The second moves this commit next to its target and combines the two [S002][S011].

**The todo list.** `git rebase -i HEAD~3` opens a list of the commits in `HEAD~3..HEAD`. `HEAD~3` itself is the base and is not rewritten [S010]. The list starts with the **oldest** commit, the reverse of `git log` [S010]:

```text
pick   1111111 read the sensor
reword 2222222 fitler values
fixup  3333333 forgot a semicolon
```

| Command | Meaning [S010][S011] |
|---|---|
| `pick` | keep the commit |
| `reword` | keep it, edit the message |
| `edit` | stop here, so that you can change or split the commit |
| `squash` | combine with the commit above, edit the joined message |
| `fixup` | combine with the commit above, drop this message |
| `drop` | leave the commit out; deleting the line does the same |

You can also change the order of the lines [S010].

**The short way.** To turn your last commits into one, you need no list: `git reset --soft HEAD~2`, then `git commit` [S012]. The ref goes back, and the index still holds the final state.

**What changes.** A rewrite changes the ID of the edited commit **and of all later ones** [S010]. You know the reason from L01: each commit contains its parent's ID [S001]. Earlier commits keep their IDs.

▶ Check: L04-Q5

### 3. Recover and park (ST12, 10 min)

**The reflog** is a log of where HEAD and each branch pointed. `git reflog` shows the one of HEAD, newest entry first. `HEAD@{2}` means "HEAD, two moves ago" [S014]. An analogy: the commit graph is the heap, and the reflog is a list of your old pointer values.

```text
before          A---B---C    main

git reset --hard HEAD~2

after           A            main
                 \
                  B---C      no branch; HEAD@{1} still names C
```

Recovery has two steps. Find the entry, then give the commit a name again [S014][S015]:

```text
git reflog
git branch <name> "HEAD@{1}"
```

Use the quotes: PowerShell needs them for `@{…}` [S006]. A new branch is the careful way, because nothing else moves. `git reset --hard "HEAD@{1}"` takes the current branch back [S014].

Three limits:
- **Local.** The reflog is not shared with other repositories [S014].
- **Temporary.** Entries are kept for about 90 days, or about 30 days if the commit is no longer reachable [S014].
- **Commits only.** Uncommitted changes destroyed by `--hard` do not come back [S012]. (Content that you had staged is already a blob [S001], so `git fsck` may still find it [S015]; do not rely on this.)

**A deleted branch** takes its own reflog with it (checked on Git 2.56 for this course). Look in the reflog of HEAD: you were on this branch when you made its commits. If no reflog helps, `git fsck --full` lists *dangling* commits, to which nothing points [S015].

**The stash** parks uncommitted work, so that you can switch to another task:

| Command [S014] | Effect |
|---|---|
| `git stash push -u -m "text"` | save the changes and clean the working tree; `-u` includes untracked files |
| `git stash list` | list the entries |
| `git stash show -p` | show an entry as a diff |
| `git stash pop` | apply the newest entry, then delete it |
| `git stash apply` | apply it and keep the entry |
| `git stash drop` | delete an entry |

Without `-u`, new files stay in the working tree [S014]. If `pop` runs into a conflict, Git **keeps** the entry: resolve, then run `git stash drop` yourself [S014]. Always write a message; `stash@{3}` tells you nothing after a week.

▶ Check: L04-Q8

## Worked examples

### Example 1. Three resets on the same history
The second commit changes `motor.c`. The program resets by one commit in each mode, prints `git status -s` and the history, and goes back with the reflog each time.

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
    write("motor.c", "int speed = 1;\n")
    run("""
    git init -q -b main
    git add .
    git commit -q -m "slow motor"
    """)
    write("motor.c", "int speed = 9;\n")
    run("git commit -q -a -m fast-motor")

    for mode in ("--soft", "--mixed", "--hard"):
        print(mode)
        run(f"""
        git reset -q {mode} HEAD~1
        git status -s
        git log --format=%s
        git reset -q --hard "HEAD@{{1}}"
        """)
    print("after the way back")
    run("git log --format=%s")
    os.chdir(os.path.dirname(d))
```

Output:
```text
--soft
M  motor.c
slow motor
--mixed
 M motor.c
slow motor
--hard
slow motor
after the way back
fast-motor
slow motor
```

Read the two status columns from L02. After `--soft` the `M` is on the left: the change is staged. After `--mixed` it is on the right: the change is only in the file. After `--hard` there is no status line, because the files match the older commit. In all three cases `git log` shows only `slow motor`: the ref moves in every mode.

### Example 2. A forgotten file goes into an older commit
The commit `menu` should have contained `menu_icons.txt`, but `sound` and `help` already follow. The harness sets `GIT_EDITOR="true"`, so Git accepts the todo list without opening an editor.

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
    run("git init -q -b main")
    for name in ("window", "menu", "sound", "help"):
        write(name + ".c", f"void {name}(void);\n")
        run(f"git add . \n git commit -q -m {name}")

    write("menu_icons.txt", "open save quit\n")
    run("""
    git add menu_icons.txt
    git commit -q --fixup=HEAD~2
    git log --format=%s
    git rebase -q -i --autosquash HEAD~4
    echo -- after autosquash
    git log --format=%s
    echo -- files of the commit "menu"
    git show --format= --name-only HEAD~2
    """)
    os.chdir(os.path.dirname(d))
```

Output:
```text
fixup! menu
help
sound
menu
window
-- after autosquash
help
sound
menu
window
-- files of the commit "menu"
menu.c
menu_icons.txt
```

Five commits became four, and the file is now in `menu`. The base `HEAD~4` is `window`, counted after the fixup commit was added. The target `menu` must be inside the range.

### Example 3. Stash with and without `-u`
One tracked file is changed, and one file is new.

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
    write("report.md", "chapter 1\n")
    run("""
    git init -q -b main
    git add .
    git commit -q -m "report"
    """)
    write("report.md", "chapter 1, better\n")
    write("figure.svg", "<svg/>\n")
    run("""
    git stash push -q -m "without -u"
    echo -- after stash push
    git status -s
    git stash pop -q
    git stash push -q -u -m "with -u"
    echo -- after stash push -u
    git status -s
    git stash list
    git stash pop -q
    echo -- after pop
    git status -s
    """)
    os.chdir(os.path.dirname(d))
```

Output:
```text
-- after stash push
?? figure.svg
-- after stash push -u
stash@{0}: On main: with -u
-- after pop
 M report.md
?? figure.svg
```

Plain `stash push` leaves `figure.svg` behind: `??` is still there. With `-u` the status is empty; the next line comes from `git stash list`. After `pop` both files are back.

### Example 4. What went wrong?
You write a manual in four steps: commit `chapter 1`, commit `chapter 2`, commit `new layout`, and then amend the last one to `new page layout`. The layout was a bad idea. You want to drop **one** commit, but you type `git reset --hard HEAD~2`. Now `git log` shows only `chapter 1`. Keep calm and read the reflog:

```text
HEAD@{0} reset: moving to HEAD~2
HEAD@{1} commit (amend): new page layout
HEAD@{2} commit: new layout
HEAD@{3} commit: chapter 2
```

Read it line by line, from the newest entry:
1. `HEAD@{0}`: the mistake. HEAD is at `chapter 1`.
2. `HEAD@{1}`: the state just before the mistake, with the layout commit that you do not want.
3. `HEAD@{2}`: the layout commit before the amend. You see that the amend made a second commit and left the first one alone.
4. `HEAD@{3}`: `chapter 2`, without any layout. This is the goal.

You are on your own local branch, and there is no uncommitted work, so you can move the branch directly:

```text
git reset --hard "HEAD@{3}"
```

`git log` now shows `chapter 2` and `chapter 1`. This reset is itself a new move of HEAD, so the number of every older entry is now higher by one. Read the list again before you use a number a second time.

## Common misconceptions
- **"Amend edits the commit in place."** It makes a new commit with a new ID [S002].
- **"The reflog saves uncommitted work."** It stores positions of refs, so it can only lead you to commits [S014].
- **"The reflog is pushed with the branch."** It is local [S014].
- **"Revert removes a commit."** It adds one; the bad commit stays visible in the history [S014].
- **"Stash takes everything."** New files need `-u` [S014].

## Summary
- File wrong: `restore`. Local commit wrong: `reset`. Pushed commit wrong: `revert`.
- `--soft` moves the ref; `--mixed` also resets the index; `--hard` also overwrites the files.
- `--amend` repairs the last commit; `--fixup` with `--autosquash` repairs an older one. Private commits only.
- Committed work can be recovered for weeks with `git reflog`; unstaged edits cannot.
- Stash with `-u` and a message; after a conflict in `pop`, drop the entry yourself.

## Optional lab (ungraded, 10–15 min, outside the 75 minutes)
Use only this folder, never one of your own repositories. Check with `git rev-parse --show-toplevel` before each command that discards something.

```bash
mkdir -p "$TEMP/git-lab/L04" && cd "$TEMP/git-lab/L04" && git init -b main
printf 'one\n' > diary.txt && git add . && git commit -m "monday"
printf 'two\n' >> diary.txt && git commit -am "tuesday"
printf 'three\n' >> diary.txt && git commit -am "wednesday"
```

1. Run `git rev-parse --show-toplevel`. It must print the lab folder. Then lose a commit on purpose: `git reset --hard HEAD~1`. Look at `git log --oneline` and at the file: "wednesday" is gone.
2. Run `git reflog`. Find the line of the commit "wednesday".
3. Give it a name: `git branch found "HEAD@{1}"`. Look at `git log --oneline --graph --all`: `found` is one commit ahead of `main`.
4. Bring it back to `main` with `git merge found`. What kind of merge is this?
5. Append a line to `diary.txt`, do not stage it, check the folder again, and run `git restore diary.txt`. Look at `git reflog`: there is no entry for this loss.

Git may print a warning about line endings here, because the system configuration of Git for Windows is active [S029]. You can ignore it in this lab. You may delete the folder `git-lab` in Explorer.

## Check questions

### L04-Q1
- subtopic: ST10
- type: mcq
- difficulty: 1
- question: You have edited `a.c` and have not staged the edit. What does `git restore a.c` do?
- options: A) It takes `a.c` out of the index and leaves your edit in the file B) It puts the last commit's version of `a.c` into a new commit C) It overwrites `a.c` with the version in the index; the edit is lost for good D) It resets `a.c` and saves your edit in the reflog, so that you can get it back later
- answer: C
- hint: From which area does plain `git restore` copy, and to which?
- grading: 1 = C: the index is the source and the working tree is the target; the edit was never stored in Git [S013]. A describes `git restore --staged`; B is wrong, restore makes no commits; D is a dangerous belief, the reflog records only positions of refs [S014]. 0 = any other option.

### L04-Q2
- subtopic: ST10
- type: short
- difficulty: 1
- question: Which mode of `git reset` moves the branch and resets the index, but leaves your files as they are? Write the option.
- answer: --mixed
- accept: --mixed | mixed | git reset --mixed | reset --mixed
- hint: It is also the default.
- grading: 1 = `--mixed`, or "the default mode, without an option" [S012]. 0 = `--soft` (the index stays too) or `--hard` (the files are overwritten).

### L04-Q3
- subtopic: ST10
- type: exercise
- difficulty: 2
- language: python
- question: Setup: `main` has three commits, `add-a`, `add-bad` and `add-c`. Each adds one file: `a.txt`, `bad.txt`, `c.txt`. Imagine that all three are pushed and that other people have pulled them. Task: undo the middle commit `add-bad` without rewriting the history. Wanted result: the three old commits are still there, and a fourth one on top has the subject `Revert "add-bad"`; only `a.txt` and `c.txt` are tracked. Edit only the block "your Git commands". Add `>nul` to hide messages. On paper, write the command.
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
      run("git init -q -b main")
      for name in ("a", "bad", "c"):
          write(name + ".txt", name + "\n")
          run(f"git add . \n git commit -q -m add-{name}")

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s
      git ls-files
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  Revert "add-bad"
  add-c
  add-bad
  add-a
  a.txt
  c.txt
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
      run("git init -q -b main")
      for name in ("a", "bad", "c"):
          write(name + ".txt", name + "\n")
          run(f"git add . \n git commit -q -m add-{name}")

      # --- your Git commands ---
      run("""
      git revert --no-edit HEAD~1 >nul
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s
      git ls-files
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git revert --no-edit HEAD~1`. `HEAD~1` is the middle commit. Revert adds a new commit with the opposite change, so the history that others have stays valid [S014].
- hint: You need a command that adds a commit. How do you name the middle commit, seen from HEAD?
- grading: 1 = `git revert` of the right commit, with or without `--no-edit`. 0.5 = the file is removed by hand in a normal new commit: the history is safe, but the connection to the bad commit is lost. 0 = reset, interactive rebase or amend: these rewrite shared history.

### L04-Q4
- subtopic: ST11
- type: exercise
- difficulty: 2
- language: python
- question: Setup: `main` has three local commits, `add-base`, `add-parser` and `add-tests`; nothing is pushed. Each commit adds one file. You have just corrected `parser.txt` in the working tree; the edit is not staged. Task: this correction belongs to the commit before the last, `add-parser`. Record it as a fixup for that commit, then fold it in with an interactive rebase and `--autosquash`. The harness accepts the todo list without an editor. Wanted result: there are still exactly three commits with the same subjects; `parser.txt` is already correct in the middle one; the last commit changes only `tests.txt`. Edit only the block "your Git commands". On paper, write the two commands.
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
      run("git init -q -b main")
      for name in ("base", "parser", "tests"):
          write(name + ".txt", name + "\n")
          run(f"git add . \n git commit -q -m add-{name}")
      write("parser.txt", "parser fixed\n")

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s
      git show HEAD~1:parser.txt
      git diff --name-only HEAD~1 HEAD
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  add-tests
  add-parser
  add-base
  parser fixed
  tests.txt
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
      run("git init -q -b main")
      for name in ("base", "parser", "tests"):
          write(name + ".txt", name + "\n")
          run(f"git add . \n git commit -q -m add-{name}")
      write("parser.txt", "parser fixed\n")

      # --- your Git commands ---
      run("""
      git commit -q -a --fixup=HEAD~1
      git rebase -q -i --autosquash HEAD~3
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s
      git show HEAD~1:parser.txt
      git diff --name-only HEAD~1 HEAD
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git commit -a --fixup=HEAD~1` records the correction as `fixup! add-parser`; `HEAD~1` is `add-parser` at this moment. Then `git rebase -i --autosquash HEAD~3`: there are now four commits, so `HEAD~3` is `add-base`, and the target is inside the range [S002][S011].
- hint: After the fixup commit there is one more commit. Count again before you choose the base of the rebase.
- grading: 1 = a fixup commit with the right target, and a rebase whose range includes this target (`HEAD~3` or `--root`). 0.5 = the fixup commit is right, but the rebase is missing or its base is wrong, for example `HEAD~2`; or the same result was reached without `--fixup`. 0 = the fix went into the last commit (`--amend`) or stayed a separate commit.

### L04-Q5
- subtopic: ST11
- type: short
- difficulty: 1
- question: On a linear history of ten commits you run `git rebase -i HEAD~3`. How many commits are in the todo list? Answer with a number.
- answer: 3
- accept: 3 | three | 3 commits
- hint: `HEAD~3` is the base. Is the base rewritten?
- grading: 1 = 3: the list holds the range `HEAD~3..HEAD`, so `HEAD~2`, `HEAD~1` and `HEAD` [S010]. 0 = 4 (this counts the base too), 2 or any other number.

### L04-Q6
- subtopic: ST12
- type: short
- difficulty: 1
- question: Which option makes `git stash push` include untracked files, but not ignored ones?
- answer: -u
- accept: -u | --include-untracked | git stash push -u | git stash push --include-untracked | git stash -u
- hint: Think of the first letter of the word "untracked".
- grading: 1 = `-u` or `--include-untracked` [S014]. 0.5 = `-a` or `--all`: this takes the ignored files too. 0 = any other option.

### L04-Q7
- subtopic: ST12
- type: mcq
- difficulty: 1
- question: You ran `git reset --hard` with the wrong target, and two local commits have disappeared from `git log`. Which command do you run first?
- options: A) `git log`, with a longer list of commits B) `git reflog` C) `git stash list` D) `git fetch`
- answer: B
- hint: Which list records the moves of HEAD?
- grading: 1 = B: the reflog names the commit at which HEAD stood before the reset [S014]. A shows only commits that can be reached from the new position; C is wrong, reset does not fill the stash; D gets commits from the remote, and these commits were never pushed. 0 = any other option.

### L04-Q8
- subtopic: ST12
- type: explain
- difficulty: 2
- question: You had two local commits and, in addition, unstaged edits in several tracked files. Then you ran `git reset --hard HEAD~2`. What can you get back, and how? What can you not get back? Give the reason for the difference.
- answer: The two **commits** can be recovered. They are still in the object database, and the reflog names the last one: find it with `git reflog`, then `git branch rescue "HEAD@{1}"` or `git reset --hard "HEAD@{1}"` [S014]. The **unstaged edits** are lost. They existed only as files in the working tree, and `--hard` overwrote these files. They were never added, so no object was written, and neither the reflog nor `git fsck` can find them [S012].
- hint: Which of the two kinds of work was ever written to the object database?
- grading: 1 = commits recoverable through the reflog with a suitable second command, edits lost, and the reason (stored as objects or not). 0.5 = the right division without the reason, or without the way to recover. 0 = "everything is lost" or "the reflog brings everything back".
