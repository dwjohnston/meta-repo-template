// One entry point for every hook event: `bun hooks.ts <Event> [claude|copilot]`,
// the hook's JSON on stdin.
//
// Hosts:
//   claude   Claude Code (.claude/settings.json, managed settings)
//   copilot  GitHub Copilot: Copilot CLI and VS Code agent mode, configured with
//            PascalCase event names so payloads come in Claude's shape
//            (snake_case, tool names Write/Edit/Bash). See copilot.json.
// The logic is host-neutral; only the output shape differs (format()).
//
// Does nothing unless the project has a `.agent-modes/` directory, so it is
// safe to install globally.
import { appendFileSync, existsSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { loadCatalog } from "./catalog.ts";
import { commitAlwaysBlock, commitNeverDeny } from "./commit.ts";
import * as reed from "./reed/conversation.ts";
import { lastAssistantText } from "./transcript.ts";
import { main as cli } from "./cli.ts";
import {
  DIR_NAME, findRoot, hash, modesDir, readSession, readState, startDir, writeSession,
  type State,
} from "./state.ts";

type Input = Record<string, any>;
export type Host = "claude" | "copilot";

/** Accept snake_case (Claude, Copilot's PascalCase mode) and camelCase (Copilot native). */
function field(input: Input, snake: string): any {
  const camel = snake.replace(/_([a-z])/g, (_m, c) => c.toUpperCase());
  return input[snake] ?? input[camel];
}

/** Copilot may pass tool arguments as a JSON string. */
function toolInput(input: Input): Input {
  const raw = field(input, "tool_input") ?? input.toolArgs;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }
  return raw ?? {};
}

/** File-writing tools: Claude Code's, then Copilot's native names. */
const WRITE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit", "create", "edit", "str_replace_editor", "apply_patch"]);
const SHELL_TOOLS = new Set(["Bash", "bash", "shell"]);

const filePathOf = (ti: Input) => ti.file_path ?? ti.filePath ?? ti.path ?? ti.notebook_path;

export function instructions(state: State): string {
  const catalog = loadCatalog();
  const parts: string[] = [];
  for (const [axis, value] of Object.entries(state.modes)) {
    const mode = catalog[axis]?.values[value];
    if (mode) parts.push(mode.body);
  }
  if (!parts.length) return "";
  return [
    "# Agent modes",
    "The user has set these modes for this project. They are kept in `.agent-modes/` and changed only by the user with the `mode` command: never edit that directory, except a reed draft you are told to write. The modes override conflicting instructions from skills or AGENTS.md files.",
    ...parts,
  ].join("\n\n");
}

function changedNotice(state: State): string {
  const text = instructions(state);
  return text
    ? `The user changed the agent modes. These replace any earlier mode instructions.\n\n${text}`
    : "The user turned all agent modes off. Ignore earlier mode instructions.";
}

const modesKey = (s: State) => hash(s.modes);

/** What a hook decided, before it is shaped for a host. */
export type Result = { context?: string; deny?: string; block?: string };

/**
 * `/mode …` typed as a prompt: run it here and block the prompt, so the user
 * gets the command's output as a system message and the agent never sees it.
 */
export function modeCommand(prompt: string, start: string): string | undefined {
  const m = /^\s*\/mode(?:\s+([\s\S]*))?$/.exec(prompt);
  if (!m) return undefined;
  const lines: string[] = [];
  const io = { out: (s: string) => void lines.push(s), err: (s: string) => void lines.push(s) };
  const argv = (m[1] ?? "").trim().split(/\s+/).filter(Boolean);
  cli(argv, io, start);
  const out = lines.join("\n").trim();
  return out || "mode: done";
}

export function decide(event: string, input: Input, host: Host = "claude"): Result {
  // Before the .agent-modes/ check: `/mode reed conversation` may create it.
  // Copilot ignores a blocked prompt, so there the skill handles `/mode`.
  if (event === "UserPromptSubmit" && host === "claude") {
    const out = modeCommand(String(field(input, "prompt") ?? ""), startDir(field(input, "cwd")));
    if (out !== undefined) return { block: out };
  }
  const root = findRoot(startDir(field(input, "cwd")));
  if (!existsSync(modesDir(root))) return {};
  const state = readState(root);
  const sessionId = String(field(input, "session_id") ?? "default");
  const session = readSession(root, sessionId);
  const reedOn = state.modes.reed === "conversation";
  const cwd = String(field(input, "cwd") ?? root);

  switch (event) {
    case "SessionStart": {
      const text = [instructions(state), reedOn ? reed.sessionContext(root) : ""].filter(Boolean).join("\n\n");
      session.injected = modesKey(state);
      writeSession(root, sessionId, session);
      return text ? { context: text } : {};
    }

    case "UserPromptSubmit": {
      // Copilot drops this event's output, but runs it: the side effects (new
      // exchange, draft with its header) still happen. See conversation.ts.
      const parts: string[] = [];
      // Only Claude Code reads this output; Copilot hears of a change on its next tool call.
      if (host === "claude" && session.injected !== modesKey(state)) {
        parts.push(changedNotice(state));
        session.injected = modesKey(state);
      }
      session.touched = [];
      session.commitNagged = false;
      writeSession(root, sessionId, session);
      if (reedOn) {
        const r = reed.onPrompt(root, String(field(input, "prompt") ?? ""));
        if (r.block) return { block: r.block };
        if (r.context) parts.push(r.context);
      }
      return parts.length ? { context: parts.join("\n\n") } : {};
    }

    case "PreToolUse": {
      const tool = String(field(input, "tool_name") ?? "");
      const ti = toolInput(input);
      const draft = reedOn ? reed.draftPath(root) : undefined;
      if (WRITE_TOOLS.has(tool)) {
        const fp = filePathOf(ti);
        if (fp) {
          const abs = resolve(cwd, String(fp));
          if (abs.split(sep).includes(DIR_NAME) && abs !== draft) {
            return {
              deny: draft
                ? `Reed conversation mode: write your reply only to ${draft}. The rest of ${DIR_NAME}/ is managed by scripts.`
                : `${DIR_NAME}/ holds the user's agent modes and is managed by the \`mode\` command. Don't edit it.`,
            };
          }
        }
      }
      if (SHELL_TOOLS.has(tool)) {
        const cmd = String(ti.command ?? "");
        if (cmd.includes(`${DIR_NAME}/`) && /(>|\btee\b|\s-i\b|\brm\b|\bmv\b|\bcp\b|\btruncate\b)/.test(cmd) && !(draft && cmd.includes("draft.md") && !/\brm\b/.test(cmd))) {
          return { deny: `${DIR_NAME}/ is managed by scripts. ${draft ? `Write your reply with your file-writing tool to ${draft}.` : "Use the `mode` command."}` };
        }
        if (state.modes.commit === "never") {
          const reason = commitNeverDeny(cmd);
          if (reason) return { deny: reason };
        }
      }
      return {};
    }

    case "PostToolUse": {
      const tool = String(field(input, "tool_name") ?? "");
      const fp = filePathOf(toolInput(input));
      if (WRITE_TOOLS.has(tool) && fp) session.touched.push(resolve(cwd, String(fp)));
      // Mode changes reach Claude Code on the next prompt; Copilot can't take
      // context there, so tell it on the next tool call instead.
      let context: string | undefined;
      if (session.injected !== modesKey(state)) {
        context = changedNotice(state);
        session.injected = modesKey(state);
      }
      writeSession(root, sessionId, session);
      return context ? { context } : {};
    }

    case "Stop": {
      const active = Boolean(field(input, "stop_hook_active"));
      const reasons: string[] = [];
      if (reedOn) {
        const said = String(field(input, "last_assistant_message") ?? "") || lastAssistantText(field(input, "transcript_path"));
        const r = reed.onStop(root, said, active);
        if (r.block) reasons.push(r.block);
      }
      // Nag about commits once per turn (stop_hook_active would also be set by a reed block).
      if (state.modes.commit === "always" && !session.commitNagged) {
        const reason = commitAlwaysBlock(session.touched.filter((f) => !f.split(sep).includes(DIR_NAME)));
        if (reason) {
          reasons.push(reason);
          session.commitNagged = true;
          writeSession(root, sessionId, session);
        }
      }
      return reasons.length ? { block: reasons.join("\n\n") } : {};
    }
  }
  return {};
}

export type Output = Record<string, unknown> | undefined;

/** Shape a Result for the host. */
export function format(event: string, r: Result, host: Host): Output {
  if (r.deny) {
    return host === "claude"
      ? { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: r.deny } }
      : { permissionDecision: "deny", permissionDecisionReason: r.deny };
  }
  // Stop: both hosts take decision/reason. UserPromptSubmit: Claude only (Copilot drops it).
  if (r.block) return { decision: "block", reason: r.block };
  if (r.context) {
    return host === "claude"
      ? { hookSpecificOutput: { hookEventName: event, additionalContext: r.context } }
      : { additionalContext: r.context };
  }
  return undefined;
}

/**
 * Copilot also runs a repository's .claude/settings.json hooks. Those are
 * registered with host `claude`; when Copilot is the one running them (its
 * payloads carry `timestamp`, Claude Code's don't), stand aside: Copilot's own
 * registration (copilot.json / .github/hooks) handles the event.
 */
export function wrongHost(input: Input, host: Host): boolean {
  return host === "claude" && input.timestamp !== undefined;
}

/** If `.agent-modes/debug.jsonl` exists, log every payload and output to it (create it to turn logging on). */
function debugLog(event: string, host: Host, input: Input, out: Output): void {
  const root = findRoot(startDir(field(input, "cwd")));
  const log = join(modesDir(root), "debug.jsonl");
  if (existsSync(log)) appendFileSync(log, JSON.stringify({ at: new Date().toISOString(), event, host, input, out }) + "\n");
}

export function handle(event: string, input: Input, host: Host = "claude"): Output {
  const out = wrongHost(input, host) ? undefined : format(event, decide(event, input, host), host);
  debugLog(event, host, input, out);
  return out;
}

if (import.meta.main) {
  const event = process.argv[2] ?? "";
  const host: Host = process.argv[3] === "copilot" ? "copilot" : "claude";
  let input: Input = {};
  try {
    const raw = await Bun.stdin.text();
    input = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    process.exit(0);
  }
  try {
    const out = handle(event || String(field(input, "hook_event_name") ?? ""), input, host);
    // Exactly one JSON object on stdout (Copilot rejects anything else).
    if (out) process.stdout.write(JSON.stringify(out));
  } catch (e) {
    // Never break the user's session over a mode bug: report and carry on.
    // Exit 0 matters on Copilot, where a failing preToolUse hook denies the tool.
    process.stderr.write(`agent-modes: ${event} hook failed: ${(e as Error).stack ?? e}\n`);
  }
  process.exit(0);
}
