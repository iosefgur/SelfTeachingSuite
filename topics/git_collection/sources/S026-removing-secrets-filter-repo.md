---
id: S026
title: "git-filter-repo README + GitHub Docs: Removing sensitive data from a repository"
authors: "Elijah Newren (git-filter-repo); GitHub"
type: docs
location: "https://github.com/newren/git-filter-repo ; https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["Removing secrets and large files", "Rebase and history rewriting"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. Author name for filter-repo comes from the repository URL path, not the fetched text. The README page as fetched did not cover `--invert-paths`, `--replace-text` or `--strip-blobs-bigger-than`; the GitHub page did mention `--invert-paths --path`, `--replace-text`, and `--sensitive-data-removal`.

## Key concepts
- **First rotate/revoke the secret.** If it can no longer grant access, rewriting is usually unnecessary; rewrite for data that cannot be revoked (personal data, IP).
- **filter-repo** — Python script (needs Git 2.36+ and Python 3.6+ per README); recommended by the Git project over filter-branch (slow, error-prone); refuses to run outside a fresh clone unless `--force`, so you can discard and re-clone; also prunes commits that become empty; offers old-to-new commit maps. Example in README: `git filter-repo --path src/ --to-subdirectory-filter my-module --tag-rename '':'my-module-'`.
- **GitHub procedure** — install git-filter-repo (GitHub says 2.47 or later), fresh clone, remove file (`--sensitive-data-removal --invert-paths --path <full path>`, plus old names) or text (`--replace-text`), verify; check `.git/filter-repo/changed-refs` for unexpected `refs/pull/*` entries; `git push --force --mirror origin` (pull refs are read-only on GitHub; protected branches may need protection disabled temporarily); contact GitHub Support for cached views and PR refs; forks keep copies.
- **Collaborators** must re-clone (or carefully clean); old-based branches must be rebased, not merged, or the data returns.
- **Side effects** — all hashes change, signatures are stripped, closed PR diffs unviewable, open PRs disrupted.
- **Prevention** — `.gitignore` before the first commit (S003, S028), env vars/secret managers, pre-commit scanning (git-secrets, gitleaks), `git diff --cached` review, push protection.
- Windows: the README had no Windows-specific notes; probe machine's Git 2.56.0.windows.4 had no `git filter-repo` subcommand installed (S029).

## Definitions
| Term | Definition |
|---|---|
| history rewrite | Creating new commits with new hashes to replace old |

## Worked examples
Plan only (not executed): `git clone <url> clean && cd clean && git filter-repo --invert-paths --path config/secrets.ini` then force-push mirror as above.

## Common misconceptions / pitfalls
- Deleting the file in a new commit leaves it in history.
- Rewriting does not un-leak a secret that was already public; rotate it.
- Old clones can re-push the data.

## Notable quotes
None used.

## Conflicts with other sources
Pro Git (S010, S015) shows filter-branch recipes; this source and Pro Git itself recommend filter-repo.

## Usefulness for teaching
Day 7. Moderate. Gap: filter-repo flags (`--replace-text` file syntax, `--strip-blobs-bigger-than`) should be verified from the manual (installable only with network/Python) before teaching exact syntax.
