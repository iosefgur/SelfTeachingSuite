---
id: S001
title: "Git concepts and internals: Pro Git (What is Git, Git Objects, Git References, Tagging) + gitglossary + gittutorial"
authors: "Scott Chacon, Ben Straub (Pro Git, CC BY-NC-SA); Git project (gitglossary, gittutorial)"
type: docs
location: "https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F ; https://git-scm.com/book/en/v2/Git-Internals-Git-Objects ; https://git-scm.com/book/en/v2/Git-Internals-Git-References ; https://git-scm.com/book/en/v2/Git-Basics-Tagging ; https://git-scm.com/docs/gitglossary ; https://git-scm.com/docs/gittutorial"
published: "Pro Git 2nd ed. (online, continuously updated); manual pages current for Git 2.5x"
accessed: 2026-12-11
reliability: A
subtopics: ["Object model and the three areas", "Tags", "Branches and merging", "Modern commands and current Git"]
---
## Overview
Read via WebFetch extraction (a small model's summary of each page), not a verbatim read; wording below is ours. Together these pages give the core mental model: Git stores snapshots in a content-addressed object database, names them with refs, and moves content between working tree, index and repository. The glossary supplies the official vocabulary; the tutorial gives the basic command tour.

## Key concepts
- **Snapshots, not deltas** — each commit records the full tree of the project; unchanged files are reused by reference. Packfiles delta-compress for storage, but that is an implementation detail. (What is Git)
- **Local-first and append-mostly** — nearly all operations need only the local database; almost every action adds data, which is why committed work is hard to lose. (What is Git)
- **Integrity** — everything is checksummed and addressed by its hash; content cannot change silently. (What is Git)
- **Three states / three areas** — modified, staged, committed correspond to working tree, index (staging area), and the repository (.git directory). (What is Git)
- **Content-addressable store** — an object's name is the hash of `"<type> <size>\0" + content`, zlib-compressed and stored at `.git/objects/aa/bbbb...`. (Git Objects)
- **Four object types** — blob (file bytes, no name), tree (directory: mode, type, hash, name per entry), commit (one tree + zero or more parents + author/committer + message), tag (annotated tag object: target, type, name, tagger, message). Filenames live in trees, not blobs. (Git Objects, Glossary)
- **File modes in trees** — 100644 regular, 100755 executable, 120000 symlink, 040000 subtree; gitlinks (submodules) are 160000 (see S024).
- **Plumbing vs porcelain** — `hash-object`, `cat-file`, `update-index`, `write-tree`, `commit-tree` are the plumbing that `add`/`commit` compose. (Git Objects)
- **Refs** — names for commit IDs under `.git/refs/`: `heads/` (branches), `tags/`, `remotes/` (remote-tracking, read-only bookmarks of the last-seen remote state). A branch is just a movable ref. Use `git update-ref`, not hand edits. (Git References)
- **HEAD** — normally a symbolic ref (`ref: refs/heads/<branch>`); it holds a raw commit ID when detached. `git symbolic-ref HEAD` reads it. Commits on a detached HEAD are reachable from nothing else and can be lost. (Git References, Glossary)
- **Tags** — lightweight = bare ref; annotated = a tag object (tagger, date, message, optional GPG signature) that the ref points to; annotated tags can target any object type. `git push` does not send tags unless asked: name them, `--tags`, or `--follow-tags` (annotated only). Deleting locally does not delete on the remote (`git push origin --delete <tag>`). (Tagging, References)
- **Reachability** — an object is reachable if you can get to it from a ref via parents, trees and tag targets; unreachable ("dangling") objects are what gc eventually prunes. (Glossary)
- **commit-ish / tree-ish / pathspec** — a commit-ish dereferences to a commit (tags to commits count); a tree-ish to a tree; a pathspec limits a command to paths and supports magic like `:(top)` and `:!`. (Glossary)
- **Tutorial tour** — init/add/commit, `diff --cached` vs `diff`, `commit -a`, `branch`/`switch`, merge and conflict resolution, clone/fetch/pull, `show HEAD^`, `tag`, `revert` for shared history and `reset --hard` only for private. (Tutorial)

## Definitions
| Term | Definition |
|---|---|
| index | Staged version of the working tree, stored with stat info; during a merge it holds extra stages for conflicted paths |
| working tree | Checked-out files: HEAD's tree plus uncommitted changes |
| fast-forward | Merge where the target is a descendant of the current tip, so the branch pointer just moves |
| upstream branch | The branch the current branch merges from/rebases onto (`branch.<name>.remote` + `.merge`) |
| bare repository | A repository with no working tree, conventionally `name.git` |
| pack | Many objects compressed into one file |
| reflog | Local history of where a ref pointed |
| hook | Optional script Git calls at defined points; lives in `$GIT_DIR/hooks/` |

## Worked examples
1. Hash a blob by hand: `echo -n "what is up, doc?" | git hash-object --stdin` gives `bd9dbf5a...` (the trailing newline matters: `echo` without `-n` yields a different ID).
2. Build a commit without porcelain: `git hash-object -w` a file, `git update-index --add --cacheinfo 100644 <blob> name`, `git write-tree`, `echo msg | git commit-tree <tree> [-p <parent>]`, then `git update-ref refs/heads/x <commit>`.
3. See HEAD: `cat .git/HEAD` shows `ref: refs/heads/...`; `git switch --detach HEAD~1` then makes it a raw hash. Exact output on Git 2.56 is in S029.

## Common misconceptions / pitfalls
- "A branch is a copy of the files" — it is one ref.
- "Git stores diffs" — conceptually snapshots.
- Renames are not recorded; they are detected from content similarity afterward (S002).
- Tags are not pushed by default.
- Shell quoting of `^{tree}` differs: cmd.exe needs `^^`, PowerShell needs quotes (Git Objects page). Relevant on Windows.
- Pro Git describes SHA-1; SHA-256 repositories exist (`git init --object-format=sha256`) but the page only covers SHA-1 (the SHA-256 remark came from the extractor's general knowledge, not the page).

## Notable quotes
None used.

## Conflicts with other sources
Pro Git text and some examples use `master`; hosts and many projects now use `main`. Probe on Git 2.56.0.windows.4 (S029): a fresh `git init` still creates `master` unless `init.defaultBranch` is set (the Git for Windows installer's system config here sets `init.defaultbranch master`).

## Usefulness for teaching
Day 1 foundation. Difficulty: moderate; the plumbing walkthrough is the best way to build the correct mental model for an experienced C/C++ programmer (hash table / DAG analogy). Gap: SHA-256 transition only mentioned, not documented here.
