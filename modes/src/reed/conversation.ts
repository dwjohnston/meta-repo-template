// Hook behaviour for reed = conversation.
import { relative } from "node:path";
import { readState, writeState } from "../state.ts";
import {
  activeTip, ancestry, decide, deleteExchange, spliceExchange, draftChanged, newestExchange, ingest, loadGraph, newExchange, oneLine, openQuestions, owningExchange,
  paths, prepareDraft, readDraft, resolveRef, saveGraph, setStatus, draftHeader,
  type Exchange, type Graph,
} from "./graph.ts";
import { parsePrefix } from "./prefix.ts";
import { render } from "./render.ts";

export const DEFAULT_CONVERSATION = "main";

/** Long chat replies are kept on the node, so nothing said only in chat is lost. */
const CHAT_KEEP_CHARS = 400;

export function conversationName(root: string): string {
  return readState(root).conversation || DEFAULT_CONVERSATION;
}

export function openGraph(root: string): Graph {
  return loadGraph(root, conversationName(root));
}

const q = (s: string) => JSON.stringify(s);

function label(g: Graph, id: string): string {
  const n = g.nodes[id];
  if (!n) return id;
  return n.kind === "option" ? `${id} (option ${q(n.title)})` : `${id} ${q(n.title)}`;
}

export function breadcrumb(g: Graph, id: string | null): string {
  return ancestry(g, id).map((n) => label(g, n.id)).join(" › ") || "(start of conversation)";
}

function openQuestionsLine(g: Graph): string {
  const open = openQuestions(g);
  if (!open.length) return "Open questions: none.";
  return "Open questions:\n" + open.map((x) => `- ${x.id} (from ${x.raisedBy}): ${oneLine(x.text, 120)}`).join("\n");
}

/** The turn's task, branch and open questions: short, never the document itself. */
function turnLines(root: string, g: Graph): string[] {
  const p = paths(root, g.name);
  const pend = g.pending!;
  const ex = g.nodes[pend.target] as Exchange;
  const task = pend.op === "new"
    ? `Write reply ${ex.id}, under ${ex.parent ? label(g, ex.parent) : "nothing (first exchange)"}.`
    : `Revise ${ex.id} in place. The draft already holds its current version (rev ${ex.rev}): edit it to address the prompt and keep what still holds.`;
  return [
    task,
    `Branch, root to focus: ${pend.op === "revise" ? breadcrumb(g, ex.id) : `${breadcrumb(g, ex.parent)} › ${ex.id}`}`,
    `Earlier chat turns that are not on this branch are side branches: build on this branch only. Replies on the branch are in ${relative(root, p.nodes) || p.nodes}/<id>.md if you need to re-read one.`,
    openQuestionsLine(g),
  ];
}

/** Per-prompt context (Claude Code). Hook context is capped at 10k chars, so keep it short. */
function turnContext(root: string, g: Graph): string {
  return [
    `<reed-conversation name=${q(g.name)}>`,
    `Write your reply into: ${paths(root, g.name).draft}`,
    ...turnLines(root, g),
    `</reed-conversation>`,
  ].join("\n");
}

export type PromptResult = { block?: string; context?: string };

/** Finish an interrupted turn: a draft that was written but never ingested. */
function settlePending(root: string, g: Graph): void {
  if (g.pending && draftChanged(root, g)) ingest(root, g, readDraft(root, g.name));
  if (g.pending) {
    // Never written: drop an empty new node rather than leave a hole.
    const ex = g.nodes[g.pending.target] as Exchange | undefined;
    if (ex && g.pending.op === "new" && !ex.source) {
      delete g.nodes[ex.id];
      if (g.focus === ex.id) g.focus = ex.parent;
    }
    delete g.pending;
    saveGraph(root, g, { op: "abandon" });
  }
}

export function onPrompt(root: string, prompt: string): PromptResult {
  let g = openGraph(root);
  settlePending(root, g);
  const parsed = parsePrefix(prompt);
  const view = () => paths(root, g.name).view;

  if (parsed.kind === "command") {
    const msg = runCommand(root, g, parsed.name, parsed.args, parsed.rest);
    g = openGraph(root);
    render(root, g);
    return { block: `reed: ${msg}\nView: ${view()}` };
  }

  // Resolve where the new reply goes.
  let anchor = g.focus;
  if (parsed.ref) {
    const id = resolveRef(g, parsed.ref);
    if (!id || !g.nodes[id]) return { block: `reed: no node ${parsed.ref}. Focus is ${g.focus ?? "unset"}.` };
    anchor = id;
  }
  for (let i = 0; i < parsed.up; i++) anchor = anchor ? (g.nodes[anchor]?.parent ?? null) : null;

  if (!parsed.text) {
    g.focus = anchor;
    saveGraph(root, g, { op: "focus", id: anchor });
    render(root, g);
    return { block: `reed: focus → ${breadcrumb(g, anchor)}\nView: ${view()}` };
  }

  if (parsed.op === "revise") {
    const ex = owningExchange(g, anchor);
    if (!ex) return { block: "reed: nothing to revise yet." };
    g.focus = ex.id;
    prepareDraft(root, g, "revise", ex.id, parsed.text, (g) => turnLines(root, g).join("\n"));
  } else {
    const ex = newExchange(g, parsed.text, anchor);
    prepareDraft(root, g, "new", ex.id, "", (g) => turnLines(root, g).join("\n"));
    saveGraph(root, g, { op: "prompt", id: ex.id, parent: anchor });
  }
  render(root, g);
  return { context: turnContext(root, g) };
}

function runCommand(root: string, g: Graph, name: string, args: string[], rest: string): string {
  const ref = (r?: string) => (r ? resolveRef(g, r) : g.focus ?? undefined);
  switch (name) {
    case "dead": {
      const id = ref(args[0]);
      if (!id || !g.nodes[id]) return `no node ${args[0] ?? "in focus"}`;
      setStatus(g, id, "dead");
      if (g.focus === id || (g.focus && ancestry(g, g.focus).some((n) => n.id === id))) g.focus = g.nodes[id].parent;
      saveGraph(root, g, { op: "dead", id });
      return `${id} marked dead end. Focus → ${breadcrumb(g, g.focus)}`;
    }
    case "reopen": {
      const id = ref(args[0]);
      if (!id || !g.nodes[id]) return `no node ${args[0] ?? "in focus"}`;
      setStatus(g, id, "open");
      saveGraph(root, g, { op: "reopen", id });
      return `${id} reopened`;
    }
    case "decide": {
      const id = ref(args[0]);
      const err = id ? decide(g, id, args.slice(1).join(" ") || undefined) : `no node ${args[0]}`;
      if (err) return err;
      g.focus = id!;
      saveGraph(root, g, { op: "decide", id });
      return `${id} decided. Focus → ${breadcrumb(g, g.focus)}`;
    }
    case "close": {
      const id = args[0]?.toLowerCase();
      const question = id ? g.questions[id] : undefined;
      if (!question) return `no question ${args[0] ?? ""}`.trim();
      question.status = "closed";
      question.resolution = args.slice(1).join(" ") || "closed by the user";
      saveGraph(root, g, { op: "close", id });
      return `${id} closed`;
    }
    case "new":
    case "conv": {
      const nm = (args[0] || "").replace(/[^\w.-]/g, "");
      if (!nm) return `usage: :${name} <name>`;
      const s = readState(root);
      s.conversation = nm;
      writeState(root, s);
      const ng = loadGraph(root, nm);
      saveGraph(root, ng, { op: "open" });
      render(root, ng);
      return `conversation ${q(nm)} (${Object.keys(ng.nodes).length ? "existing" : "new"})`;
    }
    case "delete": {
      const id = args[0] ? ref(args[0]) : newestExchange(g);
      if (!id) return args[0] ? `no node ${args[0]}` : "nothing to delete";
      const err = deleteExchange(root, g, id);
      if (err) return err;
      saveGraph(root, g, { op: "delete", id });
      return `${id} deleted. Focus → ${breadcrumb(g, g.focus)}`;
    }
    case "splice": {
      const id = args[0] ? ref(args[0]) : undefined;
      if (!id) return args[0] ? `no node ${args[0]}` : "usage: :splice <id>";
      const err = spliceExchange(root, g, id);
      if (err) return err;
      saveGraph(root, g, { op: "splice", id });
      return `${id} spliced out. Focus → ${breadcrumb(g, g.focus)}`;
    }
    case "end": {
      g.focus = activeTip(g);
      saveGraph(root, g, { op: "focus", id: g.focus });
      return `focus → end of the active branch: ${breadcrumb(g, g.focus)}`;
    }
    case "active": {
      const id = ref(args[0]);
      if (!id || !g.nodes[id]) return `no node ${args[0] ?? "in focus"}`;
      g.active = id;
      saveGraph(root, g, { op: "active", id });
      return `active branch → ${breadcrumb(g, id)}`;
    }
    case "stage": {
      if (!args.length) {
        delete g.staged;
        saveGraph(root, g, { op: "stage" });
        return "nothing pulled to the bottom";
      }
      if (args.length > 3) return "usage: :stage <id> [id] [id] (1-3 nodes)";
      const ids: string[] = [];
      for (const a of args) {
        const id = resolveRef(g, a);
        if (!id || !g.nodes[id]) return `no node ${a}`;
        if (!ids.includes(id)) ids.push(id);
      }
      g.staged = ids;
      saveGraph(root, g, { op: "stage", id: ids.join(",") });
      return `${ids.join(", ")} pulled to the bottom, side by side (:stage alone puts them back)`;
    }
    case "map":
      return `focus → ${breadcrumb(g, g.focus)}\nactive → ${breadcrumb(g, activeTip(g))}\n${openQuestionsLine(g)}`;
    default:
      return "prefixes: @n4 …, @B …, = …, @n4= …, ^ …, :dead [id], :decide <opt>, :close <q>, :reopen <id>, :delete [id], :splice <id>, :end, :active [id], :stage <ids>, :map, :new <name>, :conv <name>";
  }
}

export type StopResult = { block?: string; context?: string };

export function onStop(root: string, lastMessage: string, stopHookActive: boolean): StopResult {
  const g = openGraph(root);
  const pend = g.pending;
  if (!pend) return {};
  const p = paths(root, g.name);
  const msg = lastMessage.trim();

  if (draftChanged(root, g)) {
    const errors = ingest(root, g, readDraft(root, g.name));
    if (errors.length && !stopHookActive) {
      return { block: `The reed draft ${p.draft} has problems:\n- ${errors.join("\n- ")}\nFix the draft; keep your chat reply to one line.` };
    }
    if (errors.length) {
      render(root, g);
      return {};
    }
  } else if (!stopHookActive) {
    return {
      block: `Reed conversation mode: write your reply into ${p.draft}, not in the chat. The chat is not kept. Put the whole answer in that file now, then end with a one-line chat message.`,
    };
  } else if (msg) {
    // Second refusal: keep what was said rather than lose it.
    if (pend.op === "new") {
      ingest(root, g, draftHeader(g, pend) + msg);
    } else {
      const ex = g.nodes[pend.target] as Exchange;
      ex.chat = msg;
      delete g.pending;
      saveGraph(root, g, { op: "chat-only", id: ex.id });
    }
    render(root, g);
    return {};
  }

  const fresh = openGraph(root);
  const ex = fresh.nodes[pend.target] as Exchange | undefined;
  if (ex && msg.length > CHAT_KEEP_CHARS) {
    ex.chat = msg;
    saveGraph(root, fresh);
  }
  render(root, fresh);
  return {};
}

/**
 * The conversation part of `/mode` status, for the user rather than the agent:
 * one emoji label per line, the focus as its title plus ancestor ids, paths
 * relative to the project, one line per open question.
 */
export function humanStatus(root: string): string[] {
  const g = openGraph(root);
  const p = paths(root, g.name);
  const chain = ancestry(g, g.focus);
  const at = chain.pop();
  const lines = [
    at ? `  📍 at       ${at.id}  ${oneLine(at.kind === "option" ? `option: ${at.title}` : at.title, 60)}` : "  📍 at       (start of conversation)",
  ];
  if (chain.length) lines.push(`              ↳ ${chain.map((n) => n.id).join(" › ")}`);
  const tip = activeTip(g);
  if (tip && tip !== g.focus) lines.push(`  ▶️ active   ${tip}  (:end jumps there)`);
  lines.push(`  👁 view     ${relative(root, p.view)}`);
  const open = openQuestions(g);
  lines.push("", open.length ? `  ❓ open questions (${open.length})` : "  ✅ no open questions");
  for (const x of open) lines.push(`    ${x.id.padEnd(4)}${oneLine(x.text, 64)}`);
  return lines;
}

/** Context for the start of a session: where the conversation is. */
export function sessionContext(root: string): string {
  const g = openGraph(root);
  return [
    `Reed conversation ${q(g.name)}. Draft (the only file you write for replies): ${paths(root, g.name).draft}`,
    `View: ${paths(root, g.name).view}`,
    `Focus: ${breadcrumb(g, g.focus)}`,
    openQuestionsLine(g),
  ].join("\n");
}

export function draftPath(root: string): string {
  return paths(root, conversationName(root)).draft;
}
