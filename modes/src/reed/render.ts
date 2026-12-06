// Deterministic HTML view of a reed conversation. Self-contained: no network,
// no build. Reloads itself when served over http (e.g. VS Code Live Preview).
import { writeFileSync } from "node:fs";
import {
  ancestry, children, openQuestions, oneLine, paths,
  type Exchange, type Graph, type Option, type Question,
} from "./graph.ts";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function md(text: string): string {
  const B = (globalThis as any).Bun;
  if (B?.markdown?.html) return B.markdown.html(text, { tagFilter: true });
  return `<pre>${esc(text)}</pre>`;
}

/** Mark `?? question` lines with their q-ids, so they stand out and link to the sidebar. */
function bodyHtml(g: Graph, ex: Exchange, text: string): string {
  const mine = Object.values(g.questions).filter((q) => q.raisedBy === ex.id);
  const marked = text.replace(/^(\s*(?:[-*]\s+)?)\?\?\s+(.+)$/gm, (_m, lead, q) => {
    const hit = mine.find((x) => x.text.trim() === String(q).trim());
    return `${lead}❓ **${hit ? hit.id : "?"}** ${q}`;
  });
  return md(marked);
}

const STATUS_LABEL: Record<string, string> = {
  open: "", explored: "explored", dead: "dead end", decided: "decided", superseded: "superseded",
};

function refButtons(id: string, revisable: boolean): string {
  const b = (label: string, text: string, title: string) =>
    `<button class="ref" data-copy="${esc(text)}" title="${esc(title)}">${esc(label)}</button>`;
  return b(`@${id}`, `@${id} `, "Copy: ask a follow-up under this node") +
    (revisable ? b("revise", `@${id}= `, "Copy: revise this reply in place") : "") +
    b("dead", `:dead ${id}`, "Copy: mark as a dead end");
}

function renderOption(g: Graph, o: Option): string {
  const kids = children(g, o.id).map((c) => renderNode(g, c)).join("");
  const cls = `option s-${o.status}${g.focus === o.id ? " focus" : ""}`;
  const inner = `<div class="head"><span class="id">${o.id}</span><span class="kind">option</span>
    <span class="title">${esc(o.title)}</span><span class="status">${STATUS_LABEL[o.status]}</span>${refButtons(o.id, false)}</div>
    ${o.body ? `<div class="body">${md(o.body)}</div>` : ""}${kids ? `<div class="kids">${kids}</div>` : ""}`;
  return o.status === "dead" || o.status === "superseded"
    ? `<details class="${cls}" id="${o.id}"><summary>${o.id} · ${esc(o.title)} · ${STATUS_LABEL[o.status]}</summary>${inner}</details>`
    : `<section class="${cls}" id="${o.id}">${inner}</section>`;
}

function renderExchange(g: Graph, ex: Exchange): string {
  const opts = children(g, ex.id).filter((c): c is Option => c.kind === "option");
  const follow = children(g, ex.id).filter((c): c is Exchange => c.kind === "exchange");
  const pending = g.pending?.target === ex.id;
  const cls = `exchange s-${ex.status}${g.focus === ex.id ? " focus" : ""}`;
  const reply = pending && ex.rev === 0 && !ex.source
    ? `<div class="body waiting">…writing</div>`
    : `<div class="body">${bodyHtml(g, ex, ex.body)}</div>`;
  const inner = `<div class="prompt"><span class="id">${ex.id}</span>${ex.rev ? `<span class="rev">rev ${ex.rev}</span>` : ""}
      <span class="status">${STATUS_LABEL[ex.status]}</span>${refButtons(ex.id, true)}
      <div class="ptext">${esc(ex.prompt)}</div></div>
    ${reply}
    ${ex.chat ? `<details class="chat"><summary>also said in chat</summary>${md(ex.chat)}</details>` : ""}
    ${ex.history.length ? `<details class="hist"><summary>${ex.history.length} earlier version(s)</summary>${ex.history.map((h, i) => `<div class="old"><b>rev ${i}</b>${md(h.source)}</div>`).join("")}</details>` : ""}
    ${opts.length ? `<div class="options">${opts.map((o) => renderOption(g, o)).join("")}</div>` : ""}`;
  const self = ex.status === "dead" || ex.status === "superseded"
    ? `<details class="${cls}" id="${ex.id}"><summary>${ex.id} · ${esc(oneLine(ex.prompt))} · ${STATUS_LABEL[ex.status]}</summary>${inner}</details>`
    : `<article class="${cls}" id="${ex.id}">${inner}</article>`;
  // A single follow-up continues at the same level; several are branches.
  if (follow.length === 1) return self + renderNode(g, follow[0]);
  if (follow.length > 1) return self + `<div class="branches">${follow.map((f) => `<div class="branch">${renderNode(g, f)}</div>`).join("")}</div>`;
  return self;
}

function renderNode(g: Graph, n: Exchange | Option): string {
  return n.kind === "exchange" ? renderExchange(g, n) : renderOption(g, n);
}

function questionItem(q: Question): string {
  return `<li class="q-${q.status}"><a href="#${q.raisedBy}"><b>${q.id}</b></a> ${esc(q.text)}
    ${q.status === "closed" ? `<div class="res">✓ ${esc(q.resolution || "closed")}${q.closedBy ? ` <a href="#${q.closedBy}">${q.closedBy}</a>` : ""}</div>` : `<button class="ref" data-copy=":close ${q.id} " title="Copy: close this question">close</button>`}</li>`;
}

export function renderHtml(g: Graph): string {
  const crumbs = ancestry(g, g.focus)
    .map((n) => `<a href="#${n.id}">${n.id}</a> <span>${esc(n.kind === "option" ? n.title : n.title)}</span>`)
    .join(" › ");
  const open = openQuestions(g);
  const closed = Object.values(g.questions).filter((q) => q.status === "closed");
  const decisions = g.decisions.map((d) => {
    const o = g.nodes[d.option] as Option | undefined;
    return `<li><a href="#${d.option}">${d.option}</a> ${esc(o?.title ?? "")}${d.note ? ` — ${esc(d.note)}` : ""}</li>`;
  }).join("");
  const roots = children(g, null).map((n) => renderNode(g, n)).join("");
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>reed · ${esc(g.name)}</title>
<style>
:root{--bg:#fbfaf7;--fg:#1d1d1f;--mut:#6b6b70;--line:#e3e0d8;--card:#fff;--focus:#2f6fde;--user:#f1efe8;--dead:#a0a0a5;--ok:#1f8a4c;--q:#b35c00}
@media (prefers-color-scheme:dark){:root{--bg:#17171a;--fg:#e9e9ec;--mut:#9a9aa2;--line:#2e2e34;--card:#1f1f23;--focus:#6ea0ff;--user:#26262b;--dead:#6a6a70;--ok:#4cc27e;--q:#f0a050}}
*{box-sizing:border-box}body{margin:0;font:15px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;background:var(--bg);color:var(--fg)}
header{position:sticky;top:0;z-index:2;background:var(--bg);border-bottom:1px solid var(--line);padding:.6rem 1.2rem;font-size:13px;color:var(--mut)}
header b{color:var(--fg)}header a{color:var(--focus);text-decoration:none;font-family:ui-monospace,monospace}
.wrap{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:1.5rem;padding:1.2rem;max-width:1300px;margin:auto}
@media (max-width:900px){.wrap{grid-template-columns:1fr}aside{order:-1}}
aside{position:sticky;top:3.2rem;align-self:start;font-size:13.5px}
aside h2{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--mut);margin:1rem 0 .4rem}
aside ul{list-style:none;padding:0;margin:0}aside li{padding:.35rem 0;border-bottom:1px dashed var(--line)}
aside a{color:var(--q);text-decoration:none}.q-closed{color:var(--mut)}.res{color:var(--ok);font-size:12.5px}
article,section,details.exchange,details.option{background:var(--card);border:1px solid var(--line);border-radius:10px;margin:.7rem 0;padding:.2rem 1rem .6rem}
.focus{outline:2px solid var(--focus);outline-offset:2px}
.prompt{background:var(--user);margin:0 -1rem;padding:.55rem 1rem;border-radius:10px 10px 0 0;border-bottom:1px solid var(--line)}
.ptext{white-space:pre-wrap;margin-top:.2rem}
.id{font:600 12px ui-monospace,monospace;background:var(--fg);color:var(--bg);border-radius:4px;padding:1px 6px;margin-right:.4rem}
.kind{font-size:11px;text-transform:uppercase;color:var(--mut);margin-right:.4rem}.title{font-weight:600}
.rev,.status{font-size:11.5px;color:var(--mut);margin-right:.4rem}.s-decided>.head .status,.s-decided .status{color:var(--ok);font-weight:600}
.ref{font:11px ui-monospace,monospace;border:1px solid var(--line);background:transparent;color:var(--mut);border-radius:5px;padding:0 5px;margin-left:.25rem;cursor:pointer;float:right}
.ref:hover{color:var(--focus);border-color:var(--focus)}.ref.copied{color:var(--ok)}
.options{display:grid;gap:.2rem;margin-top:.4rem}.option{border-left:4px solid var(--q)}.option.s-decided{border-left-color:var(--ok)}
.option .head{padding:.45rem 0}
.branches{display:flex;gap:1rem;overflow-x:auto;padding-bottom:.4rem}.branch{flex:1 0 380px;border-left:2px solid var(--line);padding-left:.8rem}
.kids{border-left:2px solid var(--line);padding-left:.8rem}
details>summary{cursor:pointer;color:var(--dead);padding:.4rem 0}.s-dead,.s-superseded{opacity:.75}
.waiting{color:var(--mut);font-style:italic}.chat,.hist{font-size:13.5px;color:var(--mut);margin-top:.4rem}
.old{border-top:1px dashed var(--line);margin-top:.4rem}
pre{background:var(--user);padding:.6rem;border-radius:6px;overflow-x:auto}code{font-family:ui-monospace,monospace;font-size:.92em}
table{border-collapse:collapse}td,th{border:1px solid var(--line);padding:.25rem .5rem}
.empty{color:var(--mut);padding:2rem 0}
</style></head><body>
<header><b>reed · ${esc(g.name)}</b> &nbsp; focus: ${crumbs || "<i>none yet</i>"} &nbsp;·&nbsp; ${open.length} open question${open.length === 1 ? "" : "s"}</header>
<div class="wrap"><main>${roots || `<p class="empty">No exchanges yet. Send a prompt in the agent chat.</p>`}</main>
<aside>
<h2>Open questions (${open.length})</h2><ul>${open.map(questionItem).join("") || "<li>none</li>"}</ul>
${decisions ? `<h2>Decisions</h2><ul>${decisions}</ul>` : ""}
${closed.length ? `<h2>Closed</h2><ul>${closed.map(questionItem).join("")}</ul>` : ""}
<h2>Prompt prefixes</h2><ul>
<li><code>@n4 …</code> follow up under n4 &nbsp;<code>@B …</code> option B of the focus</li>
<li><code>= …</code> revise the focus reply in place &nbsp;<code>@n4= …</code> revise n4</li>
<li><code>^</code> back to the parent &nbsp;<code>:dead [id]</code> dead end</li>
<li><code>:decide n4b [note]</code> &nbsp;<code>:close q3 [note]</code> &nbsp;<code>:map</code></li></ul>
</aside></div>
<script>
document.addEventListener("click",e=>{const b=e.target.closest("[data-copy]");if(!b)return;e.preventDefault();
navigator.clipboard.writeText(b.dataset.copy).then(()=>{b.classList.add("copied");setTimeout(()=>b.classList.remove("copied"),900)})});
const f=document.querySelector(".focus");if(f&&!location.hash)f.scrollIntoView({block:"center"});
if(location.protocol.startsWith("http")){let last=null;setInterval(async()=>{try{const r=await fetch(location.href,{method:"HEAD",cache:"no-store"});
const m=r.headers.get("last-modified")||r.headers.get("etag");if(last&&m&&m!==last)location.reload();last=m}catch{}},2000)}
</script></body></html>
`;
}

export function render(root: string, g: Graph): string {
  const p = paths(root, g.name).html;
  writeFileSync(p, renderHtml(g));
  return p;
}

export { oneLine };
