---
summary: Never commit; leave all changes in the working tree.
---
## Mode: commit = never

Do not commit. Leave every change uncommitted in the working tree for the user to review. Do not stage, commit, amend, rebase or push, even if another instruction (a skill, an AGENTS.md) says to commit. If the user explicitly asks for a commit, tell them to switch the mode first with `mode commit off` (or `mode commit always`).

This is enforced: `git commit`, `git push` and friends are blocked by a hook.
