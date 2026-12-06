# Agent modes and the reed conversation graph: research

Date: 2026-12-06. This is background for [`modes/`](../../modes/README.md). It
merges three research passes:
- ontologies and UX;
- prior art;
- lessons from an earlier "Reed" experiment (reply in a living document,
  reset the context after every reply).

## The question

Can we give coding agents per-project **modes** (always/never commit, reply in
a document), injected and enforced by hooks? And can one of those modes turn
the chat into a **branching conversation graph**: typed nodes, a movable focus,
revise-in-place, dead ends, and open questions that don't scroll away?

## Has it been done?

The parts have. The combination hasn't.

| Area | Prior art | What we took |
|---|---|---|
| Modes as files, enforced by hooks | [claude-modes](https://github.com/heyJordanParker/claude-modes) (mode = markdown + frontmatter deny/ask rules; very early); [Claude Code output styles](https://code.claude.com/docs/en/output-styles), moving towards SessionStart-hook plugins; plan mode | A mode is a markdown file whose body is injected. The parts that can be checked are enforced with PreToolUse/Stop. |
| Modes inside the tool | [Roo Code custom modes](https://docs.roocode.com/features/custom-modes) (per-mode `fileRegex` write limits); [Copilot custom agents](https://code.visualstudio.com/docs/copilot/customization/custom-agents); Cursor removed custom modes in 2.1 | Keep modes as files in the repo, enforced by hooks, not vendor UI state. Write-limit by path. |
| Hook enforcement in practice | [TDD Guard](https://github.com/nizos/tdd-guard): deterministic PreToolUse blocks with reasons, packaged across agents | Block with a reason the model can act on. Never fail the session over a hook bug. |
| Branching chat | [Loom](https://github.com/socketteer/loom) and Obsidian Loom; ChatGPT "branch in new chat"; Claude edit-branches; canvas tools (Augmented Canvas, Flowith); [ContextBranch](https://arxiv.org/abs/2512.13914) | Always keep a cursor. Branching is cheap. Dead branches stay visible but collapsed. The context is the path from the root to the focus. |
| Typed deliberation | IBIS / gIBIS / Compendium (issue, position, argument, decision); QOC (questions, options, criteria); ADR status lifecycle; Zettelkasten IDs | Exchange / option / open question / decision. Statuses open → explored / dead / decided / superseded. Short positional IDs (`n4b`). |
| Reply in a document | ["The unreasonable effectiveness of HTML"](https://claude.com/blog/using-claude-code-the-unreasonable-effectiveness-of-html); [answer-me-with-html](https://github.com/HD838A/answer-me-with-html) (the agent writes markdown, a script renders it); [agent-doc-collab](https://github.com/philmercadante/agent-doc-collab); Zed's original text-thread assistant; ChatGPT Canvas | The agent writes cheap markdown and a deterministic renderer builds the HTML. The page feeds the next prompt (copy-prefix buttons). |
| Persistent open questions | decision-log skills; spec-kit `/clarify`; Kiro specs | Open questions are first-class, with a lifecycle and an always-visible index. They are re-injected each turn. |

**Novel here:** a coding-agent CLI owns the model call, and the user's
navigation of the document has to come back in as the next prompt. The tools
above either own the LLM call themselves (Loom and the canvases) or have no
graph (answer-me-with-html). Prompt prefixes parsed by a hook close that loop
with no server.

## Design decisions

1. **The agent writes one file.** Each conversation has a fixed `draft.md`.
   Scripts do the rest: IDs, parents, statuses, which file, rendering.
   - Editing JSON directly is fragile: escaping, invented IDs and statuses.
   - One big markdown file with ID'd sections invites edits to the wrong node.
   - A fixed draft plus ingest is the most robust choice.
2. **Exchange = prompt + reply.** Keeping both in one node halves the node
   count and keeps the question next to its answer. Options (`## option:`)
   and open questions (`?? `) are pulled out of the reply by ingest.
3. **Short IDs** (`n7`, `n7b`, `q3`) rather than deep Folgezettel paths
   (`1a2b3`). These get long on mostly linear chats. Option letters are never
   reused.
4. **Prompt prefixes, not slash commands.** Slash commands need stub files and
   clash with built-ins. `@n4`, `@B`, `=`, `^`, `:dead` are regex-parsed at the
   start of the prompt. Navigation-only prompts are blocked by the hook with a
   status line, so they cost no model turn. Natural-language guessing is left
   out on purpose: a wrong guess is worse than a typed prefix.
5. **Revise in place is first-class.** The node keeps its ID, `rev` goes up,
   and the old version is kept in `history`. The draft is prefilled with the
   current version, so the agent edits rather than rewrites.
6. **Small injected context.** Inject only the draft path, the task, the
   branch from root to focus, and the open questions, never the document.
   Hook `additionalContext` over about 10k characters gets truncated to a
   preview.
7. **Nothing said only in chat is lost.** The Stop hook refuses a turn that
   didn't write the draft, once. If the agent still answers in chat, the chat
   reply becomes the node. A long chat message next to a written draft is
   kept on the node.
8. **Instructions live in the catalog** (static text, so it caches well). The
   per-turn block is short and comes last.

## Lessons from the Reed experiment

Reed made the reply a living markdown document. A wrapper reset the context
after every reply, and a SessionStart hook re-injected the document.

- **Inlining the document through hook context breaks at about 10k
  characters.** Splitting it across several SessionStart entries delivered
  everything, but in random order, and none of it was cached.
- **Hook context gets no cache breakpoint of its own.** Caching only worked
  with `--system-prompt-file` plus the system-prompt boundary marker.
- **A reset-every-turn wrapper was cheaper and faster** than one long session
  that edits in place, but produced shorter documents, scored slightly lower,
  and needed several seconds of tmux plumbing per turn.
- **Answers given only in chat were lost.** When the user asked
  "does it support X?", reset agents answered in chat and never wrote it down.
  On recall questions that scored 0/3 against 4/4 for the long session. The
  "one-line chat reply" instruction was mostly ignored. So it has to be
  enforced (decision 7), not just instructed.
- Slash commands intercepted by a UserPromptSubmit hook still need stub
  command files.

The conversation mode keeps the session; it doesn't reset. It keeps each reply
in its own node file, so the document can grow without growing the injected
context.

## Hook mechanics used (Claude Code)

| Event | Used for |
|---|---|
| SessionStart | Inject the active modes, plus where the reed conversation stands. Also fires on `resume`, `clear` and `compact`. |
| UserPromptSubmit | Re-inject when the modes changed mid-session. Parse reed prefixes. Create the exchange and draft. `decision: "block"` for navigation-only prompts. |
| PreToolUse | `permissionDecision: "deny"`: `git commit` and friends under `commit never`; writes into `.agent-modes/` other than the draft. |
| PostToolUse | Record files written this turn, for `commit always`. |
| Stop | Ingest and render the draft. `decision: "block"` when the draft was skipped or invalid, or when edited files are uncommitted under `commit always`. Uses `stop_hook_active` and `last_assistant_message`. |

Copilot (VS Code agent hooks, `.github/hooks/*.json`, and the Copilot CLI) has
`sessionStart`, `userPromptSubmitted`, `preToolUse`, `postToolUse` and
`agentStop`. Context injection and preToolUse deny should port. Prompt
blocking and Stop enforcement are best-effort there. `src/hooks.ts` already
accepts camelCase payloads.
