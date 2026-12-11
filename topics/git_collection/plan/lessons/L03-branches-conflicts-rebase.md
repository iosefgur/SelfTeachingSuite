---
id: L03
title: "Branches, conflicts and rebase"
subtopics: [ST07, ST08, ST09]
minutes: 59
prerequisites: [L01, L02]
---
## Objectives
By the end you can:
- predict whether a merge is a fast-forward or creates a merge commit;
- resolve a conflict with the help of the three versions in the index;
- rebase a topic branch, and move one with `--onto`;
- decide between merge and rebase with the golden rule.

## Theory

### 1. Branch and merge (ST07, 9 min)

A branch is only a ref. Creating one writes a ref at the current commit; switching then makes the working tree match the target commit. Git refuses to switch if this would overwrite local changes [S008].

| Command | Effect |
|---|---|
| `git switch x` | go to branch `x` [S013] |
| `git switch -c x` | create `x` here and go to it [S013] |
| `git switch -` | go back to the previous branch [S013] |

In older texts you will see `git checkout`. It switched branches **and** restored files; `git switch` and `git restore` divide the two jobs [S013].

A *topic branch* is a short-lived branch for one piece of work [S008]. What happens when you merge it depends on the graph. The *merge base* is the common ancestor of the two tips.

```text
Case 1: main has not moved          Case 2: both have moved (diverged)

A---B          main                 A---B---E        main
     \                                   \
      C---D    topic                      C---D      topic

git merge topic  (on main)          git merge topic  (on main)

A---B---C---D  main, topic          A---B---E---M    main
                                         \     /
                                          C---D      topic
```

- **Fast-forward** (case 1): the tip of `main` is an ancestor of the tip of `topic`. Git only moves the ref `main` [S008]. In C terms (an analogy): one pointer assignment, no allocation.
- **Three-way merge** (case 2): Git compares the two tips and the merge base (here `B`), and creates a commit `M` with two parents [S008].

Three options change this [S009]:
- `--ff-only`: fast-forward, or fail.
- `--no-ff`: always create a merge commit, so that the branch stays visible in the graph.
- `--squash`: put the combined result into the index and working tree, but create no commit and record no merge. Your next commit is an ordinary one with one parent.

The default merge strategy is called `ort`. Old books say `recursive`; today this name is only a synonym [S009].

After the merge, `git branch -d topic` deletes the ref. It works only if the branch is merged; `-D` forces it [S008]. One exception: if the branch has an upstream, it is enough that the upstream contains the commits, and Git then only prints a warning (checked on Git 2.56 for this course).

▶ Check: L03-Q3

### 2. Conflicts (ST08, 10 min)

A conflict means: both sides changed the same place, and Git does not choose for you. The merge pauses. HEAD has not moved, and `MERGE_HEAD` names the other tip [S009]. The index now holds up to three versions of the file, called *stages* [S009]:

| Stage | Version | Print it [S006] |
|---|---|---|
| 1 | base: the merge base | `git show :1:f` |
| 2 | ours: HEAD | `git show :2:f` |
| 3 | theirs: the branch being merged | `git show :3:f` |

The working tree file contains markers. Your side stands between `<<<<<<< HEAD` and `=======`; the other side follows, up to `>>>>>>>` [S008].

By default you see only two sides. Turn on the third one [S009]:

```text
git config --global merge.conflictStyle zdiff3
```

Now the base stands between `|||||||` and `=======` [S009]. With the base you can ask the right question: *what did each side change?* Without it you only see that the sides differ.

**Finish:** edit the file, remove the markers, `git add f`, then `git commit` or `git merge --continue` [S008]. Here `git add` also means "this conflict is resolved" [S002].

**Give up:** `git merge --abort`. Start every merge with a clean working tree, because `--abort` can lose edits that were uncommitted before the merge [S009].

To take one whole file from one side, use `git restore --ours f` or `git restore --theirs f` [S013], then `git add f`. Two options look alike but differ a lot [S009]:
- `-X ours`: a normal merge. Only the conflicting hunks are decided for our side.
- `-s ours`: the merge is recorded, but the result is our tree. Everything from the other branch is ignored.

**In a rebase the sides are swapped**, compared with `git merge main` on the same topic branch. A rebase starts at the new base and applies your commits one by one. So *ours* is the series built so far, on top of the new base, and *theirs* is your own commit [S011].

▶ Check: L03-Q6

### 3. Rebase (ST09, 8 min)

`git rebase main`, run on `topic`, takes the patch of each commit in `main..topic` and replays it on top of `main` [S010][S011]. Then it moves the ref `topic`.

```text
before                              after: git rebase main

A---B---E        main               A---B---E             main
     \                                       \
      C---D      topic                        C'---D'     topic
```

`C'` and `D'` are **new** commits with new commit IDs [S010], because the parent ID is part of a commit's content [S001]. `C` and `D` are not changed. They stay in the object database for some time, and the reflog still finds them (L04) [S014].

The final files are the same as after a merge; the difference is the history, which is now linear [S010]. `main` has not moved. You can fast-forward it afterwards [S010].

If a commit does not apply, the rebase pauses. The loop is [S011]:
1. resolve the conflict and `git add` the file;
2. `git rebase --continue`.

`git rebase --skip` drops the commit that is being applied and goes on. `git rebase --abort` restores the state from before the rebase [S011]. A long topic can stop several times, once for each commit that conflicts.

**Move a part of a branch.** Sometimes a topic was started on the wrong branch:

```text
git rebase --onto <new-base> <upstream> <branch>
```

Read it as: "take the commits in `<upstream>..<branch>` and replay them on `<new-base>`" [S010][S011]. Naming the branch also switches to it first [S011].

```text
before                        after: git rebase --onto main ui icons

A---B         main            A---B          main
     \                            |\
      P---Q   ui                  | P---Q    ui
           \                       \
            R icons                 R'       icons
```

▶ Check: L03-Q7

### 4. The golden rule (ST09, 4 min)

**Never rebase commits on which other people may have built** [S010]. A rebase does not delete the old commits from other clones. After your forced push, a colleague still has `C` and `D`, and the remote has `C'` and `D'`. When the colleague pulls, both versions of the same change meet in one history [S010].

A rebase of commits that only you have is safe, and `--abort` and the reflog are your way back [S010]. A good default [S010]:
- local work that nobody has seen: **rebase**, to get a clean linear history;
- shared work: **merge**.

It is also a question of taste. A merge records what really happened; a rebase tells the story in a readable order [S010].

▶ Check: L03-Q8

## Worked examples

### Example 1. The same two branches, merged twice
First `main` has not moved, so the merge is a fast-forward. Then both branches get a commit, so the second merge needs a merge commit. `git rev-list --merges --count HEAD` counts the merge commits in the history.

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
    git commit -q --allow-empty -m "start page"
    git switch -q -c search
    git commit -q --allow-empty -m "search box"
    git switch -q main
    git merge -q search
    """)
    print("case 1, merge commits:")
    run("git rev-list --merges --count HEAD")
    run("""
    git commit -q --allow-empty -m "new logo"
    git switch -q search
    git commit -q --allow-empty -m "search filter"
    git switch -q main
    git merge -q -m "merge search" search
    """)
    print("case 2, merge commits:")
    run("""
    git rev-list --merges --count HEAD
    git log --graph --topo-order --format=%s
    """)
    os.chdir(os.path.dirname(d))
```

Output:
```text
case 1, merge commits:
0
case 2, merge commits:
1
*   merge search
|\  
| * search filter
* | new logo
|/  
* search box
* start page
```

The first count is 0: only a ref moved. The second is 1. In the graph, the left line is `main` (first parent), and the right line is `search`.

### Example 2. The three stages of a conflict
Both branches change the same line of `config.ini`. Git stops, and you can read all three versions from the index.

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
    write("config.ini", "[ui]\ntheme = light\n")
    run("""
    git init -q -b main
    git config merge.conflictStyle zdiff3
    git add .
    git commit -q -m "base"
    git switch -q -c night-mode
    """)
    write("config.ini", "[ui]\ntheme = dark\n")
    run("""
    git commit -q -a -m "dark theme"
    git switch -q main
    """)
    write("config.ini", "[ui]\ntheme = high-contrast\n")
    run("""
    git commit -q -a -m "high-contrast theme"
    git merge night-mode >nul
    echo == stage 1, base
    git show :1:config.ini
    echo == stage 2, ours
    git show :2:config.ini
    echo == stage 3, theirs
    git show :3:config.ini
    echo == working tree
    type config.ini
    """)
    os.chdir(os.path.dirname(d))
```

Output:
```text
== stage 1, base
[ui]
theme = light
== stage 2, ours
[ui]
theme = high-contrast
== stage 3, theirs
[ui]
theme = dark
== working tree
[ui]
<<<<<<< HEAD
theme = high-contrast
||||||| 27fd1e7
theme = light
=======
theme = dark
>>>>>>> night-mode
```

The text after `|||||||` is the short commit ID of the merge base. The base says `light`, so **both** sides changed the line. There is no mechanical answer here: people must decide which theme the program gets.

### Example 3. Merge and rebase give the same files
The topic `docs` is integrated twice: into `by-merge` with a merge, and as `by-rebase` with a rebase. The program compares the tree IDs. Equal IDs mean equal content (L01).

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
    write("manual.md", "# Manual\n")
    run("""
    git init -q -b main
    git add .
    git commit -q -m "manual"
    git switch -q -c docs
    """)
    write("install.md", "install\n")
    run("""
    git add .
    git commit -q -m "install page"
    """)
    write("faq.md", "faq\n")
    run("""
    git add .
    git commit -q -m "faq page"
    git switch -q main
    """)
    write("license.md", "license\n")
    run("""
    git add .
    git commit -q -m "license"
    git switch -q -c by-merge
    git merge -q -m "merge docs" docs
    git branch by-rebase docs
    git rebase -q main by-rebase
    """)

    def tree(branch):
        return subprocess.check_output(["git", "rev-parse", branch + "^{tree}"], text=True)

    print("same tree:", "yes" if tree("by-merge") == tree("by-rebase") else "no")
    print("merge commits in by-merge, then in by-rebase:")
    run("""
    git rev-list --merges --count by-merge
    git rev-list --merges --count by-rebase
    """)
    print("commits of docs that are not in by-rebase:")
    run("git log --format=%s by-rebase..docs")
    os.chdir(os.path.dirname(d))
```

Output:
```text
same tree: yes
merge commits in by-merge, then in by-rebase:
1
0
commits of docs that are not in by-rebase:
faq page
install page
```

The result has the same tree, but a different history. The last two lines show that the commits of `docs` are not part of `by-rebase`: the rebase made copies, it did not move the originals.

### Example 4. Resolve with the base
You renamed a function on `main`. On the branch `limit`, a colleague added a parameter. With `zdiff3` the header shows:

```text
<<<<<<< HEAD
int read_record(FILE *in);
||||||| b8391bd
int read_line(FILE *in);
=======
int read_line(FILE *in, size_t max);
>>>>>>> limit
```

1. Compare **base and ours**: the name changed, `read_line` became `read_record`.
2. Compare **base and theirs**: a parameter `size_t max` was added.
3. Apply both changes to the base:

```text
int read_record(FILE *in, size_t max);
```

Without the base you would see two different declarations. You could not know whether `read_record` is a new name or a second function.

4. Build and test before you conclude the merge. Git compares lines of text, not C. If the colleague added a new call of `read_line` in another file, that file merges without a conflict, and the build still fails.

## Common misconceptions
- **"A merge always creates a commit."** Not a fast-forward: it only moves the ref [S008].
- **"Deleting a branch deletes its commits."** It deletes a ref. Commits that another ref reaches are not affected [S001].
- **"`-X ours` and `-s ours` are the same."** The first decides conflicting hunks only; the second ignores the whole other side [S009].
- **"A rebase moves the same commits to a new place."** It makes new commits with new IDs [S010].
- **"Rebase is always dangerous."** It is safe on private commits. The danger is in publishing the rewrite of commits that others use [S010].

## Summary
- A merge is a fast-forward if your tip is an ancestor of the other tip; otherwise it is a three-way merge with a two-parent commit.
- A conflict leaves three stages in the index: 1 base, 2 ours, 3 theirs. `zdiff3` shows the base in the file.
- Finish with edit, `git add`, `git commit`; give up with `git merge --abort`.
- A rebase replays patches as new commits: same final files, linear history. During a rebase, *ours* is the new base and *theirs* is your commit.
- Golden rule: rebase local work, merge shared work.

## Optional lab (ungraded, 10–15 min, outside the 75 minutes)
Use only this folder, never one of your own repositories. Check with `git rev-parse --show-toplevel` before each command that discards something.

```bash
mkdir -p "$TEMP/git-lab/L03" && cd "$TEMP/git-lab/L03" && git init -b main
git config merge.conflictStyle zdiff3
printf 'color = red\n' > paint.txt && git add . && git commit -m "base"
git switch -c topic
printf 'color = green\n' > paint.txt && git commit -am "green"
git switch main
printf 'color = blue\n' > paint.txt && git commit -am "blue"
```

1. Run `git merge topic`. Look at `git status`, at `git diff` and at the file. Print the three stages with `git show :1:paint.txt`, then the same with `:2:` and `:3:`.
2. Run `git merge --abort`. Look at `git status` and at the file: you should be back on "blue" with a clean working tree.
3. Now do it as a rebase: `git switch topic`, then `git rebase main`. Print stages 2 and 3 again. They hold the same colours as in step 1, but you are on `topic` now: your own "green" is stage 3, *theirs*, and "blue" from `main` is *ours*.
4. Finish with `git restore --theirs paint.txt`, `git add paint.txt`, `git rebase --continue`. Which colour did you keep, and whose commit was it?

Git may print a warning about line endings here, because the system configuration of Git for Windows is active [S029]. You can ignore it in this lab. You may delete the folder `git-lab` in Explorer.

## Check questions

### L03-Q1
- subtopic: ST07
- type: mcq
- difficulty: 1
- question: You are on `main` and run `git switch -c x`. What does this create?
- options: A) A copy of all files of `main`, stored for the branch `x` B) One new ref `x` that names the current commit C) A new, empty commit on which `x` starts D) A second index, which belongs only to `x`
- answer: B
- hint: What is a branch, seen from inside the folder `.git`?
- grading: 1 = B: a branch is only a ref, and creating one writes this ref at the current commit [S008]. A is the picture "a branch is a copy of the directory"; C is wrong, there is no commit until you make one; D is wrong, the branches of one working tree share one index. 0 = any other option.

### L03-Q2
- subtopic: ST07
- type: exercise
- difficulty: 2
- language: python
- question: Setup: `main` has one commit, `base`. The branch `topic` starts there and adds two commits, `add lexer` and `add parser`. You are on `main`, which has not moved, so a plain merge would be a fast-forward. Task: merge `topic` so that the history shows a merge commit with the message `merge topic`; then delete the branch `topic`. Wanted result: the first-parent history of `main` is `merge topic`, `base`; there is one merge commit; its second parent is `add parser`; only the branch `main` is left. Edit only the block "your Git commands". On paper, write the two commands.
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
      git commit -q --allow-empty -m "add lexer"
      git commit -q --allow-empty -m "add parser"
      git switch -q main
      """)

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git log --first-parent --format=%s
      git rev-list --merges --count HEAD
      git log -1 --format=%s "HEAD^2"
      git branch --format="%(refname:short)"
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  merge topic
  base
  1
  add parser
  main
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
      git commit -q --allow-empty -m "add lexer"
      git commit -q --allow-empty -m "add parser"
      git switch -q main
      """)

      # --- your Git commands ---
      run("""
      git merge -q --no-ff -m "merge topic" topic
      git branch -q -d topic
      """)
      # --- check (do not change) ---
      run("""
      git log --first-parent --format=%s
      git rev-list --merges --count HEAD
      git log -1 --format=%s "HEAD^2"
      git branch --format="%(refname:short)"
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git merge --no-ff -m "merge topic" topic`, then `git branch -d topic`. Without `--no-ff` Git would only move the ref `main`, and no merge commit would exist [S009]. `-d` is enough here, because the branch is merged [S008].
- hint: One option of `git merge` forbids the fast-forward.
- grading: 1 = a merge commit made with `--no-ff` and the right message, and the branch deleted with `-d`. 0.5 = the merge commit is right, but the branch is still there, the message is wrong, or `-D` was used without need. 0 = fast-forward, or `--squash` (it records no merge).

### L03-Q3
- subtopic: ST07
- type: short
- difficulty: 2
- question: `main` is A-B. `topic` starts at B and adds the commits C and D. Nothing else has happened, and no merge options are configured. You are on `main` and run `git merge topic`. How many **new commit objects** does this command create? Answer with a number.
- answer: 0
- accept: 0 | zero | none | 0 commits | no commits
- hint: Is the tip of `main` an ancestor of the tip of `topic`?
- grading: 1 = 0: B is an ancestor of D, so the merge is a fast-forward and only the ref `main` moves to D [S008]. 0 = 1 (that would need `--no-ff` or diverged branches), 2 (C and D already exist), or any other number.

### L03-Q4
- subtopic: ST08
- type: mcq
- difficulty: 1
- question: You are on `main`, and `git merge topic` stops with a conflict. Whose text stands between `<<<<<<< HEAD` and `=======` (default marker style)?
- options: A) The text of `main` B) The text of `topic` C) The text of the merge base D) The text that Git suggests as the solution
- answer: A
- hint: Which branch does HEAD name during this merge?
- grading: 1 = A: HEAD is your current branch, here `main`, and its side comes first [S008]. B is the part after `=======`; C appears only with the styles `diff3` and `zdiff3`, after `|||||||` [S009]; D does not exist. 0 = any other option.

### L03-Q5
- subtopic: ST08
- type: exercise
- difficulty: 2
- language: python
- question: Setup: `limits.txt` contained `timeout=10`. On the branch `topic` the line was changed to `timeout=30`; on `main` it was changed to `timeout=20`. Both changes are committed, and you are on `main`. The team has agreed on the value 25. Task: merge `topic` into `main`, resolve the conflict so that the file has the single line `timeout=25`, and conclude the merge with the message `merge topic, agree on 25`. Wanted result: the file contains `timeout=25`, the working tree is clean, there is one merge commit, and it has this message. Edit only the block "your Git commands". You can write a file with `echo text> file`; add `>nul` to the merge command to hide its messages. On paper, write the commands in order.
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
      write("limits.txt", "timeout=10\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      git switch -q -c topic
      """)
      write("limits.txt", "timeout=30\n")
      run("""
      git commit -q -a -m "topic: 30"
      git switch -q main
      """)
      write("limits.txt", "timeout=20\n")
      run("git commit -q -a -m main20")

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      type limits.txt
      git status -s
      git rev-list --merges --count HEAD
      git log -1 --format=%s
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  timeout=25
  1
  merge topic, agree on 25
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
      write("limits.txt", "timeout=10\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      git switch -q -c topic
      """)
      write("limits.txt", "timeout=30\n")
      run("""
      git commit -q -a -m "topic: 30"
      git switch -q main
      """)
      write("limits.txt", "timeout=20\n")
      run("git commit -q -a -m main20")

      # --- your Git commands ---
      run("""
      git merge topic >nul
      echo timeout=25> limits.txt
      git add limits.txt
      git commit -q -m "merge topic, agree on 25"
      """)
      # --- check (do not change) ---
      run("""
      type limits.txt
      git status -s
      git rev-list --merges --count HEAD
      git log -1 --format=%s
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git merge topic` (stops with a conflict); write `timeout=25` into `limits.txt`, without markers; `git add limits.txt` marks the conflict as resolved; `git commit -m "merge topic, agree on 25"` concludes the merge [S008].
- hint: After the merge has stopped you need three steps: the file, the index, the commit.
- grading: 1 = all four steps in order, the file has no markers, and the result is a merge commit with two parents. 0.5 = the conflict is resolved in the right way, but `git add` or the final commit is missing, or the message is wrong. 0 = the value was changed without a merge (then no two-parent commit exists), or markers are left in the file.

### L03-Q6
- subtopic: ST08
- type: short
- difficulty: 2
- question: A merge has stopped with a conflict in `f.txt`. Which command prints the version of the **common ancestor**, as the index holds it? Write the full command.
- answer: git show :1:f.txt
- accept: git show :1:f.txt | show :1:f.txt | git show ":1:f.txt" | git show :1:./f.txt | git cat-file -p :1:f.txt | git cat-file blob :1:f.txt
- hint: The stages are numbered; the base comes first.
- grading: 1 = `git show :1:f.txt` or an equivalent that reads stage 1 [S006][S009]. 0.5 = the right form with the wrong stage (`:2:` is ours, `:3:` is theirs), or another command that prints the base but does not use the index, for example through `git merge-base`. 0 = `git show HEAD:f.txt`, `git diff` or anything else.

### L03-Q7
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: `topic` has two commits of its own. `main` has moved on. You are on `topic` and run `git rebase main`, without any conflict. What is true now?
- options: A) The same two commits, with the same IDs, now hang on the tip of `main` B) `topic` got an extra commit with two parents that joins it with `main` C) `topic` ends with two new commits that have new IDs; the old two still exist for now D) `main` has moved forward to the tip of `topic`
- answer: C
- hint: The parent ID is part of a commit's content.
- grading: 1 = C: a rebase replays the patches as new commits [S010]; the old ones stay in the object database, and the reflog still reaches them [S014]. A is the usual wrong picture: a commit cannot get another parent and keep its ID; B describes a merge of `main` into `topic`; D is wrong, only `topic` moves, and `main` needs a separate fast-forward. 0 = any other option.

### L03-Q8
- subtopic: ST09
- type: explain
- difficulty: 3
- question: You pushed your branch `report`. A colleague fetched it and made two own commits on top. You rebase `report` onto `main` and force-push it. What does the colleague run into at the next pull, and why? What should you have done instead?
- answer: The rebase made new commits with new IDs for the same changes. The colleague's branch is still built on the **old** commits, while the remote branch now has the **new** ones. The two histories have diverged. A pull brings both together: the same changes appear twice, as old and new commits, and conflicts are likely [S010]. Better: do not rebase commits that others may use. Merge `main` into `report` instead, or ask first, agree on the time, and let the colleague move the two own commits onto the new branch.
- hint: Which commits does the colleague's branch still contain after your push?
- grading: 1 = old and new versions of the same changes meet (duplicates or diverged history), with the reason that a rebase creates new commits, and a right alternative (merge, or agree first). 0.5 = only the problem or only the alternative, or the reason is missing. 0 = "nothing happens", or the claim that the colleague's two commits are deleted on the colleague's PC.
