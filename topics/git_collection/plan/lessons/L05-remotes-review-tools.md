---
id: L05
title: "Remotes, review and targeted tools"
subtopics: [ST13, ST14, ST15]
minutes: 59
prerequisites: [L03, L04]
---
## Objectives
By the end you can:
- **explain** fetch, pull and push by naming the refs that each one moves;
- **integrate** a colleague's work and push, also after you rewrote your own branch;
- **compare** the three merge methods of a pull request and two workflows;
- **apply** cherry-pick, `bisect run`, worktrees and tags to the jobs they are made for;
- **name** the specialised tools that you can look up later.

## Theory

### 1. Remotes: a cached copy of their refs (10 min)
A **remote** is a named URL. `origin` is only the default name that `git clone` gives it [S016]. `origin/main` is a **remote-tracking ref**: a ref in *your* repository that records where the remote's `main` was at your last contact [S001][S016]. C analogy: it is a cached value, not a `volatile` read.

| Command | `origin/main` | your `main` and files | `main` on the remote |
|---|---|---|---|
| `git fetch` | moves | unchanged | unchanged |
| `git pull` | moves | change: fetch, then merge or rebase | unchanged |
| `git push` | moves | unchanged | moves |

These effects are described in [S016]. After a fetch, the picture may be:

```
          D---E    origin/main
         /
A---B---C---F      main (HEAD)
```

The **upstream** of a branch is the remote branch that it tracks; `@{u}` is its short name [S016][S006]. Here `main` is *ahead 1* (F) and *behind 2* (D, E). `git branch -vv` prints both numbers, but as of the last fetch [S016].

- `git log --oneline "HEAD..@{u}"` lists the incoming commits: D, E [S006][S016].
- `git log --oneline "@{u}..HEAD"` lists the outgoing commits: F [S006].

The quotes are needed in PowerShell [S006].

**Push.** `git push -u origin lexer` publishes the branch `lexer` and stores its upstream [S017]. `git push origin --delete lexer` removes the branch on the remote [S016]. A normal push must be a fast-forward for the remote's branch [S016]. In the picture it is not, so the push is rejected: integrate D and E first.

**Pull on diverged branches** depends on the configuration. Without any setting, Git 2.56 refuses to choose and stops. With `pull.rebase=false`, which is in the system config of this PC, it makes a merge commit [S017][S029]. A habit that works the same everywhere:

```
git fetch
git log --oneline "HEAD..@{u}"
git rebase "@{u}"        # only for commits nobody else has; otherwise: git merge "@{u}"
git push
```

**Forced push.** After an amend or a rebase, your own published branch no longer fast-forwards. `--force` overwrites whatever is on the remote. `--force-with-lease` first compares the remote's branch with your remote-tracking ref, and refuses (`stale info`) if they differ [S017].

The lease has a hole. If an IDE fetches in the background, your remote-tracking ref is fresh although *you* have not looked at the new commits. The comparison succeeds and the push overwrites them [S017]. Adding `--force-if-includes` helps against this [S017]. In any case: force only your own branch, and look at `"HEAD..@{u}"` first.

▶ Check: L05-Q3

### 2. Review and workflow (7 min)
A **pull request** (PR) asks to merge a branch on the host after a review. **GitHub flow** has six steps: branch from the default branch; commit and push; open the PR; answer comments with more commits; merge after approval; delete the branch [S019].

GitHub offers three merge methods [S019]. Take a topic branch with the commits D and E, started at B; `main` is at C:

```
merge commit    A---B---C---M          squash          A---B---C---S
                     \     /
                      D---E            rebase-merge    A---B---C---D'---E'
```

| Method [S019] | New on the base branch | IDs of your commits | Linear? |
|---|---|---|---|
| Merge commit | your commits and a merge commit | kept | no |
| Squash and merge | one commit with the whole change | not on the base | yes |
| Rebase and merge | a copy of each commit | always new on GitHub | yes |

So a merge commit shows which commits belonged together. A squash hides `wip` commits, but a later bisect can then only find the whole PR.

**After a squash merge** the commits of your local branch are not part of `main`, so for Git the branch is not merged. `git branch -d` refuses once the remote branch is deleted and pruned; use `-D` after you have seen that the PR is merged [S019]. (While the remote branch still exists as upstream, `-d` can succeed with a warning; checked on Git 2.56 for this course.)

**Which branches does a team need?**
- **Trunk-based development:** everybody integrates into one shared branch, at least daily. Topic branches are short-lived. This needs good automatic tests (CI), and feature flags that hide unfinished work [S020].
- **Long-lived branches** can mark levels of stability, for example `develop` and `main` [S008].
- A small project needs only `main` and topic branches [S018].

The host's behaviour in this section was checked for GitHub only; other hosts may differ.

▶ Check: L05-Q4

### 3. Targeted tools (9 min)
**Cherry-pick: one commit, elsewhere.** `git cherry-pick <commit>` applies the change of that commit as a **new** commit on HEAD. It has a new ID, so Git does not know that both are the same change [S021]. `-x` adds the original ID to the message, which is useful for public backports [S021]. Prefer a merge where you can; cherry-pick is for the occasional case [S018].

**Bisect: which commit broke it?** Git does a binary search between a good and a bad commit. `git bisect start <bad> <good>` begins; `git bisect run <command>` does the rest alone [S021]. The exit code of your command decides:

| Exit code | Meaning [S021] |
|---|---|
| 0 | good |
| 125 | cannot be tested, skip |
| 1–127, except 125 | bad |
| 128 or more | abort the bisect |

Keep the test script outside the repository [S021], because bisect checks out old commits. A template for C++, our own composition from these rules [S021]:

```
git bisect run sh -c "cmake --build build || exit 125; ctest --test-dir build -R parser"
```

A commit that does not compile says nothing about your bug, so it is skipped. Finish with `git bisect reset`; otherwise you stay on a detached HEAD [S021].

**Worktree: a second directory.** `git worktree add -b <new-branch> <path>` creates another working tree for the same repository. It has its own HEAD and index, but shares objects and refs [S022]. Your half-finished work and its build directory stay untouched, which is valuable with slow C++ builds [S022]. A branch can be checked out in one worktree only; for a throw-away tree use `--detach` [S022]. Clean up with `git worktree remove <path>` [S022].

**Tags: a name that stays.** An annotated tag, `git tag -a v2.0 -m "Release 2.0"`, is an object with tagger, date and message. A lightweight tag is only a ref [S001]. `git push` does not send tags by default [S001]. Name the tag, `git push origin v2.0`, or use `--follow-tags`, which sends annotated tags that belong to the pushed commits [S001][S017].

▶ Check: L05-Q8

### 4. Know that it exists (3 min, not tested)
> - **Hooks** (`git help hooks`): local scripts that Git starts at events such as a commit. They are not cloned, and `--no-verify` skips the commit checks, so they are no security tool [S023].
> - **Submodules** (`git help submodule`): another repository in a directory, fixed to one commit. **Subtrees** (`git help subtree`): the other project's files copied into yours [S024].
> - **Large repositories:** Git LFS stores big files outside the normal objects (`git lfs help`); sparse checkout writes only some directories (`git help sparse-checkout`); partial clone loads file contents later (`git help clone`, option `--filter`); Scalar combines such settings (`git help scalar`) [S025].
> - **Login:** SSH keys or Git Credential Manager (`git help credentials`). Follow the current page of your host [S027].

## Worked examples

### Program 1: what `fetch` moves
Ana and Ben have clones of the same bare repository `hub.git`. Ben has pushed `add token table`. Predict the five lines before you run it.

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
    write("seed/lexer.c", "int next_token(void);\n")
    run("""
    git init -q -b main seed
    git -C seed add .
    git -C seed commit -q -m "add lexer"
    git clone -q --bare seed hub.git
    git clone -q hub.git ana
    git clone -q hub.git ben
    """)
    os.chdir("ben")
    write("token.c", "const char *names[8];\n")
    run("""
    git add . && git commit -q -m "add token table"
    git push -q
    """)
    os.chdir("../ana")
    run("""
    git log -1 --format="before fetch: %s" origin/main
    git fetch -q
    git log -1 --format="after fetch:  %s" origin/main
    git log -1 --format="local main:   %s" main
    git status -sb
    git merge -q --ff-only "@{u}"
    git log -1 --format="after merge:  %s" main
    """)
    os.chdir(os.path.dirname(d))
```

Output:
```
before fetch: add lexer
after fetch:  add token table
local main:   add lexer
## main...origin/main [behind 1]
after merge:  add token table
```
Before the fetch, Ana's `origin/main` is simply old; Git reports no error. The fetch moves `origin/main` only. Ana has no commits of her own, so the integration is a fast-forward.

### Program 2: `bisect run` with a commit that does not build
The parser became slow. Somewhere in six commits `cache_kb` in `engine.ini` fell from 512 to 16. One commit in between does not build. The script `check.sh` writes a trace, so that you can see each decision.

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
    write("check.sh", """
    name=$(git log -1 --format=%s)
    report() { echo "$name: $2 ($1)" >> ../trace.txt; exit $1; }
    grep -q broken build.txt && report 125 skip
    grep -q "cache_kb = 512" engine.ini && report 0 good
    report 1 bad
    """)
    run("git init -q -b main engine")
    os.chdir("engine")
    subjects = ["add cache", "rename types", "move headers",
                "update build", "tune memory", "add logging"]
    for i, subject in enumerate(subjects):
        write("engine.ini", "cache_kb = 512\n" if i < 4 else "cache_kb = 16\n")
        write("build.txt", "broken\n" if subject == "move headers" else "ok\n")
        write("notes.txt", subject + "\n")
        run(f'git add . && git commit -q -m "{subject}"')
    run("""
    git bisect start HEAD HEAD~5 >nul
    git bisect run sh ../check.sh >nul
    """)
    with open("../trace.txt") as f:
        print(f.read().rstrip())
    run("""
    git log -1 --format="first bad commit: %s" refs/bisect/bad
    git bisect reset >nul 2>nul
    git branch --show-current
    """)
    os.chdir(os.path.dirname(d))
```

Output:
```
move headers: skip (125)
update build: good (0)
tune memory: bad (1)
first bad commit: tune memory
main
```
The first candidate does not build: exit code 125, and Git tries another commit. The result is still exact, because the skipped commit is not directly before the first bad one. At the end of the search `refs/bisect/bad` names the first bad commit (checked on Git 2.56 for this course).

### Program 3: an urgent fix beside a half-finished refactoring
`renderer.c` is in the middle of a change. The fix is made in a second directory.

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
    write("engine/renderer.c", "void draw(void);\n")
    os.chdir("engine")
    run("""
    git init -q -b main
    git add .
    git commit -q -m "add renderer"
    """)
    write("renderer.c", "void draw(int half_done);\n")      # refactoring, not committed
    run("git worktree add -q -b hotfix ../engine-hotfix")
    trees = subprocess.run("git worktree list --porcelain", shell=True, capture_output=True, text=True)
    for line in trees.stdout.splitlines():
        if line.startswith("worktree "):
            print(os.path.basename(line))                    # directory name only
    write("../engine-hotfix/limits.h", "enum { MAX_LINE = 4096 };\n")
    run("""
    git -C ../engine-hotfix add .
    git -C ../engine-hotfix commit -q -m "fix buffer limit"
    git log -1 --format=%s hotfix
    git status -s
    git worktree remove ../engine-hotfix
    git branch --format="%(refname:short)"
    """)
    os.chdir(os.path.dirname(d))
```

Output:
```
engine
engine-hotfix
fix buffer limit
 M renderer.c
hotfix
main
```
The first two lines are the directories. The new commit is visible at once from `engine`, because the refs are shared [S022]. The unfinished edit is still there. After `worktree remove` the branch `hotfix` still exists: only the directory is gone.

### Worked example: one change, from branch to cleaned-up PR
You fix a timeout. During the review `main` moves on, and the team uses *merge commits*.

| Command | What moves |
|---|---|
| `git switch -c fix-timeout` | new ref `fix-timeout` at the tip of `main`; HEAD names it |
| `git commit -am "Raise connect timeout"` | `fix-timeout` moves one commit forward |
| `git push -u origin fix-timeout` | the remote gets the branch; `origin/fix-timeout` appears; upstream stored |
| open the PR on the host | no ref of yours |
| `git commit -am "Name the timeout constant"`, `git push` | `fix-timeout`, then the remote's branch and `origin/fix-timeout`; the PR shows the new commit |
| `git fetch` | `origin/main` moves: a colleague's PR was merged |
| `git rebase origin/main` | `fix-timeout` moves to two **new** commits |
| `git push --force-with-lease` | the remote's `fix-timeout` and `origin/fix-timeout` are replaced; allowed, because the branch is yours alone |
| merge the PR and delete the branch on the host | only refs on the remote |
| `git switch main` | HEAD names `main` |
| `git pull --ff-only` | `origin/main` and `main` move to the merge commit |
| `git branch -d fix-timeout` | the local ref goes; `-d` agrees, because the merge commit reaches both commits |
| `git fetch --prune` | the stale ref `origin/fix-timeout` goes |

The steps follow [S019]; the rebase in the middle follows [S018], with the lease from [S017]. `--ff-only` is a safety catch: it stops if you have committed on `main` by accident and the branches have diverged.

## Common misconceptions
- **"`origin/main` is live."** It shows the state of your last contact with the remote. Fetch first, then compare [S016].
- **"`git pull` only downloads."** That is `git fetch`. Pull also merges or rebases into your current branch [S016].
- **"The lease makes every forced push safe."** Not after a fetch that you did not notice [S017].
- **"Squash merge means that my branch is merged."** The content is in `main`, your commits are not; therefore `-d` refuses [S019].
- **"Exit code 127 always stops bisect."** 127 is a shell error (command not found) and counts as *bad* [S021]. Git 2.56 stops with `bogus exit code` only if the very first test ends with 127 and the good commit then gives the same code (checked for this course). A typing error that takes effect later gives a wrong result, not an error. Try the script by hand first.

## Summary
- `origin/main` is a local ref. `fetch` moves it, `pull` also changes your branch, `push` needs a fast-forward.
- Fetch, look at `"HEAD..@{u}"`, then rebase or merge on purpose. Force only your own branch, and only with a lease.
- Merge commit keeps your commits and IDs, squash makes one new commit, rebase-merge makes new copies.
- Short topic branches and frequent integration need automatic tests.
- `cherry-pick -x` copies a change, `bisect run` finds a commit, `worktree add` gives a second directory, and a tag must be pushed by name.

## Optional lab (ungraded, 10–15 min, outside the 75 minutes)
Use only this folder, never one of your own repositories. Check with `git rev-parse --show-toplevel` before each command that discards something.

In **Git Bash**, play both roles, Ana and Ben:

```bash
mkdir -p "$TEMP/git-lab/L05" && cd "$TEMP/git-lab/L05" && git init --bare -b main hub.git
git clone hub.git ana
cd ana
git config user.name "Ana" && git config user.email "ana@example.com"
printf 'one\n' > notes.txt
git add notes.txt && git commit -m "start notes" && git push -u origin main
cd ..
git clone hub.git ben
cd ben
git config user.name "Ben" && git config user.email "ben@example.com"
```

1. As Ben, add a new file, commit and push.
2. As Ana (`cd ../ana`), do not fetch. Add another file, commit, and try `git push`. The push is rejected. Read the hint.
3. Run `git branch -vv`: Ana is only "ahead". Run `git fetch` and look again: "behind" appears only now.
4. Look at the incoming commit, rebase, and push. Then draw the graph with `git log --oneline --graph --all`.
5. As Ben, commit once more without fetching, and try a plain `git pull`. With the system config of this PC you should get a merge commit (if an editor opens for the message, save and close it). Compare the two graphs.

You may delete the folder `git-lab` in Explorer.

## Check questions

### L05-Q1
- subtopic: ST13
- type: short
- difficulty: 1
- question: Which Git command downloads the new commits of a remote and moves only the `origin/*` refs, not your branches or files?
- answer: `git fetch` (or `git fetch origin`) [S016].
- accept: git fetch | fetch | git fetch origin | fetch origin | git fetch --all
- grading: 1 = git fetch; 0 = git pull (it also changes the current branch), or anything else.

### L05-Q2
- subtopic: ST13
- type: exercise
- difficulty: 2
- language: python
- question: You are in the clone `work`, on branch `main`; the remote `origin` is the bare repository `hub.git`. At your last fetch, `main` and `origin/main` were both at the commit `base`. Since then you have made the local commit `mine`, and a colleague has pushed the commit `colleague` to `hub.git`. Write the Git commands that (1) get the colleague's work without changing your branch, (2) print only the subjects of the incoming commits, one per line, (3) put your commit on top of the colleague's without a merge commit, and (4) push `main`. The check then prints the subjects on `main` in `hub.git` and the number of merge commits. Wanted output, one item per line: `colleague` (your step 2), then `mine`, `colleague`, `base`, then `0`.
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
      write("seed/app.txt", "v1\n")
      run("git init -q -b main seed")
      os.chdir("seed")
      run("""
      git add .
      git commit -q -m "base"
      git commit -q --allow-empty -m "colleague"
      """)
      os.chdir("..")
      run("""
      git clone -q --bare seed hub.git
      git clone -q hub.git work
      """)
      os.chdir("work")
      # go back in time: we have not fetched the colleague's commit yet
      run("""
      git reset -q --hard HEAD~1
      git update-ref refs/remotes/origin/main HEAD
      git commit -q --allow-empty -m "mine"
      """)

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git -C ../hub.git log --format=%s main
      git rev-list --merges --count HEAD
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  colleague
  mine
  colleague
  base
  0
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
      write("seed/app.txt", "v1\n")
      run("git init -q -b main seed")
      os.chdir("seed")
      run("""
      git add .
      git commit -q -m "base"
      git commit -q --allow-empty -m "colleague"
      """)
      os.chdir("..")
      run("""
      git clone -q --bare seed hub.git
      git clone -q hub.git work
      """)
      os.chdir("work")
      # go back in time: we have not fetched the colleague's commit yet
      run("""
      git reset -q --hard HEAD~1
      git update-ref refs/remotes/origin/main HEAD
      git commit -q --allow-empty -m "mine"
      """)

      # --- your Git commands ---
      run("""
      git fetch -q origin
      git log --format=%s HEAD..origin/main
      git rebase -q origin/main
      git push -q origin main
      """)
      # --- check (do not change) ---
      run("""
      git -C ../hub.git log --format=%s main
      git rev-list --merges --count HEAD
      """)
      os.chdir(os.path.dirname(d))
  ```
- hint: Two dots select the commits that are on the remote-tracking ref and not on HEAD. `--format=%s` prints only subjects, and `-q` keeps the other commands quiet.
- answer: `git fetch -q origin`; `git log --format=%s HEAD..origin/main`; `git rebase -q origin/main`; `git push -q origin main`. The fetch moves only `origin/main`, so you can look before you integrate. The rebase replays `mine` as a new commit; that is fine, because nobody else has it. After that the push is a fast-forward [S016][S010].
- grading: 1 = fetch, incoming subjects shown before integrating, rebase (or `git pull --rebase` after the look), and a normal push; `@{u}` instead of `origin/main` is equal. 0.5 = right final history but the incoming commits are not listed, or a merge instead of the rebase, or an unnecessary `--force-with-lease`. 0 = plain `--force`, the colleague's commit is lost, or nothing is pushed.

### L05-Q3
- subtopic: ST13
- type: mcq
- difficulty: 3
- question: You rebased your branch and ran `git push --force-with-lease`. Git accepted the push, but it overwrote a commit that a colleague had pushed an hour before. What is the most likely cause?
- options: A) The colleague pushed over SSH, and the lease works only over HTTPS B) The branch had no upstream, so Git silently used `--force` C) An IDE had run `git fetch` in the background, so the lease matched D) The lease protects only tags, and branches need an extra option
- answer: C
- grading: 1 = C. The lease compares the remote's branch with your remote-tracking ref. The background fetch had updated that ref, so both were equal, although you had never seen the commit [S017]. A, B and D describe rules that do not exist.

### L05-Q4
- subtopic: ST14
- type: mcq
- difficulty: 1
- question: A pull request has five commits. What does GitHub's *Squash and merge* put on the base branch?
- options: A) One new commit with the whole change B) A merge commit with two parents, plus the five commits C) The five commits, each with a new ID D) Nothing until somebody runs `git pull`
- answer: A
- grading: 1 = A [S019]. B is the method *merge commit*, C is *Rebase and merge*. D is wrong because the merge happens on the host.

### L05-Q5
- subtopic: ST14
- type: explain
- difficulty: 2
- question: Your pull request has 7 commits; 4 of them are called `wip`. You can merge it with a merge commit, with a squash, with rebase-merge, or clean up the branch first and then merge. Which do you choose? Give the reason and one cost of your choice.
- answer: Several answers are right; the reason counts. **Squash:** `main` gets one clean commit and the `wip` steps disappear; cost: the 3 useful commits are not on `main` either, a later bisect finds only the whole PR, and the local branch needs `-D` [S019]. **Clean up first** (interactive rebase, then rebase-merge or merge commit): the separate logical steps stay, which helps review, bisect and revert [S018][S019]; cost: work, new IDs, and a forced push with lease of a branch under review [S010][S017]. **Merge commit as it is:** the real history and the IDs are kept; cost: the `wip` commits stay in the history for ever. **Rebase-merge as it is:** linear, but all `wip` commits land on `main`. A good rule: squash if the PR is one logical change, clean up first if it contains several.
- grading: 1 = a clear choice, a reason that fits the 4 `wip` commits, and a real cost. 0.5 = choice and reason without a cost, or a cost that belongs to another method. 0 = no reason, or a wrong description of the method (for example "squash keeps all commits on main").

### L05-Q6
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: python
- question: The branch `main` has six commits with the subjects `commit-1` to `commit-6`. One of them added the file `regression.txt`, and it has been there since. `commit-1` (that is `HEAD~5`) is good, `HEAD` is bad. Write the Git commands that (1) start a bisect with these two commits, (2) let `git bisect run` find the first bad commit with a shell test on the file, (3) print only the subject of that commit, and (4) end the bisect. Add `>nul` to the bisect commands to hide their output. Given: until you end the bisect, the ref `refs/bisect/bad` names the commit that was found. The check prints the current branch. Wanted output: the subject of the first bad commit, then `main`.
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
      for n in range(1, 7):
          if n == 4:
              write("regression.txt", "bug\n")
              run("git add .")
          run(f"git commit -q --allow-empty -m commit-{n}")

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git branch --show-current
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  commit-4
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
      run("git init -q -b main")
      for n in range(1, 7):
          if n == 4:
              write("regression.txt", "bug\n")
              run("git add .")
          run(f"git commit -q --allow-empty -m commit-{n}")

      # --- your Git commands ---
      run("""
      git bisect start HEAD HEAD~5 >nul
      git bisect run sh -c "test ! -f regression.txt" >nul
      git log -1 --format=%s refs/bisect/bad
      git bisect reset >nul
      """)
      # --- check (do not change) ---
      run("""
      git branch --show-current
      """)
      os.chdir(os.path.dirname(d))
  ```
- hint: The test must succeed (exit code 0) when the file does **not** exist: `sh -c "test ! -f regression.txt"`.
- answer: `git bisect start HEAD HEAD~5`; `git bisect run sh -c "test ! -f regression.txt"`; `git log -1 --format=%s refs/bisect/bad`; `git bisect reset`. The bad commit comes first in `start`. Exit code 0 means good and 1 means bad, so the test asks for the *absence* of the file. Without `reset` you stay on a detached HEAD, and the check prints no branch name [S021].
- grading: 1 = start, run with a test in the right direction, subject printed from the bisect result, and reset; any equivalent test command is fine. 0.5 = the bisect is right but not ended, or the good/bad marks were set by hand instead of with `run`. 0 = the subject is found without bisect (for example with `git log -- regression.txt`) or is simply printed.

### L05-Q7
- subtopic: ST15
- type: short
- difficulty: 1
- question: Which option of `git cherry-pick` records the original commit ID in the new commit message?
- answer: `-x`. It appends a line "(cherry picked from commit …)" [S021].
- accept: -x | git cherry-pick -x | cherry-pick -x | git cherry-pick -x <commit>
- grading: 1 = -x; 0 = otherwise (`-e` only opens the editor, `-n` makes no commit).

### L05-Q8
- subtopic: ST15
- type: mcq
- difficulty: 1
- question: A large refactoring is half done, and a full build of your C++ project takes 40 minutes. Now an urgent fix is needed on another branch. Which tool gives you a second directory on the same repository, so that the files and the build of the refactoring stay untouched?
- options: A) `git stash push`, because it moves the work into another directory B) `git switch -c`, because each branch has its own directory C) `git sparse-checkout`, because it splits the project into two directories D) `git worktree add`
- answer: D
- grading: 1 = D. A linked worktree has its own files, HEAD and index and shares the repository [S022]. A and B keep one directory, so the files change and must be rebuilt; C only limits which directories are written [S025].
