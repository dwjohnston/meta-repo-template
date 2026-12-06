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
    expect(readFileSync(paths(root, "main").html, "utf8")).toContain("SQLite");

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
