---
id: L05
title: "Remotes, review and targeted tools"
minutes: 16
sources: [S001, S006, S008, S016, S017, S018, S019, S020, S021, S022, S023, S024, S025, S027, S029]
---
## Working with other people

So far almost everything happened inside one repository on your own machine. In this last lecture of new material we connect to the outside world. First we look at remotes and the three commands that talk to them: fetch, pull and push. Then we look at how teams review work through pull requests, and which branching workflows they choose. Then come four targeted tools for specific jobs: cherry-pick, bisect, worktrees and tags. And finally a short tour of tools you only need to know exist.

## Remotes are a cached copy of their refs

A remote is nothing more than a named URL. The name `origin` is not special; it is just the default name that `git clone` gives to the repository you cloned from [S016]. You can list your remotes, with their URLs, using `git remote` with the option `-v` [S016].

Now the most important idea of this lecture. When you see `origin/main`, that is not the remote's branch. It is a remote-tracking ref: a ref in your own repository that records where the remote's `main` was the last time you talked to the remote [S001][S016]. For a C programmer: it is a cached value, not a volatile read. It can be hours or days out of date, and Git will not warn you.

With that in mind, the three commands become easy to describe by the refs they move [S016]. `git fetch` downloads new commits and moves `origin/main`, and nothing else: your own `main` and your files stay exactly as they were. `git pull` does a fetch and then integrates, by merge or rebase, into your current branch, so your branch and your files change too. And `git push` sends your commits, moves `main` on the remote, and moves your `origin/main` to match.

The lesson's first program plays this out with two developers, Ana and Ben, who both cloned the same shared repository. Ben pushes a commit called "add token table". In Ana's clone, `origin/main` still names the old commit "add lexer", and Git reports no error, because it simply does not know yet. After Ana fetches, `origin/main` names Ben's commit, but her own `main` still names "add lexer", and the short status says she is behind by one. Since Ana has no commits of her own, a fast-forward merge of the upstream brings her `main` up to date.

The upstream of a branch is the remote branch it tracks, and the at-sign followed by a u in braces is its short name [S016][S006]. Picture this situation after a fetch. Your `main` has one commit, F, that the remote does not have, and the remote has two commits, D and E, that you do not have. Your branch is ahead by one and behind by two. `git branch` with the option `-vv` prints those numbers, but remember that they are based on the last fetch [S016]. To list the incoming commits, ask the log for the range from HEAD to the upstream; to list the outgoing commits, ask for the range from the upstream to HEAD [S006][S016]. In PowerShell, put these names in quotes [S006].

To publish a new branch, push it with the option `-u`, which also stores the upstream for later [S017]. To delete a branch on the remote, push with `--delete` and the branch name [S016]. A normal push must be a fast-forward for the remote's branch [S016]. In our picture with F on one side and D and E on the other, it is not, so the push is rejected. You must integrate D and E first.

What does a pull do when the branches have diverged? That depends on configuration. With no setting at all, Git 2.56 refuses to choose and stops. With `pull.rebase` set to false, which this PC has in its system configuration, it creates a merge commit [S017][S029]. Because the behaviour depends on settings, a habit that works the same everywhere is better. Fetch. Look at the incoming commits. Then, on purpose, either rebase onto the upstream, if your commits are only yours, or merge the upstream, if anybody else has your commits. Then push.

## Forced pushes and their hole

After you amend or rebase your own published branch, it no longer fast-forwards from the remote's version, so a normal push is refused. A forced push overwrites whatever is on the remote. That is dangerous if a colleague pushed in the meantime. The safer option, `--force-with-lease`, first compares the remote's branch with your remote-tracking ref, and refuses with a "stale info" message if they differ [S017].

But the lease has a hole. If your editor or IDE fetches in the background, your remote-tracking ref is fresh even though you personally never looked at the new commits. The comparison succeeds, and your push overwrites them [S017]. Adding the option `--force-if-includes` protects against this [S017]. In any case: force-push only your own branch, and look at the incoming commits first.

## Review and workflow

A pull request, often shortened to PR, asks to merge a branch on the hosting service after a review. GitHub flow describes six steps [S019]. Branch from the default branch. Commit and push as you go. Open the pull request. Answer review comments by pushing more commits. Merge after approval. And delete the branch.

GitHub offers three ways to merge a pull request [S019]. Imagine a topic with two commits, D and E, started at B, while `main` has moved on to C. With a merge commit, your commits keep their IDs and a merge commit joins the two lines; history is not linear, but it shows which commits belonged together. With squash and merge, one new commit holding the whole change lands on `main`; your individual commits are not on the base branch. With rebase and merge, each commit is copied onto `main`, and on GitHub the copies always get new IDs. Squash and rebase-merge both give a linear history [S019].

Each choice has a cost. Squash hides messy work-in-progress commits, but a later bisect can then only point at the whole pull request. And squash is a poor fit for long-running branches, because work that was already squashed can reappear and conflict again later [S019].

One practical surprise follows from squash merges. After a squash, the commits of your local branch are not part of `main`, so from Git's point of view your branch is not merged. Once the remote branch is deleted and pruned, `git branch -d` refuses to delete your local branch. Check that the pull request is really merged, then use the capital `-D` [S019].

Which branches does a team need? There are a few answers. In trunk-based development, everybody integrates into one shared branch, at least daily, and topic branches live only briefly [S020]. This needs good automatic tests, run by continuous integration, and techniques such as feature flags that hide unfinished work so that the trunk stays releasable [S020]. Other teams use long-lived branches that mark levels of stability, for example a `develop` branch and a `main` branch [S008]. And a small project needs only `main` plus topic branches [S018]. The behaviour of hosting services in this lecture was checked for GitHub; other hosts may differ.

The lesson closes the section with a complete story. You create a branch to fix a timeout, commit, and push it with an upstream. You open a pull request. A review asks for a named constant, so you commit and push again. Meanwhile a colleague's pull request is merged, so you fetch, rebase your branch onto the new `origin/main`, and push with a lease; that is allowed because the branch is yours alone. The PR is merged with a merge commit and the branch is deleted on the host. You switch to `main`, pull with `--ff-only` as a safety catch, delete your local branch, which now succeeds because the merge commit reaches your commits, and fetch with `--prune` to remove the stale remote-tracking ref [S019][S018][S017].

## Targeted tools

Now four tools, each made for one job.

Cherry-pick takes one commit and applies its change somewhere else. `git cherry-pick` with a commit applies that change as a new commit on HEAD [S021]. The new commit has a new ID, so Git does not know that the two commits are the same change. The option `-x` adds the original ID to the message, which is useful for public backports, for example bringing a fix to an older release [S021]. But prefer merging where you can; cherry-pick is for the occasional case [S018].

Bisect answers the question: which commit broke it? Git performs a binary search between a commit you know is good and one you know is bad. You start it with the bad and the good commit, and then `git bisect run` with a test command does the rest alone [S021]. The exit code of your command decides each step. Zero means good. One hundred and twenty-five means "this commit cannot be tested, skip it". Any other code from one to one hundred and twenty-seven means bad. And one hundred and twenty-eight or more aborts the whole bisect [S021]. Be careful with one hundred and twenty-seven: it is the shell's "command not found" code, and it counts as bad, so a typing error in your script can silently produce a wrong answer. Try the script by hand first.

Keep the test script outside the repository, because bisect checks out old commits, and your script must not change with them [S021]. A useful pattern for compiled projects is: build, and if the build fails, exit with one hundred and twenty-five; otherwise run the test [S021]. A commit that does not compile tells you nothing about your bug, so it should be skipped, not judged. The lesson's second program shows exactly this: six commits of an engine project, where a cache size fell from five hundred and twelve to sixteen, and one commit in between does not build. Bisect skips the broken commit, tests another one as good, the next one as bad, and correctly names "tune memory" as the first bad commit. When you are done, always run `git bisect reset`; otherwise you stay on a detached HEAD [S021].

A worktree gives you a second working directory. `git worktree add` with a new branch name and a path creates another working tree for the same repository. It has its own HEAD and its own index, but it shares the objects and the refs [S022]. Why is that valuable? Imagine you are halfway through a refactoring in a large C++ project, and an urgent fix comes in. Instead of stashing and rebuilding everything, you open a second worktree, make the fix there, and your half-finished work and its build directory stay untouched [S022]. The lesson's third program does exactly this: the fix is committed in the second directory, it is visible at once from the first, because refs are shared, and the unfinished edit is still in place. A branch can be checked out in only one worktree at a time; for a throw-away tree, use the detach option. Clean up with `git worktree remove`, which deletes the directory but keeps the branch [S022].

Tags give a commit a name that stays. A lightweight tag is only a ref. An annotated tag, created with the option `-a` and a message, is a real object that records the tagger, the date and the message [S001]. Remember that `git push` does not send tags by default [S001]. Push a tag by name, or use `--follow-tags`, which sends annotated tags that belong to the commits you push [S001][S017]. And deleting a tag locally does not delete it on the remote [S001].

## Tools to know about

Finally, a short list of tools that you only need to recognise, so you know where to look later. Hooks are local scripts that Git runs at events such as a commit; they are not cloned, and they can be skipped, so they are no security tool [S023]. Submodules put another repository into a directory, fixed to one commit, while subtrees copy the other project's files into yours [S024]. For very large repositories there are Git LFS for big files, sparse checkout, partial clone and Scalar [S025]. And for logging in to a host, use SSH keys or Git Credential Manager, following your host's current instructions [S027].

## Recap

`origin/main` is a local, cached ref: fetch moves it, pull also changes your branch, and push needs a fast-forward on the remote. Make it a habit to fetch, look at the incoming commits, then rebase or merge on purpose, and force-push only your own branch, with a lease. A merge commit keeps your commits and their IDs, squash makes one new commit, and rebase-merge makes new copies, which is why a squashed branch does not count as merged. Cherry-pick with `-x` copies one change, bisect run finds the first bad commit using exit codes with one hundred and twenty-five for skip, a worktree gives you a second directory with shared refs, and a tag must be pushed by name.
