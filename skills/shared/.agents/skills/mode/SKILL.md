---
name: mode
description: Show or change the agent modes of the current project (commit always/never, reed conversation, ...). Use when the user types /mode, asks to switch a mode ("never commit", "reply in a doc", "turn reed off"), or asks what mode is on or how reed navigation works.
argument-hint: "[<axis> <value|off> | off | list | reed <prefix>]"
---

# Agent modes

Modes are set by the user and enforced by hooks. In Claude Code a typed `/mode …` is run by the prompt hook and never reaches you; you get here from Copilot or from a request in plain words. You only run the `mode` command and report what it prints. Don't edit `.agent-modes/` yourself.

## Run it

Pass the user's arguments through unchanged (in Claude Code they arrive as `$ARGUMENTS`; otherwise take them from the request, or map it with the table below):

```bash
mode <arguments>
```

If `mode` is not on PATH, use the first of these that exists: `/opt/agent-modes/bin/mode`, `$CLAUDE_PROJECT_DIR/modes/bin/mode`.

Reply with the command's output, and nothing else unless it failed. Examples of what the user may ask for:

| User says | Run |
|---|---|
| /mode, "what mode am I in" | `mode` |
| "never commit", "don't commit anything" | `mode commit never` |
| "always commit" | `mode commit always` |
| "reply in a doc", "reed mode", "conversation mode" | `mode reed conversation` |
| "back to normal chat", "reed off" | `mode reed off` |
| "turn everything off" | `mode off` |
| "what modes are there" | `mode list` |

A new mode takes effect from the user's next prompt, not in the turn where you set it. Say so when you switch a mode on.

After `mode reed conversation`, tell the user the path of `conversation.md` that the command printed. In VS Code they can open it with **Open Preview** (Ctrl+Shift+V), which refreshes as replies arrive.

## Reed conversation: prompt prefixes

If the user asks how to steer a reed conversation, give them this table. The hooks handle these prefixes; you don't.

| Prefix | Effect |
|---|---|
| *(none)* | New reply under the current focus |
| `@n4 …` | New reply under node n4 (an exchange or an option such as `n4b`) |
| `@B …` | New reply under option B of the current reply |
| `= …` | Revise the current reply in place |
| `@n4= …` | Revise n4 in place |
| `^ …` | New reply under the parent of the focus (`^^` for the grandparent) |
| `@n4`, `^` on their own | Only move the focus; no agent turn |
| `:dead [id]` | Mark a dead end and step back |
| `:decide n4b [note]` | Choose option n4b; its siblings become explored |
| `:close q3 [note]` | Close an open question |
| `:new <name>`, `:conv <name>` | Start or switch to another conversation |
| `:map` | Show the focus and the open questions |

Each node in `conversation.md` also lists the prefixes that act on it.
