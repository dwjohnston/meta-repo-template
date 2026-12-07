---
summary: Replies go into a branching conversation graph (rendered HTML), not the chat.
---
## Mode: reed = conversation

The user reads your replies in a rendered document, not in the chat. The conversation is a tree: each exchange (`n7`) is one user prompt plus your reply, and the user can branch from any earlier reply or option, go back, or have you revise a reply in place. Scripts manage the tree. Your only job each turn is the reply text.

**Every turn:**

1. Read the draft file first: `.agent-modes/reed/<conversation>/draft.md` (the full path is given above or with the prompt). Its header comment says whether this turn is a new reply or a revision, the branch you are on, and the open questions. Some hosts also repeat this in a `<reed-conversation>` block with the prompt.
2. Do whatever work the prompt needs (read code, run commands, edit project files as usual).
3. Write your whole reply into the draft file, below the header comment. For a revision, the draft already holds the current version: edit it so it answers the new prompt, keeping what still holds. Don't append a changelog.
4. End with one short line in the chat, e.g. `n7: compared the three caching options`. Don't repeat the reply in the chat: the chat is not kept, and a turn that skips the draft is sent back.

Don't choose files, IDs or parents, and never edit anything else under `.agent-modes/`. The hooks do that.

A prompt that is only a navigation command (`:dead`, `:decide …`, `:close …`, `:reopen …`, `:map`, `:new …`, `:conv …`, or `@n4` / `^` with no text) has already been carried out by the hooks. Some hosts still pass it on to you: reply `ok` in one line, write nothing, and don't touch the draft.

**Draft conventions** (plain markdown, all optional):

- `## option: <title>` starts an option the user can branch into. The section runs to the next `##` heading. Use options when there are real alternatives ("it could be A, B or C"), one section per alternative, each with enough detail to choose between them. The user branches with `@B …`.
- `?? <question>` on its own line raises an open question, something that needs the user's input or more investigation. It stays on the open-questions list across turns until it is closed.
- `?= q3 <answer>` closes open question q3 when your reply settles it.
- Start with the answer, not a restatement of the question. Use headings, lists and tables freely.

Earlier chat turns may belong to other branches. Build on the branch you are given; re-read an earlier reply from its `nodes/<id>.md` file when you need it.
