// Prompt prefixes for navigating a reed conversation. Parsed with plain regexes
// at the start of the prompt; anything else is an ordinary prompt.
//
//   (none) …        new reply under the focus
//   = …             revise the focus reply in place
//   @n4 …           new reply under n4 (an exchange or an option)
//   @B …            new reply under option B of the focus's exchange
//   @n4= …          revise n4 in place
//   ^ …   ^^ …      new reply under the parent (grandparent) of the focus
//   @n4 / ^         alone: just move the focus (no model turn)
//   :dead [id]      mark a dead end (default: the focus) and move to its parent
//   :decide <opt> [note]   mark an option decided; its open siblings become explored
//   :close <q> [note]      close an open question
//   :reopen <id>    clear a dead/explored/decided status
//   :delete [id]    delete a reply nothing is built on (default: the newest)
//   :splice <id>    remove a mid-chain reply; its one child moves up to its parent
//   :end            jump the focus to the tip of the active branch
//   :active [id]    make id (default: the focus) the active branch's tip
//   :stage <id> [id] [id]  pull 1-3 nodes to the bottom, side by side; :stage alone clears
//   :map            print where the view is
//   :new <name>     start a new conversation;  :conv <name>  switch to one
export type Parsed =
  | { kind: "command"; name: string; args: string[]; rest: string }
  | { kind: "prompt"; op: "new" | "revise"; ref?: string; up: number; text: string };

const COMMANDS = new Set(["dead", "decide", "close", "reopen", "map", "new", "conv", "help", "delete", "splice", "end", "active", "stage"]);

export function parsePrefix(prompt: string): Parsed {
  const p = prompt.trim();

  const cmd = p.match(/^:([a-z]+)\b\s*(.*)$/s);
  if (cmd && COMMANDS.has(cmd[1])) {
    const rest = cmd[2].trim();
    const args = rest ? rest.split(/\s+/) : [];
    return { kind: "command", name: cmd[1], args, rest };
  }

  const at = p.match(/^@([nN]\d+[a-zA-Z]?|[a-zA-Z])(=)?(?=\s|$)\s*(.*)$/s);
  if (at) return { kind: "prompt", op: at[2] ? "revise" : "new", ref: at[1], up: 0, text: at[3].trim() };

  const up = p.match(/^(\^+)(?=\s|$)\s*(.*)$/s);
  if (up) return { kind: "prompt", op: "new", up: up[1].length, text: up[2].trim() };

  const rev = p.match(/^=(?=\s|$)\s*(.*)$/s);
  if (rev) return { kind: "prompt", op: "revise", up: 0, text: rev[1].trim() };

  return { kind: "prompt", op: "new", up: 0, text: p };
}
