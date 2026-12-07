// Deterministic markdown view of a reed conversation (conversation.md). Open it
// in a markdown preview; it refreshes as the file changes.
import { writeFileSync } from "node:fs";
import {
  activeTip, ancestry, children, openQuestions, oneLine, paths,
  type Exchange, type Graph, type Option, type Question,
} from "./graph.ts";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Inline styles only: markdown previews keep `style` attributes but may drop
// <style> blocks. Translucent grays work on light and dark themes alike.
const C = {
  line: "rgba(127,127,127,.35)",
  tint: "rgba(127,127,127,.10)",
  mut: "opacity:.65",
  focus: "#3b82f6",
  active: "#8b5cf6",
  option: "#d97706",
  ok: "#16a34a",
  q: "#d97706",
};

const badge = (id: string, bg = "rgba(127,127,127,.55)") =>
  `<span style="font:600 11px ui-monospace,monospace;background:${bg};color:#fff;border-radius:4px;padding:1px 6px">${id}</span>`;
const pill = (text: string, color: string) =>
  `<span style="font-size:11px;border:1px solid ${color};color:${color};border-radius:10px;padding:0 7px;margin-left:6px">${text}</span>`;

/** HTML text on one line: a blank line would end the HTML block in markdown. */
const inline = (s: string) => esc(s.trim()).replace(/\n/g, "<br>");

/** Mark `?? question` lines with their q-ids, so they stand out and match the list at the top. */
function body(g: Graph, ex: Exchange, text: string): string {
  const mine = Object.values(g.questions).filter((q) => q.raisedBy === ex.id);
  return text.replace(/^(\s*(?:[-*]\s+)?)\?\?\s+(.+)$/gm, (_m, lead, q) => {
    const hit = mine.find((x) => x.text.trim() === String(q).trim());
    return `${lead}❓ **${hit ? hit.id : "?"}** ${q}`;
  }).trim();
}

const STATUS_LABEL: Record<string, string> = {
  open: "", explored: "explored", dead: "dead end", decided: "decided", superseded: "superseded",
};
const STATUS_COLOR: Record<string, string> = {
  explored: "rgba(127,127,127,.9)", dead: "rgba(127,127,127,.9)", decided: C.ok, superseded: "rgba(127,127,127,.9)",
};

function tags(g: Graph, id: string, status: string, rev = 0): string {
  return [
    rev ? pill(`rev ${rev}`, "rgba(127,127,127,.9)") : "",
    STATUS_LABEL[status] ? pill(STATUS_LABEL[status], STATUS_COLOR[status]) : "",
    g.focus === id ? pill("◀ focus", C.focus) : "",
    activeTip(g) === id ? pill("▶ active end", C.active) : "",
  ].join("");
}

/** Prefixes to copy into the chat for this node, small and muted on the right. */
const refs = (id: string, revisable: boolean) =>
  `<span style="float:right;font-size:11px;${C.mut}">` +
  [`<code>@${id} …</code>`, revisable ? `<code>@${id}= …</code>` : "", `<code>:dead ${id}</code>`].filter(Boolean).join(" ") +
  `</span>`;

/** A styled box around markdown content. Blank lines keep the markdown inside alive. */
const box = (id: string, style: string, head: string, inner: string) =>
  `<div id="${id}" style="${style}">\n\n${head}\n\n${inner}\n\n</div>`;

/** Dead and superseded nodes fold away; the rest are shown. */
/**
 * Dead and superseded nodes fold away into one compact line, everything built
 * on them included; the rest are shown.
 */
function fold(g: Graph, id: string, status: string, title: string, inner: string): string {
  if (status !== "dead" && status !== "superseded") return inner;
  const hidden = size(g, id) - 1 - children(g, id).filter((c) => c.kind === "option").length;
  const more = hidden > 0 ? ` · +${hidden} repl${hidden === 1 ? "y" : "ies"}` : "";
  const icon = status === "dead" ? "💀" : "↺";
  return `<details style="opacity:.55;margin:2px 0;font-size:12px"><summary style="cursor:pointer;padding:1px 0">` +
    `${icon} <code>${id}</code> ${esc(title)} · <i>${STATUS_LABEL[status]}</i>${more}</summary>\n\n${inner}\n\n</details>`;
}

function renderOption(g: Graph, o: Option, bottom = false): string {
  const color = o.status === "decided" ? C.ok : C.option;
  const focus = g.focus === o.id ? `;outline:2px solid ${C.focus};outline-offset:2px` : "";
  const head = `<div>${refs(o.id, false)}${badge(o.id, color)} <span style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;${C.mut}">option</span> <b>${esc(o.title)}</b>${tags(g, o.id, o.status)}</div>`;
  const kids = children(g, o.id).map((c) => renderNode(g, c));
  if (onStage(g, o.id) && !bottom) return [stub(o.id, `option: ${oneLine(o.title, 60)}`), ...kids].join("\n\n");
  if (bottom) kids.length = 0;
  const inner = [o.body ? o.body.trim() : "", ...kids].filter(Boolean).join("\n\n");
  const self = box(o.id, `border-left:4px solid ${color};background:${C.tint};border-radius:0 8px 8px 0;padding:6px 12px;margin:10px 0 10px 12px${focus}`, head, inner);
  return fold(g, o.id, o.status, `option: ${oneLine(o.title, 60)}`, self);
}

function renderExchange(g: Graph, ex: Exchange, bottom = false): string {
  const kids = children(g, ex.id);
  const opts = kids.filter((c): c is Option => c.kind === "option");
  const follow = kids.filter((c): c is Exchange => c.kind === "exchange");
  if (onStage(g, ex.id) && !bottom) return stub(ex.id, oneLine(ex.prompt, 60)) + followUps(g, ex, follow);
  const pending = g.pending?.target === ex.id && ex.rev === 0 && !ex.source;
  const focused = g.focus === ex.id;
  const head = `<div style="background:${C.tint};margin:-10px -14px 0;padding:8px 14px;border-radius:9px 9px 0 0;border-bottom:1px solid ${C.line}">` +
    `${refs(ex.id, true)}${badge(ex.id, focused ? C.focus : undefined)}${tags(g, ex.id, ex.status, ex.rev)}` +
    `<div style="margin-top:4px;font-style:italic">${inline(ex.prompt)}</div></div>`;
  const parts = [
    pending ? "<i style=\"opacity:.6\">…writing</i>" : body(g, ex, ex.body),
    ex.chat ? `<details style="${C.mut}"><summary>also said in chat</summary>\n\n${ex.chat.trim()}\n\n</details>` : "",
    ex.history.length
      ? `<details style="${C.mut}"><summary>${ex.history.length} earlier version(s)</summary>\n\n${ex.history.map((v, i) => `**rev ${i}**\n\n${v.source.trim()}`).join("\n\n---\n\n")}\n\n</details>`
      : "",
    ...opts.map((o) => renderOption(g, o)),
  ];
  const border = focused ? `2px solid ${C.focus}` : `1px solid ${C.line}`;
  // The active branch has a violet edge on the left, wherever the focus is.
  const onActive = activePath(g).has(ex.id) ? `;box-shadow:-5px 0 0 ${C.active}` : "";
  const self = box(ex.id, `display:flow-root;border:${border};border-radius:10px;padding:10px 14px;margin:14px 0${onActive}`, head, parts.filter(Boolean).join("\n\n"));
  // A dead exchange folds away together with every reply under it.
  if (bottom) return self;
  return fold(g, ex.id, ex.status, oneLine(ex.prompt, 60), self + followUps(g, ex, follow));
}

function followUps(g: Graph, ex: Exchange, follow: Exchange[]): string {
  // A single follow-up continues at the same level. Several are branches: the
  // main one (the active branch, else the focus's, else the biggest) flows down the page, and the
  // others float in a column on its left. Each node box is its own block
  // formatting context, so the main branch's boxes sit beside that column and
  // widen to full width once they are past it: the long branch wraps around.
  if (follow.length === 1) return `\n\n${renderNode(g, follow[0])}`;
  if (follow.length > 1) {
    const main = mainBranch(g, follow);
    const label = (f: Exchange) =>
      `<div style="font-size:12px;${C.mut}">branch ${follow.indexOf(f) + 1} of ${follow.length} from ${ex.id}</div>`;
    const others = follow.filter((f) => f !== main);
    const side = others.map((f) =>
      `<div style="border-left:2px dashed ${C.line};padding-left:10px;margin-bottom:10px">\n\n${label(f)}\n\n${renderNode(g, f)}\n\n</div>`);
    return `\n\n<div style="float:left;width:340px;max-width:45%;margin-right:16px">\n\n${side.join("\n\n")}\n\n</div>\n\n` +
      `${label(main)}\n\n${renderNode(g, main)}\n\n<div style="clear:both"></div>`;
  }
  return "";
}

/** Nodes in n's subtree, n included. */
/** Where a `:stage` node used to be: a one-line pointer to the bottom. */
const stub = (id: string, title: string) =>
  `<div style="font-size:12px;${C.mut};margin:8px 0">⤓ <a href="#${id}"><code>${id}</code></a> ${esc(title)} · on stage at the bottom</div>`;

const onStage = (g: Graph, id: string) => !!g.staged?.includes(id);

/**
 * The `:stage` nodes, side by side at the bottom, in equal columns. A grid with
 * minmax(0,1fr) holds the widths even when one node has a wide table; that
 * table scrolls inside its own column.
 * Only the nodes: their replies stay in the tree. */
function stageRow(g: Graph): string {
  const ids = (g.staged ?? []).filter((id) => g.nodes[id]);
  if (!ids.length) return "";
  const cols = ids.map((id) => `<div style="min-width:0;overflow-x:auto">\n\n${renderNode(g, g.nodes[id], true)}\n\n</div>`);
  return `## On stage\n\n<div style="display:grid;grid-template-columns:repeat(${ids.length},minmax(0,1fr));gap:16px;align-items:start">\n\n${cols.join("\n\n")}\n\n</div>`;
}

function size(g: Graph, id: string): number {
  return 1 + children(g, id).reduce((sum, c) => sum + size(g, c.id), 0);
}

/** Ids from the root to the tip of the active branch. */
function activePath(g: Graph): Set<string> {
  return new Set(ancestry(g, activeTip(g)).map((n) => n.id));
}

/**
 * The branch that flows down the page: the active one, so the layout holds
 * still while you revise further back; else the focus's; else the biggest.
 */
function mainBranch(g: Graph, follow: Exchange[]): Exchange {
  const active = activePath(g);
  const focus = new Set(ancestry(g, g.focus).map((n) => n.id));
  return follow.find((f) => active.has(f.id)) ?? follow.find((f) => focus.has(f.id)) ??
    follow.reduce((a, b) => (size(g, b.id) > size(g, a.id) ? b : a));
}

function renderNode(g: Graph, n: Exchange | Option, bottom = false): string {
  return n.kind === "exchange" ? renderExchange(g, n, bottom) : renderOption(g, n, bottom);
}

function questionItem(q: Question): string {
  return q.status === "closed"
    ? `- ~~**${q.id}**~~ ${q.text} — ✓ ${q.resolution || "closed"}${q.closedBy ? ` ([${q.closedBy}](#${q.closedBy}))` : ""}`
    : `- ❓ **${q.id}** ${q.text} — from [${q.raisedBy}](#${q.raisedBy}) · \`:close ${q.id} …\``;
}

/**
 * Markdown view of a reed conversation, styled with inline HTML: each node is
 * a box, options hang off their exchange with a colored edge, the focus is
 * outlined in blue. Reply bodies stay markdown. No script: markdown previews
 * strip it, and the editor's preview refreshes on its own.
 */
export function renderMarkdown(g: Graph): string {
  const crumbs = ancestry(g, g.focus).map((n) => `[${n.id}](#${n.id})`).join(" › ");
  const open = openQuestions(g);
  const closed = Object.values(g.questions).filter((q) => q.status === "closed");
  const decisions = g.decisions.map((d) => {
    const o = g.nodes[d.option] as Option | undefined;
    return `- ✓ [${d.option}](#${d.option}) ${o?.title ?? ""}${d.note ? ` — ${d.note}` : ""}`;
  });
  const roots = children(g, null).map((n) => renderNode(g, n)).join("\n\n");
  return [
    `# reed · ${g.name}`,
    `**Focus:** ${crumbs || "_none yet_"} · ${open.length} open question${open.length === 1 ? "" : "s"}`,
    activeTip(g) ? `<span style="color:${C.active}">**▶ Active branch ends at [${activeTip(g)}](#${activeTip(g)})**</span> · \`:end\` jumps there` : "",
    open.length ? `## Open questions\n\n${open.map(questionItem).join("\n")}` : "",
    decisions.length ? `## Decisions\n\n${decisions.join("\n")}` : "",
    closed.length ? `<details><summary>Closed questions (${closed.length})</summary>\n\n${closed.map(questionItem).join("\n")}\n\n</details>` : "",
    `## Conversation`,
    roots || "_No exchanges yet. Send a prompt in the agent chat._",
    stageRow(g),
    [
      "<details><summary>Prompt prefixes</summary>\n",
      "| Prefix | Effect |\n|---|---|",
      "| `@n4 …` | follow up under n4 |\n| `@B …` | under option B of the focus |",
      "| `= …` / `@n4= …` | revise the focus / n4 in place |\n| `^` | back to the parent |",
      "| `:dead [id]` | dead end |\n| `:decide n4b [note]` | choose an option |",
      "| `:close q3 [note]` | close a question |\n| `:delete [id]` | delete a reply (default: the newest) |\n| `:splice <id>` | remove a reply from a chain; its child moves up |",
      "| `:end` | focus → end of the active branch |\n| `:active [id]` | switch the active branch to the thread ending at id |",
      "| `:stage n4 n7` | pull 1-3 nodes to the bottom, side by side; `:stage` alone clears |",
      "| `:map` | show focus, active branch, open questions |",
      "\n</details>",
    ].join("\n"),
  ].filter(Boolean).join("\n\n") + "\n";
}

export function render(root: string, g: Graph): string {
  const p = paths(root, g.name).view;
  writeFileSync(p, renderMarkdown(g));
  return p;
}

export { oneLine };
