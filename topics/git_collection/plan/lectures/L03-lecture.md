---
id: L03
title: "Branches, conflicts and rebase"
minutes: 16
sources: [S001, S002, S006, S008, S009, S010, S011, S013, S014]
---
## Branches are cheap, so use them

This lecture is about the moment when two lines of work meet. We will cover four things: how branches and merges work, what a conflict really is and how to resolve it calmly, what a rebase does, and the one rule that keeps rebasing safe. Everything rests on what you learned in the first lecture: a branch is only a ref, a commit records its parents, and a commit's ID depends on everything inside it.

## Branch and merge

Creating a branch writes a new ref at the current commit, and that is all. Switching to a branch then makes your working tree match the commit that the branch points to. Git protects you here: if switching would overwrite local changes that are not committed, Git refuses [S008].

Three commands cover almost all branch movement [S013]. `git switch` with a branch name goes to that branch. `git switch` with the option `-c` creates a new branch at the current commit and goes to it. And `git switch` with a single dash goes back to the branch you were on before, a little like the "previous channel" button on a remote control. In older books and blog posts you will see `git checkout` everywhere. That command did two different jobs: it switched branches and it restored files. Modern Git divides those jobs between `switch` and `restore` [S013], and this course uses the modern pair.

A topic branch is a short-lived branch for one piece of work, such as one feature or one fix [S008]. Topic branches are cheap to create, merge and delete, and they stay on your machine until you push them [S008]. When the work is done, you merge the topic back. What happens then depends on the shape of the graph. The key term is the merge base: the common ancestor of the two tips.

Case one: `main` has not moved since you started the topic. The tip of `main` is an ancestor of the tip of `topic`. Then Git does not need to create anything. It simply moves the ref `main` forward to the tip of `topic`. This is called a fast-forward [S008]. In C terms, it is one pointer assignment, with no allocation.

Case two: both branches have moved; they have diverged. Now Git performs a three-way merge. It compares three snapshots: the two tips and their merge base. From those it computes a combined result, and records it as a new commit with two parents [S008].

The lesson's first program shows both cases with the same two branches. A web page project gets a `search` branch with a "search box" commit, while `main` stays put. Merging gives a fast-forward, and the count of merge commits in the history is zero: only a ref moved. Then each branch gets one more commit, "new logo" on `main` and "search filter" on `search`, and the second merge creates a real merge commit. Now the count is one, and the graph shows two lines that join: the left line is `main`, the first parent, and the right line is `search`.

Three merge options change the default behaviour [S009]. With `--ff-only`, Git does a fast-forward or fails; it never creates a merge commit. With `--no-ff`, Git always creates a merge commit, even when a fast-forward would be possible, so that the branch stays visible in the graph. And with `--squash`, Git puts the combined result into the index and the working tree but creates no commit and records no merge; your next commit is an ordinary one with a single parent.

The default merge strategy today is called ort. Older books say recursive; that name is now just a synonym [S009].

After the merge you can delete the topic with `git branch` and the option `-d`. This only works if the branch is merged; the capital `-D` forces it [S008]. And remember: deleting a branch deletes a ref, not commits. Any commit that another ref still reaches is not affected [S001].

## Conflicts

A conflict means one simple thing: both sides changed the same place, and Git will not choose for you. That is a feature, not a failure. Git compares lines of text; it does not know which of two edits is right.

When a merge hits a conflict, it pauses. HEAD has not moved yet, and a special ref called `MERGE_HEAD` names the tip of the other branch [S009]. The index, which normally holds one version of each file, now holds up to three versions of the conflicted file. They are called stages [S009]. Stage one is the base, the version in the merge base. Stage two is ours, the version from HEAD. Stage three is theirs, the version from the branch being merged. You can print each one by writing a colon, the stage number, another colon and the file name after `git show` [S006].

In the working tree, the file contains conflict markers. Your side stands between a line of less-than signs labelled HEAD and a line of equals signs; the other side follows, up to a line of greater-than signs with the branch name [S008].

By default you only see those two sides. I strongly recommend turning on the third one, with the global setting `merge.conflictStyle` set to `zdiff3` [S009]. Then the base appears in the file too, between a line of vertical bars and the equals line. Why does the base matter so much? Because with the base, you can ask the right question: what did each side change? Without it, you only see that the two sides differ.

The lesson's fourth example shows the power of this. On `main`, someone renamed a function from `read_line` to `read_record`. On the branch `limit`, a colleague added a parameter, a maximum size. Without the base, you see two different declarations and cannot tell whether `read_record` is a new name or a second function. With the base, which still says `read_line` with one parameter, the story is clear. Compare base with ours: the name changed. Compare base with theirs: a parameter was added. Apply both changes to the base, and you get `read_record` with the extra parameter. Then build and test before you conclude the merge. Git merges text, not C. If the colleague also added a new call to `read_line` in another file, that file merges without any conflict, and the build still fails.

The lesson's second example shows a conflict where there is no mechanical answer. A configuration file says the theme is light. One branch changes it to dark, the other to high contrast. The base says light, so both sides really changed the line, and a person has to decide which theme the program gets.

How do you finish? Edit the file, remove the markers, `git add` the file, and then commit, or run `git merge` with `--continue` [S008]. Notice the double meaning of `git add` here: during a merge it also means "this conflict is resolved" [S002]. And if you want to give up, `git merge --abort` takes you back [S009]. One caution: always start a merge with a clean working tree, because the abort can lose edits that were uncommitted before the merge began [S009].

Sometimes you want one side's version of a whole file. `git restore` with `--ours` or `--theirs` puts that version into the working tree; then you add it [S013]. Two merge options look alike but differ enormously [S009]. With `-X ours`, written with a capital X, Git does a normal merge, and only the hunks that conflict are decided in favour of your side; everything else from the other branch comes in. With `-s ours`, lowercase s, the merge is recorded in history, but the result is simply your tree: every change from the other branch is ignored. Confusing these two can silently throw away a colleague's work.

There is one more twist, and it catches almost everybody. During a rebase, ours and theirs are swapped compared with a merge [S011]. We will see why in a moment.

## Rebase

Suppose you are on `topic` and you run `git rebase main`. Git takes the patch of each commit that is on `topic` but not on `main`, and replays those patches one by one on top of the tip of `main` [S010][S011]. Then it moves the ref `topic` to the last replayed commit.

The replayed commits are new commits with new IDs [S010]. They have to be, because the parent ID is part of a commit's content [S001], and the parent is now different. The old commits are not changed; they stay in the object database for a while, and the reflog can still find them, as we will see in lesson four [S014].

The final files after a rebase are the same as after a merge. What differs is the history, which is now a straight line [S010]. The lesson's third example proves it. A documentation topic with an install page and a FAQ page is integrated twice, once by merge and once by rebase, while `main` gained a license page. The program compares the tree IDs of the two results, and they are identical; equal IDs mean equal content. The merged version has one merge commit, the rebased version has none. And the original commits of the topic are not part of the rebased branch at all: the rebase made copies, it did not move the originals.

A rebase does not move `main`. A typical pattern is to rebase the topic onto `main` and then fast-forward `main` to the topic [S010].

Now the swap of ours and theirs makes sense. A rebase starts at the new base and applies your commits on top. So during a rebase, ours is the series built so far, sitting on the new base, and theirs is your own commit being applied [S011]. If you resolve a rebase conflict by blindly taking "ours", you throw away your own change.

If a commit does not apply cleanly, the rebase pauses, and the loop is short [S011]: resolve the conflict and add the file, then run `git rebase --continue`. If you decide the commit being applied should be dropped, `--skip` drops it and goes on. And `--abort` restores everything to the state before the rebase began [S011]. A long topic may stop several times, once for each commit that conflicts.

Sometimes a topic was started on the wrong branch. For that, rebase has a three-argument form with `--onto`: a new base, an upstream, and a branch. Read it as: take the commits that are on the branch but not on the upstream, and replay them on the new base [S010][S011]. Naming the branch also switches to it first [S011]. The lesson's picture: you have a `ui` branch with commits P and Q, and on top of Q you started an `icons` branch with one commit R. The icons work does not actually need P and Q. Rebasing with `--onto main`, upstream `ui`, branch `icons` takes just R and replays it directly on `main`, while `ui` stays where it was.

## The golden rule

All of this power comes with one rule: never rebase commits on which other people may have built [S010]. Here is why. A rebase does not delete the old commits from other people's clones. After you force-push your rewritten branch, a colleague still has the old commits, and the remote has the new copies. When the colleague pulls, both versions of the same change meet in one history, and the result is duplicated commits and confusing conflicts [S010].

Rebasing commits that only you have is safe. If it goes wrong, `--abort` and the reflog are your way back [S010]. So a good default is this [S010]. For local work that nobody has seen, rebase, to get a clean linear history. For shared work, merge.

Beyond safety, it is also a question of taste. A merge records what really happened, including the messy parallel work. A rebase tells the story in a readable order, as if the work had been done in a straight line [S010]. Many teams combine both: rebase your own local commits before you publish them, and never rebase what you have already pushed [S010].

## Recap

A merge is a fast-forward when your tip is an ancestor of the other tip, and otherwise it is a three-way merge that creates a commit with two parents. A conflict leaves three stages in the index, base, ours and theirs, and the `zdiff3` style shows the base in the file so you can see what each side changed. You finish with edit, add and commit, or give up with `git merge --abort`, and you never confuse `-X ours` with `-s ours`. A rebase replays patches as new commits, giving the same files with a linear history, and during a rebase ours is the new base while theirs is your own commit. The golden rule is to rebase local work and merge shared work.
