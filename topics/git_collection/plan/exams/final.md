# Final exam — Git (day 7)

Covers all subtopics, ST01–ST15. 30 questions, about 60 minutes. Pass mark 70 %.
Plan about 1 minute for a short question, 3 for an "explain" question and 4 for an exercise. In open answers, a command without the reason earns at most 0.5.

**How the exercises work.** Each program creates a small repository in a temporary directory. Write your Git commands, one per line, in the block `your Git commands` and change nothing else. The lines run in cmd.exe, so use double quotes only. The global and the system config are switched off, and no editor opens: Git takes the proposed commit message. Extra progress text in the output costs no points. Without a Run button, write down the commands only: the text of each question describes the whole situation.

## Questions

### F-Q1
- subtopic: ST02
- type: short
- difficulty: 1
- question: HEAD is detached, and you have just made a commit that you want to keep. Which single command creates the branch `keep` at this commit and switches to it?

### F-Q2
- subtopic: ST01
- type: true-false
- difficulty: 1
- question: "The same commit has the same ID in every clone."

### F-Q3
- subtopic: ST04
- type: mcq
- difficulty: 1
- question: Which commit message follows the usual convention?
- options: A) `fixed stuff` B) `Reject empty config files`, then a blank line, then `An empty file made the parser crash at start-up.` C) One line of 200 characters that names every changed file, describes each edit in it, and says who asked for the change and when D) `PROJ-4711`, because the ticket contains all the details

### F-Q4
- subtopic: ST07
- type: short
- difficulty: 1
- question: You were on a branch with a long name, and then you switched to `main`. What is the shortest command that takes you back, without typing the name?

### F-Q5
- subtopic: ST12
- type: true-false
- difficulty: 1
- question: "A fresh clone contains the reflog of the repository it was cloned from."

### F-Q6
- subtopic: ST13
- type: short
- difficulty: 1
- question: You push your new branch `feat` to `origin` for the first time. Which command does this and also sets the upstream of `feat`? Write it in full, with the names of the remote and the branch.

### F-Q7
- subtopic: ST05
- type: short
- difficulty: 1
- question: Write one line for the `.gitignore` file in the top directory. It must ignore directories with the name `out` at any depth, but not ordinary files with this name.

### F-Q8
- subtopic: ST10
- type: mcq
- difficulty: 2
- question: `f.c` has a staged edit. Which command changes the index only, and leaves both the branch and the working tree as they are?
- options: A) `git restore f.c` B) `git reset --soft HEAD~1` C) `git reset --hard` D) `git restore --staged f.c`

### F-Q9
- subtopic: ST08
- type: mcq
- difficulty: 1
- question: You have edited a conflicted file, and its content is now right. How do you tell Git that the conflict in this file is resolved?
- options: A) `git add <file>` B) Nothing more is needed: Git sees that the conflict markers are gone C) `git merge --quit` D) `git restore <file>`

### F-Q10
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: python
- question: `boot.c` has four commits on `main`, from old to new: `add init`, `add log`, `clean start-up`, `add exit`. The call `legacy_init();` came in with one of them and was removed by another. First let Git list the subjects (`--format=%s`) of only those commits that added or removed the text `legacy_init` in `boot.c`. Then print the whole file as it was directly before the removal. Wanted result: two subjects, newest first, and then the old content of the file. If you cannot run the program, write `<id>` for the ID of the commit that removed the call.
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
      for subject, text in (("add init", "legacy_init();\nrun();\n"), ("add log", "legacy_init();\nrun();\nlog();\n"),
                            ("clean start-up", "run();\nlog();\n"), ("add exit", "run();\nlog();\nexit();\n")):
          write("boot.c", text)
          run(f'git add . \n git commit -q -m "{subject}"')

      # --- your Git commands ---
      run("""
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  clean start-up
  add init
  legacy_init();
  run();
  log();
  ```

### F-Q11
- subtopic: ST03
- type: short
- difficulty: 2
- question: You have added a `.gitattributes` file with line-ending rules to an old repository. You are in the top directory. Which command applies the new rules to all tracked files and stages the result?

### F-Q12
- subtopic: ST09
- type: exercise
- difficulty: 3
- language: python
- question: You are on `topic`, which has two commits: `topic-fast` changes `mode.txt` from `mode=slow` to `mode=fast`, and `topic-extra` adds `extra.txt`. After the fork, `main` got the commit `main-safe`, which changes the same line to `mode=safe`. Rebase `topic` onto `main`. There will be one conflict; the right content of `mode.txt` is the single line `mode=fast,safe`. Finish the rebase. Wanted result: a linear history `base`, `main-safe`, `topic-fast`, `topic-extra`, with you on `topic`. You can hide the progress text of a command with `>nul 2>nul` at the end of the line.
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
      write("mode.txt", "mode=slow\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      git switch -q -c topic
      """)
      write("mode.txt", "mode=fast\n")
      run("git commit -q -a -m topic-fast")
      write("extra.txt", "extra\n")
      run("""
      git add .
      git commit -q -m "topic-extra"
      git switch -q main
      """)
      write("mode.txt", "mode=safe\n")
      run("""
      git commit -q -a -m "main-safe"
      git switch -q topic
      """)

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s
      type mode.txt
      git branch --show-current
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  topic-extra
  topic-fast
  main-safe
  base
  mode=fast,safe
  topic
  ```

### F-Q13
- subtopic: ST14
- type: mcq
- difficulty: 2
- question: A pull request on GitHub has four clean commits. They must stay four separate commits on `main`, the history of `main` must stay linear, and there must be no merge commit. Which merge method do you choose?
- options: A) *Create a merge commit* B) *Squash and merge* C) *Rebase and merge* D) Any of the three, because the commits are clean

### F-Q14
- subtopic: ST11
- type: exercise
- difficulty: 2
- language: python
- question: Your last commit is local only. It contains `lexer.c`, but you forgot `lexer.h`, which is still untracked. Its message also has a typo: `add lexr`. Repair this commit, so that it contains both files and has the message `add lexer`. Wanted result: the history is `base`, `add lexer`; there is no third commit, and nothing is left to commit.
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
      write("lexer.c", "int lexer;\n")
      write("lexer.h", "extern int lexer;\n")
      run("""
      git init -q -b main
      git commit -q --allow-empty -m "base"
      git add lexer.c
      git commit -q -m "add lexr"
      """)

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s
      git show --format= --name-only HEAD
      git status -s
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  add lexer
  base
  lexer.c
  lexer.h
  ```

### F-Q15
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: python
- question: `main` has the commits `core`, `big-feature` and `fix`, from old to new; each adds one file. The branch `release` points to `core`. You are on `main`. Bring only `fix` to `release`, and let the new commit message record where the change came from. Then put the annotated tag `v1.0.1` on the new tip of `release`, with a message of your choice. Wanted result: `release` has the commits `core` and `fix`, and no file from `big-feature`; `v1.0.1` is a tag object.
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
      for name in ("core", "big-feature", "fix"):
          write(name + ".txt", name + "\n")
          run(f"git add . \n git commit -q -m {name}")
      run("git branch release HEAD~2")

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s release
      git ls-tree --name-only release
      git cat-file -t v1.0.1
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  fix
  core
  core.txt
  fix.txt
  tag
  ```

### F-Q16
- subtopic: ST01
- type: explain
- difficulty: 3
- question: Git cannot change an old commit without changing every later commit on the branch. Explain why. Use in your answer what a commit object contains and how its ID is made.

### F-Q17
- subtopic: ST07
- type: explain
- difficulty: 2
- question: Which three versions does a three-way merge compare? Explain with a small example why two versions are not enough.

### F-Q18
- subtopic: ST02
- type: short
- difficulty: 2
- question: `f` is committed with the content `v1`. You staged `v2`, and after that you wrote `v3` to the file. Now you run `git restore f`. What does the file in the working tree contain?

### F-Q19
- subtopic: ST04
- type: short
- difficulty: 2
- question: `lexer.c` is staged but not ready. `parser.c` is tracked, and its current content, which is not staged, must be committed now. Which single command commits only `parser.c` with the message `fix` and leaves `lexer.c` staged?

### F-Q20
- subtopic: ST06
- type: short
- difficulty: 2
- question: Write the revision range for `git log` that selects the commits that are on `main` or on `topic`, but not on both.

### F-Q21
- subtopic: ST05
- type: mcq
- difficulty: 2
- question: The only `.gitignore` has two lines. The first is `!keep.log`, the second is `*.log`. You create the new file `keep.log`. Is it ignored?
- options: A) Yes: the last line that matches decides B) No: a line with `!` is always stronger C) No: the first line that matches decides D) Yes: `!` has no effect in a `.gitignore`, only in `.git/info/exclude`

### F-Q22
- subtopic: ST12
- type: exercise
- difficulty: 2
- language: python
- question: You are on `feature`, in the middle of something: `app.txt` (tracked) is changed, and `new.txt` is a new, untracked file. Nothing is ready to commit. Now an urgent fix is needed on `main`. Park all your unfinished work, the new file included. Then make the fix on `main` with `git commit --allow-empty -m "hotfix"` (an empty commit stands for the fix). Go back to `feature` and continue with the parked work. Wanted result: `hotfix` is on `main`, both files are back in the same state as before, and the list of parked work is empty.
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
      write("app.txt", "v1\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      git switch -q -c feature
      """)
      write("app.txt", "half done\n")
      write("new.txt", "untracked\n")

      # --- your Git commands ---
      run("""
      """)
      # --- check (do not change) ---
      run("""
      git log -1 --format=%s main
      git status -s
      git stash list
      """)
      os.chdir(os.path.dirname(d))
  ```
- expected:
  ```
  hotfix
   M app.txt
  ?? new.txt
  ```

### F-Q23
- subtopic: ST13
- type: explain
- difficulty: 3
- question: You have rebased your own branch, and `git push --force-with-lease` is rejected with `stale info`. (a) What does this message tell you? (b) What do you do next? (c) A colleague says: "Just run `git fetch`, and then the same push again." Why is this wrong?

### F-Q24
- subtopic: ST10
- type: explain
- difficulty: 3
- question: `main` has the commits A-B-C-D, and the branch `feature` also points to D. You are on `main` with a clean working tree and run `git reset --hard HEAD~2`. (a) Are C and D lost? Give the reason. (b) What exactly did the command change, and what did it not change?

### F-Q25
- subtopic: ST08
- type: explain
- difficulty: 3
- question: You merge `topic` into `main`, and `merge.conflictStyle` is `zdiff3`. The file `net.conf` now contains this conflict:
  ```
  <<<<<<< HEAD
  timeout = 20
  ||||||| 5d1c0e2
  timeout = 10
  =======
  timeout_ms = 10000
  >>>>>>> topic
  ```
  The plain `timeout` is in seconds. Write the resolved line. Explain how the middle part helps you to find it.

### F-Q26
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: A rebase has stopped with a conflict. What is the difference between `git rebase --skip` and `git rebase --abort`?
- options: A) `--skip` ignores the conflict and commits the file with the markers; `--abort` deletes the branch B) `--skip` moves the current commit to the end of the list; `--abort` keeps the commits replayed so far and stops there C) `--skip` leaves out the commit that is being applied and goes on; `--abort` returns to the state before the rebase D) There is none: both return to the state before the rebase

### F-Q27
- subtopic: ST14
- type: true-false
- difficulty: 1
- question: "In trunk-based development, nobody uses branches."

### F-Q28
- subtopic: ST11
- type: explain
- difficulty: 3
- question: Before you open a pull request, you want to tidy your five private commits. From old to new they are: `a1 add parser`, `b2 wip` (more work on the parser), `c3 fix typo in parser`, `d4 add tests`, `e5 reformat other file` (has nothing to do with the parser). Write the todo list for `git rebase -i`, and give a reason for each decision.

### F-Q29
- subtopic: ST15
- type: mcq
- difficulty: 2
- question: You are on `main` and run `git worktree add ../w2 main`. Git refuses, because `main` is already used by a worktree. Why, and what works?
- options: A) The repository allows only one worktree at a time; make a second clone B) The new directory must be inside the repository; use `git worktree add w2 main` C) The working tree has uncommitted changes; commit or stash them first D) A branch can be checked out in one worktree only; create a new branch with `-b`, or use `--detach`

### F-Q30
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: A shell script was committed from a Windows PC. On Linux it fails, and the error message contains `\r`. Which repair lasts, for everyone in the team?
- options: A) Set `core.autocrlf=true` on the Linux PC, so that Git converts the file there B) Add `*.sh text eol=lf` to `.gitattributes`, renormalize, and commit C) Mark `*.sh` as `binary` in `.gitattributes`, so that Git never changes the line endings of scripts again D) Set `core.safecrlf=true` on the Windows PC

## Answer Key

### F-Q1
- answer: git switch -c keep
- accept: git switch -c keep | switch -c keep | git switch --create keep | switch --create keep | git switch -c keep HEAD | git checkout -b keep | checkout -b keep
- grading: 1 = `git switch -c keep` [S013]. 0.5 = `git branch keep`: it saves the commit, but HEAD stays detached [S001][S013]. 0 = `git switch keep`, because the branch does not exist yet.

### F-Q2
- answer: True
- grading: 1 = True. The ID is the hash of the type, the size and the content of the object [S001]. The same content gives the same ID everywhere, with no central counter.

### F-Q3
- answer: B
- grading: 1 = B: a short summary in the imperative, a blank line, then a body that gives the reason [S002]. A says nothing, C has no short summary, and D is useless for a reader who has no access to the tickets.

### F-Q4
- answer: git switch -
- accept: git switch - | switch - | git checkout - | checkout -
- grading: 1 = `git switch -` [S013]. 0.5 = `git switch @{-1}`: it does the same, but it is not the shortest form [S006].

### F-Q5
- answer: False
- grading: 1 = False. The reflog is a local record of where HEAD and the branches of this one repository pointed. It is not shared [S014]. A fresh clone starts without this history [S006].

### F-Q6
- answer: git push -u origin feat
- accept: git push -u origin feat | push -u origin feat | git push --set-upstream origin feat | push --set-upstream origin feat | git push origin -u feat | git push origin feat -u | git push origin --set-upstream feat | git push origin feat --set-upstream | git push -u origin feat:feat
- grading: 1 = push with `-u` or `--set-upstream`, and both names [S017]. `git push -u origin HEAD` while on `feat` is also right. 0.5 = `git push origin feat`: the branch is published, but there is no upstream.

### F-Q7
- answer: out/
- accept: out/ | **/out/
- grading: 1 = `out/`. The slash at the end limits the pattern to directories, and without another slash it matches at any depth [S003]. 0.5 = `out` (it matches ordinary files too). 0 = `/out/` (top directory only).

### F-Q8
- answer: D
- grading: 1 = D. It copies the file from HEAD to the index [S013]. A writes to the working tree [S013]. B moves the branch only, and C resets the index and the working tree [S012].

### F-Q9
- answer: A
- grading: 1 = A. `git add` puts the resolved content into the index and marks the conflict as resolved [S002][S008]. B is wrong: without `git add` the file stays unmerged. C forgets the merge but does not resolve anything [S009].

### F-Q10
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
      for subject, text in (("add init", "legacy_init();\nrun();\n"), ("add log", "legacy_init();\nrun();\nlog();\n"),
                            ("clean start-up", "run();\nlog();\n"), ("add exit", "run();\nlog();\nexit();\n")):
          write("boot.c", text)
          run(f'git add . \n git commit -q -m "{subject}"')

      # --- your Git commands ---
      run("""
      git log --format=%s -S"legacy_init" -- boot.c
      git show HEAD~2:boot.c
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git log --format=%s -S"legacy_init" -- boot.c`, then `git show HEAD~2:boot.c`. `-S` selects the commits that change how often the text occurs [S007], here `clean start-up` (removed) and `add init` (added). `clean start-up` is `HEAD~1`, so the state directly before it is its parent, `HEAD~2`; `<rev>:<path>` names the file in that commit [S006].
- hint: The second command needs the parent of the commit that removed the call.
- grading: 1 = `-S` (or `-G`, which gives the same list here) and the file from the parent of the removing commit; accept `HEAD~1~1`, `<id>~1:boot.c` or `<id>^:boot.c`. 0.5 = only one of the two parts is right, for example the file is taken from the removing commit itself. 0 = `git log --grep`, or the result was found only by reading the setup.

### F-Q11
- answer: git add --renormalize .
- accept: git add --renormalize . | add --renormalize . | git add . --renormalize | git add --renormalize -- .
- grading: 1 = `git add --renormalize .`; after it, review the result with `git status` and commit [S005]. 0.5 = the option is right, but the command or the path is wrong. 0 = plain `git add .`.

### F-Q12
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
      write("mode.txt", "mode=slow\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      git switch -q -c topic
      """)
      write("mode.txt", "mode=fast\n")
      run("git commit -q -a -m topic-fast")
      write("extra.txt", "extra\n")
      run("""
      git add .
      git commit -q -m "topic-extra"
      git switch -q main
      """)
      write("mode.txt", "mode=safe\n")
      run("""
      git commit -q -a -m "main-safe"
      git switch -q topic
      """)

      # --- your Git commands ---
      run("""
      git rebase main >nul 2>nul
      echo mode=fast,safe> mode.txt
      git add mode.txt
      git rebase --continue >nul 2>nul
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s
      type mode.txt
      git branch --show-current
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git rebase main` stops at `topic-fast`. Write `mode=fast,safe` to `mode.txt`, run `git add mode.txt`, then `git rebase --continue` [S011]. The second commit, `topic-extra`, applies without a conflict. The history is linear, and both topic commits are new objects with new IDs [S010].
- hint: After the conflict you need three steps: correct content, tell Git that it is resolved, go on.
- grading: 1 = linear history, agreed content, rebase finished with `--continue`. 0.5 = the conflict is resolved and added, but the rebase is not finished, or `git commit` is used and the rest of the rebase is forgotten. 0 = a merge in place of the rebase, or `--skip`, which drops `topic-fast`.

### F-Q13
- answer: C
- grading: 1 = C. GitHub replays each commit on the base branch, without a merge commit; the commits get new IDs [S019]. A keeps the four commits but adds a merge commit, so the history is not linear. B puts one single commit on the base branch [S019].

### F-Q14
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
      write("lexer.c", "int lexer;\n")
      write("lexer.h", "extern int lexer;\n")
      run("""
      git init -q -b main
      git commit -q --allow-empty -m "base"
      git add lexer.c
      git commit -q -m "add lexr"
      """)

      # --- your Git commands ---
      run("""
      git add lexer.h
      git commit -q --amend -m "add lexer"
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s
      git show --format= --name-only HEAD
      git status -s
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git add lexer.h`, then `git commit --amend -m "add lexer"`. `--amend` replaces the last commit with a new one that has the same parent, the content of the index and the new message [S002]. This is fine because nobody else has the commit yet [S002].
- hint: A commit records the index. What must be in the index before you replace the commit?
- grading: 1 = one commit with both files and the right message; accept `git reset --soft HEAD~1`, then `add` and a new commit. 0.5 = only the message or only the file is repaired. 0 = an extra commit on top.

### F-Q15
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
      for name in ("core", "big-feature", "fix"):
          write(name + ".txt", name + "\n")
          run(f"git add . \n git commit -q -m {name}")
      run("git branch release HEAD~2")

      # --- your Git commands ---
      run("""
      git switch -q release
      git cherry-pick -x main >nul
      git tag -a v1.0.1 -m "bug-fix release"
      """)
      # --- check (do not change) ---
      run("""
      git log --format=%s release
      git ls-tree --name-only release
      git cat-file -t v1.0.1
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git switch release`, `git cherry-pick -x main`, `git tag -a v1.0.1 -m "bug-fix release"`. Cherry-pick applies the change of one commit as a new commit on the current branch; `-x` adds a line with the ID of the original commit to the message [S021]. `main` names its last commit, which is `fix`. `-a` creates a tag object [S001].
- hint: Cherry-pick always writes to the branch you are on.
- grading: 1 = only `fix` on `release`, with `-x`, and an annotated tag. 0.5 = `-x` is missing, or the tag is lightweight, or it is on the wrong commit. 0 = `git merge main` or a rebase, which would bring in `big-feature` as well.

### F-Q16
- answer: A commit object contains the ID of one tree, the IDs of its parents, author and committer with dates, and the message [S001]. The commit ID is the hash of this content [S001]. If you change anything in an old commit, you get another object with another ID. The next commit contains the ID of its parent. To point to the new object, its content must change, so its ID changes too, and so on up to the tip [S001][S010]. That is why commands that "edit" history really write new commits and then move the branch [S010]. It is like a linked list in which each node is named by a hash over its data and its pointer (an analogy).
- hint: Which field of a commit object refers to another commit?
- grading: 1 = the ID is a hash of the content, the parent ID is part of this content, and so the change goes on to all descendants. 0.5 = one of these links is missing, for example only "the hash changes" without the parent ID. 0 = explains it with permissions, locks or stored differences.

### F-Q17
- answer: It compares the tips of the two branches and their common ancestor, the merge base [S008]. Example: a line says `x = 1` on our side and `x = 2` on the other side. From these two versions alone, Git cannot know who changed it. If the ancestor says `x = 1`, only the other side changed the line, and the result is `x = 2` without a conflict. If the ancestor says `x = 0`, both sides changed it in different ways, and Git must ask you: a conflict.
- hint: Two versions of a line differ. Who changed it?
- grading: 1 = both tips and the common ancestor, and the reason: the ancestor shows which side changed something. 0.5 = the three versions are right, but without a reason or an example. 0 = names other versions, for example index and working tree.

### F-Q18
- answer: v2
- accept: v2 | "v2" | `v2`
- grading: 1 = v2. Without other options, `git restore` copies the file from the index to the working tree [S013], and the index holds `v2`. 0 = v1: that is the content in HEAD, and it would need `--source=HEAD`.

### F-Q19
- answer: git commit -m "fix" parser.c
- accept: git commit -m "fix" parser.c | git commit -m "fix" -- parser.c | git commit --only -m "fix" parser.c | git commit --only -m "fix" -- parser.c | git commit -o -m "fix" parser.c | git commit -o -m "fix" -- parser.c | git commit parser.c -m "fix" | git commit -m "fix" --only parser.c | git commit -m "fix" -o parser.c | git commit -m fix parser.c | git commit -m fix -- parser.c | git commit --only -m fix parser.c | git commit --only -m fix -- parser.c | git commit -o -m fix parser.c | git commit -o -m fix -- parser.c | git commit parser.c -m fix | git commit -m fix --only parser.c | git commit -m fix -o parser.c | git commit -m 'fix' parser.c | git commit -m 'fix' -- parser.c | git commit --only -m 'fix' parser.c | git commit --only -m 'fix' -- parser.c | git commit -o -m 'fix' parser.c | git commit -o -m 'fix' -- parser.c | git commit parser.c -m 'fix' | git commit -m 'fix' --only parser.c | git commit -m 'fix' -o parser.c | commit -m "fix" parser.c | commit -m "fix" -- parser.c | commit --only -m "fix" parser.c | commit --only -m "fix" -- parser.c | commit -o -m "fix" parser.c | commit -o -m "fix" -- parser.c | commit parser.c -m "fix" | commit -m "fix" --only parser.c | commit -m "fix" -o parser.c | commit -m fix parser.c | commit -m fix -- parser.c | commit --only -m fix parser.c | commit --only -m fix -- parser.c | commit -o -m fix parser.c | commit -o -m fix -- parser.c | commit parser.c -m fix | commit -m fix --only parser.c | commit -m fix -o parser.c | commit -m 'fix' parser.c | commit -m 'fix' -- parser.c | commit --only -m 'fix' parser.c | commit --only -m 'fix' -- parser.c | commit -o -m 'fix' parser.c | commit -o -m 'fix' -- parser.c | commit parser.c -m 'fix' | commit -m 'fix' --only parser.c | commit -m 'fix' -o parser.c
- grading: 1 = `git commit` with the path. It takes the current content of this file and leaves other staged changes staged [S002]. 0 = `git commit -a` (it commits both files), or `git add parser.c` followed by a plain commit (the same problem).

### F-Q20
- answer: main...topic
- accept: main...topic | topic...main | git log main...topic | git log topic...main | log main...topic | log topic...main
- grading: 1 = three dots, in either order [S006]. 0 = two dots: `main..topic` gives only one of the two sides [S006].

### F-Q21
- answer: A
- grading: 1 = A. Within one file, the last matching line decides [S003]. `*.log` comes last and matches `keep.log`, so the file is ignored. Put `!keep.log` after `*.log` to keep the file.

### F-Q22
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
      write("app.txt", "v1\n")
      run("""
      git init -q -b main
      git add .
      git commit -q -m "base"
      git switch -q -c feature
      """)
      write("app.txt", "half done\n")
      write("new.txt", "untracked\n")

      # --- your Git commands ---
      run("""
      git stash push -q -u -m "half done"
      git switch -q main
      git commit -q --allow-empty -m "hotfix"
      git switch -q feature
      git stash pop -q
      """)
      # --- check (do not change) ---
      run("""
      git log -1 --format=%s main
      git status -s
      git stash list
      """)
      os.chdir(os.path.dirname(d))
  ```
- answer: `git stash push -u -m "half done"`, `git switch main`, `git commit --allow-empty -m "hotfix"`, `git switch feature`, `git stash pop`. Without `-u`, the stash does not include the untracked `new.txt` [S014]. `pop` applies the entry and then removes it from the list [S014].
- hint: By default, the command for parking work leaves new files where they are.
- grading: 1 = all work parked with `-u`, the fix on `main`, the work back on `feature`, the stash empty; accept `apply` followed by `drop`. 0.5 = `-u` is missing, or the entry stays in the list. 0 = the unfinished work ends up in a commit on `main`, or is lost.

### F-Q23
- answer: (a) The branch in the remote repository is not where your remote-tracking ref `origin/<branch>` says it is. So someone, or you from another PC, has pushed since your last fetch, and your push would overwrite commits you have not seen [S017]. (b) Run `git fetch`, then look at the new commits, for example with `git log HEAD..@{u}` [S006][S016]. After a rebase, this list also shows the old versions of your own commits, so look for the ones that are new to you. Bring them into your branch, for example with a cherry-pick or a rebase, talk to the author if necessary, and only then push again with `--force-with-lease`. (c) The lease compares the remote branch with your remote-tracking ref. The fetch updates this ref, so the two are equal again and the push goes through, although the new commits are still not in your branch. They would be overwritten [S017].
- hint: With which local ref does the lease compare the remote branch, and what does a fetch do to this ref?
- grading: 1 = someone has pushed in the meantime; inspect and integrate; the fetch makes the lease match without any integration. 0.5 = (a) and (b) are right, but the reason in (c) is missing. 0 = recommends plain `--force` or the push directly after the fetch.

### F-Q24
- answer: (a) No. `feature` still points to D, and C is the parent of D, so both commits can be reached from a ref [S001]. You do not even need the reflog. (b) The command moved the ref `main` from D to B, and made the index and the working tree equal to B [S012]. It did not change HEAD itself, which still names `main` [S012], nor the branch `feature`, nor any commit object.
- hint: Which refs still lead to D after the command?
- grading: 1 = not lost because `feature` reaches them, and all three changes are named (ref `main`, index, working tree). 0.5 = "not lost" only because of the reflog, or the list of changes is incomplete. 0 = C and D are deleted.

### F-Q25
- answer: `timeout_ms = 20000`. The middle part is the common ancestor: `timeout = 10` [S009]. Compare each side with it. `main` changed the value from 10 to 20 seconds and kept the name. `topic` changed the name and the unit, but 10000 ms is still the old value of 10 s. Both intentions fit together: new name, new unit, new value. Without the middle part, you would see only 20 against 10000 and could not tell which side had changed the value.
- hint: Compare each side with the middle part: what did it change, and what did it leave alone?
- grading: 1 = `timeout_ms = 20000`, and the explanation compares each side with the base. 0.5 = the right line without the role of the base, or a right comparison with a mistake in the number. 0 = takes one side completely (`timeout = 20` or `timeout_ms = 10000`) or keeps both lines.

### F-Q26
- answer: C
- grading: 1 = C [S011]. `--skip` means that the change of this commit will be missing in the result. `--abort` is the safe way out: the branch is again as it was before the rebase.

### F-Q27
- answer: False
- grading: 1 = False. Trunk-based development avoids long-lived branches. Short-lived branches with a review are normal, and everyone integrates into the trunk at least daily [S020].

### F-Q28
- answer: The todo list runs from old to new [S010]: `pick a1 add parser`, `fixup b2 wip`, `fixup c3 fix typo in parser`, `pick d4 add tests`, `pick e5 reformat other file`. Reasons: `wip` and the typo fix belong to the parser, and their messages help nobody, so `fixup` folds them into `add parser` [S010]. The tests are a logical step of their own, so they stay a separate commit. The reformatting is a different subject, and one commit should contain one logical change [S018]. Leave it as a separate commit, or better, move it to its own branch and pull request and `drop` it here. The rewrite gives new IDs, which does no harm because the commits are private [S010].
- hint: Ask of each commit: would a reviewer want to see it as a separate step?
- grading: 1 = the right order (oldest first), `fixup` or `squash` for `b2` and `c3` under `a1`, the tests and the reformatting not mixed into the parser commit, with reasons. 0.5 = a good plan with the list in the wrong order, or without reasons. 0 = everything in one commit, or `b2` and `c3` dropped, because then their changes are lost.

### F-Q29
- answer: D
- grading: 1 = D. Git refuses to check out a branch that another worktree already uses [S022][S029]. These work: `git worktree add -b <new> ../w2 main` and `git worktree add --detach ../w2 main` [S022]. A is wrong: several linked worktrees can share one repository [S022].

### F-Q30
- answer: B
- grading: 1 = B. `.gitattributes` is committed, applies to everyone, and is stronger than the personal `core.autocrlf` [S005]. Renormalizing also repairs the file that is already stored with CRLF [S005]. A asks for CRLF on Linux as well [S004]. C switches the conversion off, so CRLF stays in the file [S005]. D only rejects conversions that cannot be reversed [S004].
