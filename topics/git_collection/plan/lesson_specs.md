# Lesson specs: Git — from mental model to confident daily use (git)

Writer briefs for lessons L01–L05 and all exam files. Writers load the `curriculum-design` skill and follow its
templates exactly. Schedule and goals: `teaching_plan.md`. Subtopics: `subtopics.json`.
**This file contains exam items and answers: teacher-only, never shown to the student.**

## 1. Binding rules for every writer
1. **Reader.** Experienced C/C++ programmer on Windows, Git 2.56.0.windows.4, has used add/commit/push. Skip "what
   is version control". C analogies are welcome (hash table, pointer, DAG), marked as analogies. Short sentences.
2. **Commands.** Teach `git switch` and `git restore`; mention `git checkout` once (L03) as the older command that
   did both jobs [S013]. `git stash push`, never `stash save` [S014]. Forced push is always `--force-with-lease`;
   show `--force` only to explain the risk [S017]. `git filter-branch` only as "old, replaced" [S010][S026].
3. **Names.** Default branch `main`, remote `origin`. State once (L01) that Git 2.56 still creates `master` unless
   `init.defaultBranch` is set [S029]; therefore every example uses `git init -b main`.
4. **Terms, fixed for the whole course:** *commit ID* (not "SHA" or "hash"), *index* (also called staging area; say
   so once), *working tree*, *ref*, *tip*, *upstream*, *remote-tracking ref* (`origin/main`), *merge base*,
   *topic branch*. Define each at first use. "Remote" = a named URL, not "the server".
5. **Citations.** Every factual claim carries `[S###]`. No source and no argument → `[unsourced]`, not tested, and a
   new entry in `research_requests.md`. S020 covers one landing page (B): cite it only for the definition of
   trunk-based development and for "integrate at least daily". S028 (C) is never the only support.
6. **Config-dependent behaviour.** The Git for Windows **system** config on the student's PC sets
   `core.autocrlf=true`, `pull.rebase=false`, `init.defaultBranch=master` [S029]. The exercise harness switches the
   system and global config off. Say which of the two applies whenever the result differs (line endings, `git pull`).
7. **Do not state** facts about Git 2.53+/3.0 releases, benchmarks, filter-repo flags beyond S026, or a recommended
   SSH key type. Do not call switch/restore "experimental" [S013].
8. **Questions.** IDs, subtopics, types, difficulties and data of section 6 are binding. `- key: value` fields, mcq
   options on one line, `True`/`False` keys. `accept` lists spelling variants (with/without `git`, long and short
   options). `accept` separates with a pipe character, so no accepted answer may contain one. Vary the mcq letters: no
   more than three equal letters in a row, and the right option must not always be the longest.
9. **Exams.** `## Questions` first (code questions: `language`, `starter`, `expected`), then `## Answer Key`
   (`solution`, `answer`, `accept`, `hint`, `grading`).
10. **Read-only phone.** The phone has no Run button. Each code question states setup, task and wanted result in
    words, so that it can be answered on paper. `answer` lists the commands; `grading` accepts equivalents.
11. **Length.** Theory ≤ 1 300 words per lesson, in the sections and minutes of section 5, each ending with a ▶
    pointer to one check question. One ASCII commit graph per graph topic (commits A, B, C…; refs as labels).
12. **Validate.** `python -m apps.studyapp validate --topic git --files <your files> --run-code` from the project
    root; fix every PROBLEM.

## 2. Runnable exercises
Base: `git_exercise_harness.md`. Use this version of it for **every** program in lessons and exams. It adds `write()`
for setup files, and `rstrip()` instead of `strip()`, because `git status -s` lines may start with a space.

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

    # --- your Git commands ---
    run("""
    """)
    # --- check (do not change) ---
    run("""
    git log --format=%s
    """)
    os.chdir(os.path.dirname(d))
```

Rules, in addition to the harness file:
- The student edits only the block `your Git commands`. The starter leaves it empty; it runs without a Python error,
  and its output differs from `expected` (checked for all 24 exercises). Where section 7 has no check block, omit it.
- Lines run in cmd.exe: double quotes only; write `"HEAD^{tree}"`, `"HEAD^2"`, `"HEAD@{2}"` in quotes; `2>` is a
  redirect, so never write `echo 2> f`. Say this in L01 next to the first exercise.
- Hide noisy output (`-q`, `>nul`): no IDs or progress text in `expected`.
- Never touch a path outside `d`, the network or the global config. A "remote" is a bare repository inside `d`.
- All commits have the same date: never let a result depend on date order.
- Stay below 3 s (the app stops Python programs after 20 s). Do not add commands to the prototypes of section 7 without timing them.
- Worked-example programs (`P#` in section 5) use the same harness, with `run()` filled in, and **other file names,
  subjects and situations** than the questions.

## 3. Optional terminal labs
One per lesson, after `## Summary`, heading `## Optional lab (ungraded, 10–15 min, outside the 75 minutes)`.
- Run in **Git Bash**, in a throwaway folder: `mkdir -p "$TEMP/git-lab/L0x" && cd "$TEMP/git-lab/L0x" && git init -b main`.
- First line of every lab: "Use only this folder, never one of your own repositories. Check with
  `git rev-parse --show-toplevel` before each command that discards something."
- `git config` without `--global` only. No network. Create files with `printf`, not with PowerShell `>`.
- Expected observations are described, not asserted: the system config of rule 6 is active in labs.
- End: "You may delete the folder `git-lab` in Explorer." Do not print a recursive delete command.

## 4. Files and time budget (75 min per day)
| Lesson | File | Day | Subtopics | Prereq. | Repeat | Lesson | Checks | Quiz | Day total | `minutes` |
|---|---|---|---|---|---|---|---|---|---|---|
| L01 | `L01-objects-refs-and-config.md` | 1 | ST01, ST02, ST03 | [] | 15 | 29 | 17 | 14 | 75 | 60 |
| L02 | `L02-commits-ignore-history.md` | 2 | ST04, ST05, ST06 | [L01] | 15 | 32 | 14 | 14 | 75 | 60 |
| L03 | `L03-branches-conflicts-rebase.md` | 3 | ST07, ST08, ST09 | [L01, L02] | 15 | 31 | 16 | 12 | 74 | 59 |
| L04 | `L04-undo-tidy-recover.md` | 4 | ST10, ST11, ST12 | [L02, L03] | 15 | 29 | 17 | 14 | 75 | 60 |
| L05 | `L05-remotes-review-tools.md` | 5 | ST13, ST14, ST15 | [L03, L04] | 15 | 29 | 16 | 14 | 74 | 59 |

Exam files: `exams/Q-L01.md` … `exams/Q-L05.md`, `exams/W1-review.md`, `exams/final.md`.

`minutes` in the front matter = lesson + checks + quiz. Estimates per question: mcq 1, true-false 0.75, short 1.25,
explain 3, exercise 4 min. 15 of 75 minutes = 20 % for due repetitions; on day 1 nothing is due, so they are for
trying the Run button and a buffer.
Day 6: repetitions 15, W1 (18 questions) 40, going over mistakes 20. Day 7: final (30 questions) 60, mistakes 15.

## 5. Lesson briefs

### L01 — The object database, refs and the three areas
- **Objectives:** name the four object types and what each stores; predict which objects a commit creates; explain
  refs, HEAD and detached HEAD; compare the three areas; find where a setting comes from and fix line endings per repo.
- **§1 Snapshots and objects (ST01, 9 min):** Git is a content-addressed store: the ID is the hash of type, size and
  content [S001]. Blob = bytes without a name; tree = directory (mode, type, ID, name); commit = one tree, zero or
  more parents, author, committer, message; tag object [S001]. A commit records a full snapshot; unchanged blobs and
  trees are reused; packfile deltas are a storage detail [S001]. Derive step by step: equal content = one blob; an edit
  deep in the directory tree = 1 blob + one tree per directory level (root included) + 1 commit; a changed commit
  changes the ID of every descendant, because the parent ID is part of the content [S001][S010]. Renames are not
  recorded [S001].
- **§2 Refs and HEAD (ST02, 7 min):** a branch is a movable ref in `refs/heads/`; a commit moves the current branch's
  ref, while HEAD keeps naming the branch (`ref: refs/heads/main`) [S001][S029]. Detached = HEAD holds a commit ID;
  commits made there are reachable from no branch; `git switch -c <name>` or `git branch <name>` keeps them
  [S001][S013]. `git update-ref` is the plumbing behind a moving branch [S001]. Reachability decides what gc may
  remove [S001].
- **§3 Three areas (ST02, 4 min):** HEAD commit, index (the next commit), working tree [S001][S012]. Read them with
  `git show HEAD:f`, `git show :f`, and the file [S006]. `git restore f` copies index → working tree [S013].
- **§4 Configuration and line endings (ST03, 9 min):** scopes system < global < local < (worktree) < command line; the
  later one wins; plain `git config k v` writes to the local scope; `--show-origin` [S004]. `autocrlf` true / input /
  false [S004]. `.gitattributes` is committed, applies to everyone and beats `autocrlf` [S005]. Skeleton:
  `* text=auto`, `*.sh text eol=lf`, `*.sln text eol=crlf`, `*.png binary` [S005]. Old repository:
  `git add --renormalize .`, review, commit [S005]. `git ls-files --eol` [S005][S029]. One sentence: `core.longpaths`
  for paths over 260 characters [S027], not tested.
- **Programs:** P1 build a commit with plumbing and look at it with `cat-file -p` (project `hello.c`; print types and
  names, not IDs). P2 show that `git branch` adds a ref and no object (`git count-objects` before and after; print only
  whether they are equal). P3 `ls-files --eol` before and after adding `.gitattributes`.
- **Worked:** "Which objects does this commit create?" for an edit in `doc/api/index.md` **and** `README` (do not use
  the path or the count of Q-L01-2).
- **Misconceptions:** Git stores diffs; a branch is a copy; a detached HEAD is an error; `git config` is global by
  default; `core.autocrlf` repairs files that are already stored with CRLF.
- **Lab:** look around in `.git` (`HEAD`, `refs`, `objects`), then `git config --list --show-origin` (read only).

### L02 — Precise commits, ignore rules and reading history
- **Objectives:** read `status -s`; choose the right diff; commit part of a file; write ignore rules and untrack files;
  react correctly to a committed secret; use `^`, `~`, `..`, `...`, `-S`.
- **§1 The index is the next commit (ST04, 7 min):** `add` stages the content of this moment [S002]. Two columns of
  `status -s` [S002]. The three diffs: plain, `--staged`, `HEAD` [S002][S007]. `commit -a`: tracked files only [S002].
  `git commit <paths>` takes the working tree version of these paths and leaves other staged changes staged [S002].
- **§2 Small commits, good messages (ST04, 6 min):** `git add -p`: y, n, s, e, ? [S002]. One logical change per commit
  helps review, bisect and revert [S018][S019]. In the harness, `echo y` piped into `git add -p` answers the first
  hunk; the end of the input leaves the rest unstaged. Message: summary of about 50 characters in the imperative,
  blank line, body with the reason, about 72 wide [S002]. `git diff --check` [S007].
- **§3 Ignore rules and secrets (ST05, 7 min):** only untracked files are affected; `git rm --cached` [S003][S002].
  Slash rules, `*` against `**`, last match wins, `!` cannot rescue a file in an excluded directory [S003].
  `git check-ignore -v` [S029]. Sources: `.gitignore` (shared), `.git/info/exclude` (local), `core.excludesFile` (user)
  [S003]. Secret committed: **revoke or rotate first**; a deleting commit does not remove it from history; a rewrite
  (git-filter-repo) is for data that cannot be revoked, and everyone must re-clone [S026]. No filter-repo syntax.
- **§4 Naming commits and ranges (ST06, 8 min):** `~n` = n first parents back, `^n` = n-th parent [S006]. `A..B`,
  `A...B` in `log`; in `diff`, `A...B` starts at the merge base [S006][S007]. `<rev>:<path>` [S006]. Quote `^` in cmd
  and `@{…}` in PowerShell [S006].
- **§5 Searching (ST06, 4 min):** `log --oneline --graph --all`, `-S` (changes the number of occurrences), `-G`, `-L`,
  `--follow`, `blame -L -w`, `--ignore-rev` [S007]. Blame shows no deleted lines; `-S` does the job [S007].
- **Programs:** P1 one file staged, edited again: print all three `--stat` diffs. P2 ignore rules with `check-ignore -v`
  on five paths (other names than in the questions). P3 a graph with one merge: subjects of `HEAD^1`, `HEAD^2`, `HEAD~2`.
- **Worked:** ranges on one drawn graph: `log main..topic`, `log main...topic`, `diff main...topic`.
- **Misconceptions:** an empty `git diff` means nothing changed; `.gitignore` untracks; `HEAD^3` = `HEAD~3`; deleting the
  file removes the secret; `...` means the same in `log` and `diff`.
- **Lab:** split a 30-line edit with `git add -p`, using `s` and `e`; check with `git diff --staged`.

### L03 — Branches, conflicts and rebase
- **Objectives:** predict fast-forward or merge commit; resolve a conflict from the three stages; rebase a topic and
  move one with `--onto`; decide between merge and rebase with the golden rule.
- **§1 Branch and merge (ST07, 9 min):** `switch`, `switch -c`, `switch -` [S013]. Fast-forward if the current tip is an
  ancestor of the other; otherwise a three-way merge of two tips and the merge base creates a commit with two parents
  [S008]. `--ff-only`, `--no-ff`, `--squash` (no merge recorded) [S009]. `branch -d` deletes merged refs only, `-D`
  forces [S008]; one sentence on the upstream exception from section 10. The default strategy is called `ort`; old
  books say `recursive` [S009].
- **§2 Conflicts (ST08, 10 min):** what a merge leaves: markers, `MERGE_HEAD`, stages 1 base / 2 ours / 3 theirs
  [S009]. `git show :1:f`, `:2:f`, `:3:f` [S006]. `merge.conflictStyle zdiff3` shows the base [S009]. Finish: edit, `add`,
  `commit` or `merge --continue`; way out: `merge --abort`, start with a clean tree [S008][S009].
  `git restore --ours/--theirs f` takes a whole file [S013]. `-X ours` (hunks) against `-s ours` (whole tree) [S009].
  **In a rebase the sides are swapped:** ours = the new base being built, theirs = your commit [S011].
- **§3 Rebase (ST09, 8 min):** replays the patches as **new** commits; the end result equals a merge, the history is
  linear [S010]. The loop `--continue` / `--skip` / `--abort` [S011]. `rebase --onto new upstream branch` [S010][S011].
- **§4 Golden rule (ST09, 4 min):** never rebase commits on which others may have built; otherwise old and new versions
  of the same change meet [S010]. Good default: rebase local work, merge shared work [S010].
- **Programs:** P1 same two branches, once fast-forward, once diverged; count merge commits. P2 a conflict in
  `config.ini` with zdiff3; print the stages `:1:`, `:2:`, `:3:`. P3 rebase a topic and compare the **trees** of merge
  and rebase (`HEAD^{tree}` equal: yes/no).
- **Worked:** resolving with the base: function renamed on one side, parameter added on the other. F-Q25 uses a
  value/unit conflict; stay away from it.
- **Misconceptions:** a merge always creates a commit; deleting a branch deletes commits; `-X ours` = `-s ours`; a
  rebase moves the same commits; rebase is always dangerous.
- **Lab:** produce a conflict, try `git diff`, `git show :1:f`, `merge --abort`; repeat as a rebase and compare sides.

### L04 — Undo, tidy up, recover
- **Objectives:** choose restore / reset / revert from the situation; predict which areas change; fold fixes into local
  commits; recover commits and branches with the reflog; use the stash safely.
- **§1 Undo (ST10, 10 min):** the decision table is the core of the lesson. Rows: edit not staged → `restore f`
  (permanent); staged by mistake → `restore --staged f`; old version of a file → `restore --source=…`; last local
  commit wrong → `reset --soft/--mixed`; discard local commits → `reset --hard`; pushed commit wrong → `revert`
  [S012][S013][S014]. Reset levels as a table (ref, index, files) [S012]. Reverting a merge needs `-m 1`; a later merge
  of the same topic does not bring the changes back [S014].
- **§2 Tidy local commits (ST11, 9 min):** `--amend` = new commit, same parent [S002]. `commit --fixup=<c>` +
  `rebase -i --autosquash` [S002][S011]. Todo list, oldest first: pick, reword, edit, squash, fixup, drop [S010].
  `rebase -i HEAD~3` rewrites `HEAD~3..HEAD` [S010]. `reset --soft HEAD~n` + commit as the short way [S012]. Every
  rewrite changes the ID of the edited commit and of all later ones [S010]. Private commits only: refer to L03.
- **§3 Recover and park (ST12, 10 min):** reflog = local log of where HEAD and branches pointed; about 90 days for
  reachable entries, 30 for unreachable; not shared [S014]. `git branch <name> "HEAD@{n}"` [S014][S015]; deleted
  branch: look in the **HEAD** reflog (section 10). Without a reflog: `git fsck` lists dangling commits [S015].
  Uncommitted changes destroyed by `--hard` cannot come back [S012]. Stash: `push -u -m`, `list`, `show -p`, `pop`,
  `apply`, `drop`; after a conflict the entry stays [S014]. One untested sentence **(reason:** staged content is
  already a blob [S001], so `fsck` may still find it [S015]**)**. L04-Q8 therefore says *unstaged* edits.
- **Programs:** P1 `reset --soft`, `--mixed`, `--hard` on the same history: print `status -s` after each, going back with
  the reflog. P2 fixup + autosquash with a **new file** in the fixup. P3 stash with and without `-u`.
- **Worked:** a "what went wrong?" story: a hard reset one commit too far; read the reflog line by line, rescue.
- **Misconceptions:** amend edits in place; the reflog saves uncommitted work; the reflog is pushed; revert removes a
  commit; stash includes new files.
- **Lab:** lose a commit on purpose, find it with `git reflog`, bring it back on a branch.

### L05 — Remotes, review and targeted tools
- **Objectives:** explain fetch, pull and push in terms of refs; integrate and push safely; compare PR merge methods and
  workflows; use cherry-pick, bisect run, worktree and tags; name the specialised tools.
- **§1 Remotes (ST13, 10 min):** `origin/main` is a local ref, as old as your last fetch [S016]. `fetch` moves only
  remote-tracking refs; pull = fetch + integrate [S016]. Ahead/behind, `@{u}`, `HEAD..@{u}` [S006][S016]. `push -u`
  [S017]. Push needs a fast-forward [S016]. Diverged pull: refused without configuration, merge commit with this PC's
  system config [S017][S029] → habit: fetch, look, then rebase or merge on purpose. `--force-with-lease` compares the
  remote with your remote-tracking ref; a background fetch defeats it; `--force-if-includes` helps [S017].
- **§2 Review and workflow (ST14, 7 min):** GitHub flow in six steps [S019]. Three merge methods: commits on base, IDs,
  linear or not [S019]. After a squash merge, `branch -d` refuses once the remote branch is gone and pruned → `-D`
  [S019]. Trunk-based: short-lived branches, integrate at least daily, needs CI and feature flags [S020]; long-lived
  branches as stability levels [S008]; small projects need only `main` and topics [S018]. Say that only GitHub's
  behaviour was checked.
- **§3 Targeted tools (ST15, 9 min):** cherry-pick `-x`, new ID, duplicate change [S021]; merging is preferred,
  cherry-pick is occasional [S018]. Bisect: binary search; `run`: 0 good, 1–127 bad except 125 = skip, 128 or more
  aborts; `bisect reset` [S021]. Template for C++: build `|| exit 125`, then test [S021] (say: our composition).
  Worktree: second directory, own HEAD and index, one branch per worktree [S022]. Tags: annotated = object; not pushed
  by default [S001][S017].
- **§4 Know that it exists (3 min, box, not tested):** one line and one `git help` name each: hooks (local
  scripts, not cloned, `--no-verify` skips; no security tool) [S023]; submodules and subtrees [S024]; LFS, sparse
  checkout, partial clone, Scalar [S025]; SSH and Git Credential Manager: follow your host's current page [S027].
- **Programs:** P1 two clones and a bare repository: show the subject of `origin/main` before and after `fetch`.
  P2 `bisect run` on a file with a performance setting and a script that also returns 125 once. P3
  `worktree add -b hotfix` and `worktree list` (print directory names only).
- **Worked:** one change from branch to cleaned-up PR, as a command list with the moved refs in a second column.
- **Misconceptions:** `origin/main` is live; pull only downloads; the lease makes every forced push safe; squash merge =
  merged branch; exit code 127 stops bisect.
- **Lab:** two clones of one bare repository, play both roles, provoke a rejected push and repair it.

## 6. Question specs (binding IDs, subtopics, types, difficulties)
Answer or key fact in brackets. D = difficulty. Commands and data are fixed; the wording is the writer's.

### L01 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L01-Q1 | ST01 | mcq | 1 | Which object type stores a file's name? [tree]; distractors: blob, commit, the index only |
| L01-Q2 | ST01 | short | 1 | One commit holds `a/config.h` and `b/config.h` with byte-identical content: how many blobs are stored for them? [1] |
| L01-Q3 | ST01 | exercise | 2 | Print the object type of HEAD, of its top tree, of the directory `src` and of `src/main.c` |
| L01-Q4 | ST02 | exercise | 2 | Create branch `old` at the first commit with plumbing only (`git update-ref`); the check shows HEAD did not move |
| L01-Q5 | ST02 | short | 1 | You are on `main`. What text does the file `.git/HEAD` contain? [ref: refs/heads/main] |
| L01-Q6 | ST02 | explain | 2 | You run `git switch --detach HEAD~1`, make two commits, then `git switch main`. What has happened to the two commits, and how do you keep them? [no ref reaches them; create a branch at the last one] |
| L01-Q7 | ST03 | mcq | 1 | A setting has an unexpected value. Which command shows the value **and** the file that sets it? [`git config --show-origin --get <key>`] |
| L01-Q8 | ST03 | short | 2 | `.gitattributes` says `*.sh text eol=lf`; your personal `core.autocrlf` is `true`. Line ending of `run.sh` in your working tree after a fresh checkout? [LF] |

### Q-L01
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L01-1 | ST01 | true-false | 1 | "A commit object stores only the differences from its parent." [False: one full tree] |
| Q-L01-2 | ST01 | explain | 3 | Only `src/net/tcp.c` is edited and committed. Name every new object and say what is reused. [1 blob, 3 trees (net, src, root), 1 commit = 5; all other blobs and trees reused] |
| Q-L01-3 | ST02 | mcq | 2 | What does `.git/HEAD` contain while HEAD is detached? [a raw commit ID]; distractors: the branch name, the text `detached`, the ID of the index |
| Q-L01-4 | ST02 | exercise | 2 | v1 committed, v2 staged, v3 in the working tree: print all three versions of `f.txt` in that order |
| Q-L01-5 | ST03 | short | 2 | Global `pull.rebase=true`, local `pull.rebase=false`, and you run `git -c pull.rebase=true pull`: effective value? [true] |
| Q-L01-6 | ST03 | true-false | 1 | "`git config user.email x@y.z`, run inside a repository, changes your setting for all repositories." [False: local scope] |
| Q-L01-7 | ST03 | explain | 3 | Windows + Linux team; some files are stored with CRLF, diffs show whole files changed. Why is telling everyone to set `core.autocrlf` not enough, and what are the repair steps? [.gitattributes, `add --renormalize .`, review, one commit] |

### L02 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L02-Q1 | ST04 | mcq | 1 | Meaning of `MM` before a file in `git status -s`? [staged, then edited again]; distractors: merge conflict, modified in two commits, modified and moved |
| L02-Q2 | ST04 | exercise | 2 | Two unrelated edits in `notes.txt`: commit the first hunk alone with `add -p`, then the second edit |
| L02-Q3 | ST04 | short | 2 | Which `git diff` command shows exactly what the next plain `git commit` will record? [git diff --staged; accept --cached, with or without `git`] |
| L02-Q4 | ST05 | mcq | 2 | `build/app.o` is tracked; you add `*.o` to `.gitignore`, yet it still shows as modified. Cause and fix? [ignore rules affect untracked files only; `git rm --cached`] |
| L02-Q5 | ST05 | true-false | 2 | "With the two lines `build/` and `!build/keep.txt`, a new file `build/keep.txt` is **not** ignored." [False: parent directory excluded] |
| L02-Q6 | ST06 | exercise | 2 | Branches `main` and `topic` have diverged: print the subjects only on `topic`, then only on `main`, then the fork commit |
| L02-Q7 | ST06 | short | 1 | Linear history A-B-C-D-E, HEAD = E: which commit is `HEAD~2`? [C] |
| L02-Q8 | ST06 | mcq | 1 | A function no longer exists in the code. Which command lists the commits that added or removed its name? [`git log -S"name"`]; distractors: `git blame`, `git log --grep`, `git diff --stat` |

### Q-L02
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L02-1 | ST04 | true-false | 1 | "`git commit -a` also commits new, untracked files." [False] |
| Q-L02-2 | ST04 | explain | 3 | `p.c` is staged as v2, then edited to v3; `l.c` is staged as well. Compare the result of `git commit -m x` with `git commit -m x p.c` on a copy of the same state. [plain: p v2 + l, v3 stays unstaged; path form: only p, as v3, l stays staged] |
| Q-L02-3 | ST05 | short | 1 | Command that tells you which ignore rule (file, line, pattern) matches `foo.log`? [git check-ignore -v foo.log] |
| Q-L02-4 | ST05 | exercise | 2 | Stop tracking `app.log` and `build/`, ignore them, keep them on disk |
| Q-L02-5 | ST05 | explain | 3 | An API key was committed three commits ago and pushed. First action? Why does a new commit that deletes the file not help? When is a history rewrite still needed? [revoke/rotate; old commits still hold the blob; for data that cannot be revoked] |
| Q-L02-6 | ST06 | mcq | 2 | `main` moved on after `topic` was created. Which command shows only what `topic` changed since the fork? [`git diff main...topic`]; distractors: `main..topic`, `topic..main`, `git diff topic` |
| Q-L02-7 | ST06 | short | 3 | On `main` A-B-M, where M merges `topic` (A-C-D) into `main`: which commit is `M^2~1`? [C] |

### L03 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L03-Q1 | ST07 | mcq | 1 | What does `git switch -c x` create? [one new ref at the current commit]; distractors: a copy of the files, a new commit, a new index |
| L03-Q2 | ST07 | exercise | 2 | `topic` could be fast-forwarded: merge it with a visible merge commit named `merge topic`, then delete the branch |
| L03-Q3 | ST07 | short | 2 | `main` is A-B; `topic` starts at B and adds C, D. How many **new commit objects** does plain `git merge topic` on `main` create? [0] |
| L03-Q4 | ST08 | mcq | 1 | During `git merge topic` on `main`: whose text stands between `<<<<<<< HEAD` and `=======`? [main's] |
| L03-Q5 | ST08 | exercise | 2 | Merge two branches that changed the same line; resolve to the agreed value 25 and conclude the merge |
| L03-Q6 | ST08 | short | 2 | During a conflicted merge, which command prints the **common ancestor's** version of `f.txt`? [git show :1:f.txt] |
| L03-Q7 | ST09 | mcq | 2 | `topic` (2 commits) was rebased onto `main`. What is true? [two new commits with new IDs; the old ones still exist for now]; distractors: same IDs moved, a merge commit was added, `main` moved |
| L03-Q8 | ST09 | explain | 3 | Your pushed branch is also used by a colleague with two own commits on top. You rebase and force-push. What does the colleague run into, and what should you have done? [old + new versions of the same changes, duplicates; merge, or agree first] |

### Q-L03
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L03-1 | ST07 | short | 1 | Option of `git merge` that refuses to do anything but a fast-forward? [--ff-only] |
| Q-L03-2 | ST07 | true-false | 1 | "After a branch is merged, `git branch -d` removes its commits from the repository." [False: only the ref] |
| Q-L03-3 | ST08 | mcq | 2 | `git merge -X ours topic` against `git merge -s ours topic`? [-X: only conflicting hunks take our side; -s: the whole result is our tree] |
| Q-L03-4 | ST08 | explain | 3 | While rebasing `topic` onto `main` you hit a conflict and want to keep **your topic's** version. `git restore --ours` or `--theirs`? Explain why it is the reverse of a merge. [--theirs: ours = the new base being built] |
| Q-L03-5 | ST09 | exercise | 3 | `client` was branched off `server`; move only the client commits onto `main` |
| Q-L03-6 | ST09 | short | 1 | You resolved a rebase conflict and ran `git add`. Next command? [git rebase --continue] |
| Q-L03-7 | ST09 | mcq | 2 | Which rebase follows the golden rule? [local commits that were never pushed]; distractors: `main` after a release, a shared feature branch, a colleague's branch before your review |

### L04 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L04-Q1 | ST10 | mcq | 1 | What does `git restore a.c` do? [overwrites the file from the index; unstaged edits are lost for good]; distractors: unstages it, restores the last commit's version in a new commit, saves the edits in the reflog |
| L04-Q2 | ST10 | short | 1 | `git reset` mode that moves the branch and resets the index but keeps your files? [--mixed; accept mixed] |
| L04-Q3 | ST10 | exercise | 2 | The middle one of three pushed commits is bad: undo it without rewriting history |
| L04-Q4 | ST11 | exercise | 2 | A fix in the working tree belongs to the commit before the last: record it as a fixup and fold it in with autosquash |
| L04-Q5 | ST11 | short | 1 | `git rebase -i HEAD~3` on a linear history: how many commits are in the todo list? [3] |
| L04-Q6 | ST12 | short | 1 | Option that makes `git stash push` include untracked files? [-u; accept --include-untracked] |
| L04-Q7 | ST12 | mcq | 1 | A wrong `git reset --hard` removed two commits. Best first command? [`git reflog`]; distractors: `git log`, `git stash list`, `git fetch` |
| L04-Q8 | ST12 | explain | 2 | You had unstaged edits **and** two local commits, then ran `git reset --hard HEAD~2`. What can you get back, how, and what not? Give the reason. [commits: reflog + branch/reset; the edits never became objects] |

### Q-L04
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L04-1 | ST10 | explain | 3 | A merged topic broke `main`, which everyone has pulled. Choose between reset and revert, and explain the extra option and the later trap. [revert -m 1; merging the topic again later does not bring the changes back] |
| Q-L04-2 | ST10 | mcq | 2 | You want `cfg.h` as it was three commits ago, in index **and** working tree, branch unmoved. [`git restore --source=HEAD~3 --staged --worktree cfg.h`]; distractors: `git reset --hard HEAD~3`, `git revert HEAD~3`, `git restore --staged cfg.h` |
| Q-L04-3 | ST11 | true-false | 1 | "`git commit --amend` edits the existing commit, so its ID stays the same." [False] |
| Q-L04-4 | ST11 | mcq | 2 | You reword the middle one of your last three commits. Whose IDs change? [that commit and the one after it]; distractors: only that one, all three, none |
| Q-L04-5 | ST11 | exercise | 2 | Turn the last three `wip` commits into one with `git reset`, without an interactive rebase |
| Q-L04-6 | ST12 | true-false | 2 | "If `git stash pop` runs into a conflict, the stash entry is already gone." [False: it is kept; drop it after resolving] |
| Q-L04-7 | ST12 | explain | 3 | You deleted `feat` with `git branch -D` yesterday; it had unmerged commits. Give the steps to bring it back, a fallback if the reflog does not help, and the time limit. [HEAD reflog, `git branch feat <id>`; `git fsck`; about 30 days for unreachable entries] |

### L05 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L05-Q1 | ST13 | short | 1 | Command that downloads new commits and moves only `origin/*` refs? [git fetch; accept git fetch origin] |
| L05-Q2 | ST13 | exercise | 2 | A colleague pushed first: fetch, list the incoming subject, replay your commit on top, push |
| L05-Q3 | ST13 | mcq | 3 | `git push --force-with-lease` still overwrote a colleague's commit. Most likely cause? [an IDE ran `git fetch` in the background, so the lease matched]; distractors: the colleague used SSH, the branch had no upstream, lease checks only tags |
| L05-Q4 | ST14 | mcq | 1 | What does GitHub's *Squash and merge* put on the base branch? [one new commit with the whole change]; distractors: a merge commit with two parents, all commits with new IDs, nothing until you pull |
| L05-Q5 | ST14 | explain | 2 | A pull request has 7 commits, 4 of them are `wip`. Choose between a merge commit, squash, rebase-merge and cleaning up first. Give reason and cost. [several right answers; the reason counts] |
| L05-Q6 | ST15 | exercise | 2 | Find the commit that introduced `regression.txt` with `git bisect run`, print its subject, end the bisect |
| L05-Q7 | ST15 | short | 1 | Option of `git cherry-pick` that records the original commit ID in the message? [-x] |
| L05-Q8 | ST15 | mcq | 1 | Large refactoring half done, slow C++ build, urgent fix needed. Which tool gives you a second directory on the same repository? [`git worktree add`]; distractors: stash, `git switch -c`, sparse checkout |

### Q-L05
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L05-1 | ST13 | exercise | 2 | Your own branch `feat` is pushed; correct the last commit message and update the remote safely |
| Q-L05-2 | ST13 | short | 2 | `git branch -vv` shows `[origin/main: ahead 2, behind 3]`: how many commits does `git log --oneline @{u}..HEAD` list? [2] |
| Q-L05-3 | ST14 | true-false | 1 | "GitHub's *Rebase and merge* keeps the original commit IDs when the history is already linear." [False: always new IDs] |
| Q-L05-4 | ST14 | mcq | 2 | A PR was squash-merged, the remote branch deleted, and you ran `git fetch --prune`. Why does `git branch -d topic` refuse? [the squash commit is a different commit; the topic's own commits are not in `main`] |
| Q-L05-5 | ST14 | explain | 2 | Write the commands for one change from an up-to-date `main` to an open PR, and the local clean-up after it is merged. [switch -c, commit, push -u; switch main, pull --ff-only, branch -d/-D, fetch --prune] |
| Q-L05-6 | ST15 | short | 2 | Exit code with which a `git bisect run` script says "this commit cannot be tested, skip it"? [125] |
| Q-L05-7 | ST15 | explain | 3 | A fix is on `main`; `release/1.4` needs it and must not get anything else. Give the steps including an annotated tag and its push, and name one drawback of cherry-picking. [switch, cherry-pick -x, tag -a, push branch and tag; same change under two IDs] |

### W1-review (day 6, 18 questions, about 40 min; mixed order, no lesson names in the text)
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| W1-Q1 | ST04 | short | 1 | Command that shows staged **and** unstaged changes together against the last commit? [git diff HEAD] |
| W1-Q2 | ST10 | exercise | 2 | Unstage `keep.c` but keep the edit; throw away the edit in `junk.c` |
| W1-Q3 | ST01 | mcq | 2 | A 10 MB file is renamed inside one directory and committed. What is added to the object database? [a new tree and a new commit, no new blob] |
| W1-Q4 | ST07 | short | 2 | `main` A-B-C, `topic` A-B-D-E; `git merge topic` on `main`, no conflict. How many commits are reachable from `main` now? [6] |
| W1-Q5 | ST08 | exercise | 2 | A merge has stopped with a conflict in `version.txt`: take the file of the merged branch and finish |
| W1-Q6 | ST02 | true-false | 2 | "A commit on `main` changes the text inside `.git/HEAD`." [False: the ref `main` moves; HEAD still names it] |
| W1-Q7 | ST13 | explain | 3 | The same `git pull` on diverged branches makes a merge commit on your PC and stops with `fatal` on a colleague's. Explain, and give a way of working that is the same everywhere. [system config `pull.rebase=false`; fetch + inspect + explicit rebase/merge, or set the option] |
| W1-Q8 | ST09 | short | 2 | `topic` has 4 commits since the fork, `main` has 3 new ones. After a clean rebase of `topic` onto `main`: how many commits are in `main..topic`? [4] |
| W1-Q9 | ST05 | mcq | 2 | `.gitignore` in the root has the single line `/out/`. Which is ignored? [`out/a.o` only]; distractors: also `src/out/a.o`, every file named `out`, nothing because of the first slash |
| W1-Q10 | ST12 | exercise | 3 | Two `cache` commits were lost by a hard reset, and a new commit came after it: bring them back as branch `rescue`, leave `main` alone |
| W1-Q11 | ST03 | mcq | 2 | `git ls-files --eol` prints `i/lf w/crlf` for `x.c`. Meaning? [LF in the index, CRLF in the working tree] |
| W1-Q12 | ST06 | short | 1 | Command that prints `src/app.c` as it was at tag `v1.0`? [git show v1.0:src/app.c] |
| W1-Q13 | ST14 | explain | 3 | Six developers, a `develop` branch that lives for months, painful merges. Propose a way of working; give two advantages and one precondition. [short topic branches + PR, integrate often; needs automatic tests] |
| W1-Q14 | ST11 | mcq | 2 | You see a typo in the code of the last commit on `main`; it is pushed and others have pulled it. What do you do? [a new commit with the fix]; distractors: amend + force, rebase -i, reset --soft |
| W1-Q15 | ST15 | short | 2 | About how many tests does bisect need for 1000 candidate commits? [10; accept 9, 10, 11] |
| W1-Q16 | ST08 | short | 1 | Command that gives up a conflicted merge and returns to the state before it? [git merge --abort] |
| W1-Q17 | ST10 | explain | 3 | Three situations (unpushed wrong commit, pushed wrong commit, file edited by mistake): choose the command for each and say which areas or refs it changes. [reset; revert; restore] |
| W1-Q18 | ST13 | exercise | 2 | Publish branch `parser` with upstream, publish the annotated tag `v0.1`, delete the remote branch `old-idea` |

### final (day 7, 30 questions, 2 per subtopic, about 60 min)
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| F-Q1 | ST02 | short | 1 | HEAD is detached and you have made a commit. One command that creates branch `keep` here and switches to it? [git switch -c keep] |
| F-Q2 | ST01 | true-false | 1 | "The same commit has the same ID in every clone." [True: the ID is the hash of its content] |
| F-Q3 | ST04 | mcq | 1 | Which commit message follows the convention? [short imperative summary, blank line, body with the reason]; distractors: `fixed stuff`, one 200-character line, only a ticket number |
| F-Q4 | ST07 | short | 1 | Shortest command back to the branch you were on before? [git switch -] |
| F-Q5 | ST12 | true-false | 1 | "A fresh clone contains the reflog of the repository it was cloned from." [False: local only] |
| F-Q6 | ST13 | short | 1 | First push of the new branch `feat` to `origin`, setting its upstream: command? [git push -u origin feat; accept --set-upstream] |
| F-Q7 | ST05 | short | 1 | One `.gitignore` line for directories named `Debug` at any depth, but not files of that name? [Debug/] |
| F-Q8 | ST10 | mcq | 2 | Which command changes the index only? [`git restore --staged f.c`]; distractors: `git restore f.c`, `git reset --soft HEAD~1`, `git reset --hard` |
| F-Q9 | ST08 | mcq | 1 | How do you tell Git that a conflicted file is resolved? [`git add <file>`]; distractors: delete the markers and nothing else, `git merge --quit`, `git restore <file>` |
| F-Q10 | ST06 | exercise | 2 | List the commits that added or removed `legacy_init` in `boot.c`, then print the file as it was before the removal |
| F-Q11 | ST03 | short | 2 | You added `.gitattributes` to an old repository. Command that re-applies the rules to all tracked files? [git add --renormalize .] |
| F-Q12 | ST09 | exercise | 3 | Rebase a two-commit `topic` onto `main` through one conflict and finish |
| F-Q13 | ST14 | mcq | 2 | Four clean commits should stay separate on a linear `main` without a merge commit. Which PR method? [Rebase and merge] |
| F-Q14 | ST11 | exercise | 2 | The last local commit misses `lexer.h` and has a typo in its message: repair that commit |
| F-Q15 | ST15 | exercise | 2 | Backport only the last commit of `main` to `release` and tag it with an annotated tag |
| F-Q16 | ST01 | explain | 3 | Why can Git not change an old commit without changing every later one? Use the content of a commit object. [ID = hash of tree, parent IDs, author, message] |
| F-Q17 | ST07 | explain | 2 | Which three versions does a three-way merge compare, and why is the third one needed? [both tips + common ancestor; it shows which side changed] |
| F-Q18 | ST02 | short | 2 | `f` is committed as v1, v2 is staged, v3 is in the working tree. Which version is in the file after `git restore f`? [v2] |
| F-Q19 | ST04 | short | 2 | `lexer.c` is staged. Command that commits only the current `parser.c` (tracked, edited) with message `fix` and leaves `lexer.c` staged? [git commit -m "fix" parser.c; accept order and `--` variants, `--only`] |
| F-Q20 | ST06 | short | 2 | Revision range for commits that are on `main` or on `topic`, but not on both? [main...topic; accept topic...main] |
| F-Q21 | ST05 | mcq | 2 | `.gitignore`: first `!keep.log`, then `*.log`. Is a new `keep.log` ignored? [yes: the last matching line wins] |
| F-Q22 | ST12 | exercise | 2 | Park unfinished work including a new file, commit a hotfix on `main`, return and continue |
| F-Q23 | ST13 | explain | 3 | `git push --force-with-lease` on your branch says `stale info`. What does it mean, what do you do next, and why is "fetch, then the same push" wrong? [someone pushed; inspect `HEAD..@{u}`, integrate; after the fetch the lease matches and would overwrite] |
| F-Q24 | ST10 | explain | 3 | Commits C, D are on `main` and also on branch `feature`. You run `git reset --hard HEAD~2` on `main`. Are C and D lost? What did the command change? [no: `feature` still reaches them; the ref `main`, index, files] |
| F-Q25 | ST08 | explain | 3 | A zdiff3 conflict is shown: ours `timeout = 20`, base `timeout = 10`, theirs `timeout_ms = 10000`. Write the resolved line and explain how the base helps. [`timeout_ms = 20000`: one side changed the value, the other the name and unit] |
| F-Q26 | ST09 | mcq | 2 | `git rebase --skip` against `git rebase --abort`? [skip drops the commit being applied and goes on; abort returns to the state before the rebase] |
| F-Q27 | ST14 | true-false | 1 | "In trunk-based development nobody uses branches." [False: short-lived ones] |
| F-Q28 | ST11 | explain | 3 | Five private commits before a PR: `add parser`, `wip`, `fix typo in parser`, `add tests`, `reformat other file`. Write a todo list and justify it. [oldest first; fixup the two; tests stay; the reformat separate or dropped] |
| F-Q29 | ST15 | mcq | 2 | `git worktree add ../w2 main` fails because `main` is already used. Why, and what works? [a branch can be checked out in one worktree only; use `-b` or `--detach`] |
| F-Q30 | ST03 | mcq | 2 | A shell script committed from Windows fails on Linux with `\r` in the error. Lasting repair? [`*.sh text eol=lf` in `.gitattributes`, then renormalize]; distractors: `core.autocrlf=true` on the Linux PC, mark it `binary`, `core.safecrlf` |

### Non-overlap rules
- An item may touch a fact that another item tests, but with another situation, direction or answer. The groups most
  at risk, and the difference to keep:
  - L01-Q5, Q-L01-3, W1-Q6, F-Q1: text of HEAD · detached · what a commit moves · keep the work
  - L01-Q2, Q-L01-2, W1-Q3, F-Q16: equal content · deep edit · rename · immutability
  - L01-Q8, Q-L01-7, W1-Q11, F-Q11, F-Q30: precedence · team repair · reading `--eol` · the command · shell script symptom
  - L02-Q1, L02-Q3, W1-Q1: status columns · `--staged` · `diff HEAD`
  - Q-L02-2, F-Q19: compare two commit forms · write the path form
  - L02-Q5, W1-Q9, F-Q7, F-Q21: excluded parent · leading slash · trailing slash · line order
  - L02-Q8, F-Q10: recognise `-S` · use it and open the old file
  - L02-Q6, Q-L02-6, F-Q20: `log` with two dots · `diff` with three · `log` with three
  - L03-Q5, W1-Q5, F-Q12, F-Q25: write a resolution · take one side · inside a rebase · reason from the base
  - L03-Q8, Q-L03-7, W1-Q14: the colleague's view · recognise the safe case · pushed typo
  - L04-Q3, Q-L04-1, W1-Q17: do a revert · revert a merge, argue · three situations
  - L04-Q4, Q-L04-5, F-Q14, F-Q28: autosquash · soft reset · amend · write a todo list
  - L04-Q7, L04-Q8, Q-L04-7, W1-Q10, F-Q5, F-Q24: first command · what is lost · deleted branch · do the rescue · clone · still reachable
  - L05-Q3, Q-L05-1, F-Q23: cause of a failed lease · do it · react to `stale info`
  - L05-Q4, L05-Q5, Q-L05-3, Q-L05-4, F-Q13: squash · argue a choice · IDs · `branch -d` · rebase-merge
  - L05-Q6, Q-L05-6, W1-Q15: run · skip code · number of tests
- Lessons never show the data or the solved commands of a quiz, W1 or final item. Worked programs differ from all
  exercises in section 7 (names, subjects, situation).
- Optional labs may repeat ideas, not exam data.
- Section 4 of L05, `core.longpaths`, `--force-if-includes` and everything under "Not tested" in the teaching plan: no
  question anywhere.

## 7. Tested prototypes of the 24 exercises (teacher-only)
All ran twice with identical output on Git 2.56.0.windows.4 and Python 3.12, in under 3 s each; with an empty student
block the output differs from `expected`. Fill the blocks into the harness of section 2, indented into the `with` body
(`run()` strips the leading spaces of each line). "Student" is the reference solution: it goes into `solution` only.

### L01-Q3
Setup:
```python
write("src/main.c", "int main(void) { return 0; }\n")
run("""
git init -q -b main
git add .
git commit -q -m "first"
""")
```
Student:
```
git cat-file -t HEAD
git cat-file -t "HEAD^{tree}"
git cat-file -t HEAD:src
git cat-file -t HEAD:src/main.c
```
Expected:
```
commit
tree
tree
blob
```

### L01-Q4
Setup:
```python
run("""
git init -q -b main
git commit -q --allow-empty -m "one"
git commit -q --allow-empty -m "two"
git commit -q --allow-empty -m "three"
""")
```
Student:
```
git update-ref refs/heads/old HEAD~2
```
Check:
```
git symbolic-ref HEAD
git for-each-ref --format="%(refname) %(contents:subject)" refs/heads
```
Expected:
```
refs/heads/main
refs/heads/main three
refs/heads/old one
```

### Q-L01-4
Setup:
```python
write("f.txt", "v1\n")
run("""
git init -q -b main
git add f.txt
git commit -q -m "v1"
""")
write("f.txt", "v2\n")
run("git add f.txt")
write("f.txt", "v3\n")
```
Student:
```
git show HEAD:f.txt
git show :f.txt
type f.txt
```
Expected:
```
v1
v2
v3
```

### L02-Q2
Setup:
```python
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
```
Student:
```
echo y| git add -p notes.txt >nul
git commit -q -m "fix line 2"
git commit -q -a -m "extend line 18"
```
Check:
```
git log --format=%s
git grep -h -E "FIXED|NEW" HEAD~1
git status -s
```
Expected:
```
extend line 18
fix line 2
base
line 2 FIXED
```

### L02-Q6
Setup:
```python
run("""
git init -q -b main
git commit -q --allow-empty -m "base"
git switch -q -c topic
git commit -q --allow-empty -m "topic 1"
git commit -q --allow-empty -m "topic 2"
git switch -q main
git commit -q --allow-empty -m "main 1"
""")
```
Student:
```
git log --format=%s main..topic
git log --format=%s topic..main
git log -1 --format=%s topic~2
```
Expected:
```
topic 2
topic 1
main 1
base
```

### Q-L02-4
Setup:
```python
write("app.c", "int x;\n")
write("app.log", "noise\n")
write("build/app.o", "object\n")
run("""
git init -q -b main
git add .
git commit -q -m "oops: everything"
""")
```
Student:
```
echo *.log> .gitignore
echo build/>> .gitignore
git rm -q -r --cached app.log build
git add .gitignore
git commit -q -m "stop tracking build output"
```
Check:
```
git ls-files
git status -s
if exist app.log echo app.log still on disk
if exist build\\app.o echo app.o still on disk
```
Expected:
```
.gitignore
app.c
app.log still on disk
app.o still on disk
```

### L03-Q2
Setup:
```python
run("""
git init -q -b main
git commit -q --allow-empty -m "base"
git switch -q -c topic
git commit -q --allow-empty -m "add lexer"
git commit -q --allow-empty -m "add parser"
git switch -q main
""")
```
Student:
```
git merge -q --no-ff -m "merge topic" topic
git branch -q -d topic
```
Check:
```
git log --first-parent --format=%s
git rev-list --merges --count HEAD
git log -1 --format=%s "HEAD^2"
git branch --format="%(refname:short)"
```
Expected:
```
merge topic
base
1
add parser
main
```

### L03-Q5
Setup:
```python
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
```
Student:
```
git merge topic >nul
echo timeout=25> limits.txt
git add limits.txt
git commit -q -m "merge topic, agree on 25"
```
Check:
```
type limits.txt
git status -s
git rev-list --merges --count HEAD
git log -1 --format=%s
```
Expected:
```
timeout=25
1
merge topic, agree on 25
```

### Q-L03-5
Setup:
```python
run("git init -q -b main")
for branch, names in (("main", "base"), ("server", "server-1 server-2"), ("client", "client-1 client-2")):
    if branch != "main":
        run(f"git switch -q -c {branch}")
    for name in names.split():
        write(name + ".txt", name + "\n")
        run(f"git add . \n git commit -q -m {name}")
run("git switch -q main")
write("main-1.txt", "main-1\n")
run("""
git add .
git commit -q -m main-1
""")
```
Student:
```
git rebase -q --onto main server client
```
Check:
```
git log --format=%s client
git log --format=%s main..client
git log --format=%s server
```
Expected:
```
client-2
client-1
main-1
base
client-2
client-1
server-2
server-1
base
```

### L04-Q3
Setup:
```python
run("git init -q -b main")
for name in ("a", "bad", "c"):
    write(name + ".txt", name + "\n")
    run(f"git add . \n git commit -q -m add-{name}")
```
Student:
```
git revert --no-edit HEAD~1 >nul
```
Check:
```
git log --format=%s
git ls-files
```
Expected:
```
Revert "add-bad"
add-c
add-bad
add-a
a.txt
c.txt
```

### L04-Q4
Setup:
```python
run("git init -q -b main")
for name in ("base", "parser", "tests"):
    write(name + ".txt", name + "\n")
    run(f"git add . \n git commit -q -m add-{name}")
write("parser.txt", "parser fixed\n")
```
Student:
```
git commit -q -a --fixup=HEAD~1
git rebase -q -i --autosquash HEAD~3
```
Check:
```
git log --format=%s
git show HEAD~1:parser.txt
git diff --name-only HEAD~1 HEAD
```
Expected:
```
add-tests
add-parser
add-base
parser fixed
tests.txt
```

### Q-L04-5
Setup:
```python
run("""
git init -q -b main
git commit -q --allow-empty -m "base"
""")
for n in (1, 2, 3):
    write(f"part{n}.c", f"int part{n};\n")
    run(f"git add . \n git commit -q -m wip{n}")
```
Student:
```
git reset --soft HEAD~3
git commit -q -m "add the three parts"
```
Check:
```
git log --format=%s
git show --format= --name-only HEAD
git status -s
```
Expected:
```
add the three parts
base
part1.c
part2.c
part3.c
```

### L05-Q2
Setup:
```python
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
```
Student:
```
git fetch -q origin
git log --format=%s HEAD..origin/main
git rebase -q origin/main
git push -q origin main
```
Check:
```
git -C ../hub.git log --format=%s main
git rev-list --merges --count HEAD
```
Expected:
```
colleague
mine
colleague
base
0
```

### L05-Q6
Setup:
```python
run("git init -q -b main")
for n in range(1, 7):
    if n == 4:
        write("regression.txt", "bug\n")
        run("git add .")
    run(f"git commit -q --allow-empty -m commit-{n}")
```
Student:
```
git bisect start HEAD HEAD~5 >nul
git bisect run sh -c "test ! -f regression.txt" >nul
git log -1 --format=%s refs/bisect/bad
git bisect reset >nul
```
Check:
```
git branch --show-current
```
Expected:
```
commit-4
main
```

### Q-L05-1
Setup:
```python
write("seed/app.txt", "v1\n")
run("""
git init -q -b main seed
git -C seed add .
git -C seed commit -q -m "base"
git clone -q --bare seed hub.git
git clone -q hub.git work
""")
os.chdir("work")
write("feat.txt", "feature\n")
run("""
git switch -q -c feat
git add .
git commit -q -m "add featrue"
git push -q -u origin feat
""")
```
Student:
```
git commit -q --amend -m "add feature"
git push -q --force-with-lease origin feat
```
Check:
```
git -C ../hub.git log --format=%s feat
git rev-list --count feat...origin/feat
```
Expected:
```
add feature
base
0
```

### W1-Q2
Setup:
```python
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
```
Student:
```
git restore --staged keep.c
git restore junk.c
```
Check:
```
type keep.c
type junk.c
git status -s
```
Expected:
```
my edit
old
 M keep.c
```

### W1-Q5
Setup:
```python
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
```
Student:
```
git restore --theirs version.txt
git add version.txt
git commit -q -m "merge release"
```
Check:
```
type version.txt
git log --first-parent --format=%s
git status -s
```
Expected:
```
1.1
merge release
main: dev version
base
```

### W1-Q10
Setup:
```python
run("""
git init -q -b main
git commit -q --allow-empty -m "base"
git commit -q --allow-empty -m "cache: design"
git commit -q --allow-empty -m "cache: code"
git reset -q --hard HEAD~2
git commit -q --allow-empty -m "unrelated"
""")
```
Student:
```
git reflog --format="%gd %gs"
git branch rescue "HEAD@{2}"
```
Check:
```
git log --format=%s rescue
git log --format=%s main
```
Expected:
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

### W1-Q18
Setup:
```python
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
```
Student:
```
git push -q -u origin parser
git tag -a v0.1 -m "first parser"
git push -q origin v0.1
git push -q origin --delete old-idea
```
Check:
```
git -C ../hub.git for-each-ref --format="%(refname) %(objecttype)"
git rev-parse --abbrev-ref "@{u}"
```
Expected:
```
refs/heads/main commit
refs/heads/parser commit
refs/tags/v0.1 tag
origin/parser
```

### F-Q10
Setup:
```python
run("git init -q -b main")
for subject, text in (("add init", "legacy_init();\nrun();\n"), ("add log", "legacy_init();\nrun();\nlog();\n"),
                      ("clean start-up", "run();\nlog();\n"), ("add exit", "run();\nlog();\nexit();\n")):
    write("boot.c", text)
    run(f'git add . \n git commit -q -m "{subject}"')
```
Student:
```
git log --format=%s -S"legacy_init" -- boot.c
git show HEAD~2:boot.c
```
Expected:
```
clean start-up
add init
legacy_init();
run();
log();
```

### F-Q12
Setup:
```python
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
```
Student:
```
git rebase main >nul 2>nul
echo mode=fast,safe> mode.txt
git add mode.txt
git rebase --continue >nul 2>nul
```
Check:
```
git log --format=%s
type mode.txt
git branch --show-current
```
Expected:
```
topic-extra
topic-fast
main-safe
base
mode=fast,safe
topic
```

### F-Q14
Setup:
```python
write("lexer.c", "int lexer;\n")
write("lexer.h", "extern int lexer;\n")
run("""
git init -q -b main
git commit -q --allow-empty -m "base"
git add lexer.c
git commit -q -m "add lexr"
""")
```
Student:
```
git add lexer.h
git commit -q --amend -m "add lexer"
```
Check:
```
git log --format=%s
git show --format= --name-only HEAD
git status -s
```
Expected:
```
add lexer
base
lexer.c
lexer.h
```

### F-Q15
Setup:
```python
run("git init -q -b main")
for name in ("core", "big-feature", "fix"):
    write(name + ".txt", name + "\n")
    run(f"git add . \n git commit -q -m {name}")
run("git branch release HEAD~2")
```
Student:
```
git switch -q release
git cherry-pick -x main >nul
git tag -a v1.0.1 -m "bug-fix release"
```
Check:
```
git log --format=%s release
git ls-tree --name-only release
git cat-file -t v1.0.1
```
Expected:
```
fix
core
core.txt
fix.txt
tag
```

### F-Q22
Setup:
```python
write("app.txt", "v1\n")
run("""
git init -q -b main
git add .
git commit -q -m "base"
git switch -q -c feature
""")
write("app.txt", "half done\n")
write("new.txt", "untracked\n")
```
Student:
```
git stash push -q -u -m "half done"
git switch -q main
git commit -q --allow-empty -m "hotfix"
git switch -q feature
git stash pop -q
```
Check:
```
git log -1 --format=%s main
git status -s
git stash list
```
Expected:
```
hotfix
 M app.txt
?? new.txt
```

## 8. Question budget (writers must hit these numbers)
M = mcq, T = true-false, S = short, E = explain, X = code exercise.

| Subtopic | W | Lesson checks | Quiz | W1 | Final | Total |
|---|---|---|---|---|---|---|
| ST01 | 3 | L01: 1M 1S 1X = 3 | Q-L01: 1T 1E = 2 | 1M = 1 | 1T 1E = 2 | **8** |
| ST02 | 3 | L01: 1S 1E 1X = 3 | Q-L01: 1M 1X = 2 | 1T = 1 | 2S = 2 | **8** |
| ST03 | 2 | L01: 1M 1S = 2 | Q-L01: 1T 1S 1E = 3 | 1M = 1 | 1M 1S = 2 | **8** |
| ST04 | 3 | L02: 1M 1S 1X = 3 | Q-L02: 1T 1E = 2 | 1S = 1 | 1M 1S = 2 | **8** |
| ST05 | 2 | L02: 1M 1T = 2 | Q-L02: 1S 1E 1X = 3 | 1M = 1 | 1M 1S = 2 | **8** |
| ST06 | 3 | L02: 1M 1S 1X = 3 | Q-L02: 1M 1S = 2 | 1S = 1 | 1S 1X = 2 | **8** |
| ST07 | 3 | L03: 1M 1S 1X = 3 | Q-L03: 1T 1S = 2 | 1S = 1 | 1S 1E = 2 | **8** |
| ST08 | 3 | L03: 1M 1S 1X = 3 | Q-L03: 1M 1E = 2 | 1S 1X = 2 | 1M 1E = 2 | **9** |
| ST09 | 3 | L03: 1M 1E = 2 | Q-L03: 1M 1S 1X = 3 | 1S = 1 | 1M 1X = 2 | **8** |
| ST10 | 3 | L04: 1M 1S 1X = 3 | Q-L04: 1M 1E = 2 | 1E 1X = 2 | 1M 1E = 2 | **9** |
| ST11 | 2 | L04: 1S 1X = 2 | Q-L04: 1M 1T 1X = 3 | 1M = 1 | 1E 1X = 2 | **8** |
| ST12 | 3 | L04: 1M 1S 1E = 3 | Q-L04: 1T 1E = 2 | 1X = 1 | 1T 1X = 2 | **8** |
| ST13 | 3 | L05: 1M 1S 1X = 3 | Q-L05: 1S 1X = 2 | 1E 1X = 2 | 1S 1E = 2 | **9** |
| ST14 | 2 | L05: 1M 1E = 2 | Q-L05: 1M 1T 1E = 3 | 1E = 1 | 1M 1T = 2 | **8** |
| ST15 | 2 | L05: 1M 1S 1X = 3 | Q-L05: 1S 1E = 2 | 1S = 1 | 1M 1X = 2 | **8** |
| **Total** | | 40 | 35 | 18 | 30 | **123** |

| File | Questions | mcq | true-false | short | explain | exercise | d1 | d2 | d3 | est. min |
|---|---|---|---|---|---|---|---|---|---|---|
| L01 | 8 | 2 | 0 | 3 | 1 | 2 | 4 | 4 | 0 | 17 |
| Q-L01 | 7 | 1 | 2 | 1 | 2 | 1 | 2 | 3 | 2 | 14 |
| L02 | 8 | 3 | 1 | 2 | 0 | 2 | 3 | 5 | 0 | 14 |
| Q-L02 | 7 | 1 | 1 | 2 | 2 | 1 | 2 | 2 | 3 | 14 |
| L03 | 8 | 3 | 0 | 2 | 1 | 2 | 2 | 5 | 1 | 16 |
| Q-L03 | 7 | 2 | 1 | 2 | 1 | 1 | 3 | 2 | 2 | 12 |
| L04 | 8 | 2 | 0 | 3 | 1 | 2 | 5 | 3 | 0 | 17 |
| Q-L04 | 7 | 2 | 2 | 0 | 2 | 1 | 1 | 4 | 2 | 14 |
| L05 | 8 | 3 | 0 | 2 | 1 | 2 | 4 | 3 | 1 | 16 |
| Q-L05 | 7 | 1 | 1 | 2 | 2 | 1 | 1 | 5 | 1 | 14 |
| W1-review | 18 | 4 | 1 | 6 | 3 | 4 | 3 | 11 | 4 | 37 |
| final | 30 | 8 | 3 | 8 | 6 | 5 | 9 | 15 | 6 | 58 |
| **Total** | 123 | 32 | 12 | 33 | 22 | 24 | 39 | 62 | 22 | 244 |

Mix: mcq 26 % (limit 40 %); difficulty 32 / 50 / 18 % (target 30 / 50 / 20); the final is exactly 30 / 50 / 20 %.
Most subtopics have exactly 8 questions: no slack, a dropped item must be replaced. ST03 and ST14 have no code exercise
on purpose: line-ending results depend on the machine's config, and pull requests need a host.

## 9. Work packages for parallel writers
| Package | Files |
|---|---|
| A | L01, L02 + Q-L01, Q-L02 |
| B | L03, L04 + Q-L03, Q-L04 |
| C | L05 + Q-L05 |
| D | W1-review, final |

All item data are fixed here, so D can run in parallel with A–C. After all packages: check the groups in section 6,
then `validate --topic git --run-code` over the whole course, and `import`.

## 10. Facts checked in the design probe (2026-12-11, throwaway repositories)
Evidence for wording; the sources named in section 5 stay the citations. Where only the probe supports a detail, write
"checked on Git 2.56 for this course" and do not test it.
- An edit three directory levels deep (root included): 5 new objects. Pure rename in the root: 2 new objects. A second
  file with equal content: 0 new blobs.
- `git commit -m x p` with `p` staged as v2 and edited to v3 records v3; another staged file stays staged.
- Conflict stages during a **rebase**: `:2:` = `main`'s text, `:3:` = the topic's text; `restore --theirs` gives the
  topic's.
- `git revert` of a merge without `-m` fails ("no -m option was given").
- `git stash pop` with a conflict keeps the entry.
- `git branch -d` after a squash merge **succeeds with a warning while the upstream branch still exists** (only the
  probe supports this), and refuses after the remote branch is deleted and pruned. Q-L05-4 states that situation; do
  not shorten it.
- `--force-with-lease`: rejected with `stale info` before a fetch, accepted after it; with `--force-if-includes` still
  rejected after the fetch.
- After `git branch -D x` the reflog of `x` is gone; the HEAD reflog still has its commits (only the probe supports the
  first half). Q-L04-7 tests the recovery [S014][S015], not this detail.
