---
id: S027
title: "Authentication and Windows environment: GitHub Docs (SSH keys), Git Credential Manager README, Pro Git (Credential Storage), Git for Windows FAQ"
authors: "GitHub; git-ecosystem/git-credential-manager; Scott Chacon, Ben Straub; Git for Windows project"
type: docs
location: "https://docs.github.com/en/authentication/connecting-to-github-with-ssh/generating-a-new-ssh-key-and-adding-it-to-the-ssh-agent ; https://github.com/git-ecosystem/git-credential-manager ; https://git-scm.com/book/en/v2/Git-Tools-Credential-Storage ; https://gitforwindows.org/faq"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["SSH and credentials", "Configuration and line endings", "Hooks"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. The old github.com/git-for-windows/git wiki FAQ page returned only redirects; gitforwindows.org/faq was used. Several items below were reported as absent from the pages and are listed as gaps.

## Key concepts
- **HTTPS vs SSH** — HTTPS remotes need a credential helper; SSH uses a key pair and agent.
- **Credential helpers** — `cache` (memory, default 15 min), `store` (plain text `~/.git-credentials`, insecure), `osxkeychain`, and on Windows **Git Credential Manager (GCM)** which uses the Windows credential store and supports MFA/OAuth for GitHub, GitLab, Bitbucket, Azure DevOps. GCM is a .NET helper called implicitly by Git; it replaces the older wincred (single-factor) helper. Choose with `credential.helper`; multiple helpers are queried in order. Helpers are just `git-credential-<name>` programs.
- **GitHub SSH docs** — set a passphrase; start the Windows `ssh-agent` service (Manual start, elevated PowerShell), `ssh-add` your key, add the public key to the account. Git for Windows bundles its own `ssh.exe`, which may not use the Windows agent: set `git config --global core.sshCommand "C:/Windows/System32/OpenSSH/ssh.exe"` (or reinstall choosing external OpenSSH).
- **Key type** — the page as fetched twice (both times) shows `ssh-keygen -t ecdsa -b 384` (fallback `rsa -b 4096`), with ed25519 only for hardware keys. Other GitHub Docs variants found by search show `-t ed25519`.
- **Git for Windows FAQ** — Windows MAX_PATH is 260 characters; set `core.longpaths true` to let Git operations handle longer paths. Running outside Git Bash (cmd/PowerShell): put Git's OpenSSH (`...\Git\usr\bin`) first on PATH and run `start-ssh-agent.cmd`; mintty does not present as a console to native programs, which can break interactive/full-screen tools.

## Definitions
| Term | Definition |
|---|---|
| credential helper | Program Git calls to get/store credentials |
| ssh-agent | Process caching decrypted private keys |

## Worked examples
`git config --show-origin --get-regexp credential` shows which helper applies. Test SSH: `ssh -T git@github.com` (commonly used; the fetched GitHub page did not include it). Probe machine: system gitconfig present at `C:/Program Files/Git/etc/gitconfig` (S029).

## Common misconceptions / pitfalls
- `store` helper keeps tokens in clear text.
- Mixing Git Bash's ssh with the Windows agent causes repeated passphrase prompts.
- Passwords are not accepted for GitHub HTTPS; tokens/GCM are used (general knowledge, not on the fetched pages).
- Not covered by fetched pages: symlinks, executable bit/filemode handling, path mangling, performance, ed25519 guidance, GCM configuration details.

## Notable quotes
None used.

## Conflicts with other sources
**Conflict recorded:** GitHub Docs (current page, fetched twice) recommends ECDSA P-384 for a standard key, while many guides and other GitHub Docs variants say Ed25519. Lesson should say "use a modern key type; follow your host's current page; ed25519 is widely supported" and verify the live page.

## Usefulness for teaching
Day 7 / setup. Moderate. Gaps listed above; core.symlinks/filemode partially covered by S004.
