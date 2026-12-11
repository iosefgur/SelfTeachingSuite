---
id: L01
title: "The object database, refs and the three areas"
subtopics: [ST01, ST02, ST03]
minutes: 60
prerequisites: []
---
## Objectives
By the end you can:
- **name** the four object types and say what each one stores;
- **predict** which objects a commit creates;
- **explain** refs, HEAD and a detached HEAD;
- **compare** the three areas: HEAD commit, index and working tree;
- **find** where a setting comes from, and **fix** line endings for a whole repository.

## Theory

### 1. Snapshots and objects (9 min)
Git is a **content-addressed store**. You give it bytes; it returns an ID. The ID is the hash of the object's type,
size and content [S001]. C analogy: a hash table whose key is computed from the value.

There are four object types [S001]:

| Object | Stores | Does not store |
|---|---|---|
| **blob** | the bytes of one file | the file name |
| **tree** | one directory: mode, type, ID and name of each entry | the content of the files |
| **commit** | one tree ID, zero or more parent IDs, author, committer, message | a list of changes |
| **tag** | target ID, tag name, tagger, message | |

The ID of a commit object is the **commit ID**. A commit points to one tree, the root directory, so it records a
**full snapshot**. That is cheap, because objects that did not change are reused [S001]. Packfiles do store deltas
between objects, but that is a storage detail below this model [S001].

Three consequences follow:

1. **Equal content gives one blob.** The same bytes always have the same ID, and the name is not part of the blob.
2. **An edit creates a path of new objects.** You edit `lib/util.c`. The file has a new blob. The tree `lib` holds that
   blob's ID, so it needs a new version. The root tree holds the ID of `lib`, so it does too. With the commit, that is
   1 + 2 + 1 = 4 new objects. The rule: one blob, **one tree per directory level (root included)**, one commit.
3. **History is a chain of IDs.** The parent ID is part of a commit's content. If you change a commit, its ID changes,
   and so does the ID of every descendant [S001][S010].

Renames are not recorded. Git detects them later by comparing content [S001][S002].

▶ Check question: L01-Q1 asks where a file name is stored. Then try L01-Q2 and L01-Q3.

### 2. Refs and HEAD (7 min)
A **ref** is a name for an object ID. A **branch** is a ref in `refs/heads/` that moves [S001]. In C terms: a variable
that holds a pointer to a commit. The commit it names is the **tip** of the branch.

`HEAD` says where you are. Normally it names a branch, not a commit [S001][S029]:

```text
A---B---C
        ^
        refs/heads/main
        ^
        HEAD  (.git/HEAD holds "ref: refs/heads/main")
```

A new commit D gets C as its parent, and the ref `main` moves to D. The file `.git/HEAD` still names `main`. The
low-level command behind a moving branch is `git update-ref <ref> <commit>` [S001].

This course calls the default branch `main`. Git 2.56 still creates `master` unless `init.defaultBranch` is set [S029],
so all examples use `git init -b main`.

**Detached HEAD** means that HEAD holds a commit ID directly [S001]. It is a normal state for looking at an old commit:

```text
A---B---C   main
     \
      X     HEAD (detached)
```

You can commit here, but no branch moves with you. After you switch away, no branch reaches X. Keep such work with a
new ref: `git switch -c <name>`, or `git branch <name>` [S013].

An object is **reachable** if you can get to it from a ref through parents and trees. Unreachable objects are the ones
that garbage collection (`gc`) eventually removes [S001].

▶ Check question: L01-Q5 asks for the content of `.git/HEAD`. Then do L01-Q4 and L01-Q6.

### 3. Three areas (4 min)
At any moment Git deals with three versions of your project [S001][S012]:

| Area | Meaning | Read a file from it |
|---|---|---|
| HEAD commit | the last snapshot | `git show HEAD:main.c` |
| **index** (also called staging area) | the proposed next commit | `git show :main.c` |
| **working tree** | the files that you edit | open the file |

The syntax `<revision>:<path>` names a file in a commit; with nothing before the colon you get the index [S006].

```text
working tree --git add--> index --git commit--> HEAD commit
working tree <--git restore-- index
```

`git restore main.c` copies the index version over your file [S013]. The edit in the working tree is then gone.

▶ Check question: L01-Q4 moves one ref and shows that HEAD stays where it is.

### 4. Configuration and line endings (9 min)
Git reads settings from several **scopes**. A later one overrides an earlier one [S004]:

```text
system  <  global  <  local (.git/config)  <  worktree (if enabled)  <  command line (git -c key=value)
```

Plain `git config <key> <value>` writes to the **local** scope, so it affects this repository only [S004]. If a value
surprises you, ask Git for the file that sets it: `git config --show-origin --get core.autocrlf` [S004].

On your PC the answer comes from the system file. Git for Windows sets `core.autocrlf=true`, `pull.rebase=false` and
`init.defaultBranch=master` there [S029]. The exercises switch the system and global files off, so results can differ.

`core.autocrlf` is a **personal** setting [S004]:

| Value | On `git add` | On checkout |
|---|---|---|
| `true` | CRLF becomes LF | LF becomes CRLF |
| `input` | CRLF becomes LF | no change |
| `false` | no change | no change |

It does not repair files that are already stored with CRLF [S005]. For a team, use a committed **`.gitattributes`**. It
applies to everyone and beats `core.autocrlf` [S005]:

```text
* text=auto
*.sh  text eol=lf
*.sln text eol=crlf
*.png binary
```

`text=auto` lets Git decide what is text. `eol` fixes the line ending in the working tree. `binary` switches conversion
and text diffs off [S005].

In an old repository the rules alone change nothing that is stored. Run `git add .gitattributes`, then
`git add --renormalize .`, review the result and commit it [S005]. The second command stages tracked files only, so it would
leave a new `.gitattributes` out (checked on Git 2.56 for this course). To inspect the state, use `git ls-files --eol`: `i/` is the index, `w/` the working tree, `attr/` the
rule [S005][S029].

One more Windows setting: `core.longpaths true` lets Git handle paths longer than 260 characters [S027].

▶ Check question: L01-Q7 asks for the command that finds the origin of a value. Then do L01-Q8.

## Worked examples

The programs in this course drive the real `git` in a temporary directory. Everything above `with` is the same each
time: it sets a fixed identity and date, and defines `write()` (create a file) and `run()` (run commands and print their
output). Read only the part below `with`. Each line goes to cmd.exe, so use double quotes, and quote `"HEAD^{tree}"`.

### P1. Build a commit by hand
`git add` and `git commit` are built from small commands. This program uses them directly [S001]. IDs are replaced
by `<id>` in the output.

```python
import os, re, subprocess, tempfile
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

def git(command):
    """Run one command and return its output."""
    return subprocess.run(command, shell=True, capture_output=True, text=True).stdout.strip()

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
    os.chdir(d)
    write("hello.c", "int main(void) { return 0; }\n")
    run("git init -q -b main")
    blob = git("git hash-object -w hello.c")                          # 1. store the content
    run(f"git update-index --add --cacheinfo 100644,{blob},hello.c")  # 2. put it in the index
    tree = git("git write-tree")                                      # 3. index -> tree object
    commit = git(f'git commit-tree {tree} -m "hello by hand"')        # 4. tree -> commit object
    run(f"git update-ref refs/heads/main {commit}")                   # 5. move the branch

    for name in ("HEAD", "HEAD^{tree}", "HEAD:hello.c"):
        kind = git(f'git cat-file -t "{name}"')
        text = git(f'git cat-file -p "{name}"')
        print(f"--- {name} is a {kind}")
        print(re.sub(r"[0-9a-f]{40}", "<id>", text))
    os.chdir(os.path.dirname(d))
```

Output:

```text
--- HEAD is a commit
tree <id>
author Student <student@example.com> 1767268800 +0000
committer Student <student@example.com> 1767268800 +0000

hello by hand
--- HEAD^{tree} is a tree
100644 blob <id>	hello.c
--- HEAD:hello.c is a blob
int main(void) { return 0; }
```

Follow the pointers. The commit names a tree. The tree holds the **name** `hello.c` and points to a blob. The blob
holds only the text. The commit has no `parent` line, because it is the first one.

### P2. A branch is only a ref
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

def git(command):
    """Run one command and return its output."""
    return subprocess.run(command, shell=True, capture_output=True, text=True).stdout.strip()

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
    os.chdir(d)
    write("map.txt", "north\n")
    run("""
    git init -q -b main
    git add .
    git commit -q -m "draw map"
    """)
    before = git("git count-objects")
    run("git branch idea")
    after = git("git count-objects")
    print("same number of objects:", before == after)
    run('git for-each-ref --format="%(refname) -> %(contents:subject)"')
    os.chdir(os.path.dirname(d))
```

Output:

```text
same number of objects: True
refs/heads/idea -> draw map
refs/heads/main -> draw map
```

Creating `idea` copied no file and stored no object. There is one more name for the same commit.

### P3. Line endings: a rule is not a repair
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
    write("menu.txt", "tea\r\ncoffee\r\n")          # CRLF on disk
    run("""
    git init -q -b main
    git add menu.txt
    git commit -q -m "add menu"
    """)
    print("1. no attributes")
    run("git ls-files --eol menu.txt")
    write(".gitattributes", "* text=auto\n")
    print("2. rule added")
    run("git ls-files --eol menu.txt")
    run("git add --renormalize .")
    print("3. rule applied to the index")
    run("git ls-files --eol menu.txt")
    os.chdir(os.path.dirname(d))
```

Output:

```text
1. no attributes
i/crlf  w/crlf  attr/                 	menu.txt
2. rule added
i/crlf  w/crlf  attr/text=auto        	menu.txt
3. rule applied to the index
i/lf    w/crlf  attr/text=auto        	menu.txt
```

Step 2 is the trap: the rule exists, but the index still holds CRLF (`i/crlf`). Only step 3 stores LF. The working tree
keeps its CRLF, and that is fine: what the team shares is the stored version.

### Which objects does this commit create?
You edit `doc/api/index.md` **and** `README`, then make one commit. The repository also has `doc/guide.md` and `src/`.

1. Blobs: two files have new content, so **2 blobs**.
2. Trees for `index.md`: `doc/api`, `doc` and the root, so **3 trees**.
3. Trees for `README`: it is in the root. That tree is already counted, and one new version holds both changes.
4. One **commit**.

Total: 2 + 3 + 1 = **6 new objects** (checked on Git 2.56 for this course). The blob of `doc/guide.md` and the whole
tree `src` are reused: the new trees contain their old IDs.

## Common misconceptions
- **"Git stores diffs."** A commit names a full tree. Diffs are computed when you ask for them [S001].
- **"A branch is a copy of the files."** It is one ref; see P2 [S001].
- **"A detached HEAD is an error."** It is a normal state. The only risk is leaving commits behind without a ref [S001].
- **"`git config` is global by default."** It writes to the local repository; global needs `--global` [S004].
- **"`core.autocrlf` repairs old files."** Files stored with CRLF stay so until you renormalize them [S005].

## Summary
- Blob = content, tree = names, commit = one tree plus parents and message, tag object = target, name, tagger and message.
- An edit creates one blob, one tree per directory level and one commit; everything else is reused.
- A branch is a movable ref. HEAD normally names a branch; detached, it holds a commit ID.
- Three areas: HEAD commit, index (the next commit), working tree.
- The later scope wins; a committed `.gitattributes` beats everyone's `core.autocrlf`.

## Optional lab (ungraded, 10–15 min, outside the 75 minutes)
Use only this folder, never one of your own repositories. Check with `git rev-parse --show-toplevel` before each command
that discards something.

Open **Git Bash**:

```bash
mkdir -p "$TEMP/git-lab/L01" && cd "$TEMP/git-lab/L01" && git init -b main
git rev-parse --show-toplevel
cat .git/HEAD
ls .git/refs/heads
printf 'one\n' > a.txt
git add a.txt
find .git/objects -type f
git commit -m "Add a.txt"
find .git/objects -type f
cat .git/refs/heads/main
git config --list --show-origin
```

What to look for:
- `.git/HEAD` names `main` before the first commit exists, while `refs/heads` is still empty.
- `git add` already stores an object. Which type? Check with `git cat-file -t <id>`; the ID is the directory name plus
  the file name.
- The commit adds two more objects. Predict their types first.
- In the last list, find the file that sets `core.autocrlf`. This command only reads. If the list fills the screen, press
  Space to go on and `q` to leave.

You may delete the folder `git-lab` in Explorer.

## Check questions

### L01-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: Which type of object stores the **name** of a file?
- options: A) The blob of that file B) The tree of its directory C) The commit that added it D) None; names exist only in the index
- answer: B
- hint: Two files with different names and the same bytes share one object. So the name must be somewhere else.
- grading: 1 = B: a tree lists mode, type, ID and name of each entry of a directory [S001]. A is wrong because a blob is only bytes. C is wrong because a commit names one root tree, not files. D is wrong because the index is only the next commit; stored trees keep the names. 0 = any other option.

### L01-Q2
- subtopic: ST01
- type: short
- difficulty: 1
- question: One commit holds `a/config.h` and `b/config.h`. The two files are byte-identical. How many blobs are stored for them?
- answer: 1. The ID of a blob is computed from type, size and content, not from the name. Equal bytes give the same ID, so both trees point to the same blob [S001].
- accept: 1 | one | 1 blob | one blob
- hint: What goes into the hash of a blob, and what does not?
- grading: 1 = one blob. 0 = two or more.

### L01-Q3
- subtopic: ST01
- type: exercise
- difficulty: 2
- language: python
- question: A repository has one commit with the single file `src/main.c`. Write four Git commands that print the **object type** of: (1) the commit HEAD, (2) its top tree, (3) the directory `src` in that commit, (4) the file `src/main.c` in that commit. Write them only between the quotes of the block `your Git commands`. The lines run in cmd.exe: use double quotes only, quote anything with `^`, `{` or `}`, and never write `echo 2> f`, because `2>` is a redirect.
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
      write("src/main.c", "int main(void) { return 0; }\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "first"
      """)

      # --- your Git commands ---
      run("""
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  commit
  tree
  tree
  blob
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
      write("src/main.c", "int main(void) { return 0; }\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "first"
      """)

      # --- your Git commands ---
      run("""
      git cat-file -t HEAD
      git cat-file -t "HEAD^{tree}"
      git cat-file -t HEAD:src
      git cat-file -t HEAD:src/main.c
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git cat-file -t HEAD`, `git cat-file -t "HEAD^{tree}"`, `git cat-file -t HEAD:src`, `git cat-file -t HEAD:src/main.c`. The output is commit, tree, tree, blob: a directory is a tree, a file's content is a blob [S001].
- hint: `git cat-file -t <object>` prints a type. `<revision>:<path>` names a file or a directory inside a commit.
- grading: 1 = four commands that ask Git for the types and print commit, tree, tree, blob (`HEAD:` instead of `HEAD^{tree}` is fine). 0.5 = two or three correct, or the missing quotes around `HEAD^{tree}` are the only error. 0 = the words are printed with `echo`, or fewer than two are correct.

### L01-Q4
- subtopic: ST02
- type: exercise
- difficulty: 2
- language: python
- question: `main` has three commits: `one`, `two`, `three`. Create a branch `old` that points to the **first** commit. Use plumbing only: `git update-ref`, not `git branch` or `git switch`. The check then prints what HEAD names, and every branch with the subject of its tip.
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
      git commit -q --allow-empty -m "one"
      git commit -q --allow-empty -m "two"
      git commit -q --allow-empty -m "three"
      """)

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git symbolic-ref HEAD
      git for-each-ref --format="%(refname) %(contents:subject)" refs/heads
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  refs/heads/main
  refs/heads/main three
  refs/heads/old one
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
      git commit -q --allow-empty -m "one"
      git commit -q --allow-empty -m "two"
      git commit -q --allow-empty -m "three"
      """)

      # --- your Git commands ---
      run("""
      git update-ref refs/heads/old HEAD~2
      """)
      # --- check (do not change) ---
      run("""
      git symbolic-ref HEAD
      git for-each-ref --format="%(refname) %(contents:subject)" refs/heads
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git update-ref refs/heads/old HEAD~2`. A branch is only a ref in `refs/heads/`, so writing that ref creates it. HEAD still names `refs/heads/main`, because no command changed HEAD [S001].
- hint: The full name of a branch starts with `refs/heads/`. The first commit is two steps before HEAD: `HEAD~2`.
- grading: 1 = `update-ref` with the full ref name and the first commit; output matches. 0.5 = correct result with `git branch old HEAD~2` (works, but hides the ref), or `update-ref` with the wrong commit. 0 = HEAD or `main` was moved, or no branch `old`.

### L01-Q5
- subtopic: ST02
- type: short
- difficulty: 1
- question: You are on the branch `main`. Write the exact text in the file `.git/HEAD`.
- answer: `ref: refs/heads/main`. HEAD is a symbolic ref: it names the branch, and the branch names the commit [S001][S029].
- accept: ref: refs/heads/main | ref:refs/heads/main | "ref: refs/heads/main"
- hint: It is not a commit ID. It is the word `ref:` and the full name of the branch.
- grading: 1 = `ref: refs/heads/main`. 0.5 = `refs/heads/main` or "a reference to main" without the exact form. 0 = a commit ID.

### L01-Q6
- subtopic: ST02
- type: explain
- difficulty: 2
- question: You run `git switch --detach HEAD~1`, make two commits, and then run `git switch main`. What has happened to the two commits? How do you keep them? Explain with refs and reachability.
- answer: While HEAD was detached, the new commits moved only HEAD, not a branch. After `git switch main`, HEAD names `main` again, and no branch reaches the two commits. They still exist as objects, but unreachable objects are what garbage collection eventually removes [S001]. To keep them, create a branch at the **last** of the two: `git branch <name> <commit ID>`, or `git switch -c <name>` before leaving [S013]. The first commit is kept too, because it is the parent of the last one.
- hint: Which ref moved when you made the commits?
- grading: 1 = says that no branch (ref) reaches them, that they are not deleted at once, and creates a branch at the last commit. 0.5 = correct command without the reason, or the correct reason without a way to keep them. 0 = "they are on `main`", "they were deleted at once", or "committing is impossible on a detached HEAD".

### L01-Q7
- subtopic: ST03
- type: mcq
- difficulty: 1
- question: `core.autocrlf` has a value that you did not expect. Which command shows the value **and** the file that sets it?
- options: A) `git config --global core.autocrlf` B) `git ls-files --eol` C) `git config --local --get core.autocrlf` D) `git config --show-origin --get core.autocrlf`
- answer: D
- hint: You want to see the origin of the value.
- grading: 1 = D: `--show-origin` prints the file next to the effective value [S004]. A and C read one scope only and name no file. B shows line endings of files, not settings. 0 = any other option.

### L01-Q8
- subtopic: ST03
- type: short
- difficulty: 2
- question: The committed `.gitattributes` contains `*.sh text eol=lf`. Your personal `core.autocrlf` is `true`. Which line ending does `run.sh` have in your working tree after a fresh checkout: LF or CRLF?
- answer: LF. The attribute applies to everyone and beats the personal `core.autocrlf`; `eol=lf` asks for LF on checkout [S005].
- accept: LF | lf | \n | eol=lf
- hint: Two rules disagree. Which one is committed and meant for the whole team?
- grading: 1 = LF. 0 = CRLF.
