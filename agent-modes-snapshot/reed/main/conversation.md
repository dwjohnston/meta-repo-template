# reed · main

**Focus:** [n3](#n3) › [n28](#n28) › [n29](#n29) › [n36](#n36) › [n37](#n37) · 14 open questions

<span style="color:#8b5cf6">**▶ Active branch ends at [n37](#n37)**</span> · `:end` jumps there

## Open questions

- ❓ **q3** After a revision, should the focus return to where it was (e.g. back to n15/n16) rather than stay on the revised node? — from [n17](#n17) · `:close q3 …`
- ❓ **q4** Should `@17` be accepted as shorthand for `@n17`? — from [n19](#n19) · `:close q4 …`
- ❓ **q6** For sub-sections (2), should every `##` heading in a reply be a section, or only ones the agent marks explicitly? — from [n21](#n21) · `:close q6 …`
- ❓ **q7** Should freezing (4) last until `:unfreeze`, or end on its own when you use any other prefix? — from [n21](#n21) · `:close q7 …`
- ❓ **q8** For mode sessions (5), should a new chat session join the project's current conversation automatically, or ask which one to join? — from [n21](#n21) · `:close q8 …`
- ❓ **q10** Should folding become its own flag, separate from status, with dead/superseded nodes starting out folded? Then `:unfold` works on dead nodes too. — from [n24](#n24) · `:close q10 …`
- ❓ **q11** Which name: `:delete! n12`, `:prune n12`, or `:delete n12..`? — from [n25](#n25) · `:close q11 …`
- ❓ **q12** Use the same emoji set in the HTML view's pills too, so `/mode` and the view match? — from [n26](#n26) · `:close q12 …`
- ❓ **q13** Once commit is gone, drop the axis layer (`mode on`/`mode off`, maybe rename the tool to `reed`), or keep `mode reed …` in case more axes come? — from [n3](#n3) · `:close q13 …`
- ❓ **q15** Default format: `html` (the richer view you're asking for) or `markdown`? — from [n28](#n28) · `:close q15 …`
- ❓ **q16** For `commit always`: move conversations to a tracked folder (`.reed/`), or narrow `.agent-modes/.gitignore`? — from [n28](#n28) · `:close q16 …`
- ❓ **q17** Name the whole tool, or only the conversation feature (with `mode` staying as the umbrella)? — from [n29](#n29) · `:close q17 …`
- ❓ **q21** Should the current focus join the stage on its own, as in option A of n33, so the stage follows you as you move? Right now it shows only what you name. — from [n34](#n34) · `:close q21 …`
- ❓ **q23** Rename now (tool, folder, skill), or leave it until q13 and q17 are settled? — from [n36](#n36) · `:close q23 …`

<details><summary>Closed questions (8)</summary>

- ~~**q2**~~ Should a long thread inside a branch column be collapsed (for example, only the first and last nodes shown) to keep the columns short? — ✓ Not needed for now. The wrap layout keeps short branches compact beside the long one. ([n14](#n14))
- ~~**q5**~~ When a turn is interrupted after the draft was partly written, should the partial reply be dropped, kept but marked "interrupted", or kept as-is (current)? — ✓ Keep the current behaviour. You said what happened was fine. ([n20](#n20))
- ~~**q9**~~ Shorten the open questions in the view (as above, which needs a short title for each question), or just cut them to one line? — ✓ Cut to one line for now; short titles can come later. ([n27](#n27))
- ~~**q14**~~ Where does commit behaviour go instead: the existing `git-always-commit` skill, or nowhere? — ✓ Commit modes stay, but they're about the conversation files only. Commits outside the conversation are not this tool's job. ([n28](#n28))
- ~~**q18**~~ Should `:wide` also be an option for every node by default (an axis, `width: full`), or is per-node enough? — ✓ Replaced by :focus; :wide is gone. ([n31](#n31))
- ~~**q19**~~ Keep `:focus` for side-by-side and rename the current-node "focus" (e.g. to "here"), or call this one `:compare` / `:pin`? — ✓ Rename the side-by-side command to `:pin`; "focus" keeps meaning the current node. ([n33](#n33))
- ~~**q20**~~ Should I rename the current-node idea instead (e.g. "here" or "cursor"), or rename the side-by-side command? — ✓ Same as q19. ([n33](#n33))
- ~~**q22**~~ Should the name describe the shape (fork, trail) or the feeling (wander, catwalk)? — ✓ Shape: a fork, with "pad" for the scratch space. ([n36](#n36))

</details>

## Conversation

<div id="n3" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0;box-shadow:-5px 0 0 #8b5cf6">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n3 …</code> <code>@n3= …</code> <code>:dead n3</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n3</span><span style="font-size:11px;border:1px solid rgba(127,127,127,.9);color:rgba(127,127,127,.9);border-radius:10px;padding:0 7px;margin-left:6px">rev 1</span><div style="margin-top:4px;font-style:italic">We&#39;re just having a sample conversation. <br><br>Can you give me a kind of help display for this mode tool we&#39;ve got?<br><br>↻ We are going to remove the commit mode stuff out of this tool. <br><br>This tool is just for the edit in place conversation thing</div></div>

# `mode`: quick help

`mode` is only for the **edit-in-place conversation** (reed). Commit modes are being taken out of this tool. The plan is below, and none of it is done yet.

State lives in the gitignored `.agent-modes/`. Hooks enforce it, and changes reach running sessions on their next prompt.

## Basics

| Command | What it does |
|---|---|
| `mode` | Show the status: the focus, the active end, open questions |
| `mode reed conversation` | Turn conversation mode on |
| `mode reed off` / `mode off` | Turn it off |
| `mode reed view` | Path of the rendered conversation |

## Navigation

Type these as a prompt, or run them as `mode reed …` to skip a model turn.

| Command | What it does |
|---|---|
| *(plain text)* | New reply under the focus |
| `= …` / `@n4= …` | Revise the focus / n4 in place |
| `@n4 …` / `@B …` | Reply under n4 / under option B of the focus |
| `@n4` / `^` alone | Just move the focus |
| `:dead n4` | Mark a dead end |
| `:decide n4b [note]` | Choose an option |
| `:close q2 [note]` / `:reopen q2` | Close or reopen a question, or clear a status |
| `:delete [id]` | Delete a leaf reply (default: the newest) |
| `:splice n12` | Remove a mid-chain reply; its child moves up |
| `:end` / `:active [id]` | Jump to the end of the active branch / set it |
| `:map` | Show where you are |
| `:new name` / `:conv name` | Start / switch to a conversation |

## Plan: remove commit modes

| Where (`meta2/modes`) | Change |
|---|---|
| `catalog/commit/` | Delete the axis |
| `src/commit.ts` | Delete |
| `src/hooks.ts` | Drop the commit deny (PreToolUse) and the once-per-turn commit nag (Stop). The touched-files tracking goes too, if nothing else uses it. |
| `src/state.ts`, `src/cli.ts` | Drop commit from state and status. Old `state.json` files with `commit` set are ignored. |
| `test/modes.test.ts` | Remove the "commit modes" tests |
| `README.md`, `skills/.../mode/SKILL.md` | Remove commit from the docs and from the skill's description ("commit always/never") |

Then decide whether to keep the axis layer. With one axis left, `mode reed conversation` could become plain `mode on` / `mode off`, and the catalog could shrink to a single file.

❓ **q13** Once commit is gone, drop the axis layer (`mode on`/`mode off`, maybe rename the tool to `reed`), or keep `mode reed …` in case more axes come?
❓ **q14** Where does commit behaviour go instead: the existing `git-always-commit` skill, or nowhere?

<details style="opacity:.65"><summary>also said in chat</summary>

n3 revised: the quick help now covers only the edit-in-place conversation, including the newer commands (`:delete`, `:splice`, `:end`, `:active`). It also has a plan for removing commit modes, listing each file to change. Nothing is removed yet. Two questions are open in n3:

- Once commit modes are gone, should the axis layer go too (`mode on` / `mode off`)?
- Should commit behaviour move to the existing `git-always-commit` skill, or be dropped?

</details>

<details style="opacity:.65"><summary>1 earlier version(s)</summary>

**rev 0**

# `mode` — quick help

Agent modes are per-project settings (kept in the gitignored `.agent-modes/`). Hooks enforce them; changes reach running sessions on their next prompt.

## Basics

| Command | What it does |
|---|---|
| `mode` | Show the current modes for this project |
| `mode list` | Every axis and its values |
| `mode <axis> <value>` | Set one axis, e.g. `mode commit never` |
| `mode <axis> off` | Turn one axis off |
| `mode off` | Turn every mode off |

## Axes

| Axis | Value | Meaning |
|---|---|---|
| **commit** | `always` | Agent commits every change before ending its turn |
| | `never` | Agent never commits; changes stay in the working tree |
| | `off` | Default, no rule |
| **reed** | `conversation` | Replies go into a branching conversation graph (rendered HTML), not the chat |
| | `off` | Default, normal chat replies |

## Reed conversation commands

Run these with `mode reed …` to navigate without spending a model turn, or type them as a prompt.

| Command | What it does |
|---|---|
| `mode reed view` | Path of the rendered conversation (open in markdown preview) |
| `@n3` | Move focus to node n3 (add text to branch from it) |
| `@B …` | Branch into option B of the current reply |
| `^` | Go up to the parent node |
| `:dead n4` | Mark a branch as a dead end |
| `:decide …` | Record a decision |
| `:close q2 done` / `:reopen q2` | Close or reopen an open question |
| `:new topic-b` | Start a new conversation |
| `:conv main` | Switch to another conversation |
| `:map` | Show the conversation tree |

## Current state

- **commit**: off
- **reed**: conversation (`main`, focus at n3, no open questions)

</details>

</div>

<div style="float:left;width:340px;max-width:45%;margin-right:16px">

<div style="border-left:2px dashed rgba(127,127,127,.35);padding-left:10px;margin-bottom:10px">

<div style="font-size:12px;opacity:.65">branch 1 of 2 from n3</div>

<div id="n8" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n8 …</code> <code>@n8= …</code> <code>:dead n8</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n8</span><span style="font-size:11px;border:1px solid rgba(127,127,127,.9);color:rgba(127,127,127,.9);border-radius:10px;padding:0 7px;margin-left:6px">rev 2</span><div style="margin-top:4px;font-style:italic">Ok, this is working pretty well. What features exist in the conversation mode as designed currently?<br><br>↻ there needs to be a command to delete last reply <br><br>Also, some of marker to say which is the &#39;active branch&#39; even if we are currently revising back. Activie branch right now would be the one that goes to n15. <br><br>And then special command that &#39;jump to end of active branch&#39;<br><br>↻ &gt;New. Make a node the end of the active branch (default: the focus)<br><br>This wording is confusing.</div></div>

?= q1 Yes. You said it's working pretty well.

Here's what conversation mode does as currently designed, grouped by who does what.

### The tree

| Node | What it is | How it's made |
|---|---|---|
| `n7` **exchange** | Your prompt plus my reply | Every prompt you send |
| `n7b` **option** | An alternative inside a reply, which you can branch into | I write `## option: <title>` |
| `q3` **open question** | Listed at the top until it's closed | I write `?? …`. It's closed by my `?= q3 …` or your `:close q3` |
| **decision** | An option you chose. Its siblings become *explored* | Your `:decide n7b` |

Statuses: `open` · `explored` · `dead` (folded away) · `decided` · `superseded`. A superseded option is one a revision dropped after it already had follow-ups.

### Steering, from your side

| Prefix | Effect |
|---|---|
| *(none)* | Carry on under the focus |
| `@n4 …` / `@n4b …` | Reply under that exchange or option |
| `@B …` | Reply under option B of the focused reply |
| `= …` / `@n4= …` | **Revise in place.** Same node, rev+1, old versions kept and folded |
| `^ …` / `^^ …` | Go back to the parent or grandparent and reply there |
| `@n4`, `^` alone | Move the focus only. No model turn |
| `:dead [id]` | Dead end. It folds away and the focus steps back |
| `:decide n4b [note]` | Choose an option |
| `:close q3 [note]` / `:reopen <id>` | Close a question / clear a status |
| `:new <name>` / `:conv <name>` | Start or switch to a separate conversation |
| `:delete [id]` | **New.** Delete a reply nothing has been built on. With no id it deletes the newest reply. Its options and questions go with it, and questions it closed reopen. Ids are never reused |
| `:end` | **New.** Jump the focus to the end of the active branch |
| `:active [id]` | **New.** Switch the active branch to the thread that ends at this reply, so `:end` jumps there. With no id, it uses the reply you're on |
| `:map` | Print the focus, the active branch and the open questions |

Navigation-only commands are carried out by the hook and blocked, so they cost no model turn. The same commands work from a terminal, for example `mode reed :dead n4`.

### The active branch (new)

The **active branch** is the thread you're actually pursuing. It runs from the root to its **active end**, which is the newest reply.

- Revising further back (`@n11= …`) or moving the focus doesn't change it. So after a detour, `:end` takes you straight back.
- A new reply anywhere becomes the new active end. That includes a branch started with `@n9 …`, which is usually what you want.
- To switch to a different thread, use `:active <id>` with the reply that thread ends at. For example, `:active n15` makes the joke thread the one `:end` goes to. To remove a stray reply, use `:delete`.
- In the view, the active branch has a **violet edge** on its boxes and its end carries a `▶ active end` pill. The header says where it ends.
- At a fork, the active branch is the one that flows down the page, so the layout holds still while you revise elsewhere.

**Right now the active branch ends at n17**, the newest reply, which went under n8. To make the joke thread active again, run `:active n15`.

### What the scripts guarantee

- I only ever write `draft.md`. The hooks choose the id and parent. For a revision they prefill the current version. Option letters stay stable across revisions.
- **Nothing is lost to the chat:**
  - If I skip the draft, my stop is refused once. A second skip saves the chat reply as the node.
  - A long chat message next to a draft is kept on the node as "also said in chat".
- **Validation:** a malformed draft is sent back once with the exact error, for example `?= q9` when there's no q9.
- **Small context:** each turn I'm only told the draft path, the task, the branch path and the open questions. Earlier replies are in `nodes/<id>.md` if I need them.
- **Write protection:** I can't edit anything under `.agent-modes/` except the draft.
- **Event log:** every operation is appended to `events.jsonl`.

### The view

`conversation.md`, as styled in n7:

- a box per exchange and an indented card per option
- the focus in blue and the active branch in violet
- dead ends folded
- at a fork, the side branches in a column on the left, with the active branch wrapping around them (n14)
- the copyable prefixes on each node

### Hosts

Claude Code gets everything. Copilot has the same tree, but its prompt hook output is dropped, so:

- context arrives on the next tool call instead
- navigation-only prompts still reach the agent, which replies `ok`

### Known gaps

- **Shared state across sessions** (from n5): one focus, one pending exchange and one draft per project.
- **Stale README:** the "Viewing" section still mentions the old HTML page's sidebar, self-reload and scroll-to-focus.
- **Breadcrumb:** the focus breadcrumb at the top shows ids only.
- **Focus after a revision** stays on the revised node, so an unprefixed prompt afterwards lands under it (that's how n17 happened, q3).
- **`=text` without a space** is read as a plain prompt, not a revision (n16).

<details style="opacity:.65"><summary>also said in chat</summary>

I revised n8 again. The `:active` entry now reads: "Switch the active branch to the thread that ends at this reply, so `:end` jumps there. With no id, it uses the reply you're on." I put the same wording in the prefix list at the bottom of `conversation.md`.

I also changed the note in n8 about where the active branch ends. It said n16, but it's actually n17 now. And I added "the focus stays on a revised node" to the list of known gaps, since that's how n17 ended up under n8.

</details>

<details style="opacity:.65"><summary>2 earlier version(s)</summary>

**rev 0**

?= q1 Yes. You said it's working pretty well.

Here's what conversation mode does as currently designed, grouped by who does what.

### The tree

| Node | What it is | How it's made |
|---|---|---|
| `n7` **exchange** | Your prompt plus my reply | Every prompt you send |
| `n7b` **option** | An alternative inside a reply, which you can branch into | I write `## option: <title>` |
| `q3` **open question** | Listed at the top until it's closed | I write `?? …`. It's closed by my `?= q3 …` or your `:close q3` |
| **decision** | An option you chose. Its siblings become *explored* | Your `:decide n7b` |

Statuses: `open` · `explored` · `dead` (folded away) · `decided` · `superseded`. A superseded option is one a revision dropped after it already had follow-ups.

### Steering, from your side

| Prefix | Effect |
|---|---|
| *(none)* | Carry on under the focus |
| `@n4 …` / `@n4b …` | Reply under that exchange or option |
| `@B …` | Reply under option B of the focused reply |
| `= …` / `@n4= …` | **Revise in place.** Same node, rev+1, old versions kept and folded |
| `^ …` / `^^ …` | Go back to the parent or grandparent and reply there |
| `@n4`, `^` alone | Move the focus only. No model turn |
| `:dead [id]` | Dead end. It folds away and the focus steps back |
| `:decide n4b [note]` | Choose an option |
| `:close q3 [note]` / `:reopen <id>` | Close a question / clear a status |
| `:new <name>` / `:conv <name>` | Start or switch to a separate conversation |
| `:map` | Print the focus and open questions |

Navigation-only commands are carried out by the hook and blocked, so they cost no model turn. The same commands work from a terminal, for example `mode reed :dead n4`.

### What the scripts guarantee

- I only ever write `draft.md`. The hooks choose the id and parent. For a revision they prefill the current version. Option letters stay stable across revisions.
- **Nothing is lost to the chat:**
  - If I skip the draft, my stop is refused once. A second skip saves the chat reply as the node.
  - A long chat message next to a draft is kept on the node as "also said in chat".
- **Validation:** a malformed draft is sent back once with the exact error, for example `?= q9` when there's no q9.
- **Small context:** each turn I'm only told the draft path, the task, the branch path and the open questions. Earlier replies are in `nodes/<id>.md` if I need them.
- **Write protection:** I can't edit anything under `.agent-modes/` except the draft.
- **Event log:** every operation is appended to `events.jsonl`.

### The view

`conversation.md`, as styled in n7: a box per exchange, option cards, the focus in blue, dead ends folded, branches with a dashed rule, and the copyable prefixes on each node.

### Hosts

Claude Code gets everything. Copilot has the same tree, but its prompt hook output is dropped, so:

- context arrives on the next tool call instead
- navigation-only prompts still reach the agent, which replies `ok`

### Known gaps

- **Shared state across sessions** (from n5): one focus, one pending exchange and one draft per project.
- **Stale README:** the "Viewing" section still mentions the old HTML page's sidebar, self-reload and scroll-to-focus.
- **Breadcrumb:** the focus breadcrumb at the top shows ids only.

---

**rev 1**

?= q1 Yes. You said it's working pretty well.

Here's what conversation mode does as currently designed, grouped by who does what.

### The tree

| Node | What it is | How it's made |
|---|---|---|
| `n7` **exchange** | Your prompt plus my reply | Every prompt you send |
| `n7b` **option** | An alternative inside a reply, which you can branch into | I write `## option: <title>` |
| `q3` **open question** | Listed at the top until it's closed | I write `?? …`. It's closed by my `?= q3 …` or your `:close q3` |
| **decision** | An option you chose. Its siblings become *explored* | Your `:decide n7b` |

Statuses: `open` · `explored` · `dead` (folded away) · `decided` · `superseded`. A superseded option is one a revision dropped after it already had follow-ups.

### Steering, from your side

| Prefix | Effect |
|---|---|
| *(none)* | Carry on under the focus |
| `@n4 …` / `@n4b …` | Reply under that exchange or option |
| `@B …` | Reply under option B of the focused reply |
| `= …` / `@n4= …` | **Revise in place.** Same node, rev+1, old versions kept and folded |
| `^ …` / `^^ …` | Go back to the parent or grandparent and reply there |
| `@n4`, `^` alone | Move the focus only. No model turn |
| `:dead [id]` | Dead end. It folds away and the focus steps back |
| `:decide n4b [note]` | Choose an option |
| `:close q3 [note]` / `:reopen <id>` | Close a question / clear a status |
| `:new <name>` / `:conv <name>` | Start or switch to a separate conversation |
| `:delete [id]` | **New.** Delete a reply nothing has been built on. With no id it deletes the newest reply. Its options and questions go with it, and questions it closed reopen. Ids are never reused |
| `:end` | **New.** Jump the focus to the end of the active branch |
| `:active [id]` | **New.** Make a node the end of the active branch (default: the focus) |
| `:map` | Print the focus, the active branch and the open questions |

Navigation-only commands are carried out by the hook and blocked, so they cost no model turn. The same commands work from a terminal, for example `mode reed :dead n4`.

### The active branch (new)

The **active branch** is the thread you're actually pursuing. It runs from the root to its **active end**, which is the newest reply.

- Revising further back (`@n11= …`) or moving the focus doesn't change it. So after a detour, `:end` takes you straight back.
- A new reply anywhere becomes the new active end. That includes a branch started with `@n9 …`, which is usually what you want.
- To correct it, use `:active <id>`. To remove a stray reply, use `:delete`.
- In the view, the active branch has a **violet edge** on its boxes and its end carries a `▶ active end` pill. The header says where it ends.
- At a fork, the active branch is the one that flows down the page, so the layout holds still while you revise elsewhere.

**Right now the active end is n16, not n15.** n16 was the accidental `=add` reply and it's the newest. `:delete n16` fixes that: after the delete, the active end falls back to the newest remaining reply, n15. `:active n15` would also work and keep n16.

### What the scripts guarantee

- I only ever write `draft.md`. The hooks choose the id and parent. For a revision they prefill the current version. Option letters stay stable across revisions.
- **Nothing is lost to the chat:**
  - If I skip the draft, my stop is refused once. A second skip saves the chat reply as the node.
  - A long chat message next to a draft is kept on the node as "also said in chat".
- **Validation:** a malformed draft is sent back once with the exact error, for example `?= q9` when there's no q9.
- **Small context:** each turn I'm only told the draft path, the task, the branch path and the open questions. Earlier replies are in `nodes/<id>.md` if I need them.
- **Write protection:** I can't edit anything under `.agent-modes/` except the draft.
- **Event log:** every operation is appended to `events.jsonl`.

### The view

`conversation.md`, as styled in n7:

- a box per exchange and an indented card per option
- the focus in blue and the active branch in violet
- dead ends folded
- at a fork, the side branches in a column on the left, with the active branch wrapping around them (n14)
- the copyable prefixes on each node

### Hosts

Claude Code gets everything. Copilot has the same tree, but its prompt hook output is dropped, so:

- context arrives on the next tool call instead
- navigation-only prompts still reach the agent, which replies `ok`

### Known gaps

- **Shared state across sessions** (from n5): one focus, one pending exchange and one draft per project.
- **Stale README:** the "Viewing" section still mentions the old HTML page's sidebar, self-reload and scroll-to-focus.
- **Breadcrumb:** the focus breadcrumb at the top shows ids only.
- **`=text` without a space** is read as a plain prompt, not a revision (n16).

</details>

</div>

<div style="float:left;width:340px;max-width:45%;margin-right:16px">

<div style="border-left:2px dashed rgba(127,127,127,.35);padding-left:10px;margin-bottom:10px">

<div style="font-size:12px;opacity:.65">branch 2 of 3 from n8</div>

<details style="opacity:.55;margin:2px 0;font-size:12px"><summary style="cursor:pointer;padding:1px 0">💀 <code>n17</code> If I make a node :dead it should fold away all of its repli… · <i>dead end</i> · +2 replies</summary>

<div id="n17" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n17 …</code> <code>@n17= …</code> <code>:dead n17</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n17</span><span style="font-size:11px;border:1px solid rgba(127,127,127,.9);color:rgba(127,127,127,.9);border-radius:10px;padding:0 7px;margin-left:6px">dead end</span><div style="margin-top:4px;font-style:italic">If I make a node `:dead` it should fold away all of its replies<br><br>Also, make the folded nodes more compact.</div></div>

Both are done.

**`:dead` folds the whole subtree.** Before, only the dead node folded and its replies still showed below it. Now the fold holds the node and every reply built on it, including side branches and options. Expanding it shows the subtree as it was.

**Folded nodes are now one compact line:**

> 💀 `n9` Two sessions walk into a bar… · *dead end* · +4 replies

- 12px text, dimmed, almost no margin, and no box until you open it.
- 💀 marks a dead end and ↺ marks a superseded option.
- "+N replies" counts what's hidden underneath.

Changed file: `meta2/modes/src/reed/render.ts`. There's a new test, and all 35 tests pass.

**Note:** this message had no prefix, so it went under the focus. The focus was still n8 after the revision, so this reply became n17, under n8. As the newest reply, n17 is now the **active end**, not n15. If you want n15 back as the end of the active branch:

- `:active n15` keeps this reply and moves the active end back.
- `:end` will then take you to n15.

That's a bit of a trap. Maybe a revision (`@n8= …`) should leave the focus where it was instead of moving it to the revised node?

❓ **q3** After a revision, should the focus return to where it was (e.g. back to n15/n16) rather than stay on the revised node?

<details style="opacity:.65"><summary>also said in chat</summary>

Both changes are in and all 35 tests pass. Nothing is committed.

- **`:dead` now folds the whole subtree.** The dead node and every reply built on it go into one fold, and expanding it shows them as they were.
- **Folded nodes are now one compact line.** Example: `💀 n9 Two sessions… · dead end · +4 replies`. It uses small, dimmed text and has no box until you open it.

Because your message had no prefix, it was filed under n8, where the focus was left after the n8 revision. So this reply is n17, and it is now the end of the active branch instead of n15. `:active n15` moves it back.

Should the focus go back to where it was after a revision like `@n8= …`, instead of staying on the revised node? That would avoid this.

</details>

</div>

<div id="n19" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n19 …</code> <code>@n19= …</code> <code>:dead n19</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n19</span><div style="margin-top:4px;font-style:italic">@17 I think I got it into a buggy state by pressing esc as the agent was composigni it&#39;s reply, does n18 exist or not?</div></div>

**n18 doesn't exist.** It was created and then cleanly dropped, and the state isn't broken. From `events.jsonl`:

| Time | Event |
|---|---|
| 05:24:05 | `prompt n18` under n17: your message before you pressed Esc |
| 05:24:33 | `abandon`: the next hook run found n18's draft never written, so it deleted the empty node and moved the focus back to n17 |
| 05:25:29 | `prompt n19` under n17: this message |

This is the designed behaviour for an interrupted turn: an exchange with no reply is dropped rather than left as a hole. Ids are never reused, so the numbering just skips 18. The graph has no n18 and no `nodes/n18.md`, and nothing is pending except this reply.

**Two rough edges this shows:**

1. **`@17` isn't a reference.** The parser only accepts `@n17`, so your `@17` was read as plain text. It happened to land under n17 anyway, because the abandon had put the focus back there. Accepting `@17` as `@n17` would be easy.
2. **Esc after I've started the draft keeps half a reply.** If you interrupt after I've begun writing, the next prompt ingests whatever is in the draft, which may be a half-written reply. Options:
   - drop it
   - keep it, marked "interrupted"
   - keep it as it is now

❓ **q4** Should `@17` be accepted as shorthand for `@n17`?
❓ **q5** When a turn is interrupted after the draft was partly written, should the partial reply be dropped, kept but marked "interrupted", or kept as-is (current)?

</div>

<div id="n20" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n20 …</code> <code>@n20= …</code> <code>:dead n20</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n20</span><div style="margin-top:4px;font-style:italic">I think what ended up happening was fine.</div></div>

Agreed, I'll leave interrupt handling as it is:

- An exchange with no reply is dropped.
- A partly written draft is kept as it is.
- Ids are never reused.

?= q5 Keep the current behaviour. You said what happened was fine.

q3 (where the focus goes after a revision) and q4 (`@17` as shorthand) are still open whenever you want to decide them.

</div>

</details>

</div>

<div style="border-left:2px dashed rgba(127,127,127,.35);padding-left:10px;margin-bottom:10px">

<div style="font-size:12px;opacity:.65">branch 3 of 3 from n8</div>

<div id="n21" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n21 …</code> <code>@n21= …</code> <code>:dead n21</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n21</span><span style="font-size:11px;border:1px solid rgba(127,127,127,.9);color:rgba(127,127,127,.9);border-radius:10px;padding:0 7px;margin-left:6px">rev 4</span><div style="margin-top:4px;font-style:italic">A todo list, don&#39;t act on anything: <br><br>1. Need to be able to delete multiple nodes, possibly by a range. I think if the range spans a conversation fork, then just error. <br><br>2. We want to be able to have &#39;sub sections&#39; in a node. <br><br>then <br><br>`:delete n9.1` kind of thing <br><br>3. Want to be able to collapse a node into a summary, but keep it &#39;alive&#39; <br><br>Agent should create a summary of the node and have the content of the node hidden away. <br><br>4. &#39;freeze on node&#39;<br><br>All replies are just edits on that one node.<br><br>↻ need a concept of &#39;mode sessions&#39;, for example this context window is currently getting a bit long and I need to restart it, how do I know which session we&#39;re in?<br><br>↻ need to be able to collapse the user prompt<br><br>↻ we need to have a version of delete (rebase?) that will delete the node and bring the others up. SHould error if it&#39;s a branch node.<br><br>↻ add a &#39;fold&#39; command that keeps it &#39;alive&#39; just collapse it</div></div>

Recorded. I haven't acted on any of it. The list is below, with a first sketch of each item so it's ready when you pick one up.

### Todo

**1. Delete several nodes at once, including a range**

- Sketch: `:delete n12..n15` deletes a straight run of replies, `:delete n12 n14` deletes a list, and the two can be mixed.
- A range must be one unbroken chain from parent to child. If any node in it has a branch leaving the range, it's an error, as you said.
- The deleted nodes go together, and ids are not reused.
- Same cleanup as now: questions raised in the range are removed, and questions it closed reopen.

**2. Sub-sections inside a node**

- Sketch: each `##` heading in a reply becomes an addressable section: `n9.1`, `n9.2`, and so on.
- `:delete n9.1` removes a section, and `@n9.2 …` replies about one section. Maybe also `@n9.2= …` to revise just that section.
- Needs care: options already use `## option:` headings, and the numbering has to stay stable when sections are added or removed. The letters for options have the same problem today.

**3. Collapse a node into a summary, keeping it alive**

- Sketch: `:summarize n9` asks me for a short summary of the node in one turn, written through the draft as usual. The view then shows the summary, with the full content folded underneath.
- Unlike `:dead`, the node stays active: you can still reply under it, it stays on the active branch and its questions stay open.
- When the branch is passed to me, I'd see the summary rather than the full text, so it also saves context.
- Possible extension: summarize a whole range into one node (pairs with item 1).

**3b. Fold a node (`:fold`)**

- Sketch: `:fold n9` collapses n9 in the view to a single line: its id and title, with a ▸ toggle to open it. No summary is written, and no model turn is needed.
- The node stays alive, unlike `:dead`. You can still reply under it, it stays on the active branch, and its questions stay open. Its children are not folded.
- `:unfold n9` reverses it. With no id, both act on the focus.
- It only changes the view. What I see of the branch is the same, so it saves no context. That is the difference from item 3.
- Stored as a `folded: true` flag on the node and rendered with `<details>`, like item 6.

**4. Freeze on a node**

- Sketch: `:freeze n8` makes every following prompt an in-place revision of n8, as if each started with `@n8=`. `:unfreeze` (or any explicit `@…` prefix) ends it.
- The view shows a 🔒 frozen marker on the node, and each prompt is added to its revision history.
- This fits the way we've been using n8 as a living feature list.

**5. Mode sessions: know which conversation a chat session belongs to**

*Right now, for your restart:* the conversation belongs to the **project**, not the chat session. `state.json` says the current conversation is `main`. A fresh Claude Code session started in `/workspace/persistence` picks up `main` automatically, and its session-start hook tells the new agent the draft path, the focus and the open questions. So you can restart safely and carry on here. `/mode` or `:map` will confirm where you are.

*What's missing:* there's no link between a chat session and a conversation. That's the root of the n5 bug, where two sessions wrote into one draft. You also can't see which session wrote which node.

- Sketch: each chat session is **bound** to a conversation the first time it prompts. Focus, the pending reply and the draft are kept per session (`reed/<conv>/sessions/<id>/draft.md`), and the tree stays shared.
- A new session joins the project's current conversation and starts at its **active end**, so a restart lands where you left off.
- Each node records which session wrote it. The view header shows `conversation main · session 3 (since 05:30)`, and a node can show a small session tag.
- `:sessions` lists the sessions on a conversation and when each was last active. `:attach <conv>` binds this session to a different conversation (today `:conv` does that for the whole project).
- Optional: name sessions (`:session reed-rework`) so the header reads better than an id.

**6. Collapse the user prompt**

- Sketch: in the rendered view, each node's prompt (your message) is folded by default to its first line, with a ▸ toggle to expand it. Long pastes no longer push the reply off screen.
- Short prompts (one line, under ~120 characters) show in full, with no toggle.
- The reply stays expanded. Item 3 (collapse to a summary) is the reply-side counterpart.
- Done with `<details>`/`<summary>` in the HTML, so it needs no script, and `conversation.md` stays as it is.

**7. Splice out a middle node (`:splice`)**, done in n23

- Today `:delete` only removes a leaf. It refuses a node that has replies under it.
- Sketch: `:splice n12` removes n12 and moves its one child up to n12's parent: n11 › n12 › n13 becomes n11 › n13. Ids are not renumbered.
- Error if n12 has more than one child, or has options someone has branched into. Splicing would have to pick which branch moves up.
- A leaf node is spliced the same way `:delete` removes it.
- Same cleanup as `:delete`: questions raised by n12 are removed, and questions it closed reopen.
- The child's prompt was written against n12's reply, so it may read oddly afterwards. The view could mark the moved node "(parent removed)".
- Name: I'd use `splice` rather than `rebase`, because nothing is replayed. Item 1's range delete could be built on this: splicing n12..n15 is the same as splicing each node in turn.

❓ **q8** For mode sessions (5), should a new chat session join the project's current conversation automatically, or ask which one to join?
❓ **q6** For sub-sections (2), should every `##` heading in a reply be a section, or only ones the agent marks explicitly?
❓ **q7** Should freezing (4) last until `:unfreeze`, or end on its own when you use any other prefix?

<details style="opacity:.65"><summary>also said in chat</summary>

n21 is revised with a fifth todo item, mode sessions.

You can restart safely. The conversation belongs to the project, not to the chat session. A new session started in `/workspace/persistence` picks up `main` on its own, and its startup hook gives the new agent the focus and the open questions. Type `/mode` or `:map` to see where you are.

The missing piece is a link between each chat session and a conversation. That gap also explains the n5 bug, where two sessions wrote into the same draft. I sketched a fix in n21 and added one open question: should a new session join the current conversation automatically, or ask which one to join?

</details>

<details style="opacity:.65"><summary>4 earlier version(s)</summary>

**rev 0**

Recorded. I haven't acted on any of it. The list is below, with a first sketch of each item so it's ready when you pick one up.

### Todo

**1. Delete several nodes at once, including a range**

- Sketch: `:delete n12..n15` deletes a straight run of replies, `:delete n12 n14` deletes a list, and the two can be mixed.
- A range must be one unbroken chain from parent to child. If any node in it has a branch leaving the range, it's an error, as you said.
- The deleted nodes go together, and ids are not reused.
- Same cleanup as now: questions raised in the range are removed, and questions it closed reopen.

**2. Sub-sections inside a node**

- Sketch: each `##` heading in a reply becomes an addressable section: `n9.1`, `n9.2`, and so on.
- `:delete n9.1` removes a section, and `@n9.2 …` replies about one section. Maybe also `@n9.2= …` to revise just that section.
- Needs care: options already use `## option:` headings, and the numbering has to stay stable when sections are added or removed. The letters for options have the same problem today.

**3. Collapse a node into a summary, keeping it alive**

- Sketch: `:summarize n9` asks me for a short summary of the node in one turn, written through the draft as usual. The view then shows the summary, with the full content folded underneath.
- Unlike `:dead`, the node stays active: you can still reply under it, it stays on the active branch and its questions stay open.
- When the branch is passed to me, I'd see the summary rather than the full text, so it also saves context.
- Possible extension: summarize a whole range into one node (pairs with item 1).

**4. Freeze on a node**

- Sketch: `:freeze n8` makes every following prompt an in-place revision of n8, as if each started with `@n8=`. `:unfreeze` (or any explicit `@…` prefix) ends it.
- The view shows a 🔒 frozen marker on the node, and each prompt is added to its revision history.
- This fits the way we've been using n8 as a living feature list.

?? For sub-sections (2), should every `##` heading in a reply be a section, or only ones the agent marks explicitly?
?? Should freezing (4) last until `:unfreeze`, or end on its own when you use any other prefix?

---

**rev 1**

Recorded. I haven't acted on any of it. The list is below, with a first sketch of each item so it's ready when you pick one up.

### Todo

**1. Delete several nodes at once, including a range**

- Sketch: `:delete n12..n15` deletes a straight run of replies, `:delete n12 n14` deletes a list, and the two can be mixed.
- A range must be one unbroken chain from parent to child. If any node in it has a branch leaving the range, it's an error, as you said.
- The deleted nodes go together, and ids are not reused.
- Same cleanup as now: questions raised in the range are removed, and questions it closed reopen.

**2. Sub-sections inside a node**

- Sketch: each `##` heading in a reply becomes an addressable section: `n9.1`, `n9.2`, and so on.
- `:delete n9.1` removes a section, and `@n9.2 …` replies about one section. Maybe also `@n9.2= …` to revise just that section.
- Needs care: options already use `## option:` headings, and the numbering has to stay stable when sections are added or removed. The letters for options have the same problem today.

**3. Collapse a node into a summary, keeping it alive**

- Sketch: `:summarize n9` asks me for a short summary of the node in one turn, written through the draft as usual. The view then shows the summary, with the full content folded underneath.
- Unlike `:dead`, the node stays active: you can still reply under it, it stays on the active branch and its questions stay open.
- When the branch is passed to me, I'd see the summary rather than the full text, so it also saves context.
- Possible extension: summarize a whole range into one node (pairs with item 1).

**4. Freeze on a node**

- Sketch: `:freeze n8` makes every following prompt an in-place revision of n8, as if each started with `@n8=`. `:unfreeze` (or any explicit `@…` prefix) ends it.
- The view shows a 🔒 frozen marker on the node, and each prompt is added to its revision history.
- This fits the way we've been using n8 as a living feature list.

**5. Mode sessions: know which conversation a chat session belongs to**

*Right now, for your restart:* the conversation belongs to the **project**, not the chat session. `state.json` says the current conversation is `main`. A fresh Claude Code session started in `/workspace/persistence` picks up `main` automatically, and its session-start hook tells the new agent the draft path, the focus and the open questions. So you can restart safely and carry on here. `/mode` or `:map` will confirm where you are.

*What's missing:* there's no link between a chat session and a conversation. That's the root of the n5 bug, where two sessions wrote into one draft. You also can't see which session wrote which node.

- Sketch: each chat session is **bound** to a conversation the first time it prompts. Focus, the pending reply and the draft are kept per session (`reed/<conv>/sessions/<id>/draft.md`), and the tree stays shared.
- A new session joins the project's current conversation and starts at its **active end**, so a restart lands where you left off.
- Each node records which session wrote it. The view header shows `conversation main · session 3 (since 05:30)`, and a node can show a small session tag.
- `:sessions` lists the sessions on a conversation and when each was last active. `:attach <conv>` binds this session to a different conversation (today `:conv` does that for the whole project).
- Optional: name sessions (`:session reed-rework`) so the header reads better than an id.

?? For mode sessions (5), should a new chat session join the project's current conversation automatically, or ask which one to join?
?? For sub-sections (2), should every `##` heading in a reply be a section, or only ones the agent marks explicitly?
?? Should freezing (4) last until `:unfreeze`, or end on its own when you use any other prefix?

---

**rev 2**

Recorded. I haven't acted on any of it. The list is below, with a first sketch of each item so it's ready when you pick one up.

### Todo

**1. Delete several nodes at once, including a range**

- Sketch: `:delete n12..n15` deletes a straight run of replies, `:delete n12 n14` deletes a list, and the two can be mixed.
- A range must be one unbroken chain from parent to child. If any node in it has a branch leaving the range, it's an error, as you said.
- The deleted nodes go together, and ids are not reused.
- Same cleanup as now: questions raised in the range are removed, and questions it closed reopen.

**2. Sub-sections inside a node**

- Sketch: each `##` heading in a reply becomes an addressable section: `n9.1`, `n9.2`, and so on.
- `:delete n9.1` removes a section, and `@n9.2 …` replies about one section. Maybe also `@n9.2= …` to revise just that section.
- Needs care: options already use `## option:` headings, and the numbering has to stay stable when sections are added or removed. The letters for options have the same problem today.

**3. Collapse a node into a summary, keeping it alive**

- Sketch: `:summarize n9` asks me for a short summary of the node in one turn, written through the draft as usual. The view then shows the summary, with the full content folded underneath.
- Unlike `:dead`, the node stays active: you can still reply under it, it stays on the active branch and its questions stay open.
- When the branch is passed to me, I'd see the summary rather than the full text, so it also saves context.
- Possible extension: summarize a whole range into one node (pairs with item 1).

**4. Freeze on a node**

- Sketch: `:freeze n8` makes every following prompt an in-place revision of n8, as if each started with `@n8=`. `:unfreeze` (or any explicit `@…` prefix) ends it.
- The view shows a 🔒 frozen marker on the node, and each prompt is added to its revision history.
- This fits the way we've been using n8 as a living feature list.

**5. Mode sessions: know which conversation a chat session belongs to**

*Right now, for your restart:* the conversation belongs to the **project**, not the chat session. `state.json` says the current conversation is `main`. A fresh Claude Code session started in `/workspace/persistence` picks up `main` automatically, and its session-start hook tells the new agent the draft path, the focus and the open questions. So you can restart safely and carry on here. `/mode` or `:map` will confirm where you are.

*What's missing:* there's no link between a chat session and a conversation. That's the root of the n5 bug, where two sessions wrote into one draft. You also can't see which session wrote which node.

- Sketch: each chat session is **bound** to a conversation the first time it prompts. Focus, the pending reply and the draft are kept per session (`reed/<conv>/sessions/<id>/draft.md`), and the tree stays shared.
- A new session joins the project's current conversation and starts at its **active end**, so a restart lands where you left off.
- Each node records which session wrote it. The view header shows `conversation main · session 3 (since 05:30)`, and a node can show a small session tag.
- `:sessions` lists the sessions on a conversation and when each was last active. `:attach <conv>` binds this session to a different conversation (today `:conv` does that for the whole project).
- Optional: name sessions (`:session reed-rework`) so the header reads better than an id.

**6. Collapse the user prompt**

- Sketch: in the rendered view, each node's prompt (your message) is folded by default to its first line, with a ▸ toggle to expand it. Long pastes no longer push the reply off screen.
- Short prompts (one line, under ~120 characters) show in full, with no toggle.
- The reply stays expanded. Item 3 (collapse to a summary) is the reply-side counterpart.
- Done with `<details>`/`<summary>` in the HTML, so it needs no script, and `conversation.md` stays as it is.

?? For mode sessions (5), should a new chat session join the project's current conversation automatically, or ask which one to join?
?? For sub-sections (2), should every `##` heading in a reply be a section, or only ones the agent marks explicitly?
?? Should freezing (4) last until `:unfreeze`, or end on its own when you use any other prefix?

---

**rev 3**

Recorded. I haven't acted on any of it. The list is below, with a first sketch of each item so it's ready when you pick one up.

### Todo

**1. Delete several nodes at once, including a range**

- Sketch: `:delete n12..n15` deletes a straight run of replies, `:delete n12 n14` deletes a list, and the two can be mixed.
- A range must be one unbroken chain from parent to child. If any node in it has a branch leaving the range, it's an error, as you said.
- The deleted nodes go together, and ids are not reused.
- Same cleanup as now: questions raised in the range are removed, and questions it closed reopen.

**2. Sub-sections inside a node**

- Sketch: each `##` heading in a reply becomes an addressable section: `n9.1`, `n9.2`, and so on.
- `:delete n9.1` removes a section, and `@n9.2 …` replies about one section. Maybe also `@n9.2= …` to revise just that section.
- Needs care: options already use `## option:` headings, and the numbering has to stay stable when sections are added or removed. The letters for options have the same problem today.

**3. Collapse a node into a summary, keeping it alive**

- Sketch: `:summarize n9` asks me for a short summary of the node in one turn, written through the draft as usual. The view then shows the summary, with the full content folded underneath.
- Unlike `:dead`, the node stays active: you can still reply under it, it stays on the active branch and its questions stay open.
- When the branch is passed to me, I'd see the summary rather than the full text, so it also saves context.
- Possible extension: summarize a whole range into one node (pairs with item 1).

**4. Freeze on a node**

- Sketch: `:freeze n8` makes every following prompt an in-place revision of n8, as if each started with `@n8=`. `:unfreeze` (or any explicit `@…` prefix) ends it.
- The view shows a 🔒 frozen marker on the node, and each prompt is added to its revision history.
- This fits the way we've been using n8 as a living feature list.

**5. Mode sessions: know which conversation a chat session belongs to**

*Right now, for your restart:* the conversation belongs to the **project**, not the chat session. `state.json` says the current conversation is `main`. A fresh Claude Code session started in `/workspace/persistence` picks up `main` automatically, and its session-start hook tells the new agent the draft path, the focus and the open questions. So you can restart safely and carry on here. `/mode` or `:map` will confirm where you are.

*What's missing:* there's no link between a chat session and a conversation. That's the root of the n5 bug, where two sessions wrote into one draft. You also can't see which session wrote which node.

- Sketch: each chat session is **bound** to a conversation the first time it prompts. Focus, the pending reply and the draft are kept per session (`reed/<conv>/sessions/<id>/draft.md`), and the tree stays shared.
- A new session joins the project's current conversation and starts at its **active end**, so a restart lands where you left off.
- Each node records which session wrote it. The view header shows `conversation main · session 3 (since 05:30)`, and a node can show a small session tag.
- `:sessions` lists the sessions on a conversation and when each was last active. `:attach <conv>` binds this session to a different conversation (today `:conv` does that for the whole project).
- Optional: name sessions (`:session reed-rework`) so the header reads better than an id.

**6. Collapse the user prompt**

- Sketch: in the rendered view, each node's prompt (your message) is folded by default to its first line, with a ▸ toggle to expand it. Long pastes no longer push the reply off screen.
- Short prompts (one line, under ~120 characters) show in full, with no toggle.
- The reply stays expanded. Item 3 (collapse to a summary) is the reply-side counterpart.
- Done with `<details>`/`<summary>` in the HTML, so it needs no script, and `conversation.md` stays as it is.

**7. Splice out a middle node (`:splice`)**

- Today `:delete` only removes a leaf. It refuses a node that has replies under it.
- Sketch: `:splice n12` removes n12 and moves its one child up to n12's parent: n11 › n12 › n13 becomes n11 › n13. Ids are not renumbered.
- Error if n12 has more than one child, or has options someone has branched into. Splicing would have to pick which branch moves up.
- A leaf node is spliced the same way `:delete` removes it.
- Same cleanup as `:delete`: questions raised by n12 are removed, and questions it closed reopen.
- The child's prompt was written against n12's reply, so it may read oddly afterwards. The view could mark the moved node "(parent removed)".
- Name: I'd use `splice` rather than `rebase`, because nothing is replayed. Item 1's range delete could be built on this: splicing n12..n15 is the same as splicing each node in turn.

?? For mode sessions (5), should a new chat session join the project's current conversation automatically, or ask which one to join?
?? For sub-sections (2), should every `##` heading in a reply be a section, or only ones the agent marks explicitly?
?? Should freezing (4) last until `:unfreeze`, or end on its own when you use any other prefix?

</details>

</div>

<div style="float:left;width:340px;max-width:45%;margin-right:16px">

<div style="border-left:2px dashed rgba(127,127,127,.35);padding-left:10px;margin-bottom:10px">

<div style="font-size:12px;opacity:.65">branch 2 of 2 from n21</div>

<div id="n24" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n24 …</code> <code>@n24= …</code> <code>:dead n24</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n24</span><div style="margin-top:4px;font-style:italic">Document the kinds of display a node can have here.</div></div>

A node's look is built from three things that combine: its **kind**, its **status**, and **markers** for where it sits. Some kinds of display are proposed but not built yet; each section marks which they are. It all comes from `meta2/modes/src/reed/render.ts`.

### 1. Kind

| Kind | Display |
|---|---|
| **Exchange** (a reply) | A box. The header has the id badge, the prompt and the tags, and the reply body is below it. The border is thin grey, or 2px blue when it has the focus. |
| **Option** (`## option:`) | Hangs off its exchange: indented, with a 4px coloured left edge (option colour, or green once decided) and a tinted background. Labelled "OPTION" plus its title. |

### 2. Status (a pill in the header)

| Status | Pill | Body |
|---|---|---|
| `open` | none | shown in full |
| `explored` | grey "explored" | shown in full |
| `decided` | green "decided" | shown in full |
| `dead` (`:dead`) | grey "dead end" | **folded**: one dim line, `💀 n12 title · dead end`, which also hides everything under it |
| `superseded` | grey "superseded" | **folded** the same way, with ↺ |

### 3. Position markers (can stack)

| Marker | Display |
|---|---|
| Focus | blue "◀ focus" pill, and a blue badge and border |
| Active end | violet "▶ active end" pill |
| On the active branch | violet bar down the left edge |
| Branch point | each child after the main one is shown as "branch k of n from nX". The main branch flows down the page and the others sit beside it. |
| Revised | rev count in the tags, and an "N earlier version(s)" fold at the bottom |
| Chat spill | an "also said in chat" fold, when the chat reply was long |

### 4. Proposed, not built

| Display | From | Effect |
|---|---|---|
| **Folded** (`:fold`) | n21 item 3b | Collapsed to one line like dead, but still alive: the node stays on the branch, its questions stay open, its children aren't hidden, and there's no grey or 💀 |
| **Summarised** (`:summarize`) | n21 item 3 | The summary is shown, with the full text folded underneath. I also see the summary instead of the full text. |
| **Prompt collapsed** | n21 item 6 | A long prompt folds to its first line. The reply stays open. |
| **Frozen** (`:freeze`) | n21 item 4 | 🔒 marker. Every prompt revises this node. |
| **Parent removed** | n23 | Marks a node that `:splice` moved up |

One thing to settle: today "fold" is a side effect of the dead/superseded status. With `:fold`, it would become its own flag, separate from status. Then a dead node could be unfolded to look at it, and a live one could be folded.

❓ **q10** Should folding become its own flag, separate from status, with dead/superseded nodes starting out folded? Then `:unfold` works on dead nodes too.

</div>

<div id="n25" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n25 …</code> <code>@n25= …</code> <code>:dead n25</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n25</span><div style="margin-top:4px;font-style:italic">@21= deleete needs to have a command that is &#39;delete this node and everything below it&#39;</div></div>

Your `@21=` wasn't recognised as a prefix, because only `@n21=` is (this is q4). So this became a new reply, n25 under n24, rather than a revision of n21. Below is the item as it would go in n21's todo list. To move it there, send `@n21= add item 8 from n25`, then `:delete n25`.

**8. Delete a node and everything below it (`:delete! n12`)**

- Sketch: `:delete! n12` removes n12, its options and every reply under it, on all branches. Plain `:delete` keeps refusing a node with replies, so a whole subtree can't go by accident.
- Name: `!` as in "force". Alternatives are `:prune n12` or `:delete n12..`. The `..` would pair with item 1's range syntax and read as "n12 onwards".
- Cleanup covers the whole subtree: questions raised anywhere in it are removed, questions it closed reopen, and decisions on its options go.
- The focus moves to n12's parent if it was inside the subtree. The active end does the same.
- The command's message lists what was removed, for example `deleted n12, n13, n14, n12a (4 nodes, 2 questions)`. It can't be undone today, so you should see what went.
- Refuse the root of the conversation, or ask for `:delete! n1 --all`, so that one keystroke can't wipe everything.
- Implementation: a post-order walk calling the existing removal code, about 20 lines plus tests.

❓ **q11** Which name: `:delete! n12`, `:prune n12`, or `:delete n12..`?

</div>

</div>

</div>

<div style="font-size:12px;opacity:.65">branch 1 of 2 from n21</div>

<div id="n22" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n22 …</code> <code>@n22= …</code> <code>:dead n22</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n22</span><div style="margin-top:4px;font-style:italic">can we pretty print what comes back from the UserPromptSubmit? <br><br>It&#39;s currently ugly as<br><br>See @ugly-print.jpg</div></div>

Yes, but only by changing the text itself. Claude Code shows a blocked prompt's `reason` as plain dim italic text: no markdown, and colour codes aren't reliably honoured. So "pretty" here means layout. I haven't changed any code.

### Why it looks bad now

What you saw is `/mode` (status) run through the UserPromptSubmit hook (`modeCommand` in `src/hooks.ts`). Its status output adds the reed `sessionContext` (`src/reed/conversation.ts:250`), which was written for the agent, not for you:

- The **Focus** line is the whole breadcrumb from n2 to n21, with long quoted titles. It wraps over 7 lines.
- The **Draft** and **View** paths are long, and the Draft line includes "the only file you write for replies", which is an instruction meant for the agent.
- Open questions are cut at 120 characters, so they wrap and still end in "…".
- Claude Code adds "operation blocked by hook:" before the text and "Original prompt: /mode" after it. We can't remove those.

### Proposed layout

A separate human-facing version of the status, used only for `/mode` output. The agent keeps the full version.

```
mode · /workspace/persistence
  commit  off
  reed    conversation "main"

  at      n21  Recorded. I haven't acted on any of it…
          (8 above: n2 › n3 › n4 › n5 › n6 › n7 › n8)
  view    .agent-modes/reed/main/conversation.md

  open questions (5)
    q3  After a revision, should focus return to where it was?
    q4  Should @17 be accepted as shorthand for @n17?
    q6  Sub-sections: every ## heading, or only marked ones?
    q7  Freezing: until :unfreeze, or end on the next prefix?
    q8  New session: join the current conversation, or ask?
```

What changes:

- The breadcrumb shows only the focus node's title. Ancestors appear as ids only.
- Paths are relative to the project.
- The draft path is dropped, since you never write to it.
- Labels are aligned in one column, and each question takes one line, cut to fit about 70 columns.

<div id="n22a" style="border-left:4px solid #d97706;background:rgba(127,127,127,.10);border-radius:0 8px 8px 0;padding:6px 12px;margin:10px 0 10px 12px">

<div><span style="float:right;font-size:11px;opacity:.65"><code>@n22a …</code> <code>:dead n22a</code></span><span style="font:600 11px ui-monospace,monospace;background:#d97706;color:#fff;border-radius:4px;padding:1px 6px">n22a</span> <span style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;opacity:.65">option</span> <b>Human view only for `/mode`</b></div>

Add a `statusForHuman()` next to `sessionContext()`, and use it only in `/mode` output. Small change, and nothing the agent sees changes.

</div>

<div id="n22b" style="border-left:4px solid #d97706;background:rgba(127,127,127,.10);border-radius:0 8px 8px 0;padding:6px 12px;margin:10px 0 10px 12px">

<div><span style="float:right;font-size:11px;opacity:.65"><code>@n22b …</code> <code>:dead n22b</code></span><span style="font:600 11px ui-monospace,monospace;background:#d97706;color:#fff;border-radius:4px;padding:1px 6px">n22b</span> <span style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;opacity:.65">option</span> <b>Also trim the agent&#39;s context</b></div>

Use the same compact breadcrumb (ids plus the focus title) in the SessionStart and UserPromptSubmit context too. This saves tokens every turn. The risk is that the agent loses the titles of the branch it's on, but it can still read `nodes/<id>.md`.

?? Shorten the open questions in the view (as above, which needs a short title for each question), or just cut them to one line?

</div>

</div>

<div id="n26" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n26 …</code> <code>@n26= …</code> <code>:dead n26</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n26</span><div style="margin-top:4px;font-style:italic">I think adding some emoji will probably make things quite a lot better.</div></div>

Agreed. Emoji are one of the few things that survive that dim italic text, so they're the best way to add contrast. Here is n22's layout with an emoji at the start of each line. Nothing is changed yet.

```
🧭 mode · /workspace/persistence
  💾 commit   off
  🌿 reed     conversation "main"

  📍 at       n21  Recorded. I haven't acted on any of it…
              ↳ n2 › n3 › n7 › n8
  👁  view     .agent-modes/reed/main/conversation.md

  ❓ open questions (5)
    q3  After a revision, should focus return to where it was?
    q4  Should @17 be accepted as shorthand for @n17?
    q6  Sub-sections: every ## heading, or only marked ones?
    q7  Freezing: until :unfreeze, or end on the next prefix?
    q8  New session: join the current conversation, or ask?
```

### Ground rules

- Use **one emoji per line, at the start**, as a label rather than decoration. Lines without one, like the question rows, sit under a line that has one.
- Make each emoji **mean the same thing everywhere**. The same set can go in the HTML view: 📍 for focus is the "◀ focus" pill, 💀 is dead, ✅ is decided, ❓ is an open question. Then the terminal and the view match.
- Every mode gets one: 💾 for commit, 🌿 for reed. An unset mode shows a dim `·` instead.
- Command replies get them too: `✂️ n12 spliced out · 📍 n13`, `🗑 n25 deleted`, `💀 n9 marked dead`, `⚠️ n1 is a branch point: can't splice`.
- Watch the width: some terminals draw an emoji as one column, others as two. Put a space after each, and don't align anything that follows an emoji. The alignment above relies on that.

❓ **q12** Use the same emoji set in the HTML view's pills too, so `/mode` and the view match?

</div>

<div id="n27" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n27 …</code> <code>@n27= …</code> <code>:dead n27</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n27</span><div style="margin-top:4px;font-style:italic">implement the emoji status view</div></div>

The emoji status view is implemented and live. Type `/mode` to see it. All 39 tests pass, including a new one for this view. Nothing is committed, because commit mode is off.

### What `/mode` prints now

```
🧭 mode · /workspace/persistence
  · commit   off
  🌿 reed     conversation — Replies go into a branching conversation graph (rendered HTML), not the chat.
  🗂 conversation "main"
  📍 at       n27  implement the emoji status view
              ↳ n3 › n8 › n21 › n22 › n26
  👁 view     .agent-modes/reed/main/conversation.md

  ❓ open questions (9)
    q3  After a revision, should the focus return to where it was (e.g.…
    q4  Should @17 be accepted as shorthand for @n17?
    …
```

Claude Code still adds "operation blocked by hook:" above this and "Original prompt" below it. We can't change those.

### What changed

- **`src/cli.ts`**: the header line, and an emoji per mode (`AXIS_EMOJI`: 💾 commit, 🌿 reed, 🔧 for any other). A mode that is off shows a dim `·`.
- **`src/reed/conversation.ts`**: a new `humanStatus()` builds the conversation lines for you:
  - The focus shows as its id and title. Its ancestors show as ids only.
  - A `▶️ active` line appears only when the active end differs from the focus.
  - The view path is relative to the project. The draft path is gone.
  - Each open question takes one line, cut at 64 characters (q9, so cut rather than titled).
  - With no open questions it shows `✅ no open questions`.
- **The agent's context is unchanged**: `sessionContext()` still feeds the SessionStart hook with the full breadcrumb. This is option A from n22.
- **`test/modes.test.ts`**: a new "/mode status view" test.

### Not done

- The emoji aren't in other command replies yet (`✂️ spliced`, `⚠️ …`).
- The HTML view's pills don't use the same set yet. That's q12.
- The summary line for reed is still long. A shorter `summary` in `catalog/reed/conversation.md` would keep it on one line.

?= q9 Cut to one line for now; short titles can come later.

</div>

<div style="clear:both"></div>

</div>

</div>

<div style="font-size:12px;opacity:.65">branch 1 of 3 from n8</div>

<details style="opacity:.55;margin:2px 0;font-size:12px"><summary style="cursor:pointer;padding:1px 0">💀 <code>n9</code> Ok, tell me a joke · <i>dead end</i> · +7 replies</summary>

<div id="n9" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n9 …</code> <code>@n9= …</code> <code>:dead n9</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n9</span><span style="font-size:11px;border:1px solid rgba(127,127,127,.9);color:rgba(127,127,127,.9);border-radius:10px;padding:0 7px;margin-left:6px">dead end</span><div style="margin-top:4px;font-style:italic">Ok, tell me a joke</div></div>

Two sessions walk into a bar. The bartender says, "What'll it be?"

Both of them answer at once, and their orders end up as one drink, filed under somebody else's focus.

The bartender marks it `:dead` and steps back to the parent.

</div>

<div style="float:left;width:340px;max-width:45%;margin-right:16px">

<div style="border-left:2px dashed rgba(127,127,127,.35);padding-left:10px;margin-bottom:10px">

<div style="font-size:12px;opacity:.65">branch 1 of 2 from n9</div>

<details style="opacity:.55;margin:2px 0;font-size:12px"><summary style="cursor:pointer;padding:1px 0">💀 <code>n10</code> Tell me another joke · <i>dead end</i></summary>

<div id="n10" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n10 …</code> <code>@n10= …</code> <code>:dead n10</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n10</span><span style="font-size:11px;border:1px solid rgba(127,127,127,.9);color:rgba(127,127,127,.9);border-radius:10px;padding:0 7px;margin-left:6px">dead end</span><div style="margin-top:4px;font-style:italic">Tell me another joke</div></div>

I asked the conversation graph for relationship advice.

It said, "You can always go back to the parent with `^`. But if you really want to fix things, revise in place with `=`. Just know that I keep every old version."

</div>

</details>

</div>

</div>

<div style="font-size:12px;opacity:.65">branch 2 of 2 from n9</div>

<div id="n11" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n11 …</code> <code>@n11= …</code> <code>:dead n11</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n11</span><span style="font-size:11px;border:1px solid rgba(127,127,127,.9);color:rgba(127,127,127,.9);border-radius:10px;padding:0 7px;margin-left:6px">rev 1</span><div style="margin-top:4px;font-style:italic">Edit this, make joke really long winded.<br><br>↻ this joke is too long, make it shorter.</div></div>

> Note: `@n9` starts a new reply *under* n9, so this is a branch and n9 is unchanged. To rewrite n9 in place, use `@n9= …`.

Two Claude Code sessions walked into a bar called The Project Root. There was one stool, and one notepad labelled `draft.md`.

Both sat on the stool. The bartender, UserPromptSubmit, never asked for session IDs. He wrote both orders on the notepad, one under the other, as if the second were a follow-up to the first.

Each session drank the other's drink and assumed it was what it had ordered.

At closing time the Stop hook filed the notepad into `conversation.md` with a lovely rounded border.

"Ooof," said the user.

They marked the evening `:dead` and promised one notepad per session next time. That ticket is still open, but the borders look great.

<details style="opacity:.65"><summary>1 earlier version(s)</summary>

**rev 0**

> Note: `@n9` starts a new reply *under* n9, so this is a branch and n9 is unchanged. To rewrite n9 in place, use `@n9= …`.

It was a Tuesday evening in the dev container, the kind of Tuesday that feels like a Monday that's been told some bad news.

Two Claude Code sessions, both started in `/workspace/persistence` and neither aware of the other, wandered into a bar called The Project Root. It had one bartender, one stool and one notepad. The notepad was labelled `draft.md`. Nobody had ever thought to get a second notepad, because nobody had ever expected two customers.

The first session sat on the stool. The second session also sat on the stool. The stool, being a single shared file with no locking, accepted both of them without complaint. It was a very accommodating stool, and that turned out to be the problem.

"What'll it be?" asked the bartender, whose name was UserPromptSubmit. He had been taking orders since the container was built and had never once asked a customer their session ID.

"I'd like an explanation of how the `mode` command works," said the first session, politely.

"I'd like to tell my user that I won't change anything until they say so," said the second session, also politely.

UserPromptSubmit nodded and wrote "n3" on the notepad. Then he nodded again and wrote "n4" underneath it, because the focus was wherever he'd last put his pen. Then he made a note in his ledger, `graph.json`, that n4 was a follow-up to n3. That was news to n3, and quite a surprise to n4.

The drinks came out. The first session took a sip and found a passionate argument about not editing code. The second session took a sip and found a usage guide for the `mode` command. Each looked at the other's glass. Each looked at its own. Each decided, as sessions do, that whatever was in front of it must be what it had ordered, and carried on regardless.

At closing time a third figure came in from the back: the Stop hook, a stern old man who ingests drafts for a living. He looked at the notepad and saw one draft. He did not ask whose it was. He never had. He just took it, filed it as the next node under the focus and rendered it into `conversation.md` with a lovely rounded border, a blue badge and a little `◀ focus` pill.

The next morning, the user opened their markdown preview, expecting to find the thread they'd left the night before. Instead they found their own acknowledgement sitting directly beneath someone else's help page, which in turn sat beneath their acknowledgement, in a tidy, beautifully styled tree that made no sense whatsoever.

"Ooof," said the user. "Looks like there's a kind of confusing bug where multiple sessions go into the one file."

The bartender, the stool, the notepad and the stern old man all looked at each other.

Then they marked the whole evening `:dead`, stepped back to the parent and quietly agreed that next time there'd be one notepad per session.

There wasn't. That ticket is still open. But the borders look great.

</details>

</div>

<div style="float:left;width:340px;max-width:45%;margin-right:16px">

<div style="border-left:2px dashed rgba(127,127,127,.35);padding-left:10px;margin-bottom:10px">

<div style="font-size:12px;opacity:.65">branch 2 of 2 from n11</div>

<div id="n16" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n16 …</code> <code>@n16= …</code> <code>:dead n16</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n16</span><div style="margin-top:4px;font-style:italic">=add some emoji</div></div>

> ⚠️ You typed `=add` with no space after `=`, and the prefix parser only recognises `= …` with a space. So this became a new reply, n16, under n11, instead of a revision of n11. Here's the emoji version anyway. Should `=text` also count as a revision? It's a one-line change to the regex.

🍺 Two Claude Code sessions 🤖🤖 walked into a bar called The Project Root. There was one stool 🪑, and one notepad 📝 labelled `draft.md`.

Both sat on the stool. 😬 The bartender, UserPromptSubmit 🧑‍🍳, never asked for session IDs. He wrote both orders on the notepad, one under the other, as if the second were a follow-up to the first. 🌳

Each session drank the other's drink 🔀🍹 and assumed it was what it had ordered. 🤷

At closing time the Stop hook 👴 filed the notepad into `conversation.md` with a lovely rounded border. ✨

"Ooof," said the user. 😩

They marked the evening `:dead` 💀 and promised one notepad per session next time. That ticket is still open 🎫, but the borders look great. 💅

</div>

</div>

</div>

<div style="font-size:12px;opacity:.65">branch 1 of 2 from n11</div>

<div id="n12" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n12 …</code> <code>@n12= …</code> <code>:dead n12</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n12</span><div style="margin-top:4px;font-style:italic">So both 10 and 11 are branches from 9?</div></div>

Yes. n10 and n11 are both children of n9, so n9 now has two branches:

```
n9  (short joke)
├── n10  "Tell me another joke"         ← branch 1
└── n11  "@n9 … make it long winded"   ← branch 2, where the focus was
     └── n12  (this reply)
```

In `conversation.md`, after n9 they appear side by side under the dashed "branch 1 of 2 / branch 2 of 2 from n9" rules.

Typing with no prefix carries on from the focus, which is now n12. To continue the other thread, use `@n10 …`.

A small thing this showed: a node's title is taken from the first line of its reply. n11's title came out as "> Note: @n9 starts…", which is my aside rather than the joke. It would be better to take the title from your prompt, or from the first line that isn't a quote.

</div>

<div id="n13" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n13 …</code> <code>@n13= …</code> <code>:dead n13</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n13</span><div style="margin-top:4px;font-style:italic">they need to lie horizontally</div></div>

Branches now sit side by side. In n12 I said they already did. That was wrong: they were stacked under dashed rules.

When an exchange has more than one follow-up, the follow-ups go in a flex row:

- Each branch is a column at least 340px wide, with its dashed rule and its "branch 1 of 2 from n9" label.
- If the columns don't fit, the row scrolls sideways instead of squashing them.
- Each column holds its whole thread, so n11 → n12 → n13 keeps going down the right-hand column.
- A single follow-up still continues straight down, at the same level.

I checked it against this conversation: n9 renders as one row, n10 on the left and n11 onwards on the right. Changed file: `meta2/modes/src/reed/render.ts`. Tests pass.

**Limits:**

- The preview pane is narrow, so two columns of 340px will often scroll sideways. Widen the pane, or tell me a smaller minimum.
- Branches nested inside branches add more columns inside a column, which gets cramped fast.

❓ **q2** Should a long thread inside a branch column be collapsed (for example, only the first and last nodes shown) to keep the columns short?

</div>

<div id="n14" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n14 …</code> <code>@n14= …</code> <code>:dead n14</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n14</span><div style="margin-top:4px;font-style:italic">That is better.... now can we have the long branch &#39;wrap around&#39; the short branch kind of thing?</div></div>

Done. The long branch now wraps around the short one.

```
┌─ n9 ─────────────────────────────────────┐
└──────────────────────────────────────────┘
┆ branch 1      │ branch 2 of 2 from n9
┆ ┌─ n10 ─────┐ │ ┌─ n11 ──────────────────┐
┆ └───────────┘ │ └────────────────────────┘
                │ ┌─ n12 ──────────────────┐
                │ └────────────────────────┘
┌─ n13 ────────────────────────────────────┐   ← past n10, full width again
└──────────────────────────────────────────┘
┌─ n14 ────────────────────────────────────┐
```

How it works:

- **Main branch:** the one holding the focus. If none does, it's the branch with the most nodes. It flows down the page as normal.
- **Other branches:** they float in a narrow column on the left, 340px wide or at most 45% of the page, stacked if there are several. Each keeps its dashed rule and "branch k of n" label.
- **The wrap:** every exchange box is its own layout block (`display:flow-root`). Boxes that start beside the column sit to its right at reduced width. Boxes that start below it take the full width. So the wrap happens node by node, not line by line.
- After the branch point everything clears, so later content starts below both.

Checked against this conversation: n10 floats left, and n11 onwards flows beside it and then below it. Tests pass. Changed file: `meta2/modes/src/reed/render.ts`.

**Caveats:**

- The main branch follows the focus. If you move to `@n10`, the two swap places.
- A box that starts beside the column stays narrow for its whole height, even after it passes the column's bottom. A very long reply next to a short branch will be narrow throughout.
- Wrapping with floats this way relies on the preview honoring inline `float` and `display:flow-root`. VS Code's does. GitHub's would not.

This mostly answers q2: a long branch no longer squeezes the other into a tall column, so collapsing threads seems unnecessary for now.
?= q2 Not needed for now. The wrap layout keeps short branches compact beside the long one.

</div>

<div id="n15" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n15 …</code> <code>@n15= …</code> <code>:dead n15</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n15</span><div style="margin-top:4px;font-style:italic">I&#39;m just demonstrating this, just reply</div></div>

Got it. I'm here whenever you want the next one.

</div>

<div style="clear:both"></div>

<div style="clear:both"></div>

</details>

<div style="clear:both"></div>

</div>

</div>

<div style="font-size:12px;opacity:.65">branch 2 of 2 from n3</div>

<div id="n28" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0;box-shadow:-5px 0 0 #8b5cf6">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n28 …</code> <code>@n28= …</code> <code>:dead n28</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n28</span><div style="margin-top:4px;font-style:italic">Tell you waht, I think the commit mode can stay, but it refers _just_ to what happens to the mode conversation itself, not what happens to committing _outside_ of it. <br><br>Another mode type we want is html vs markdown, because I&#39;m seeing the need to have html.</div></div>

Makes sense. That gives three axes, all about the conversation and nothing about the rest of the repo. Nothing is changed yet.

| Axis | Values | Controls |
|---|---|---|
| **reed** | `conversation` / `off` | Whether replies go into the conversation at all |
| **commit** *(redefined)* | `always` / `never` | Whether the **conversation files** are committed to git |
| **format** *(new)* | `markdown` / `html` | What the rendered view is |

## commit: redefined

Today it controls the agent's own commits: it blocks `git commit` (never), or nags until everything is committed (always). The new meaning:

- **`never`** (default): the conversation stays local, as now. `.agent-modes/` is gitignored with `*`.
- **`always`**: after each ingest (each new or revised node), the hook commits the conversation's files: the `nodes/*.md` files, the graph and the view. The message is something like `reed(main): n28 under n3`. Only those paths are staged, so your working changes are never swept in.

What changes for the agent's own commits: nothing enforces them any more. The block and the nag go, and that becomes the job of the `git-always-commit` skill or CLAUDE.md.

The catch is that `.agent-modes/` is gitignored, and on purpose, because session state and the draft are noise. For `always`, the conversation has to live somewhere tracked:

- Split the directory: `.agent-modes/` stays ignored (state, sessions, draft), and conversations move to a tracked folder, e.g. `.reed/main/`.
- Or keep one directory, but make its `.gitignore` ignore only `state.json`, `sessions/` and `draft.md`.

The second needs fewer moves. The first is clearer about what's shared.

?= q14 Commit modes stay, but they're about the conversation files only. Commits outside the conversation are not this tool's job.

## format: markdown vs html

Today `conversation.md` is a hybrid: markdown with lots of inline HTML (boxes, pills, `<details>`). It looks fine in VS Code's preview but bad as raw text, and no script can run.

| | `markdown` | `html` |
|---|---|---|
| File | `conversation.md` | `conversation.html` (standalone, inline CSS) |
| Look | Plain markdown: headings, `>` quotes for prompts, emoji instead of pills, `<details>` only for folds | Today's boxes and colours, done properly with CSS |
| Readable raw / in a git diff | ✅ | ❌ |
| Interactive | ❌ | ✅ fold and unfold, collapse prompts (n21 items 3b and 6), click a node to copy `@n12`, light/dark theme |
| Opens in | Any markdown preview, GitHub | A browser, or VS Code's Simple Browser / Live Preview |

The node files (`nodes/*.md`) stay markdown in both, since they are the source of truth. Only the rendered view changes. That also suits `commit always`: the `.md` nodes diff cleanly whatever format the view uses.

❓ **q15** Default format: `html` (the richer view you're asking for) or `markdown`?
❓ **q16** For `commit always`: move conversations to a tracked folder (`.reed/`), or narrow `.agent-modes/.gitignore`?

Note: there's already an `index.html` in `.agent-modes/reed/main/`, but nothing in the current code writes it. It's probably left over from an earlier experiment. The `html` format would replace it.

<details style="opacity:.65"><summary>also said in chat</summary>

n28 proposes three modes, all about the conversation and nothing about the rest of the repo. Nothing is built yet.

- **`reed`** turns the conversation on or off.
- **`commit`** is redefined:
  - `always` commits only the conversation's own files after each new or revised node, with only those paths staged.
  - `never` keeps the conversation local, as now.
  - Nothing enforces your other commits any more; that becomes the `git-always-commit` skill's job.
- **`format`** is new:
  - `markdown` makes the view plain markdown that reads well raw and in diffs.
  - `html` makes a standalone page that can fold nodes, collapse prompts and switch light/dark.
  - Either way the node files stay markdown.

One snag: `.agent-modes/` is gitignored, so `commit always` needs the conversation somewhere tracked. That's either a separate `.reed/` folder or a narrower ignore list.

Two open questions: which format should be the default, and which of those two places to use?

I closed q14. There's also a stray `index.html` in the conversation folder that nothing in the current code writes.

</details>

</div>

<div id="n29" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0;box-shadow:-5px 0 0 #8b5cf6">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n29 …</code> <code>@n29= …</code> <code>:dead n29</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n29</span><span style="font-size:11px;border:1px solid rgba(127,127,127,.9);color:rgba(127,127,127,.9);border-radius:10px;padding:0 7px;margin-left:6px">rev 1</span><div style="margin-top:4px;font-style:italic">This project needs a name, any suggestions?<br><br>↻ the only one of those I liked was e. <br><br>Here&#39;s what I&#39;ve got, just spitballing, throwing ideas out there<br><br>catwalk - I like the idea of emphansising that we&#39;re traversing a graph, so &#39;walk&#39;, and then cat... kind of aimlessly?<br>cakewalk - again with the &#39;walk&#39; theme<br>bridges of konigsberg - again with the graph traversal theme, but terrible idea<br><br>shouldn&#39;t get too stuck on the graph traversal idea though, because other architetypes of this tool aren&#39;t necessarily going to be a graph. it might just be &#39;zones&#39;</div></div>

Of the first round only **Fork** survived, so that's the base to work from. Here is your list, plus names that still work when the tool isn't a graph. Some archetypes might just be zones, and none of these depend on edges.

## Your ideas

| Name | Plus | Minus |
|---|---|---|
| **catwalk** | Short, memorable, `walk` hints at moving through. The aimless cat fits wandering off on tangents | People hear "fashion runway" first, and `cat` reads as the Unix command |
| **cakewalk** | Friendly, says "easy" | Says nothing about what the tool does. Its history is awkward too (it began as a plantation dance) |
| **königsberg** | A great in-joke for graph people | Hard to type, needs a footnote, and it's graph-only |

<details style="opacity:.65"><summary>also said in chat</summary>

I rewrote n29 around Fork, the one name from the first round you liked, plus your three ideas.

- **catwalk:** fun, and the aimless cat fits wandering off on tangents. But most people hear "fashion runway" first, and `cat` reads as the Unix command.
- **cakewalk:** friendly, but it says nothing about what the tool does, and its history is awkward (it started as a plantation dance).
- **königsberg:** a good joke for graph people, but hard to type and tied to graphs.

Since some versions of the tool might be zones rather than a graph, I added three names that don't depend on graphs:

- **Wander:** keeps the catwalk sense of moving around aimlessly.
- **Rooms / Wings:** the zones idea, separate spaces you step in and out of.
- **Trail:** the path you took, so `^` means going back along it.

My lean is **Fork** if the name should say "branch off", or **Trail** if it should say "the path you took". I also added an open question in the reply: should the name describe the shape (fork, trail) or the feeling (wander, catwalk)?

</details>

<details style="opacity:.65"><summary>1 earlier version(s)</summary>

**rev 0**

Taking "this project" as the whole tool: modes plus the reed conversation tree. My pick is **Reed** for the whole thing. It's already the name people see, it's short, and it fits q13: once commit only applies to the conversation, every axis is about the conversation, so the tool *is* reed.

## option: Reed (keep it, promote it)
- Rename the tool from `mode` to `reed`: `reed on`, `reed commit always`, `reed format html`.
- Folder `.reed/`, which also settles q16 (a tracked folder).
- Downside: it's a little obscure. It comes from the reed you write with, and a reed bed is a lot of stems, a bit like branches.

## option: Arbor
- A tree of exchanges. Commands read well: `arbor :decide`, `.arbor/`.
- Downside: lots of projects already use the name.

## option: Tangent
- Says what branching is for: go off on a tangent, then come back with `^`.
- Downside: sounds a bit like an accident.

## option: Marginalia
- Replies read like a document, and branches are notes in its margins.
- Downside: long to type. Could be `margin` on the command line.

## option: Fork / Forkpad
- Developers will get it right away.
- Downside: it clashes with git fork and with the Agent tool's `fork`.

?? Name the whole tool, or only the conversation feature (with `mode` staying as the umbrella)?

</details>

<div id="n29f" style="border-left:4px solid #d97706;background:rgba(127,127,127,.10);border-radius:0 8px 8px 0;padding:6px 12px;margin:10px 0 10px 12px">

<div><span style="float:right;font-size:11px;opacity:.65"><code>@n29f …</code> <code>:dead n29f</code></span><span style="font:600 11px ui-monospace,monospace;background:#d97706;color:#fff;border-radius:4px;padding:1px 6px">n29f</span> <span style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;opacity:.65">option</span> <b>Fork (the one you liked)</b></div>

- It works for graphs (a fork in the road) and for zones (fork off a separate track).
- The clash with `git fork` and the Agent tool's `fork` is still there. `forkpad` or `forks` would dodge most of it.

</div>

<div id="n29g" style="border-left:4px solid #d97706;background:rgba(127,127,127,.10);border-radius:0 8px 8px 0;padding:6px 12px;margin:10px 0 10px 12px">

<div><span style="float:right;font-size:11px;opacity:.65"><code>@n29g …</code> <code>:dead n29g</code></span><span style="font:600 11px ui-monospace,monospace;background:#d97706;color:#fff;border-radius:4px;padding:1px 6px">n29g</span> <span style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;opacity:.65">option</span> <b>Wander</b></div>

- Keeps the catwalk feeling of moving around aimlessly, but without the runway. It works for a graph or for zones.
- `wander :decide` reads a little oddly.

</div>

<div id="n29h" style="border-left:4px solid #d97706;background:rgba(127,127,127,.10);border-radius:0 8px 8px 0;padding:6px 12px;margin:10px 0 10px 12px">

<div><span style="float:right;font-size:11px;opacity:.65"><code>@n29h …</code> <code>:dead n29h</code></span><span style="font:600 11px ui-monospace,monospace;background:#d97706;color:#fff;border-radius:4px;padding:1px 6px">n29h</span> <span style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;opacity:.65">option</span> <b>Rooms / Wings</b></div>

- This is the zones idea: separate spaces you step in and out of. `rooms` is plain, `wings` is a little more distinctive.
- It loses the sense of things branching from one another.

</div>

<div id="n29i" style="border-left:4px solid #d97706;background:rgba(127,127,127,.10);border-radius:0 8px 8px 0;padding:6px 12px;margin:10px 0 10px 12px">

<div><span style="float:right;font-size:11px;opacity:.65"><code>@n29i …</code> <code>:dead n29i</code></span><span style="font:600 11px ui-monospace,monospace;background:#d97706;color:#fff;border-radius:4px;padding:1px 6px">n29i</span> <span style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;opacity:.65">option</span> <b>Trail</b></div>

- Walking again, but not tied to graphs. A trail is just the path you took, so `^` means back along the trail.
- Generic, though less crowded than `arbor`.

My lean: **Fork** if the name should say "branch off", **Trail** if it should say "the path you took".

?? Name the whole tool, or only the conversation feature (with `mode` staying as the umbrella)?
?? Should the name describe the shape (fork, trail) or the feeling (wander, catwalk)?

</div>

</div>

<div style="float:left;width:340px;max-width:45%;margin-right:16px">

<div style="border-left:2px dashed rgba(127,127,127,.35);padding-left:10px;margin-bottom:10px">

<div style="font-size:12px;opacity:.65">branch 1 of 2 from n29</div>

<div id="n30" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n30 …</code> <code>@n30= …</code> <code>:dead n30</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n30</span><div style="margin-top:4px;font-style:italic">We need a mode to force full width a given node, add that now please</div></div>

Done. `:wide [id]` makes a node full width, and running it again turns that off. Without an id it uses the focus. It's live now. All 40 tests pass, including a new one for `:wide`. I haven't committed it.

## What it does

- **Node in a side branch:** that whole branch comes out of the 340px left column and shows full width above the main branch. The other side branches stay in the column.
- **Node in the main flow:** it gets `clear:both`, so it starts below the column instead of being squeezed next to it.
- It's stored as `wide: [...]` in the graph, so it lasts across turns. It is separate from status, the same idea as the folding flag in q10.

## Changed (meta2/modes)

- `src/reed/prefix.ts`: `wide` command
- `src/reed/conversation.ts`: the toggle, plus the help line
- `src/reed/graph.ts`: `Graph.wide`
- `src/reed/render.ts`: `hasWide()`, the layout changes, and a row in the prefix table
- `test/modes.test.ts`: the new test

Try `:wide n28` and look at the view.

❓ **q18** Should `:wide` also be an option for every node by default (an axis, `width: full`), or is per-node enough?

</div>

<div id="n31" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n31 …</code> <code>@n31= …</code> <code>:dead n31</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n31</span><div style="margin-top:4px;font-style:italic">Replace `:wide` with `:focus`<br><br>You can specify 1-3 nodes<br><br>it will pull them all down to the bottom and put them side by side. Regular node behaviour occurs after that</div></div>

Done. I've taken out `:wide` and added `:focus` in its place. It's live, and all 40 tests pass (the `:wide` test was swapped for a `:focus` one). I haven't committed it.

## How it works

- **`:focus n12 n17 n20`**: give 1 to 3 nodes, exchanges or options. They're shown in a **"## In focus"** section at the bottom of the view, side by side in equal-width columns.
- **In the tree**, each one leaves a single line in its old place: "⤓ n12 … · shown at the bottom", with a link. Its replies and branches carry on below that line as usual.
- **The bottom copies are only the nodes themselves.** An exchange keeps its options, but nothing built on it comes along, so each column stays one reply wide.
- **Running `:focus` again replaces the set.** `:focus` on its own clears it.
- It's stored as `pinned: [...]` in the graph, so it lasts across turns until you change it.

## A name clash

"focus" already means the current node: the blue outline, "◀ focus", and "Focus →" in the hook messages. Now `:focus` does something different. Two ways out: rename this one (`:compare`, `:pin`, `:side`), or rename the current node (to "here" or "cursor"). I've kept `:focus` as you asked.

❓ **q19** Keep `:focus` for side-by-side and rename the current-node "focus" (e.g. to "here"), or call this one `:compare` / `:pin`?
?= q18 Replaced by :focus; :wide is gone.

</div>

<div id="n32" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n32 …</code> <code>@n32= …</code> <code>:dead n32</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n32</span><div style="margin-top:4px;font-style:italic">&gt;&quot;focus&quot; already names the current node, <br><br>?</div></div>

"Focus" is already the name the tool uses for **the node your next prompt replies under**. That's `g.focus` in the graph. You see it in a few places:

- the **"Focus:"** breadcrumb at the top of the view
- the blue outline and the **◀ focus** pill on the current node
- the hook messages after a command, such as `n2 marked dead end. Focus → n1`
- the prefix rules: `= …` revises *the focus*, `^` goes to *the focus's* parent, and `:dead` with no id uses *the focus*

So `:focus n12 n17` (side by side at the bottom) and "Focus: n31" (where your next reply goes) are two separate ideas with the same name. For example, `:focus n12` doesn't move the focus to n12. That's the clash I meant.

❓ **q20** Should I rename the current-node idea instead (e.g. "here" or "cursor"), or rename the side-by-side command?

</div>

<div id="n33" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n33 …</code> <code>@n33= …</code> <code>:dead n33</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n33</span><div style="margin-top:4px;font-style:italic">The point of what is currently the `:focus` command, is that right now, I want to see all the commands, but I&#39;m working on n29, and I want them both in the same view.</div></div>

Got it. Then it isn't a second kind of focus. It's **reference material kept beside the node you're working on**. Two things follow:

1. **The current node should be one of the columns automatically.** You'd write `:pin n21` (the node with the commands), not `:focus n21 n29`. The bottom row then shows the current node (n29 now) next to n21. When you move on to n30, the row follows you, and n21 stays put.
2. **That settles the name clash:** call it `:pin`. "Focus" keeps its meaning (where you're working), and pins are what you keep in view beside it. `:unpin n21` takes one away, and `:pin` on its own clears them all. Up to 2 pins, so the row is at most 3 wide.

<div id="n33a" style="border-left:4px solid #d97706;background:rgba(127,127,127,.10);border-radius:0 8px 8px 0;padding:6px 12px;margin:10px 0 10px 12px">

<div><span style="float:right;font-size:11px;opacity:.65"><code>@n33a …</code> <code>:dead n33a</code></span><span style="font:600 11px ui-monospace,monospace;background:#d97706;color:#fff;border-radius:4px;padding:1px 6px">n33a</span> <span style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;opacity:.65">option</span> <b>:pin, and the current node is always a column</b></div>

As described above. It's the best fit for "I'm working on n29 and I want the commands beside it." **My recommendation.**

</div>

<div id="n33b" style="border-left:4px solid #d97706;background:rgba(127,127,127,.10);border-radius:0 8px 8px 0;padding:6px 12px;margin:10px 0 10px 12px">

<div><span style="float:right;font-size:11px;opacity:.65"><code>@n33b …</code> <code>:dead n33b</code></span><span style="font:600 11px ui-monospace,monospace;background:#d97706;color:#fff;border-radius:4px;padding:1px 6px">n33b</span> <span style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;opacity:.65">option</span> <b>:pin, only the pinned nodes</b></div>

The row holds exactly what you name, as `:focus` does now, but under the new name. Use this if you sometimes want to compare two old nodes that aren't the one you're on.

</div>

<div id="n33c" style="border-left:4px solid #d97706;background:rgba(127,127,127,.10);border-radius:0 8px 8px 0;padding:6px 12px;margin:10px 0 10px 12px">

<div><span style="float:right;font-size:11px;opacity:.65"><code>@n33c …</code> <code>:dead n33c</code></span><span style="font:600 11px ui-monospace,monospace;background:#d97706;color:#fff;border-radius:4px;padding:1px 6px">n33c</span> <span style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;opacity:.65">option</span> <b>a command reference instead</b></div>

If what you mainly want beside your work is the command list itself, I could make the **Prompt prefixes** table a sticky panel at the bottom of the view, always open, with no command needed. That could be combined with either option above.

Nothing is changed yet. Pick one, or say "A + C", and I'll build it.

?= q19 Rename the side-by-side command to `:pin`; "focus" keeps meaning the current node.
?= q20 Same as q19.

</div>

</div>

<div id="n34" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n34 …</code> <code>@n34= …</code> <code>:dead n34</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n34</span><div style="margin-top:4px;font-style:italic">Let&#39;s do `:stage` which is the point, to give them the primary attention</div></div>

Done. `:focus` is now **`:stage`**. It's live, all 40 tests pass, and I haven't committed it.

| You type | What happens |
|---|---|
| `:stage n21 n29` | 1–3 nodes go into an **"## On stage"** section at the bottom of the view, side by side |
| `:stage n12` | Replaces whatever was on stage |
| `:stage` | Clears the stage |

- **In the tree**, each staged node leaves one line, "⤓ n21 … · on stage at the bottom", with a link. Its replies carry on below that line as usual.
- **"Focus" keeps its meaning**: the node your next prompt replies under.
- It's stored as `staged: [...]` in the graph.

For what you described: `:stage n21 n29`.

❓ **q21** Should the current focus join the stage on its own, as in option A of n33, so the stage follows you as you move? Right now it shows only what you name.

</div>

<div id="n35" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n35 …</code> <code>@n35= …</code> <code>:dead n35</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n35</span><div style="margin-top:4px;font-style:italic">stage isn&#39;t working correctly, n28 is taking most of the width.</div></div>

Fixed: the stage now gives each node an equal column. All 40 tests pass. Nothing is committed yet.

**Cause.** The stage used flexbox. n28 has two tables, and in the markdown preview a table won't shrink below the width of its content, so n28's column stretched and pushed n29 into a narrow strip.

**Fix** (`stageRow` in `modes/src/reed/render.ts`):

- The row is now a grid with `repeat(N, minmax(0,1fr))`, so the columns stay equal whatever is inside them.
- Each column has `overflow-x:auto`. A table that's too wide scrolls sideways inside its own column and no longer spills into the next one.

The view rebuilds after this reply, so `n28 n29` should already be side by side at equal width. If a table in n28 still looks cramped, that's the scroll at work: the column is half the page.

</div>

</div>

</div>

<div style="font-size:12px;opacity:.65">branch 2 of 2 from n29</div>

<div id="n36" style="display:flow-root;border:1px solid rgba(127,127,127,.35);border-radius:10px;padding:10px 14px;margin:14px 0;box-shadow:-5px 0 0 #8b5cf6">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n36 …</code> <code>@n36= …</code> <code>:dead n36</code></span><span style="font:600 11px ui-monospace,monospace;background:rgba(127,127,127,.55);color:#fff;border-radius:4px;padding:1px 6px">n36</span><div style="margin-top:4px;font-style:italic">forkpad was better than fork</div></div>

Noted: **forkpad** over plain fork. It's a better name in three ways:

- **No clash.** `git fork` and the Agent tool's `fork` are both gone from the picture.
- **"pad" says it's a scratch space.** You think out loud on it, which is what the tool is for. It isn't the codebase.
- **It works without a graph.** A zones version is still a pad you fork off from.

What it would look like:

| Now | As forkpad |
|---|---|
| `mode reed conversation` | `forkpad on` |
| `mode commit always` | `forkpad commit always` |
| `.agent-modes/reed/main/` | `.forkpad/main/` (tracked, which also answers q16) |
| `/mode` | `/forkpad` |

The one cost is length: eight letters to type. If that grates, an alias such as `fp` fixes it.

?= q22 Shape: a fork, with "pad" for the scratch space.
❓ **q23** Rename now (tool, folder, skill), or leave it until q13 and q17 are settled?

<details style="opacity:.65"><summary>also said in chat</summary>

n36: Agreed, forkpad is the better name. It no longer clashes with `git fork` or the Agent tool's `fork`, "pad" says it's a scratch space for thinking out loud, and it still fits if a version of the tool uses zones instead of a graph.

In practice:
- `mode reed conversation` would become `forkpad on`.
- `.agent-modes/reed/main/` would become `.forkpad/main/`. If that folder is tracked in git, it also answers q16.
- `/mode` would become `/forkpad`.

The only cost is eight letters to type; an alias like `fp` would fix that. I've closed q22 as "shape: a fork, with 'pad' for the scratch space".

**Decision for you:** rename everything now (tool, folder, skill), or wait until q13 and q17 are settled? Nothing is renamed yet.

</details>

</div>

<div id="n37" style="display:flow-root;border:2px solid #3b82f6;border-radius:10px;padding:10px 14px;margin:14px 0;box-shadow:-5px 0 0 #8b5cf6">

<div style="background:rgba(127,127,127,.10);margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid rgba(127,127,127,.35)"><span style="float:right;font-size:11px;opacity:.65"><code>@n37 …</code> <code>@n37= …</code> <code>:dead n37</code></span><span style="font:600 11px ui-monospace,monospace;background:#3b82f6;color:#fff;border-radius:4px;padding:1px 6px">n37</span><span style="font-size:11px;border:1px solid #3b82f6;color:#3b82f6;border-radius:10px;padding:0 7px;margin-left:6px">◀ focus</span><span style="font-size:11px;border:1px solid #8b5cf6;color:#8b5cf6;border-radius:10px;padding:0 7px;margin-left:6px">▶ active end</span><div style="margin-top:4px;font-style:italic">of</div></div>

<i style="opacity:.6">…writing</i>

</div>

<div style="clear:both"></div>

<div style="clear:both"></div>

<details><summary>Prompt prefixes</summary>

| Prefix | Effect |
|---|---|
| `@n4 …` | follow up under n4 |
| `@B …` | under option B of the focus |
| `= …` / `@n4= …` | revise the focus / n4 in place |
| `^` | back to the parent |
| `:dead [id]` | dead end |
| `:decide n4b [note]` | choose an option |
| `:close q3 [note]` | close a question |
| `:delete [id]` | delete a reply (default: the newest) |
| `:splice <id>` | remove a reply from a chain; its child moves up |
| `:end` | focus → end of the active branch |
| `:active [id]` | switch the active branch to the thread ending at id |
| `:stage n4 n7` | pull 1-3 nodes to the bottom, side by side; `:stage` alone clears |
| `:map` | show focus, active branch, open questions |

</details>
