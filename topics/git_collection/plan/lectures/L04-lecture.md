---
id: L04
title: "Undo, tidy up, recover"
minutes: 16
sources: [S001, S002, S006, S010, S011, S012, S013, S014, S015]
---
## Mistakes are normal

Everyone makes mistakes with Git. The difference between a beginner and an experienced user is not that the experienced user makes fewer mistakes; it is that they know exactly which tool undoes which mistake, and they know what can be recovered and what cannot. This lecture gives you that knowledge. We cover three themes: undoing, with restore, reset and revert; tidying up local commits before you share them; and recovering lost commits and parking unfinished work.

## Two questions before you undo

Before you type any undo command, ask yourself two questions. First: where is the mistake? Is it in a file, in the index, or in a commit? Second, if it is in a commit: has anybody else got this commit? The answers point to the right tool.

If the mistake is in a file, use `git restore`. Restore works on files and never moves a branch [S013]. Plain `git restore` with a file name copies the index version over your working file, throwing your edit away. That is permanent: the edit was never stored in Git, so not even the reflog can help [S013]. If you staged something by mistake, `git restore` with the option `--staged` copies the HEAD version into the index, and your edit stays safely in the file [S013]. You can name the areas to write with `--staged` and `--worktree`, and even give both; without either, only the working tree is touched [S013]. And if you want an older version of one file, `git restore` with `--source` and a commit brings that file's version into your working tree [S013].

If the mistake is in a local commit that nobody else has, use `git reset`. If the mistake is in a commit that you have already pushed, use `git revert`. Let us look at each.

## Reset, three ways

Reset moves the ref of the current branch. Notice: not HEAD itself, but the branch that HEAD names [S012]. Then, depending on the mode, it continues further [S012]. The clearest way to think about it is as three steps. Step one, move the branch. Step two, make the index match the new commit. Step three, make the working tree match too. The soft mode stops after step one. The mixed mode, which is the default, stops after step two. The hard mode does all three [S012].

What does this mean for the change you are undoing? After a soft reset, the change is staged, ready to be committed again. After a mixed reset, the change is still in your files, but not staged. After a hard reset, the change is gone from all three areas.

The lesson's first example makes this visible. A motor control file says the speed is one, and that is committed. A second commit changes the speed to nine. The program resets back by one commit in each mode and prints the short status each time. After soft, the M stands in the left column: staged. After mixed, it stands in the right column: only in the file. After hard, there is no status line at all, because the files now match the older commit. In all three cases, the log shows only the first commit: the branch ref moved in every mode. Between the runs, the program goes forward again using the reflog, a trick we will understand later in this lecture.

Two warnings. Only the hard mode can destroy uncommitted work [S012], so run `git status` before you use it. And do not reset a branch that others use, because reset rewrites history [S012].

Reset has one more use worth knowing. If you give it a file name instead of moving the branch, it skips the first step: `git reset` with a file name simply copies that file from HEAD into the index, which unstages it [S012]. That is the older way of doing what `restore --staged` does.

## Revert for shared history

When a bad commit is already shared, you must not rewrite history. Instead, `git revert` creates a new commit that applies the opposite change. The bad commit stays in the history, visible to everyone, and the new commit cancels it. This is safe for shared branches [S014]. Revert needs a clean working tree [S014].

Reverting a merge commit has two special points [S014]. A merge has two parents, so Git must be told which side is the main line. The option `-m 1` keeps the first parent, which is usually `main`. And the revert removes the changes, not the merge itself from the history. So if you later merge the same topic again, those changes do not come back, because Git thinks they were already merged [S014]. To get them back, you revert the revert.

## Tidying up local commits

Now to tidying. Everything in this section rewrites history, so do it only with commits that you have not shared. The golden rule from the last lecture applies [S010].

The simplest tool repairs the last commit: `git commit` with the option `--amend`. It replaces the tip with a new commit that has the same parent, takes the current index, and lets you edit the message; with `--no-edit` the message stays as it was [S002]. A common misconception is that amend edits the commit in place. It does not. It creates a new commit with a new ID, and the old one is left alone [S002].

To repair an older commit, Git offers a neat two-step trick [S002][S011]. First, stage your fix and commit it with `--fixup` and the target commit. Git creates a commit whose subject is "fixup!" followed by the subject of the target. Second, run an interactive rebase with the option `--autosquash`, starting from the parent of the target. The rebase moves the fixup commit next to its target and combines the two.

The lesson's second example tells a little story. You made four commits: window, menu, sound and help. Then you notice that a file with menu icons belongs to the menu commit. You stage it, make a fixup for the commit two before HEAD, which is menu, and run the autosquash rebase starting four commits back. Five commits become four, and the icons file is now part of the menu commit. One detail: the starting point is counted after the fixup commit was added, and the target must lie inside the range being rebased.

The general tool behind this is the interactive rebase. `git rebase -i HEAD~3` opens a todo list of the last three commits; the commit three back is the base, and it is not rewritten [S010]. Watch out: the list starts with the oldest commit, the reverse of what `git log` shows [S010]. Each line begins with a command [S010][S011]. Pick keeps the commit. Reword keeps it but lets you edit the message, perfect for a typo like "fitler" instead of "filter". Edit stops at that commit so you can change it or even split it. Squash combines the commit with the one above it and lets you edit the joined message. Fixup does the same but drops this commit's message. And drop leaves the commit out; deleting the line does the same. You can also reorder the lines to reorder the commits [S010].

How do you split a commit? Mark it with edit. When the rebase stops there, reset back by one commit, which leaves the changes in your files, then commit the pieces separately, and continue the rebase [S010].

There is also a short way to turn your last two commits into one, with no list at all: a soft reset back two commits, followed by a normal commit [S012]. The ref goes back, and the index still holds the final state, so the new commit contains everything.

Whatever you rewrite, remember the rule from lesson one. The edited commit gets a new ID, and so does every commit after it, because each commit contains its parent's ID [S010][S001]. Earlier commits keep their IDs.

## Recovering with the reflog

Now the good news: committed work is very hard to lose. The reflog is a log of where HEAD and each branch pointed over time. `git reflog` shows the log of HEAD, newest entry first. The name HEAD at-sign, brace, two, brace means "where HEAD was two moves ago" [S014]. Here is an analogy: the commit graph is the heap, and the reflog is a list of your old pointer values.

Imagine you do a hard reset back two commits by mistake. Those two commits are no longer on any branch. But the reflog entry for one move ago still names the old tip. Recovery has two steps: find the entry, then give the commit a name again [S014][S015]. The careful way is to create a new branch at that reflog entry, because nothing else moves. Alternatively, a hard reset to that entry takes the current branch back [S014]. Put the reflog name in quotes, because PowerShell treats the braces specially [S006].

The lesson's fourth example is worth hearing in full. You write a manual: commit chapter one, commit chapter two, commit "new layout", then amend that last commit to "new page layout". The layout was a bad idea, and you want to drop one commit. But you type a hard reset back two commits, and now the log shows only chapter one. Stay calm and read the reflog from the newest entry. Entry zero is the mistake itself. Entry one is the state just before the mistake, with the amended layout commit. Entry two is the layout commit before the amend; you can see that the amend made a second commit and left the first alone. Entry three is chapter two, without any layout. That is your goal. Since it is your own local branch and nothing is uncommitted, you reset hard to entry three. One last lesson from this story: that reset is itself a new move of HEAD, so every older entry's number goes up by one. Read the list again before you use a number a second time.

The reflog has three limits. It is local: it is not shared with other repositories [S014]. It is temporary: entries are kept for about ninety days, or about thirty days if the commit is no longer reachable [S014]. And it covers commits only: uncommitted changes destroyed by a hard reset do not come back [S012]. There is one small exception. Content you had staged was already stored as a blob [S001], so the tool `git fsck` may still find it [S015]; but do not rely on that.

A deleted branch takes its own reflog with it. So look in the reflog of HEAD instead: you were on that branch when you made its commits, so HEAD's log remembers them. And if no reflog helps, `git fsck` with the option `--full` lists dangling commits, those that nothing points to [S015].

## Parking work with the stash

Last topic: the stash. It parks uncommitted work so you can switch to another task, for example an urgent fix. `git stash push` saves your changes and cleans the working tree. The option `-u` includes untracked files, and `-m` adds a message [S014]. `git stash list` lists the entries, and `git stash show` with `-p` shows one as a diff. `git stash pop` applies the newest entry and deletes it, while `git stash apply` applies it and keeps it. `git stash drop` deletes an entry [S014].

The most common surprise: without `-u`, new files stay behind in the working tree [S014]. The lesson's third example shows it. A report file is changed, and a new figure file is created. A plain stash push takes the report change, but the figure file is still listed as untracked. With `-u`, the status becomes completely empty, and after popping, both files are back.

Two more habits. If `pop` runs into a conflict, Git keeps the entry; after you resolve the conflict, drop the entry yourself [S014]. And always write a message, because an entry called stash number three tells you nothing a week later. Even a stash you cleared by accident leaves dangling commits behind, which the fsck tool can still find for a while [S014][S015].

## Recap

When a file is wrong, use restore; when a local commit is wrong, use reset; and when a pushed commit is wrong, use revert, which adds an opposite commit instead of rewriting history. Soft reset moves only the branch, mixed also resets the index, and hard also overwrites your files, which is the only mode that can destroy uncommitted work. Amend repairs the last commit, and fixup together with an autosquash rebase repairs an older one, but only on commits you have not shared. Committed work can be recovered for weeks through the reflog by giving the old commit a new branch name, while unstaged edits cannot be recovered. Stash with `-u` and a message, and after a conflict during pop, drop the entry yourself.
