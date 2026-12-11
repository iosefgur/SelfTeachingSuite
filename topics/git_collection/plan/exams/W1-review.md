# Week 1 review — Git, mixed questions (day 6)

Covers ST01–ST15. 18 questions, about 40 minutes. Pass mark 70 %.
Plan about 1 minute for a short question, 3 for an "explain" question and 4 for an exercise. In open answers, a command without the reason earns at most 0.5.

**How the exercises work.** Each program creates a small repository in a temporary directory. Write your Git commands, one per line, in the block `your Git commands` and change nothing else. The lines run in cmd.exe, so use double quotes only. The global and the system config are switched off, and no editor opens. Extra progress text in the output costs no points. Without a Run button, write down the commands only: the text of each question describes the whole situation.

## Questions

### W1-Q1
- subtopic: ST04
- type: short
- difficulty: 1
- question: You have staged some edits and made more edits after that. Which single command shows all of them together, as one comparison with the last commit?

### W1-Q2
- subtopic: ST10
- type: exercise
- difficulty: 2
- language: python
- question: `keep.c` and `junk.c` are committed with the content `old`. You then edited both files. The edit in `keep.c` is good and already staged, but it must not be in the next commit. The edit in `junk.c` is a failed experiment and is not staged. Take `keep.c` out of the index but keep the edit in the file, and throw away the edit in `junk.c`. Wanted result: `keep.c` still contains `my edit` and is modified but not staged, `junk.c` contains `old` again, and no commit was added.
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
      write("keep.c", "old\n")
      write("junk.c", "old\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      """)
      write("keep.c", "my edit\n")
      write("junk.c", "failed experiment\n")
      run("git add keep.c")

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      type keep.c
      type junk.c
      git status -s
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  my edit
  old
   M keep.c
  ```

### W1-Q3
- subtopic: ST01
- type: mcq
- difficulty: 2
- question: All files of a repository are in its top directory. You rename one 10 MB file there, change nothing in it, and commit. What does this add to the object database?
- options: A) A new 10 MB blob, a new tree and a new commit B) Only a new commit, which contains a note about the rename C) A small blob with the difference, and a new commit D) A new tree and a new commit

### W1-Q4
- subtopic: ST07
- type: short
- difficulty: 2
- question: `main` has the commits A-B-C. `topic` has A-B-D-E. You are on `main`, run `git merge topic` with the default settings, and there is no conflict. How many commits can be reached from `main` now? Answer with a number.

### W1-Q5
- subtopic: ST08
- type: exercise
- difficulty: 2
- language: python
- question: You are on `main` and have run `git merge release`. The merge has stopped with a conflict in `version.txt`: `main` says `1.0-dev`, `release` says `1.1`, the common ancestor says `1.0`. The version in `release` is right. Take the whole file from the merged branch, and finish the merge with the message `merge release`. Wanted result: `version.txt` contains `1.1`, the last commit on `main` is the merge commit, and nothing is left to commit.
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
      write("version.txt", "1.0\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      git switch -q -c release
      """)
      write("version.txt", "1.1\n")
      run("""
      git commit -q -a -m "release: 1.1"
      git switch -q main
      """)
      write("version.txt", "1.0-dev\n")
      run("""
      git commit -q -a -m "main: dev version"
      git merge release >nul
      """)

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      type version.txt
      git log --first-parent --format=%s
      git status -s
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  1.1
  merge release
  main: dev version
  base
  ```

### W1-Q6
- subtopic: ST02
- type: true-false
- difficulty: 2
- question: You are on `main`. "A new commit on `main` changes the text inside the file `.git/HEAD`."

### W1-Q7
- subtopic: ST13
- type: explain
- difficulty: 3
- question: You and a colleague are in the same situation: your local `main` and `origin/main` have diverged. Both of you type `git pull` without options. On your Windows PC, Git makes a merge commit. On the colleague's PC, Git stops with `fatal: Need to specify how to reconcile divergent branches.` (a) Explain the difference. (b) Describe a way of working that does the same on every PC.

### W1-Q8
- subtopic: ST09
- type: short
- difficulty: 2
- question: Since the fork, `topic` has 4 commits and `main` has 3 new ones. All seven changes are different. You rebase `topic` onto `main` without a conflict. How many commits are in the range `main..topic` after that? Answer with a number.

### W1-Q9
- subtopic: ST05
- type: mcq
- difficulty: 2
- question: The only `.gitignore` is in the top directory of the repository, and its only line is `/out/`. The new files `out/a.o` and `src/out/a.o` are untracked. What is ignored?
- options: A) Only `out/a.o` B) Both files, because `out/` matches at every depth C) Both files, and also every ordinary file with the name `out` D) Nothing, because the first slash means the root of the disk

### W1-Q10
- subtopic: ST12
- type: exercise
- difficulty: 3
- language: python
- question: This happened on `main`, in this order: commit `base`, commit `cache: design`, commit `cache: code`, then `git reset --hard HEAD~2` by mistake, then a new commit `unrelated`. No branch reaches the two `cache` commits now. First print the log of HEAD's positions with `git reflog --format="%gd %gs"`. Then bring both commits back as a new branch `rescue`. Wanted result: `rescue` contains `base`, `cache: design` and `cache: code`; `main` still contains only `base` and `unrelated`.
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
      git commit -q --allow-empty -m "cache: design"
      git commit -q --allow-empty -m "cache: code"
      git reset -q --hard HEAD~2
      git commit -q --allow-empty -m "unrelated"
      """)

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s rescue
      git log --format=%s main
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  HEAD@{0} commit: unrelated
  HEAD@{1} reset: moving to HEAD~2
  HEAD@{2} commit: cache: code
  HEAD@{3} commit: cache: design
  HEAD@{4} commit (initial): base
  cache: code
  cache: design
  base
  unrelated
  base
  ```

### W1-Q11
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: `git ls-files --eol` prints `i/lf w/crlf` for `x.c`. What does this tell you?
- options: A) The file was committed with CRLF and is LF on your disk B) The file has some lines with LF and some with CRLF C) The index holds the file with LF, your working tree has it with CRLF D) The file is not normalized yet, so the next commit will store CRLF

### W1-Q12
- subtopic: ST06
- type: short
- difficulty: 1
- question: Which command prints `src/app.c` as it was at the tag `v1.0`, without changing any file or branch?

### W1-Q13
- subtopic: ST14
- type: explain
- difficulty: 3
- question: A team of six works on a branch `develop` that lives for months before it is merged into `main`. Every big merge takes days and is full of conflicts. Propose another way of working. Give two advantages and one thing that must be in place before it can work.

### W1-Q14
- subtopic: ST11
- type: mcq
- difficulty: 2
- question: The last commit on `main` has a typo in the code. It is pushed, and other people have already pulled it. What do you do?
- options: A) Correct the file, run `git commit --amend`, and push with `--force-with-lease` B) Correct the file in a new commit and push it C) Run `git rebase -i HEAD~2`, mark the commit with `edit`, and push again D) Run `git reset --soft HEAD~1`, correct the file, and commit again with the same message

### W1-Q15
- subtopic: ST15
- type: short
- difficulty: 2
- question: A bug came in somewhere in the last 1000 commits of a linear history. You have marked one good and one bad commit, and every commit can be tested. About how many commits does `git bisect` ask you to test? Answer with a number.

### W1-Q16
- subtopic: ST08
- type: short
- difficulty: 1
- question: A merge has stopped with conflicts, and you do not want to resolve them today. Which command gives up the merge and returns to the state before it?

### W1-Q17
- subtopic: ST10
- type: explain
- difficulty: 3
- question: Choose a command for each situation, and say which of these it changes: the branch ref, the index, the working tree. (a) Your last commit is wrong. It is not pushed, and you want to rework its content. (b) A commit that everyone has pulled is wrong. (c) You edited `net.c` by mistake. The edit is not staged, and you do not need it.

### W1-Q18
- subtopic: ST13
- type: exercise
- difficulty: 2
- language: python
- question: You are in a clone, on the local branch `parser`, which has one commit that is not pushed. The remote `origin` has the branches `main` and `old-idea`. Do three things: publish `parser` and set its upstream; create the annotated tag `v0.1` on the current commit, with a message of your choice, and publish it; delete the branch `old-idea` in the remote repository. Wanted result: `origin` has the branches `main` and `parser` and the tag `v0.1`, and the upstream of `parser` is `origin/parser`.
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
      run("""
      git init -q -b main seed
      git -C seed add .
      git -C seed commit -q -m "base"
      git clone -q --bare seed hub.git
      git clone -q hub.git work
      """)
      run("git -C hub.git branch old-idea")
      os.chdir("work")
      run("""
      git switch -q -c parser
      git commit -q --allow-empty -m "parser"
      """)

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git -C ../hub.git for-each-ref --format="%(refname) %(objecttype)"
      git rev-parse --abbrev-ref "@{u}"
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  refs/heads/main commit
  refs/heads/parser commit
  refs/tags/v0.1 tag
  origin/parser
  ```

## Answer Key

### W1-Q1
- answer: git diff HEAD
- accept: git diff HEAD | diff HEAD | git diff @ | diff @
- grading: 1 = `git diff HEAD`, which compares the working tree with the last commit [S002][S007]. Plain `git diff` shows only the unstaged part and `git diff --staged` only the staged part, so each of them alone = 0.

### W1-Q2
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
      write("keep.c", "old\n")
      write("junk.c", "old\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      """)
      write("keep.c", "my edit\n")
      write("junk.c", "failed experiment\n")
      run("git add keep.c")

      # --- your Git commands ---
      run("""
      git restore --staged keep.c
      git restore junk.c
      """)
      # --- check (do not change) ---
      run("""
      type keep.c
      type junk.c
      git status -s
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git restore --staged keep.c`, then `git restore junk.c`. The first command copies the file from HEAD to the index and does not touch the working tree; the second copies the file from the index to the working tree [S013]. The edit in `junk.c` is gone for good [S013].
- hint: One command with two forms: one form writes to the index, the other to the working tree.
- grading: 1 = both files are right; accept `git reset keep.c` (or `git reset`) for the first step and `git checkout -- junk.c` for the second. 0.5 = only one of the two files is right. 0 = `git reset --hard` or anything else that loses the edit in `keep.c`.

### W1-Q3
- answer: D
- grading: 1 = D. The name is stored in the tree, not in the blob [S001]. So the tree changes, and a new commit points to it. The content is the same, so the ID of the blob is the same and the blob is reused [S001]. B is wrong because renames are not recorded; Git detects them later from similar content [S001][S002].

### W1-Q4
- answer: 6
- accept: 6 | six | 6 commits
- grading: 1 = 6. Both branches have commits of their own, so Git makes a merge commit with two parents [S008]. A, B, C, D, E and the merge commit can be reached. 0 = 5 (the merge commit was forgotten) or any other number.

### W1-Q5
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
      write("version.txt", "1.0\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      git switch -q -c release
      """)
      write("version.txt", "1.1\n")
      run("""
      git commit -q -a -m "release: 1.1"
      git switch -q main
      """)
      write("version.txt", "1.0-dev\n")
      run("""
      git commit -q -a -m "main: dev version"
      git merge release >nul
      """)

      # --- your Git commands ---
      run("""
      git restore --theirs version.txt
      git add version.txt
      git commit -q -m "merge release"
      """)
      # --- check (do not change) ---
      run("""
      type version.txt
      git log --first-parent --format=%s
      git status -s
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git restore --theirs version.txt`, `git add version.txt`, `git commit -m "merge release"`. In a merge, "ours" is the branch you are on, and "theirs" is the merged branch [S009]. `git restore --theirs` writes that version to the working tree [S013]; `git add` marks the conflict as resolved, and the commit finishes the merge [S008].
- hint: You are on `main`. Is the file from `release` "ours" or "theirs"?
- grading: 1 = whole file from `release`, marked as resolved, and the merge is finished; accept `git checkout --theirs`, and `git show :3:version.txt` written to the file. `git merge --continue` is also right; its standard message costs nothing. 0.5 = right content, but `git add` or the commit is missing, or the text was only typed in by hand. 0 = the version of `main`, or the merge was aborted.

### W1-Q6
- answer: False
- grading: 1 = False. `.git/HEAD` still contains `ref: refs/heads/main`. The commit moves the ref `main` to the new commit, and HEAD keeps naming this branch [S001]. Only when HEAD is detached does the file contain a commit ID [S001].

### W1-Q7
- answer: (a) `git pull` is a fetch followed by an integration step [S016]. When the branches have diverged, Git must know how to integrate: merge or rebase. The colleague has no setting for this, so Git refuses [S017]. The Git for Windows system config on your PC contains `pull.rebase=false`, which means "merge" [S029]. So the same command gives two results because the configuration differs, not the history. (b) Make the steps explicit: `git fetch`, look at the incoming commits with `git log --oneline HEAD..@{u}`, and then choose `git rebase @{u}` (local, unpublished commits) or `git merge @{u}` [S016][S010]. Another way: everyone sets the same option, for example `pull.ff=only` or `pull.rebase=true`, or always types `git pull --rebase` or `git pull --no-rebase` [S017].
- hint: Which part of `git pull` can differ between two PCs: the history, or the configuration?
- grading: 1 = names the configuration (`pull.rebase`, from the system config or any other level) as the cause, and gives a way that does not depend on the defaults. 0.5 = only one of the two parts, or "different Git versions" as the cause with a good way of working. 0 = neither.

### W1-Q8
- answer: 4
- accept: 4 | four | 4 commits
- grading: 1 = 4. The rebase replays the four changes as four new commits on the tip of `main` [S010]. `main..topic` lists what can be reached from `topic` but not from `main` [S006]. The three commits of `main` are now ancestors of `topic`, but they are also in `main`, so they do not count. 0 = 7 or any other number.

### W1-Q9
- answer: A
- grading: 1 = A. A slash at the start ties the pattern to the directory of the `.gitignore` file, and the slash at the end limits it to directories [S003]. B would be right for the line `out/`. C would be right for `out`. D confuses the top directory of the repository with the root of the disk.

### W1-Q10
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
      git commit -q --allow-empty -m "cache: design"
      git commit -q --allow-empty -m "cache: code"
      git reset -q --hard HEAD~2
      git commit -q --allow-empty -m "unrelated"
      """)

      # --- your Git commands ---
      run("""
      git reflog --format="%gd %gs"
      git branch rescue "HEAD@{2}"
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s rescue
      git log --format=%s main
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git reflog --format="%gd %gs"`, then `git branch rescue "HEAD@{2}"`. The reflog records where HEAD has pointed [S014]. `HEAD@{0}` is the commit `unrelated`, `HEAD@{1}` the reset, and `HEAD@{2}` the commit `cache: code`. Its parent is `cache: design`, so one branch at `HEAD@{2}` makes both commits reachable again [S001][S014]. `git branch` does not move `main`.
- hint: Count back from now: the last thing that moved HEAD is entry 0. One of the two lost commits is the parent of the other.
- grading: 1 = `rescue` at the commit `cache: code`, and `main` unchanged; accept the commit ID in place of `HEAD@{2}`, `git switch -c rescue "HEAD@{2}"`, and a solution without the printed reflog if the choice of the entry is explained. 0.5 = right method but the wrong entry (for example only `cache: design` is saved), or the two commits are copied with `git cherry-pick`. 0 = `main` is reset to the old commit and `unrelated` is lost.

### W1-Q11
- answer: C
- grading: 1 = C. `i/` is the line ending in the index, `w/` the one in the working tree [S005]. This is the normal picture on Windows with `core.autocrlf=true`: LF in the repository, CRLF on the disk [S004]. A is the wrong way round. D is wrong because the index already holds LF.

### W1-Q12
- answer: git show v1.0:src/app.c
- accept: git show v1.0:src/app.c | show v1.0:src/app.c | git show tags/v1.0:src/app.c | git show refs/tags/v1.0:src/app.c | git cat-file -p v1.0:src/app.c | git cat-file blob v1.0:src/app.c
- grading: 1 = the form `<rev>:<path>` with `git show` [S006]. 0.5 = right form with a small slip, such as a space after the colon. 0 = `git restore --source=v1.0 src/app.c` or `git checkout v1.0`, because they change files.

### W1-Q13
- answer: Work with short topic branches from `main`: one per feature or fix, merged through a pull request after a few days at most [S008][S019]. Trunk-based development goes furthest: everyone integrates into one shared branch at least daily [S020]. A small project needs only `main` and topic branches [S018]. Advantages (two of these): each merge brings in few changes, so the two sides have had little time to move apart and conflicts stay small; small, separate changes are easier to review and to bisect [S018]; everybody sees the work of the others early; one change can be reverted alone [S019]. Condition (one of these): an automatic build with tests checks each change before the merge, or feature flags hide unfinished work, so that `main` can always be released [S020].
- hint: Conflicts grow with the time that two branches live apart.
- grading: 1 = short-lived branches with frequent integration, two advantages with a reason, and one real condition (automatic tests/CI, feature flags). 0.5 = the proposal is right, but one advantage or the condition is missing. 0 = keeps the long-lived branch and changes only the commands, for example rebase instead of merge.

### W1-Q14
- answer: B
- grading: 1 = B. Others may already have built on the commit, so it must stay as it is [S002][S010]. A, C and D all replace the published commit with a new one. The lease in A only checks that the remote branch is where you last saw it [S017]; it does not help colleagues who have already pulled.

### W1-Q15
- answer: 10
- accept: 10 | 9 | 11 | ten | about 10 | ~10 | 9-10 | 10-11 | 9 or 10 | 10 or 11 | 10 commits
- grading: 1 = 9, 10 or 11. Bisect is a binary search [S021]: each test halves the candidates, and 2^10 = 1024. 0 = 500 or 1000 (a linear search).

### W1-Q16
- answer: git merge --abort
- accept: git merge --abort | merge --abort | git reset --merge
- grading: 1 = `git merge --abort` [S009]. 0.5 = `git reset --hard`: it ends the merge too, but it would also destroy uncommitted work from before the merge. 0 = `git merge --quit`, which forgets the merge but leaves the files as they are [S009].

### W1-Q17
- answer: (a) `git reset HEAD~1` (that is `--mixed`) or `git reset --soft HEAD~1`. Both move the branch ref back by one commit. `--soft` changes nothing else; `--mixed` also resets the index. The working tree keeps the content, so you can rework it [S012]. (b) `git revert <commit>`. It adds a new commit that reverses the old one. The branch ref moves forward to this commit, and index and working tree get the reversed content. No existing commit changes, so it is safe for shared history [S014]. (c) `git restore net.c`. It copies the file from the index to the working tree. The branch ref and the index do not change, and the edit cannot be brought back [S013].
- hint: Ask two questions: is it committed, and has anyone else got the commit?
- grading: 1 = three suitable commands, and what they change is right in at least two cases; accept `git commit --amend` for (a) with the explanation that the ref moves to a new commit, and `git checkout -- net.c` for (c). 0.5 = two of the three commands are right, or all three without saying what they change. 0 = a history rewrite for the shared commit in (b), or fewer than two right. `reset --hard` in (a) is wrong, because the content is lost from the working tree.

### W1-Q18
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
      run("""
      git init -q -b main seed
      git -C seed add .
      git -C seed commit -q -m "base"
      git clone -q --bare seed hub.git
      git clone -q hub.git work
      """)
      run("git -C hub.git branch old-idea")
      os.chdir("work")
      run("""
      git switch -q -c parser
      git commit -q --allow-empty -m "parser"
      """)

      # --- your Git commands ---
      run("""
      git push -q -u origin parser
      git tag -a v0.1 -m "first parser"
      git push -q origin v0.1
      git push -q origin --delete old-idea
      """)
      # --- check (do not change) ---
      run("""
      git -C ../hub.git for-each-ref --format="%(refname) %(objecttype)"
      git rev-parse --abbrev-ref "@{u}"
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git push -u origin parser`, `git tag -a v0.1 -m "first parser"`, `git push origin v0.1`, `git push origin --delete old-idea`. `-u` stores the upstream [S017]. A push does not send tags by itself, so the tag must be named [S001]. `-a` makes a tag object, which is why the check prints `tag` and not `commit` [S001]. `--delete` removes the branch in the remote repository [S016].
- hint: A plain push of a branch leaves new tags at home.
- grading: 1 = all three results; accept `--set-upstream`, `--follow-tags` or `--tags` for the tag, and `git push origin :old-idea`. 0.5 = two of the three, or a lightweight tag. 0 = one or none.
