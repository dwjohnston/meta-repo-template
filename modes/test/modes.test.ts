import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { handle } from "../src/hooks.ts";
import { main as cli } from "../src/cli.ts";
import { loadGraph, parseDraft, paths } from "../src/reed/graph.ts";
import { parsePrefix } from "../src/reed/prefix.ts";
import { commitNeverDeny } from "../src/commit.ts";
import { readState } from "../src/state.ts";

let root: string;
const S = { session_id: "s1" };

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "modes-"));
  process.env.AGENT_MODES_ROOT = root;
  spyLog();
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  delete process.env.AGENT_MODES_ROOT;
});

let logged: string[] = [];
function spyLog() {
  logged = [];
  console.log = (...a: unknown[]) => void logged.push(a.join(" "));
  console.error = (...a: unknown[]) => void logged.push(a.join(" "));
}

const ctx = (out: any) => out?.hookSpecificOutput?.additionalContext as string | undefined;
const prompt = (text: string) => handle("UserPromptSubmit", { ...S, prompt: text }) as any;
const stop = (msg = "", active = false) =>
  handle("Stop", { ...S, last_assistant_message: msg, stop_hook_active: active }) as any;
const draft = () => paths(root, "main").draft;
const graph = () => loadGraph(root, "main");

describe("no modes", () => {
  test("hooks do nothing and create nothing without .agent-modes/", () => {
    expect(handle("SessionStart", S)).toBeUndefined();
    expect(prompt("hi")).toBeUndefined();
    expect(existsSync(join(root, ".agent-modes"))).toBe(false);
  });
});

describe("mode CLI and injection", () => {
  test("set, inject at session start, gitignore itself", () => {
    expect(cli(["commit", "never"])).toBe(0);
    expect(readFileSync(join(root, ".agent-modes/.gitignore"), "utf8")).toContain("*");
    const text = ctx(handle("SessionStart", S))!;
    expect(text).toContain("commit = never");
    // Same modes: nothing re-injected on the next prompt.
    expect(prompt("hello")).toBeUndefined();
  });

  test("a mode change reaches a running session on its next prompt", () => {
    cli(["commit", "never"]);
    handle("SessionStart", S);
    cli(["commit", "always"]);
    expect(ctx(prompt("go"))).toContain("commit = always");
    cli(["off"]);
    expect(ctx(prompt("go"))).toContain("turned all agent modes off");
  });

  test("unknown axis or value is rejected", () => {
    expect(cli(["nope", "x"])).toBe(2);
    expect(cli(["commit", "sometimes"])).toBe(2);
  });
});

describe("commit modes", () => {
  test("never: blocks history-writing git commands", () => {
    expect(commitNeverDeny("git commit -m x")).toBeDefined();
    expect(commitNeverDeny("cd a && git -C b push origin main")).toBeDefined();
    expect(commitNeverDeny("git status && git diff")).toBeUndefined();
    expect(commitNeverDeny("echo 'git log'")).toBeUndefined();
    cli(["commit", "never"]);
    const out = handle("PreToolUse", { ...S, tool_name: "Bash", tool_input: { command: "git commit -am wip" } }) as any;
    expect(out.hookSpecificOutput.permissionDecision).toBe("deny");
  });

  test("always: Stop blocks once while edited files are uncommitted", () => {
    const repo = join(root, "repo");
    mkdirSync(repo);
    const git = (...a: string[]) => spawnSync("git", a, { cwd: repo });
    git("init", "-q");
    git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "init");
    cli(["commit", "always"]);
    prompt("edit it");
    const file = join(repo, "a.txt");
    writeFileSync(file, "x");
    handle("PostToolUse", { ...S, tool_name: "Write", tool_input: { file_path: file } });
    const out = stop();
    expect(out.decision).toBe("block");
    expect(out.reason).toContain("a.txt");
    expect(stop("", true)).toBeUndefined(); // once per turn
    git("add", "a.txt");
    git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "a");
    prompt("again");
    handle("PostToolUse", { ...S, tool_name: "Write", tool_input: { file_path: file } });
    expect(stop()).toBeUndefined();
  });
});

describe("prefix parser", () => {
  test("forms", () => {
    expect(parsePrefix("hello there")).toEqual({ kind: "prompt", op: "new", up: 0, text: "hello there" });
    expect(parsePrefix("@n4b tell me more")).toMatchObject({ op: "new", ref: "n4b", text: "tell me more" });
    expect(parsePrefix("@B more")).toMatchObject({ op: "new", ref: "B" });
    expect(parsePrefix("@n4= shorter")).toMatchObject({ op: "revise", ref: "n4" });
    expect(parsePrefix("= shorter please")).toMatchObject({ op: "revise", text: "shorter please" });
    expect(parsePrefix("^^ other idea")).toMatchObject({ up: 2, text: "other idea" });
    expect(parsePrefix(":decide n4b ok")).toMatchObject({ kind: "command", name: "decide", args: ["n4b", "ok"] });
    expect(parsePrefix("@claude hi")).toMatchObject({ kind: "prompt", op: "new", text: "@claude hi" });
    expect(parsePrefix(":) nice")).toMatchObject({ kind: "prompt" });
  });
});

describe("draft parser", () => {
  test("options, questions, closes; fences are ignored", () => {
    const p = parseDraft(`<!-- reed: reply for n1. x -->
Intro

?? Which region?
?= q2 settled: yes

## option: Postgres
Solid.

## option: SQLite
Small.

## Notes
\`\`\`
## option: not an option
?? not a question
\`\`\`
`);
    expect(p.options.map((o) => o.title)).toEqual(["Postgres", "SQLite"]);
    expect(p.raised).toEqual(["Which region?"]);
    expect(p.closes).toEqual([{ id: "q2", text: "settled: yes" }]);
    expect(p.body).toContain("## Notes");
    expect(p.body).not.toContain("Postgres");
  });
});

describe("reed conversation", () => {
  beforeEach(() => {
    cli(["reed", "conversation"]);
    handle("SessionStart", S);
  });

  test("a full branching session", () => {
    // n1: a reply with options and an open question.
    const c1 = ctx(prompt("Which database?"))!;
    expect(c1).toContain(draft());
    expect(c1).toContain("Write reply n1");
    writeFileSync(draft(), readFileSync(draft(), "utf8") + "It depends.\n\n?? How much data?\n\n## option: Postgres\nBig.\n\n## option: SQLite\nSmall.\n");
    expect(stop("n1: three options")).toBeUndefined();
    let g = graph();
    expect(g.nodes.n1a.kind).toBe("option");
    expect(g.nodes.n1b.title).toBe("SQLite");
    expect(g.questions.q1.text).toBe("How much data?");
    expect(readFileSync(paths(root, "main").view, "utf8")).toContain("SQLite");

    // "tell me more about A": branch under option A.
    const c2 = ctx(prompt("@A tell me more"))!;
    expect(c2).toContain("under n1a");
    writeFileSync(draft(), "Postgres is great.\n?= q1 about 10GB\n");
    expect(stop()).toBeUndefined();
    g = graph();
    expect(g.nodes.n2.parent).toBe("n1a");
    expect(g.questions.q1.status).toBe("closed");

    // Dead end, no model turn: focus goes back to the option's parent... the option.
    const dead = prompt(":dead");
    expect(dead.decision).toBe("block");
    g = graph();
    expect(g.nodes.n2.status).toBe("dead");
    expect(g.focus).toBe("n1a");

    // Back to B.
    prompt("@n1b what about this");
    writeFileSync(draft(), "SQLite is fine.\n");
    stop();
    g = graph();
    expect(g.nodes.n3.parent).toBe("n1b");

    // Revise in place: the draft starts from the current version.
    const c4 = ctx(prompt("= add a table"))!;
    expect(c4).toContain("Revise n3");
    expect(readFileSync(draft(), "utf8")).toContain("SQLite is fine.");
    writeFileSync(draft(), "SQLite is fine.\n\n| a | b |\n|---|---|\n| 1 | 2 |\n");
    stop();
    g = graph();
    expect(g.nodes.n3.rev).toBe(1);
    expect(g.nodes.n3.history.length).toBe(1);
    expect(g.seq).toBe(3);

    // Decide.
    prompt(":decide n1b small data");
    g = graph();
    expect(g.nodes.n1b.status).toBe("decided");
    expect(g.nodes.n1a.status).toBe("explored");
    expect(g.decisions[0].option).toBe("n1b");
  });

  test("option letters stay stable across a revision", () => {
    prompt("options?");
    writeFileSync(draft(), "x\n## option: Alpha\na\n## option: Beta\nb\n");
    stop();
    prompt("= drop alpha, add gamma");
    writeFileSync(draft(), "x\n## option: Beta\nb\n## option: Gamma\nc\n");
    stop();
    const g = graph();
    expect(g.nodes.n1b.title).toBe("Beta");
    expect(g.nodes.n1c.title).toBe("Gamma"); // letters are never reused
    expect(g.nodes.n1a).toBeUndefined(); // alpha had no follow-ups, so it is gone
    prompt("= add delta");
    writeFileSync(draft(), "x\n## option: Beta\nb\n## option: Gamma\nc\n## option: Delta\nd\n");
    stop();
    expect(graph().nodes.n1d.title).toBe("Delta");
  });

  test("a reply only in chat is sent back once, then kept", () => {
    prompt("hello");
    const first = stop("Here is my long answer in chat");
    expect(first.decision).toBe("block");
    expect(first.reason).toContain(draft());
    expect(stop("Here is my long answer in chat", true)).toBeUndefined();
    expect(graph().nodes.n1.body).toContain("long answer in chat");
  });

  test("a long chat reply next to a written draft is kept on the node", () => {
    prompt("hello");
    writeFileSync(draft(), "short\n");
    const long = "x".repeat(500);
    stop(long);
    expect((graph().nodes.n1 as any).chat).toBe(long);
  });

  test("bad draft is reported once", () => {
    prompt("hello");
    writeFileSync(draft(), "?= q9 nope\n");
    const out = stop();
    expect(out.decision).toBe("block");
    expect(out.reason).toContain("q9");
  });

  test("writes inside .agent-modes other than the draft are denied", () => {
    prompt("hello");
    const deny = (fp: string) => (handle("PreToolUse", { ...S, cwd: root, tool_name: "Write", tool_input: { file_path: fp } }) as any)?.hookSpecificOutput?.permissionDecision;
    expect(deny(join(root, ".agent-modes/reed/main/graph.json"))).toBe("deny");
    expect(deny(join(root, ".agent-modes/state.json"))).toBe("deny");
    expect(deny(draft())).toBeUndefined();
    expect(deny(join(root, "src/x.ts"))).toBeUndefined();
    const bash = (command: string) => (handle("PreToolUse", { ...S, tool_name: "Bash", tool_input: { command } }) as any)?.hookSpecificOutput?.permissionDecision;
    expect(bash("echo x > .agent-modes/state.json")).toBe("deny");
    expect(bash("cat .agent-modes/reed/main/nodes/n1.md")).toBeUndefined();
  });

  test("an interrupted turn is settled on the next prompt", () => {
    prompt("first");
    // no draft written, no Stop (interrupted)
    prompt("second");
    const g = graph();
    expect(g.nodes.n1).toBeUndefined();
    expect(g.nodes.n2.parent).toBeNull();
  });

  test("bare navigation moves focus without a model turn", () => {
    prompt("a");
    writeFileSync(draft(), "A\n");
    stop();
    prompt("b");
    writeFileSync(draft(), "B\n");
    stop();
    const out = prompt("^");
    expect(out.decision).toBe("block");
    expect(graph().focus).toBe("n1");
    expect(prompt("@n9").reason).toContain("no node n9");
  });

  test("CLI navigation and separate conversations", () => {
    prompt("a");
    writeFileSync(draft(), "A\n");
    stop();
    expect(cli(["reed", ":new", "other"])).toBe(0);
    expect(ctx(prompt("fresh"))).toContain(paths(root, "other").draft);
    expect(cli(["reed", "hello", "there"])).toBe(2);
  });
});

describe("copilot host", () => {
  const C = { ...S, timestamp: "2026-12-07T00:00:00Z", cwd: "" };
  const cp = (event: string, extra: Record<string, unknown> = {}) =>
    handle(event, { ...C, cwd: root, ...extra }, "copilot") as any;

  test("output shapes: top-level additionalContext and permissionDecision", () => {
    cli(["commit", "never"]);
    expect(cp("SessionStart").additionalContext).toContain("commit = never");
    const deny = cp("PreToolUse", { tool_name: "Bash", tool_input: { command: "git commit -m x" } });
    expect(deny).toEqual({ permissionDecision: "deny", permissionDecisionReason: expect.stringContaining("git commit") });
  });

  test("Claude-registered hooks stand aside when Copilot runs them", () => {
    cli(["commit", "never"]);
    expect(handle("PreToolUse", { ...C, tool_name: "Bash", tool_input: { command: "git commit" } }, "claude")).toBeUndefined();
  });

  test("native tool names, path key, and tool_input as a JSON string", () => {
    cli(["commit", "never"]);
    const fp = join(root, ".agent-modes/state.json");
    expect(cp("PreToolUse", { tool_name: "edit", tool_input: JSON.stringify({ path: fp, old_str: "a", new_str: "b" }) }).permissionDecision).toBe("deny");
    expect(cp("PreToolUse", { tool_name: "create", tool_input: { path: join(root, "x.ts"), file_text: "" } })).toBeUndefined();
    expect(cp("PreToolUse", { toolName: "bash", toolArgs: { command: "git push" } }).permissionDecision).toBe("deny");
  });

  test("a mode change reaches Copilot on its next tool call", () => {
    cli(["commit", "never"]);
    cp("SessionStart");
    cli(["commit", "always"]);
    cp("UserPromptSubmit", { prompt: "go" }); // Copilot drops this output, so it must not count as delivered
    expect(cp("PostToolUse", { tool_name: "Read", tool_input: {} }).additionalContext).toContain("commit = always");
    expect(cp("PostToolUse", { tool_name: "Read", tool_input: {} })).toBeUndefined();
  });

  test("reed: the draft header carries the turn's context", () => {
    cli(["reed", "conversation"]);
    cp("SessionStart");
    cp("UserPromptSubmit", { prompt: "Which DB?" });
    writeFileSync(draft(), readFileSync(draft(), "utf8") + "Pick one.\n## option: Postgres\nx\n## option: SQLite\ny\n?? Data size?\n");
    expect(cp("Stop", { stop_hook_active: false })).toBeUndefined();
    cp("UserPromptSubmit", { prompt: "@B more" });
    const header = readFileSync(draft(), "utf8");
    expect(header).toContain("Write reply n2, under n1b");
    expect(header).toContain("q1");
    writeFileSync(draft(), header + "SQLite detail\n");
    cp("Stop");
    const g = graph();
    expect(g.nodes.n2.parent).toBe("n1b");
    expect(g.nodes.n2.body).toBe("SQLite detail");
    expect(g.nodes.n2.source).not.toContain("reed:");
  });

  test("reed: a chat-only reply is recovered from the transcript", () => {
    cli(["reed", "conversation"]);
    cp("UserPromptSubmit", { prompt: "hello" });
    const t = join(root, "t.jsonl");
    writeFileSync(t, [
      { type: "user", message: { role: "user", content: "hello" } },
      { type: "assistant", message: { role: "assistant", content: [{ type: "text", text: "Answer only in chat." }] } },
      { type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", name: "x" }] } },
    ].map((r) => JSON.stringify(r)).join("\n"));
    expect(cp("Stop", { transcript_path: t }).decision).toBe("block");
    expect(cp("Stop", { transcript_path: t, stop_hook_active: true })).toBeUndefined();
    expect(graph().nodes.n1.body).toBe("Answer only in chat.");
  });
});

test("debug log records payloads when debug.jsonl exists", () => {
  cli(["commit", "never"]);
  writeFileSync(join(root, ".agent-modes/debug.jsonl"), "");
  handle("PreToolUse", { ...S, tool_name: "Bash", tool_input: { command: "git push" } }, "copilot");
  const line = JSON.parse(readFileSync(join(root, ".agent-modes/debug.jsonl"), "utf8").trim());
  expect(line).toMatchObject({ event: "PreToolUse", host: "copilot", out: { permissionDecision: "deny" } });
});

describe("/mode typed as a prompt", () => {
  const blocked = (out: any) => (out?.decision === "block" ? (out.reason as string) : undefined);

  test("runs the command and blocks the prompt, even with no modes dir yet", () => {
    expect(blocked(prompt("/mode commit never"))).toBe("commit → never");
    expect(readState(root).modes.commit).toBe("never");
  });

  test("errors come back as the message too", () => {
    expect(blocked(prompt("/mode nope"))).toContain('unknown axis "nope"');
  });

  test("bare /mode shows the status", () => {
    expect(blocked(prompt("/mode"))).toContain("no modes set");
  });

  test("a value alone resolves to its axis", () => {
    expect(blocked(prompt("/mode conversation"))).toContain("reed → conversation");
  });

  test("other prompts pass through", () => {
    expect(prompt("/modelist")).toBeUndefined();
    expect(prompt("please run /mode")).toBeUndefined();
  });

  test("Copilot is not blocked (it would ignore the block)", () => {
    expect(handle("UserPromptSubmit", { ...S, prompt: "/mode commit never" }, "copilot")).toBeUndefined();
  });
});

describe("reed: active branch, :end, :delete", () => {
  const reply = (p: string, text: string) => {
    prompt(p);
    writeFileSync(draft(), readFileSync(draft(), "utf8") + text);
    expect(stop("ok")).toBeUndefined();
  };
  beforeEach(() => {
    cli(["reed", "conversation"]);
    handle("SessionStart", S);
  });

  test("the newest reply is the active end; revising back doesn't move it; :end returns", () => {
    reply("one", "A1\n");
    reply("two", "A2\n");
    reply("three", "A3\n");
    reply("@n1= shorter", "A1 short\n");
    expect(graph().focus).toBe("n1");
    expect(graph().active).toBe("n3");
    expect(readFileSync(paths(root, "main").view, "utf8")).toContain("Active branch ends at [n3]");
    prompt(":end");
    expect(graph().focus).toBe("n3");
  });

  test(":delete removes the newest reply and what it raised; reopens what it closed", () => {
    reply("one", "A1\n?? which?\n");
    reply("two", "A2\n?= q1 this\n?? more?\n");
    prompt(":delete");
    const g = graph();
    expect(g.nodes.n2).toBeUndefined();
    expect(g.focus).toBe("n1");
    expect(g.questions.q1.status).toBe("open");
    expect(g.questions.q2).toBeUndefined();
    reply("again", "A3\n");
    expect(graph().nodes.n3.parent).toBe("n1"); // ids are never reused
  });

  test(":delete refuses a reply with replies under it", () => {
    reply("one", "A1\n");
    reply("two", "A2\n");
    prompt(":delete n1");
    expect(graph().nodes.n1).toBeDefined();
  });

  test(":splice removes a mid-chain reply and moves its child up", () => {
    reply("one", "A1\n");
    reply("two", "A2\n?? q?\n");
    reply("three", "A3\n");
    prompt(":splice n2");
    const g = graph();
    expect(g.nodes.n2).toBeUndefined();
    expect(g.nodes.n3.parent).toBe("n1");
    expect(g.focus).toBe("n3");
    expect(g.questions.q1).toBeUndefined();
  });

  test(":splice refuses a branch point", () => {
    reply("one", "A1\n");
    reply("two", "A2\n");
    reply("@n1 other", "B\n");
    prompt(":splice n1");
    expect(graph().nodes.n1).toBeDefined();
    expect(graph().nodes.n2.parent).toBe("n1");
  });

  test(":splice refuses a reply built under one of its options", () => {
    reply("one", "A1\n## option: X\nx\n");
    reply("@A go", "B\n");
    prompt(":splice n1");
    expect(graph().nodes.n1).toBeDefined();
  });

  test(":active sets the active end", () => {
    reply("one", "A1\n");
    reply("two", "A2\n");
    reply("@n1 other", "B\n");
    expect(graph().active).toBe("n3");
    prompt(":active n2");
    prompt(":end");
    expect(graph().focus).toBe("n2");
  });
});

describe("reed: folding", () => {
  beforeEach(() => {
    cli(["reed", "conversation"]);
    handle("SessionStart", S);
  });
  test(":dead folds the node and every reply under it into one line", () => {
    for (const [p, t] of [["one", "A1"], ["two", "A2"], ["three", "A3"]]) {
      prompt(p);
      writeFileSync(draft(), readFileSync(draft(), "utf8") + t + "\n");
      stop("ok");
    }
    prompt(":dead n2");
    const view = readFileSync(paths(root, "main").view, "utf8");
    const open = view.indexOf("<details"), close = view.indexOf("</details>", open);
    expect(view.slice(open, close)).toContain("+1 reply");
    expect(view.indexOf('id="n3"')).toBeGreaterThan(open);
    expect(view.indexOf('id="n3"')).toBeLessThan(close);
  });
  test(":stage pulls 1-3 nodes to the bottom side by side; replies stay in the tree", () => {
    for (const [p, t] of [["one", "A1"], ["two", "A2"], ["@n1 three", "A3"]]) {
      prompt(p);
      writeFileSync(draft(), readFileSync(draft(), "utf8") + t + "\n");
      stop("ok");
    }
    const view = () => readFileSync(paths(root, "main").view, "utf8");
    prompt(":stage n1 n3");
    expect(loadGraph(root, "main").staged).toEqual(["n1", "n3"]);
    const v = view(), row = v.indexOf("## On stage");
    expect(row).toBeGreaterThan(v.indexOf('id="n2"'));
    expect(v.indexOf('id="n1"')).toBeGreaterThan(row);
    expect(v.indexOf('id="n3"')).toBeGreaterThan(v.indexOf('id="n1"'));
    expect(v).toContain("display:grid");
    expect(v).toContain("on stage at the bottom");
    expect(prompt(":stage n1 n2 n3 n1").reason ?? "").toBeTruthy();
    prompt(":stage");
    expect(loadGraph(root, "main").staged).toBeUndefined();
    expect(view()).not.toContain("## On stage");
  });
});

describe("/mode status view", () => {
  const blocked = (out: any) => (out?.decision === "block" ? (out.reason as string) : undefined);
  test("shows emoji labels, the focus title and one line per open question", () => {
    cli(["reed", "conversation"]);
    handle("SessionStart", S);
    prompt("first question");
    writeFileSync(draft(), readFileSync(draft(), "utf8") + "A1\n?? which way?\n");
    stop("ok");
    const out = blocked(prompt("/mode"));
    expect(out).toContain("🧭 mode");
    expect(out).toContain("🌿 reed");
    expect(out).toContain("📍 at       n1  A1");
    expect(out).toContain("❓ open questions (1)");
    expect(out).toContain("q1  which way?");
    expect(out).not.toContain("Draft (the only file");
  });
});
