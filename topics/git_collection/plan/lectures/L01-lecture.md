---
id: L01
title: "The object database, refs and the three areas"
minutes: 19
sources: [S001, S002, S004, S005, S006, S010, S012, S013, S027, S029]
---
## Why start inside Git

Welcome to the first lecture of the Git course. Most people learn Git as a list of commands to type, and then they are lost the first time something unexpected happens. We will go the other way round. Today we open the box and look at what Git actually stores, because almost every later command, from merge to rebase to recovery, is easy once you can picture the objects and the names that point to them. If you come from C, you will find that Git is built from ideas you already know: a hash table, pointers, and a linked structure of records.

There are four parts today. First, the object database and the four kinds of objects. Second, refs and HEAD, which give names to those objects. Third, the three areas in which a version of your project can live. And fourth, configuration and line endings, which matter a lot on Windows.

## Snapshots and objects

Git is a content-addressed store. That phrase sounds abstract, so let us make it concrete. You hand Git some bytes. Git computes a hash from the type of the object, its size and its content, and that hash becomes the object's ID [S001]. So the key is computed from the value itself. A C programmer can picture a hash table where you never choose the key: the key is a fingerprint of what you put in. One consequence follows immediately. If the content changes, even by one byte, the ID changes. Content cannot change silently behind your back, because the name would no longer match [S001].

There are exactly four kinds of objects [S001]. The first is the blob. A blob holds the bytes of one file, and nothing else. In particular, a blob does not hold the file name. The second is the tree. A tree describes one directory: for every entry it lists a mode, a type, an ID and a name. The mode tells Git whether the entry is an ordinary file, an executable file, a symbolic link or a subdirectory [S001]. So names live in trees, and contents live in blobs. The third kind is the commit. A commit holds the ID of exactly one tree, the root directory of the project, plus zero or more parent commit IDs, the author, the committer and the message. Notice what a commit does not hold: a list of changes. The fourth kind is the tag object, which stores a target ID, a tag name, the tagger and a message. We will meet tags again in the last lesson.

Because a commit names one root tree, every commit records a full snapshot of the project. That sounds wasteful until you realise that any object that did not change is simply reused [S001]. If you have a thousand files and you edit one, the new snapshot points to nine hundred and ninety-nine blobs that already exist. Inside the storage layer Git does compress objects into packfiles, and packfiles store deltas between similar objects, but that is a storage detail that sits below the model we use for thinking [S001]. When you ask Git to show a diff, it computes that diff on the spot from two snapshots.

Let us draw three consequences from this design.

The first consequence: equal content gives one blob. Imagine a commit that contains two files, `a/config.h` and `b/config.h`, and the two files are byte for byte identical. How many blobs are stored? Only one. The hash is computed from type, size and content, and the name is not part of it, so both trees point to the same blob [S001].

The second consequence: an edit creates a path of new objects. Suppose you edit the file `util.c` inside the directory `lib`. The file now has new content, so there is a new blob. The tree for `lib` lists that blob's ID, so `lib` needs a new version of its tree. The root tree lists the ID of `lib`, so the root tree needs a new version too. And then there is the new commit. One blob, two trees, one commit: four new objects. The general rule is one blob for each changed file, one tree for each directory level on the way up, the root included, and one commit. Let us try a harder case from the lesson. You edit a file three levels deep, `index.md` inside `doc/api`, and you also edit `README` in the root, and you make one commit. There are two new blobs, because two files changed. For the deep file you need new trees for `doc/api`, for `doc` and for the root: three trees. The README sits in the root, and the root tree is already counted, because one new version of it holds both changes. Add one commit and you get six new objects. Everything else, such as an untouched `doc/guide.md` or a whole `src` directory, is reused by ID.

The third consequence: history is a chain of IDs. The parent ID is part of a commit's content. So if you change anything about a commit, its ID changes, and then its child must point to a new ID, so the child's ID changes too, and so on, all the way to the tip [S001][S010]. Keep this in mind. It is the reason why rewriting history, which we do in lessons three and four, always produces new commits.

One more small fact: Git does not record renames. If you move a file, the new tree simply lists the same blob under a new name, and Git detects the rename later by comparing content [S001][S002].

Many people are surprised to hear that the friendly commands `git add` and `git commit` are built from smaller ones. The low-level commands are called plumbing, and the everyday ones porcelain [S001]. In the lesson's first program, we build a commit entirely by hand. We store a file's content as a blob with `hash-object`. We put that blob into the index under a name with `update-index`. We turn the index into a tree object with `write-tree`. We wrap the tree in a commit object with `commit-tree`. And finally we make the branch point to that commit with `update-ref`. When the program prints the objects, you can follow the pointers: the commit names a tree, the tree holds the name `hello.c` and points to a blob, and the blob holds only the text of the program. The commit has no parent line, because it is the very first one.

## Refs and HEAD

IDs are long hexadecimal strings, and nobody wants to remember them. So Git gives them names. A ref is simply a name for an object ID [S001]. A branch is a ref stored under `refs/heads`, and it is a ref that moves. In C terms, a branch is a variable that holds a pointer to a commit. The commit it points to is called the tip of the branch.

Here is the second big idea of the day: creating a branch copies nothing. In the lesson's second program we count the objects in a repository, create a branch called `idea`, and count again. The number is the same. All that happened is that one more name now points at the same commit. A branch is one small ref, not a copy of your files [S001].

Next comes HEAD. HEAD answers the question: where am I? Normally HEAD does not hold a commit ID. It names a branch. If you look inside the file `.git/HEAD` while you are on `main`, you find the text "ref colon refs slash heads slash main" [S001][S029]. So HEAD points to the branch, and the branch points to the commit. When you make a new commit, it gets the current tip as its parent, and then the branch `main` moves forward to the new commit. HEAD itself does not change at all; it still names `main`, and so it follows along. The plumbing command that moves a branch is `update-ref` [S001].

A short note on the name of the default branch. This course always calls it `main`. But Git 2.56 on this machine still creates a branch called `master` unless the setting `init.defaultBranch` says otherwise [S029]. That is why all the examples start with an explicit request for `main`.

Now, what if HEAD does not name a branch? That state is called a detached HEAD: HEAD holds a commit ID directly [S001]. It sounds alarming, but it is a perfectly normal state, for example when you want to look at an old commit. You can even commit in this state. The catch is that no branch moves with you. Picture it: you detach at an older commit, make two commits, and then switch back to `main`. HEAD now names `main` again, and no branch reaches your two new commits. They are not deleted at that moment; they still sit in the object database. But Git has a notion of reachability: an object is reachable if you can get to it from some ref by following parents and trees. Unreachable objects are exactly the ones that garbage collection eventually removes [S001]. So the advice is simple. If you want to keep work you made on a detached HEAD, give it a name: create a branch there with `switch -c`, or create a branch that points at the last of your new commits [S013]. The earlier commit is kept as well, because it is the parent of the last one.

## The three areas

At any moment, Git deals with three versions of your project [S001][S012]. The first is the HEAD commit, the last snapshot you made. The second is the index, also called the staging area. The index is the proposed next commit. The third is the working tree, the ordinary files that you open and edit.

Changes flow between them in a simple way. `git add` copies content from the working tree into the index. `git commit` turns the index into a new commit, which becomes the HEAD commit. And `git restore` goes the other way: it copies the index version of a file back over your working file [S013]. Be careful with that last one. After `git restore`, the edit you had in the working tree is gone, and since it was never stored in Git, nothing can bring it back.

You can read a file from each area. To read a file as it is in a commit, you write the revision, a colon and the path; for example HEAD colon `main.c`. If you write nothing before the colon, just colon `main.c`, you get the version in the index [S006]. And the working tree version is simply the file on disk. These three versions can all differ, and much of the confusion people have with Git disappears once they ask: which of the three am I looking at?

## Configuration scopes

Git reads its settings from several places, called scopes. From weakest to strongest they are: the system file, your global file, the local file inside the repository's `.git` directory, the per-worktree file if that feature is enabled, and finally values you pass on the command line for one command. A later scope overrides an earlier one [S004].

A common misconception is that `git config` is global by default. It is not. A plain `git config` with a key and a value writes to the local scope, so it affects only the current repository [S004]. If you want a setting in all your repositories, you must ask for the global scope explicitly.

When a value surprises you, do not guess. Ask Git where it comes from with `git config` and the option `--show-origin`, together with the key you are curious about. Git prints the effective value and the file that set it [S004]. On this PC you will often find that the answer is the system file. Git for Windows writes three settings there: line ending conversion switched on, pulls that merge rather than rebase, and the default branch name `master` [S029]. The course's exercise programs switch off the system and global files so that every student gets the same results, which means that what you see in your own terminal may differ.

## Line endings

Windows ends lines with two characters, carriage return and line feed, usually called CRLF. Linux and macOS use a single line feed, LF. If a team mixes the two carelessly, every line of a file seems to change, and diffs become useless.

The personal setting `core.autocrlf` is one tool for this [S004]. With the value true, Git turns CRLF into LF when you add a file, and turns LF back into CRLF when it checks the file out. With the value input, Git converts to LF on add and does nothing on checkout. With false, Git converts nothing. But there are two important limits. First, it is personal: each developer sets it differently, or not at all. Second, it does not repair files that are already stored with CRLF in the repository [S005].

For a team, the better tool is a committed file called `.gitattributes`. Because it is committed, it applies to everyone, and it beats each person's `core.autocrlf` [S005]. A typical file says that all files are text with automatic detection, that shell scripts always get LF, that Visual Studio solution files always get CRLF, and that PNG images are binary. The word `text=auto` lets Git decide what is text. An `eol` attribute fixes the line ending in the working tree. And `binary` switches off both conversion and text diffs [S005]. So if the attributes say shell scripts use LF, and your personal setting says convert to CRLF, your checked-out script still has LF: the committed rule wins.

There is a trap in old repositories, and the lesson's third program shows it step by step. A file is committed with CRLF. Then you add a `.gitattributes` file with automatic text detection. You check the state with `git ls-files` and the option `--eol`, which shows three things for each file: the line ending in the index, the line ending in the working tree, and the attribute rule [S005][S029]. After adding the rule, the attribute column shows it, but the index still holds CRLF. A rule is not a repair. Only when you run `git add` with the option `--renormalize` does Git store the file again under the new rule, and now the index holds LF. The working tree may keep its CRLF, and that is fine, because what the team shares is the stored version. So the procedure for an old repository is: add the attributes file, run the renormalize step, review the result and commit it [S005]. Add the attributes file explicitly first, because the renormalize step only touches files that are already tracked, so a brand new attributes file would be left out.

Finally, one more Windows setting worth knowing: `core.longpaths`, set to true, lets Git handle paths longer than the classic limit of two hundred and sixty characters [S027].

## Recap

Git is a content-addressed store of four object types: blobs hold file bytes, trees hold names and point to blobs and subtrees, commits point to one root tree and their parents, and tag objects name a target. An edit creates one new blob, one new tree per directory level and one commit, and everything unchanged is reused, which is why a full snapshot is cheap. A branch is just a movable ref, HEAD normally names a branch, and a detached HEAD is normal but needs a new branch if you want to keep what you commit there. Every file can exist in three versions, in the HEAD commit, in the index and in the working tree. For settings, the later scope wins and `--show-origin` tells you where a value comes from, and for line endings a committed `.gitattributes` file, followed by a renormalize step, is the team-wide answer.
