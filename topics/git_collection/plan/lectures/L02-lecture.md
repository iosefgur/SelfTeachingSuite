---
id: L02
title: "Precise commits, ignore rules and reading history"
minutes: 16
sources: [S002, S003, S006, S007, S018, S019, S026, S029]
---
## From model to daily work

In the first lecture we looked inside Git: objects, refs, and the three areas. Today we put that model to work on the things you do every day. We will talk about how the index lets you build exactly the commit you want, how to write commits that other people can read and review, how ignore rules really work, what to do when a secret slips into a commit, and finally how to name commits and search through history. By the end you should be able to look at any repository and answer two questions quickly: what will my next commit contain, and where did this line of code come from?

## The index is the next commit

Let us begin with a precise statement. `git add` copies the content of a file as it is at that moment into the index. If you edit the file again afterwards, the new edit is not staged [S002]. And `git commit` records the index, not the working tree [S002]. Those two sentences explain a surprising number of puzzles.

The command `git status` with the short option `-s` shows this directly. Before each file name it prints two columns [S002]. The left column compares the index with the HEAD commit; the right column compares the working tree with the index. So an M in the left column means "modified and staged", and an M in the right column means "modified but not staged". If both columns show an M, both comparisons found a difference: you staged one version, and then edited the file again. Two question marks mean the file is untracked; Git has never been told about it.

There are three diffs, and they line up with the three areas [S002][S007]. Plain `git diff` compares the working tree with the index, so it shows what you have not staged yet. `git diff` with the option `--staged` compares the index with the HEAD commit, so it shows what the next commit will contain. And `git diff HEAD` compares the working tree with the HEAD commit, the whole way in one step.

The lesson has a little recipe to make this concrete. A file lists flour and water, and it is committed. You add a line with salt and stage it. Then you add yeast and sugar and do not stage them. Now the short status shows M twice. Plain `git diff` reports two new lines, the yeast and the sugar. The staged diff reports one line, the salt. And the diff against HEAD reports all three. Two plus one makes three. If you committed now, the commit would contain only the salt.

The most important lesson here: an empty `git diff` does not mean that nothing changed. It means nothing is unstaged. Everything may already be in the index, waiting to be committed [S002].

Two short forms of commit are worth knowing. `git commit` with the option `-a` first stages every modified or deleted file that Git already tracks, and then commits. New files are left out, because they are not tracked yet [S002]. And if you name paths after `git commit`, Git records the working tree version of exactly those paths; other changes that you staged stay staged and are not part of that commit [S002].

## Small commits, good messages

Why should you care about building commits carefully? Because small, complete commits are easier to review, easier to search when you hunt for a bug, and easier to revert one by one if one of them turns out to be wrong [S018][S019]. A commit that mixes a bug fix with a reformatting and a new feature cannot be reverted without losing all three.

Real files are messy. Often one file holds two unrelated edits. The tool for this is `git add` with the option `-p`, for patch [S002]. Git walks through your changes hunk by hunk, where a hunk is one continuous block of changed lines, and asks what to do with each. You answer y to stage the hunk or n to leave it. If a hunk is too big, s splits it into smaller ones, and e lets you edit the hunk by hand. A question mark shows all the keys. So with one file and two separate edits, you can stage the first, commit it with its own message, then stage the second and commit that.

Before you commit, look at what you are about to record with the staged diff. And `git diff` with the option `--check` finds whitespace errors and conflict markers that you forgot to remove [S007].

The message has a fixed shape [S002]. First comes a summary line of about fifty characters, written in the imperative, the way you would give an order: "Reject empty host names", not "rejected" or "rejecting". Then a blank line. Then a body, wrapped at about seventy-two characters, that explains the reason. In the lesson's example, the body says that the resolver used to wait thirty seconds for an empty name, and now returns an error at once instead. The diff already shows what changed; the message is the only place that can say why.

## Ignore rules and their limits

Next, ignore rules. The first rule about ignore rules is the one most people get wrong: they affect untracked files only. If a file is already tracked, a matching pattern in `.gitignore` changes nothing; the file stays tracked [S002][S003]. To stop tracking a file but keep it on your disk, remove it from the index with `git rm` and the option `--cached`, then commit [S002][S003].

The patterns have a small grammar [S003]. A pattern without any slash, such as star dot obj, matches at any depth in the tree. A slash at the start, or in the middle, anchors the pattern to the directory of that `.gitignore` file; so slash `todo.txt` matches only the file next to it. A slash at the end means directories only. A single star never crosses a slash, but a double star does, so a pattern like `docs`, double star, then a file name, matches that file however deep it sits below `docs`. And an exclamation mark at the start includes a file again.

Two rules decide conflicts between patterns [S003]. Within one file, the last matching line wins. And an exclamation mark cannot rescue a file whose parent directory is excluded, because Git does not even look inside an excluded directory.

The lesson's second program shows all of this, and it uses the best debugging tool for ignore rules: `git check-ignore` with the option `-v`. For a given path it prints the file, the line number and the pattern that decided [S029]. A file called `a.tmp` is ignored by the star dot tmp rule. A file called `golden.tmp` in the tests directory matches both the star dot tmp rule and a later rule that re-includes `golden.tmp`; the later line wins, so it is not ignored. But a file with the same name inside the `cache` directory stays ignored, because the whole `cache` directory is excluded and the re-include cannot reach inside it. A PDF three levels below `docs` is caught by the double star pattern. And a C source file prints nothing at all, because no rule matches it.

Rules can live in three places [S003]. The `.gitignore` file is committed and is for the whole team, for example build output. The file `exclude` inside `.git/info` belongs to this one clone only. And the file named by the setting `core.excludesFile` is yours across all repositories, a good place for your editor's backup files.

## A committed secret

Now a situation that every developer should rehearse before it happens: you committed a secret, such as a password or an access token. Do things in this order.

First, revoke or rotate the secret. Make it useless. Once the token opens nothing, rewriting history is usually not needed at all [S026]. Second, remove it from the current files and add an ignore rule so it does not come back. Understand what this does and does not do: it does not remove the secret from history, because the old commits still point to the old blob [S026]. Third, only for data that you cannot revoke, such as personal data, consider a history rewrite with the tool git-filter-repo. That changes the commit IDs, and everybody has to clone again [S026].

The common mistake is to think that deleting the file removes the secret. It does not. Anyone with a clone can still read the old commit. Revoke first.

## Naming commits and ranges

To work with history you need names for commits other than long IDs. Two small operators get you a long way, and both start from any commit [S006].

The tilde followed by a number goes back that many generations, always through the first parent. So HEAD tilde two is the grandparent along the first-parent line. The caret followed by a number picks the n-th parent of one commit. That only matters for merge commits, which have more than one parent. HEAD caret on its own is the same as caret one, and the same as tilde one.

What is the first parent of a merge? It is the branch you were on when you merged [S006]. Picture the lesson's game project. On `main` there are commits "start game" and "add menu". A branch `sound` adds "load samples" and "mix channels". Meanwhile `main` gets "draw score". Then you merge `sound` into `main`. In the merge, caret one is "draw score", the old tip of `main`, and caret two is "mix channels", the tip of `sound`. Tilde two walks first parents only: from the merge to "draw score", then to "add menu". It never enters the `sound` branch. The forms combine, too: caret two followed by tilde one would step into `sound` and then back one, landing on "load samples". And caret three does not exist, because this merge has only two parents. So remember: caret three and tilde three are completely different things.

Ranges select sets of commits in `git log` [S006]. Two dots, as in A dot dot B, means commits reachable from B but not from A: in practice, "what does B have that A lacks". Three dots means commits reachable from either side but not from both: the symmetric difference.

Here comes a trap. `git diff` does not compare sets; it compares two snapshots, and it reads the dots differently [S006][S007]. With two dots, it compares the tip of A with the tip of B. With three dots, it compares the merge base, the best common ancestor, with B. Why does that matter? Imagine `main` gained two commits after your topic branch split off. A two-dot diff between `main` and your topic shows your changes, but also shows the reverse of the two commits on `main`, as if your branch had deleted them. Reviewers then think you removed work you never touched. The three-dot diff shows only what your branch did since it split off. For reviews, three dots in `diff` is usually what you want.

One more naming form: revision, colon, path names a file inside a commit, for example the readme as it was three commits ago [S006]. And a Windows detail: in the classic command prompt, quote names that contain a caret, and in PowerShell, quote names that contain the at sign with braces [S006].

## Searching history

Finally, how do you find things in history? A handful of commands cover most questions [S007]. To see the shape of the graph, use `git log` with the options for one line per commit, a graph and all branches. To find the commits that added or removed some text, use `git log` with `-S` and the text; Git looks for commits where the number of occurrences of that text changed. If you need a regular expression that matches lines in the diff, use `-G` instead. To follow how a range of lines in one file developed, use `git log` with `-L`. To follow a file back through a rename, use `--follow`.

And to see who last changed each line, use `git blame`, optionally limited to a range of lines, with `-w` to ignore whitespace changes. If one big commit reformatted everything, you can tell blame to look through it with the option `--ignore-rev` [S007]. Remember the limit of blame, though: it shows only lines that still exist. If a function has been deleted and you want to know when, blame cannot help; use the `-S` search for its name instead [S007].

## Recap

The index is the next commit: plain `git diff` shows what is not staged, the staged diff shows what will be committed, and an empty plain diff does not mean nothing changed. Use `git add -p` to split one file into focused commits, and let the message explain why. Ignore rules affect untracked files only, the last matching line wins, an excluded directory cannot be re-entered, and `git check-ignore -v` tells you which rule decided. A leaked secret is revoked first, because deleting the file does not clean history. Tilde follows first parents, caret picks a parent of a merge, two dots in log means one side and three dots both sides, and in diff three dots starts from the merge base.
