// The reed conversation graph. Scripts own every structural decision (IDs,
// parents, statuses, which file to write); the agent only writes markdown into
// draft.md, which `ingest` turns into nodes.
//
//   .agent-modes/reed/<name>/
//     graph.json      # this file's Graph, written only by these scripts
//     events.jsonl    # append-only log of every operation
//     draft.md        # the ONE file the agent writes
//     nodes/<id>.md   # each exchange's last ingested draft, for reading back
//     conversation.md # rendered view (render.ts)
//
// IDs:  n7   an exchange: one user prompt + the agent's reply
//       n7b  option B offered in n7's reply (`## option: ...`)
//       q3   an open question raised in a reply (`?? ...`)
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ensureModesDir, hash, modesDir, readJson, writeJson } from "../state.ts";

export type Status = "open" | "explored" | "dead" | "decided" | "superseded";

export type Revision = { prompt: string; source: string; at: string };

export type Exchange = {
  kind: "exchange";
  id: string;
  /** An exchange or option id; null for the first exchange of a conversation. */
  parent: string | null;
  prompt: string;
  /** The ingested draft, verbatim (so a revision can start from it). */
  source: string;
  /** source minus option sections: what is shown as the reply body. */
  body: string;
  title: string;
  status: Status;
  rev: number;
  history: Revision[];
  created: string;
  /** A long chat reply from the turn that wrote this node, kept so it isn't lost. */
  chat?: string;
  /** Option letters handed out so far; letters are never reused. */
  letters?: number;
};

export type Option = {
  kind: "option";
  id: string;
  parent: string;
  title: string;
  body: string;
  status: Status;
};

export type Question = {
  id: string;
  raisedBy: string;
  text: string;
  status: "open" | "closed";
  resolution?: string;
  closedBy?: string;
};

export type Pending = { op: "new" | "revise"; target: string; draftHash: string; prompt: string };

export type Graph = {
  name: string;
  created: string;
  seq: number;
  qseq: number;
  focus: string | null;
  /** Tip of the active branch: the newest reply, unless set with `:active`. Revisions don't move it. */
  active?: string | null;
  nodes: Record<string, Exchange | Option>;
  questions: Record<string, Question>;
  decisions: { at: string; option: string; note?: string }[];
  pending?: Pending;
  /** Up to 3 nodes pulled to the bottom of the view, side by side (`:stage`). */
  staged?: string[];
};

export const now = () => new Date().toISOString();

export function convDir(root: string, name: string): string {
  return join(modesDir(root), "reed", name);
}

export const paths = (root: string, name: string) => {
  const dir = convDir(root, name);
  return {
    dir,
    graph: join(dir, "graph.json"),
    events: join(dir, "events.jsonl"),
    draft: join(dir, "draft.md"),
    nodes: join(dir, "nodes"),
    view: join(dir, "conversation.md"),
  };
};

export function loadGraph(root: string, name: string): Graph {
  return readJson<Graph>(paths(root, name).graph, {
    name,
    created: now(),
    seq: 0,
    qseq: 0,
    focus: null,
    nodes: {},
    questions: {},
    decisions: [],
  });
}

export function saveGraph(root: string, g: Graph, event?: Record<string, unknown>): void {
  ensureModesDir(root);
  const p = paths(root, g.name);
  mkdirSync(p.nodes, { recursive: true });
  writeJson(p.graph, g);
  if (event) appendFileSync(p.events, JSON.stringify({ at: now(), ...event }) + "\n");
}

// ---------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------

export function exchanges(g: Graph): Exchange[] {
  return Object.values(g.nodes).filter((n): n is Exchange => n.kind === "exchange");
}

export function children(g: Graph, id: string | null): (Exchange | Option)[] {
  const list = Object.values(g.nodes).filter((n) => n.parent === id);
  // Options first (they belong to the reply), then follow-up exchanges in order.
  return list.sort((a, b) => (a.kind === b.kind ? cmpId(a.id, b.id) : a.kind === "option" ? -1 : 1));
}

function cmpId(a: string, b: string): number {
  const na = parseInt(a.slice(1)), nb = parseInt(b.slice(1));
  return na !== nb ? na - nb : a.localeCompare(b);
}

/** root ... id */
export function ancestry(g: Graph, id: string | null): (Exchange | Option)[] {
  const out: (Exchange | Option)[] = [];
  let cur = id ? g.nodes[id] : undefined;
  const seen = new Set<string>();
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    out.unshift(cur);
    cur = cur.parent ? g.nodes[cur.parent] : undefined;
  }
  return out;
}

/** The exchange a node belongs to: itself, or an option's parent. */
export function owningExchange(g: Graph, id: string | null): Exchange | undefined {
  const n = id ? g.nodes[id] : undefined;
  if (!n) return undefined;
  return n.kind === "exchange" ? n : (g.nodes[n.parent] as Exchange | undefined);
}

export function openQuestions(g: Graph): Question[] {
  return Object.values(g.questions)
    .filter((q) => q.status === "open")
    .sort((a, b) => parseInt(a.id.slice(1)) - parseInt(b.id.slice(1)));
}

export function oneLine(text: string, max = 70): string {
  const line = text
    .split("\n")
    .map((l) => l.replace(/^#+\s*|^[-*]\s+|[*_`]/g, "").trim())
    .find((l) => l && !l.startsWith("<!--") && !/^\?[?=]\s/.test(l)) ?? "";
  return line.length > max ? line.slice(0, max - 1) + "…" : line;
}

/** Accepts `n4`, `n4b`, `N4B`, `q3`, and option letters relative to the focus (`B`). */
export function resolveRef(g: Graph, ref: string): string | undefined {
  const r = ref.trim();
  if (/^[nNqQ]\d+[a-zA-Z]?$/.test(r)) {
    const id = r[0].toLowerCase() + r.slice(1, r.length).replace(/[A-Z]$/, (c) => c.toLowerCase());
    return g.nodes[id] || g.questions[id] ? id : undefined;
  }
  if (/^[a-zA-Z]$/.test(r)) {
    const ex = owningExchange(g, g.focus);
    const id = ex ? ex.id + r.toLowerCase() : undefined;
    return id && g.nodes[id] ? id : undefined;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// The draft
// ---------------------------------------------------------------------------

/**
 * The draft's header comment. It carries the turn's task, so an agent whose host
 * can't inject per-prompt context (Copilot) still learns it by reading the draft.
 */
export function draftHeader(g: Graph, p: Pending, note = ""): string {
  const safe = note.replace(/-->/g, "-- >").trim();
  return `<!-- reed: ${p.op === "new" ? "reply" : "revision"} for ${p.target}. Write your whole reply below this comment; it replaces the node on ingest.${safe ? `\n${safe}\n` : " "}-->\n`;
}

export function readDraft(root: string, name: string): string {
  const p = paths(root, name).draft;
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}

export function stripHeader(draft: string): string {
  return draft.replace(/^\s*<!--\s*reed:[\s\S]*?-->\s*\n?/, "");
}

/** Prepare the draft for the next turn and record what it looked like. */
export function prepareDraft(
  root: string, g: Graph, op: "new" | "revise", target: string, prompt: string,
  note: (g: Graph) => string = () => "",
): void {
  const ex = g.nodes[target] as Exchange;
  const pending: Pending = { op, target, prompt, draftHash: "" };
  g.pending = pending;
  const text = draftHeader(g, pending, note(g)) + (op === "revise" ? ex.source : "");
  pending.draftHash = hash(text);
  g.pending = pending;
  saveGraph(root, g);
  writeFileSync(paths(root, g.name).draft, text);
}

export function draftChanged(root: string, g: Graph): boolean {
  return !!g.pending && hash(readDraft(root, g.name)) !== g.pending.draftHash;
}

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------

/** New exchange under the focus (or under `parent`). Becomes the focus. */
export function newExchange(g: Graph, prompt: string, parent = g.focus): Exchange {
  const id = `n${++g.seq}`;
  const ex: Exchange = {
    kind: "exchange", id, parent, prompt, source: "", body: "", title: oneLine(prompt) || id,
    status: "open", rev: 0, history: [], created: now(),
  };
  g.nodes[id] = ex;
  g.focus = id;
  g.active = id;
  return ex;
}

/** Tip of the active branch: g.active, else the newest exchange. */
export function activeTip(g: Graph): string | null {
  if (g.active && g.nodes[g.active]) return g.active;
  const all = exchanges(g).sort((a, b) => cmpId(a.id, b.id));
  return all.length ? all[all.length - 1].id : null;
}

/** The newest exchange, for `:delete` with no id. */
export function newestExchange(g: Graph): string | undefined {
  const all = exchanges(g).sort((a, b) => cmpId(a.id, b.id));
  return all[all.length - 1]?.id;
}

/**
 * Delete an exchange that nothing has been built on: its options, the
 * questions it raised and the decisions on its options go with it; questions it
 * closed open again. Returns an error, or undefined on success.
 */
export function deleteExchange(root: string, g: Graph, id: string): string | undefined {
  return removeExchange(root, g, id, false);
}

/**
 * Splice an exchange out of a chain: like delete, but its one child reply (if
 * any) moves up to its parent. Refuses a branch point: more than one child
 * reply, or a reply built under one of its options.
 */
export function spliceExchange(root: string, g: Graph, id: string): string | undefined {
  return removeExchange(root, g, id, true);
}

function removeExchange(root: string, g: Graph, id: string, splice: boolean): string | undefined {
  const ex = g.nodes[id];
  if (!ex || ex.kind !== "exchange") return `${id} is not a reply`;
  const opts = children(g, id).filter((c): c is Option => c.kind === "option");
  const direct = children(g, id).filter((c): c is Exchange => c.kind === "exchange");
  const underOpts = opts.flatMap((o) => children(g, o.id));
  let child: Exchange | undefined;
  if (splice) {
    if (underOpts.length) return `${id} is a branch point (replies under its options: ${underOpts.map((b) => b.id).join(", ")}): can't splice`;
    if (direct.length > 1) return `${id} is a branch point (replies ${direct.map((b) => b.id).join(", ")}): can't splice`;
    child = direct[0];
  } else if (direct.length || underOpts.length) {
    return `${id} has replies under it (${[...direct, ...underOpts].map((b) => b.id).join(", ")}): delete those first, :splice it, or mark it :dead`;
  }
  if (child) child.parent = ex.parent;
  for (const o of opts) delete g.nodes[o.id];
  const gone = new Set([id, ...opts.map((o) => o.id)]);
  g.decisions = g.decisions.filter((d) => !gone.has(d.option));
  for (const q of Object.values(g.questions)) {
    if (q.raisedBy === id) delete g.questions[q.id];
    else if (q.closedBy === id) {
      q.status = "open";
      delete q.resolution;
      delete q.closedBy;
    }
  }
  delete g.nodes[id];
  if (g.pending?.target === id) delete g.pending;
  if (g.focus && gone.has(g.focus)) g.focus = child?.id ?? ex.parent;
  if (g.active && gone.has(g.active)) g.active = child?.id ?? null;
  rmSync(join(paths(root, g.name).nodes, `${id}.md`), { force: true });
  return undefined;
}

export type ParsedDraft = {
  body: string;
  options: { title: string; body: string }[];
  raised: string[];
  closes: { id: string; text: string }[];
};

/**
 * Draft conventions (all optional):
 *   ## option: <title>   starts an option section; it runs to the next `## ` heading
 *   ?? <question>        raises an open question (also as `- ?? ...`)
 *   ?= q3 <answer>       answers/closes open question q3
 */
export function parseDraft(draft: string): ParsedDraft {
  const lines = stripHeader(draft).replace(/\r\n/g, "\n").split("\n");
  const body: string[] = [];
  const options: { title: string; lines: string[] }[] = [];
  const raised: string[] = [];
  const closes: { id: string; text: string }[] = [];
  let cur: { title: string; lines: string[] } | null = null;
  let fence = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (!fence) {
      const opt = line.match(/^##\s+option\s*:\s*(.+?)\s*$/i);
      if (opt) {
        cur = { title: opt[1], lines: [] };
        options.push(cur);
        continue;
      }
      if (/^##\s/.test(line) || /^#\s/.test(line)) cur = null;
      const q = line.match(/^\s*(?:[-*]\s+)?\?\?\s+(.+?)\s*$/);
      if (q) raised.push(q[1]);
      const c = line.match(/^\s*(?:[-*]\s+)?\?=\s*([qQ]\d+)\b[:\s-]*(.*?)\s*$/);
      if (c) closes.push({ id: c[1].toLowerCase(), text: c[2] });
    }
    (cur ? cur.lines : body).push(line);
  }
  return {
    body: body.join("\n").trim(),
    options: options.map((o) => ({ title: o.title, body: o.lines.join("\n").trim() })),
    raised,
    closes,
  };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Turn the draft into the pending target's content. Returns validation errors (empty = ok). */
export function ingest(root: string, g: Graph, draft: string): string[] {
  const p = g.pending;
  if (!p) return [];
  const ex = g.nodes[p.target] as Exchange | undefined;
  if (!ex) return [`node ${p.target} no longer exists`];
  const parsed = parseDraft(draft);
  const errors: string[] = [];
  if (!parsed.body && parsed.options.length === 0) errors.push("the draft is empty: write your reply into it");
  parsed.options.forEach((o, i) => o.title || errors.push(`option ${i + 1} has no title`));
  for (const c of parsed.closes) if (!g.questions[c.id]) errors.push(`?= ${c.id}: there is no open question ${c.id}`);
  if (errors.length) return errors;

  if (p.op === "revise") ex.history.push({ prompt: ex.prompt, source: ex.source, at: now() });
  if (p.op === "revise") ex.rev += 1;
  if (p.op === "revise" && p.prompt) ex.prompt = `${ex.prompt}\n\n↻ ${p.prompt}`;
  ex.source = stripHeader(draft).trim();
  ex.body = parsed.body;
  ex.title = oneLine(parsed.body) || oneLine(ex.prompt) || ex.id;

  // Options: keep letters stable across revisions by matching titles.
  const existing = Object.values(g.nodes).filter((n): n is Option => n.kind === "option" && n.parent === ex.id);
  const used = new Set<string>();
  for (const o of parsed.options) {
    let match = existing.find((e) => !used.has(e.id) && norm(e.title) === norm(o.title));
    if (!match) {
      let letter = ex.letters ?? 0;
      while (g.nodes[ex.id + String.fromCharCode(97 + letter)] && letter < 25) letter++;
      ex.letters = letter + 1;
      const id = ex.id + String.fromCharCode(97 + letter);
      match = { kind: "option", id, parent: ex.id, title: o.title, body: "", status: "open" };
      g.nodes[id] = match;
    }
    match.title = o.title;
    match.body = o.body;
    if (match.status === "superseded") match.status = "open";
    used.add(match.id);
  }
  for (const e of existing) {
    if (used.has(e.id)) continue;
    if (children(g, e.id).length) e.status = "superseded";
    else delete g.nodes[e.id];
  }

  // Open questions: dedupe against what this node already raised.
  const mine = Object.values(g.questions).filter((q) => q.raisedBy === ex.id);
  for (const text of parsed.raised) {
    if (mine.some((q) => norm(q.text) === norm(text))) continue;
    const id = `q${++g.qseq}`;
    g.questions[id] = { id, raisedBy: ex.id, text, status: "open" };
  }
  for (const c of parsed.closes) {
    const q = g.questions[c.id];
    q.status = "closed";
    q.resolution = c.text;
    q.closedBy = ex.id;
  }

  writeFileSync(join(paths(root, g.name).nodes, `${ex.id}.md`), `<!-- ${ex.id} · prompt: ${oneLine(ex.prompt, 200)} -->\n${ex.source}\n`);
  delete g.pending;
  saveGraph(root, g, { op: p.op === "new" ? "reply" : "revise", id: ex.id, rev: ex.rev });
  return [];
}

export function setStatus(g: Graph, id: string, status: Status): void {
  const n = g.nodes[id];
  if (n) n.status = status;
}

/** Mark an option decided; its open siblings become explored. */
export function decide(g: Graph, optionId: string, note?: string): string | undefined {
  const o = g.nodes[optionId];
  if (!o || o.kind !== "option") return `${optionId} is not an option`;
  for (const n of Object.values(g.nodes)) {
    if (n.kind === "option" && n.parent === o.parent && n.id !== o.id && n.status === "open") n.status = "explored";
  }
  o.status = "decided";
  g.decisions.push({ at: now(), option: o.id, note });
  return undefined;
}
