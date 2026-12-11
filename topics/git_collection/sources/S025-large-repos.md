---
id: S025
title: "Large repositories: git-sparse-checkout, scalar, git-maintenance manuals; GitHub blog on partial/shallow clone; Git LFS site and spec"
authors: "Git project; GitHub blog; Git LFS project"
type: docs
location: "https://git-scm.com/docs/git-sparse-checkout ; https://git-scm.com/docs/scalar ; https://git-scm.com/docs/git-maintenance ; https://blog.github.com/open-source/git/get-up-to-speed-with-partial-clone-and-shallow-clone/ ; https://git-lfs.com/ ; https://raw.githubusercontent.com/git-lfs/git-lfs/main/docs/spec.md"
published: "current; blog 2020 (date not confirmed in fetched text)"
accessed: 2026-12-11
reliability: A
subtopics: ["Large repositories, LFS and sparse checkout", "Removing secrets and large files", "Configuration and line endings"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. Manual pages and LFS spec are A; the GitHub blog is B-level and its numbers/timing claims should be corroborated. sparse-checkout's page is marked experimental by the manual.

## Key concepts
- **Sparse checkout** — only selected paths are written to the worktree (skip-worktree bit); history/objects are still all present unless the clone was partial. Cone mode (default) takes directories: `git sparse-checkout set A/B`, `add`, `list`, `disable`, `reapply`; non-cone patterns are deprecated; `--sparse-index` shrinks the index (experimental). `commit -a` does not record skipped paths as deleted.
- **Partial clone** — `--filter=blob:none` (blobless: all commits and trees, blobs fetched on demand: good for large repos, first `blame`/`diff` is slower) and `--filter=tree:0` (treeless: fastest clone, path-history commands slow and discouraged for daily work). **Shallow** (`--depth`) truncates history: fine for throw-away CI builds, bad for history tools and for fetching from it.
- **Scalar** — `scalar clone <url>` = partial clone + cone sparse checkout by default + recommended config + background maintenance; `scalar register` for existing repos; `reconfigure --all` after upgrades; `diagnose`. Settings it applies include commit-graph with changed-path Bloom filters, `gc.auto=0` (maintenance does the work), `index.version=4`, and on Windows `core.untrackedCache` off and `http.sslBackend=schannel`; it disables CRLF conversion for speed (`core.autocrlf=false`, `core.safecrlf=false`) so CRLF-requiring repos should store CRLF.
- **git maintenance** — tasks: commit-graph, prefetch, gc, loose-objects, incremental-repack, pack-refs; `maintenance start` schedules hourly runs (on Windows via `schtasks`, console window flashes); incremental strategy hourly prefetch+commit-graph, daily loose-objects+repack, weekly pack-refs; avoid mixing raw `git gc` with it. `core.fsmonitor=true` enables the built-in monitor on Windows/macOS (S004).
- **Git LFS** — large files are replaced in the repo by a small text pointer (`version https://git-lfs.github.com/spec/v1`, `oid sha256:<hex>`, `size <bytes>`, under 1024 bytes); content stored under `.git/lfs/objects/` and uploaded on push by a pre-push hook; selected by `.gitattributes` lines like `*.zip filter=lfs -text` (created by `git lfs track "*.psd"`; commit `.gitattributes`). `git lfs install` once per user. Tracking does not convert existing history: use `git lfs migrate`. Needs an LFS-capable host.

## Definitions
| Term | Definition |
|---|---|
| cone mode | Sparse-checkout mode that takes whole directories |
| blobless clone | Partial clone filtering out file contents |
| pointer file | LFS stand-in committed instead of the large file |

## Worked examples
Large C++ monorepo on Windows: `scalar clone https://example.invalid/big.git` (placeholder) then `git sparse-checkout set src/engine third_party/zlib`; or manually `git clone --filter=blob:none --sparse <url>` then `git sparse-checkout set <dirs>` (our composition from the two pages; not run here, needs a network repo). Sparse check verified locally in S029 (`sparse-checkout set src/a` left only `a` under `src/`).
LFS for textures/binaries: `git lfs install; git lfs track "*.psd"; git add .gitattributes`.

## Common misconceptions / pitfalls
- Sparse checkout does not reduce the object store by itself.
- Treeless clones plus submodules can trigger a tree request per commit (blog suggests `fetch.recurseSubmodules false`).
- LFS history migration rewrites commits.
- LFS pointers are what a clone without LFS installed sees.
- The extractor could not confirm which filter Scalar uses by default (page says only commit and tree objects are fetched initially); `--filter=blob:none` is the usual meaning but verify with `git config remote.origin.partialclonefilter` after a real `scalar clone`.

## Notable quotes
None used.

## Conflicts with other sources
Scalar turns line-ending conversion off, GitHub Docs (S005) recommends `autocrlf true` on Windows: different priorities (performance vs convenience).

## Usefulness for teaching
Day 7. Moderate-advanced. Gap: no benchmark data for C++ repos; LFS pricing/quotas not covered.
