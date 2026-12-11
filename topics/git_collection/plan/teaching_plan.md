# Git: from mental model to confident daily use — 7-day plan (intermediate, 75 min/day)

Audience: experienced C/C++ programmer on Windows who has used basic Git (add, commit, push, pull) and wants to
know what the commands do, choose the right one, and get out of trouble without fear.
Tools: Git 2.56.0.windows.4. Exercises are small Python programs that drive the real `git` in a temporary directory;
the student edits only the Git commands.

## Learning goals
By day 7 the student can:
1. Name the objects a commit creates and explain why old commits cannot change (ST01).
2. Say what HEAD, a branch, the index and the working tree are, and keep work made on a detached HEAD (ST02).
3. Find where a setting comes from and make line endings consistent for a Windows/Linux team (ST03).
4. Make small, precise commits with a useful message (ST04).
5. Write ignore rules, stop tracking files, and react correctly to a committed secret (ST05).
6. Name commits and ranges, and find the commit that changed something (ST06).
7. Predict fast-forward or merge commit, and resolve conflicts from base, ours and theirs (ST07, ST08).
8. Rebase local work, and say when not to (ST09).
9. Choose between restore, reset and revert (ST10), and tidy local commits before sharing (ST11).
10. Recover lost commits and branches, and park unfinished work (ST12).
11. Synchronise with a remote deliberately and force-push safely (ST13).
12. Take a change through a pull request and compare merge methods and workflows (ST14).
13. Use cherry-pick, `bisect run`, worktrees and tags where they help (ST15).

## Schedule
| Day | Type | Lessons | Subtopics | Exam |
|---|---|---|---|---|
| 1 | new | L01 | ST01, ST02, ST03 | Q-L01 |
| 2 | new | L02 | ST04, ST05, ST06 | Q-L02 |
| 3 | new | L03 | ST07, ST08, ST09 | Q-L03 |
| 4 | new | L04 | ST10, ST11, ST12 | Q-L04 |
| 5 | new | L05 | ST13, ST14, ST15 | Q-L05 |
| 6 | review | — | ST01–ST15 | W1-review |
| 7 | exam | — | ST01–ST15 | final |

### Day notes
- **New day (75 min):** due repetitions 15 (20 %), lesson 29–32, check questions 14–17, quiz 12–14.
  Exact minutes per lesson: `lesson_specs.md`, section 4.
- **Day 1:** nothing is due yet; use the 15 minutes to try the Run button and as a buffer.
- **Day 3 is the most demanding** (conflicts and rebase). If time runs out, do the quiz first thing on day 4.
- **Day 6:** repetitions 15, W1 (18 questions) 40, going over mistakes 20.
- **Day 7:** final (30 questions) 60, going over mistakes 15.
- **Optional labs:** one per lesson, 10–15 min in Git Bash, in a throwaway folder. They are outside the 75 minutes,
  ungraded, and never run in the student's own repositories.

## Assessment policy
A quiz per lesson, one review, one final; 123 questions, at least 8 per subtopic, 24 of them runnable Git exercises.
Pass mark 70 %. Mastery rules: see the progress-tracking skill
(`repetitions_required = ceil(5 × (1 − recent_accuracy))`). Exercises are graded by rubric, not only by output: a
command sequence that prints the right text but rewrites shared history or uses plain `--force` earns at most 0.5.
"Explain" questions need the reason, not only the right command.

## Weak areas / flagged subtopics
- **ST14:** pull-request behaviour was researched for GitHub only [S019]. Trunk-based development rests on one B source,
  its landing page [S020]; only its definition is tested.
- **ST03:** results depend on the PC's system config [S029]; no runnable exercise.
- **All web sources** were read as extracted summaries, not word for word (see `index.md`). The runnable exercises and
  the less obvious command facts were also checked on Git 2.56 during design; GitHub's behaviour was not.

### Not tested (short overview in L05, or not covered)
- Overview only: hooks (one source), submodules and subtrees (the comparison is our own), LFS, sparse checkout, partial
  clone and Scalar, SSH keys (sources disagree on the key type) and Git Credential Manager.
- Mentioned without details: git-filter-repo (syntax not verified; the rule "revoke the secret first" **is** tested),
  `core.longpaths`, `--force-if-includes`.
- Not covered: tag signing, SHA-256 repositories, news in Git 2.53+ and 3.0, symlinks and executable bits on NTFS,
  GitLab and Azure DevOps, ignore lists made for C++ projects.
