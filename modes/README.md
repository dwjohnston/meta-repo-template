# Agent modes

A **mode** is a per-project setting that changes how the coding agent behaves:
"always commit", "never commit", "reply in a document instead of the chat".
You set modes with the `mode` command. Hooks then do two things:

- **inject** the mode's instructions into the session, at its start and on the
  next prompt after a change;
- **enforce** what can be checked mechanically: a denied `git commit`, a turn
  sent back because it skipped the document. The agent doesn't have to decide.

The state lives in `.agent-modes/` in the project. The directory has its own
`.gitignore` (`*`), so it is never committed, in any repo.

```console
$ mode                        # what is on
$ mode list                   # every axis and value
$ mode commit never           # set one axis
$ mode reed conversation
$ mode reed off               # turn one axis off
$ mode off                    # turn everything off
```

In Claude Code, typing `/mode reed conversation` does the same without an agent
turn: the UserPromptSubmit hook runs the command, blocks the prompt, and shows
the output as a system message. A value on its own picks its axis when only one
axis has it (`mode conversation` is `mode reed conversation`). Copilot ignores a
blocked prompt, so there `/mode` goes through the `mode` skill, which also
handles requests in plain words ("never commit").

The hooks work in **Claude Code** and **GitHub Copilot** (Copilot CLI and VS Code
agent mode). Copilot can't do everything Claude Code can, so a few things work
differently there. See [Copilot](#copilot).

## Axes

Each **axis** is one independent setting with one value at a time, or off.
Values are markdown files in [`catalog/<axis>/<value>.md`](catalog): the body
is the text injected into the session.

| Axis | Value | Injected | Enforced by hooks |
|---|---|---|---|
| `commit` | `always` | commit before ending a turn | **Stop**: refuses to stop (once per turn) while a file edited this turn is uncommitted |
| `commit` | `never` | leave changes uncommitted | **PreToolUse**: denies `git commit/push/merge/rebase/cherry-pick/revert/am/tag` |
| `reed` | `conversation` | reply in the conversation graph | see below |

Anything under `.agent-modes/` is write-protected (PreToolUse), except the reed
draft.

To add a value, add a markdown file to the catalog. If it needs enforcement,
add it to `src/hooks.ts`.

## reed = conversation

The chat is a poor place for a long design conversation:
- Answers scroll away.
- Open questions get lost.
- When an idea turns out to be a dead end, there is no clean way back to the
  alternative you set aside.

In `reed conversation` mode the agent writes its replies into a **conversation
graph** that is rendered as an HTML page. The chat only gets one line per turn.

```mermaid
flowchart LR
    n1["n1: which KV store?"] --> n1a["n1a: option JSON"]
    n1 --> n1b["n1b: option SQLite"]
    n1 --> n1c["n1c: option embedded KV"]
    n1b --> n2["n2: tell me more (dead end)"]
    n1a --> n3["n3: tell me more"]
    n3 --> n4["n4: revised in place, rev 2"]
    n1 -. raises .-> q1(["q1: which language?"])
    n3 -. closes .-> q1
```

### Node types

The types are borrowed from IBIS/QOC (issue → positions → arguments → decision).
Each exchange keeps both the user's question and the agent's answer.

| ID | Type | Created by |
|---|---|---|
| `n7` | **exchange**: one user prompt and the agent's reply | the prompt hook, for every prompt |
| `n7b` | **option**: an alternative offered in n7's reply | `## option: <title>` in the reply |
| `q3` | **open question**: needs input or more work; listed until closed | `?? <question>` in the reply |
| | **decision**: an option chosen, its siblings marked explored | `:decide n7b` |

Statuses are set only by scripts or by your commands: `open`, `explored`,
`dead` (collapsed), `decided`, `superseded` (an option dropped by a revision
that already had follow-ups).

### Steering: prompt prefixes

You type normally. A prefix at the start of the prompt moves the **focus**,
which is where the next reply goes. The hook parses it; the agent never has to
work out where to write.

| Prefix | Effect |
|---|---|
| *(none)* | new reply under the focus: carry on |
| `@n4 …` | new reply under n4 (an exchange or an option: `@n4b`) |
| `@B …` | new reply under option B of the focused reply: "tell me more about B" |
| `= …` | **revise the focused reply in place**: same node, rev+1, old version kept |
| `@n4= …` | revise n4 in place |
| `^ …`, `^^ …` | new reply under the parent / grandparent: "go back" |
| `@n4`, `^` alone | only move the focus |
| `:dead [id]` | mark a dead end (collapsed) and step back to its parent |
| `:decide n4b [note]` | choose an option |
| `:close q3 [note]` | close an open question |
| `:reopen <id>` | clear a dead/explored/decided status |
| `:new <name>`, `:conv <name>` | start / switch conversation |
| `:map` | print the focus and the open questions |

Prefixes that only navigate (`:dead`, `@n4` alone, ...) are handled entirely by
the hook. The prompt is blocked with a short status message, so they cost no
model turn. The same commands work from a terminal: `mode reed :dead n4`.

Each node in the page has buttons that copy its prefix (`@n4`, `revise`,
`dead`), so you never type IDs from memory.

### One turn, step by step

```mermaid
sequenceDiagram
    participant U as You
    participant H as Hooks (scripts)
    participant A as Agent
    participant D as .agent-modes/reed/main/
    U->>H: "@B tell me more"
    H->>D: new exchange n5 under n1b, focus = n5, fresh draft.md
    H->>A: context: write to draft.md · reply n5 under n1b · branch path · open questions
    A->>D: Write draft.md (the whole reply)
    A->>U: one line: "n5: …"
    H->>D: Stop: ingest draft → options, ?? questions, ?= closes → graph.json, nodes/n5.md, conversation.md
    Note over H,A: draft unchanged? Stop is refused once, with "write it to draft.md". Still unchanged? The chat reply is saved as the node.
```

### The agent's side

The agent writes only `draft.md`, with three optional conventions:
`## option: …`, `?? …` and `?= q3 …`. These are explained in
[`catalog/reed/conversation.md`](catalog/reed/conversation.md). The scripts do
all the structural work:
- pick the node ID and parent;
- for a revision, prefill the draft with the current version;
- give options letters that stay stable across revisions;
- dedupe questions, validate, and render.

If the draft is malformed (for example `?= q9` with no q9), the Stop hook sends
the exact error back once.

Per turn, the injected context is small: the draft path, the task (new or
revise), the branch from root to focus, and the open questions. The document
itself is never injected, because hook context is capped at about 10k
characters. The agent re-reads an earlier reply from `nodes/<id>.md` when it
needs to.

Nothing is lost to the chat. A reply given only in chat is saved as the node
after one refusal. A long chat message next to a written draft is kept on the
node, under "also said in chat".

### Files

```
.agent-modes/
  .gitignore            *
  state.json            {"modes": {"reed": "conversation"}, "conversation": "main"}
  sessions/<id>.json    what each session was last told; files edited this turn
  reed/main/
    graph.json          nodes, questions, decisions, focus (scripts only)
    events.jsonl        append-only log of every operation
    draft.md            the one file the agent writes
    nodes/n5.md         each reply as last ingested
    conversation.md     the view: markdown, a little inline HTML
```

### Viewing

Open `.agent-modes/reed/<name>/conversation.md` in any markdown preview
(VS Code: **Open Preview**, Ctrl+Shift+V). It refreshes as replies arrive.
`mode reed view` prints the path. Each node lists the prefixes that act on it.
The page reloads itself when served over http, scrolls to the focus, and
collapses dead ends. The sidebar lists the open questions, decisions, closed
questions and the prefix cheat sheet.

## How it is wired

| Where | What |
|---|---|
| `modes/hooks/hook.sh <Event> <claude\|copilot>` | entry point for every hook; runs `src/hooks.ts` with bun |
| `.claude/settings.json` (this repo) | Claude Code hooks for sessions in this repo |
| `.github/hooks/agent-modes.json` (this repo) | Copilot hooks for sessions in this repo (also the Copilot cloud agent) |
| `.devcontainer/managed-settings.json` | Claude Code hooks for **every** project in the container, from `/opt/agent-modes` (this folder, bind-mounted read-only by `compose.yaml`) |
| `modes/hooks/copilot.json` | Copilot hooks for **every** project in the container: `compose.yaml` binds it to `~/.copilot/hooks/agent-modes.json` |
| `.devcontainer/Dockerfile` | `AGENT_MODES_HOME=/opt/agent-modes`, and `mode` on `PATH` |
| `skills/shared/.agents/skills/mode` | the `/mode` skill |

The hooks do nothing in a project without `.agent-modes/`. In admin mode, this
repo is mounted twice, at `/opt/agent-modes` and `/workspace/<repo>/modes`.
The copy that is not `AGENT_MODES_HOME` steps aside, so nothing runs twice.

## Copilot

The Copilot config registers the hooks under PascalCase event names
(`SessionStart`, `PreToolUse`, `Stop`, ...). In that mode Copilot sends
Claude-shaped payloads: `tool_name`/`tool_input`, with tool names mapped to
`Write`, `Edit` and `Bash`. So one script serves both, and only the output shape
differs per host. The script also accepts Copilot's native names (`create`,
`edit`, `bash`, a `path` argument, and arguments as a JSON string).

| | Claude Code | Copilot |
|---|---|---|
| Modes injected at session start | ✓ | ✓ |
| Mode change mid-session | on the next prompt | on the next tool call (Copilot drops the prompt hook's output) |
| `commit never` (deny git) | ✓ | ✓ |
| `commit always` (Stop refuses) | ✓ | ✓ |
| Reed: turn context (task, branch, open questions) | with the prompt, and in the draft header | in the draft header, which the agent reads first |
| Reed: navigation-only prefixes (`:dead`, `@n4`, ...) | done by the hook, no model turn | done by the hook; the agent still gets the prompt and replies `ok` |
| Reed: reply only in chat | sent back once, then saved from `last_assistant_message` | sent back once, then saved from the transcript (best effort) |

Copilot also runs a repository's `.claude/settings.json` hooks. This repo's
Claude entries exit 0 when the script can't be found: a failing Copilot
`preToolUse` hook denies the tool. They also ignore Copilot payloads, which
carry a `timestamp` that Claude Code's don't. `.github/hooks/` handles those.

Not tested against a live Copilot session: there are no Copilot credentials
here. The formats follow GitHub's [hooks
reference](https://docs.github.com/en/copilot/reference/hooks-reference), and
the tests drive the Copilot shapes directly.

## Debugging

`touch .agent-modes/debug.jsonl` makes every hook append its raw payload, host
and output to that file. Delete the file to turn logging off. Hook errors go to
stderr, and the hooks always exit 0, so a mode bug never blocks a session.

## Tests

```console
$ cd modes && bun test
```

The suite drives `handle()` directly: injection, mode changes mid-session,
both commit modes against a real git repo, the prefix and draft parsers, and a
full branching reed session. The design was also checked end to end with real
`claude -p` sessions:
- options and questions came out of a real reply;
- `@B` branched and `?=` closed a question;
- `:dead` cost no model turn;
- `@n1a=` revised in place with stable letters;
- an "answer in chat" request was sent back and still landed in the graph;
- `commit always` produced a commit.

## Next

- **Copilot, checked live**: confirm the tool argument names and the
  transcript format against a real session (see Debugging).
- **More reed archetypes**:
  - `document`: one living reply doc, edited in place every turn, like the
    original Reed experiment;
  - `review`: comments anchored to a file.
- **Strict reed**: deny every write outside the draft, for pure-discussion
  sessions.
- **Edit the page, steer the agent**: a small local server, so buttons in the
  page set the focus directly instead of copying a prefix.
- **Export**: a decided branch as an ADR.
