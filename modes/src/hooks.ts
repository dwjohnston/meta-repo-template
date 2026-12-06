// One entry point for every hook event: `bun hooks.ts <Event>`, JSON on stdin.
//
// Does nothing unless the project has a `.agent-modes/` directory, so it is
// safe to install globally.
import { existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import { loadCatalog } from "./catalog.ts";
import { commitAlwaysBlock, commitNeverDeny } from "./commit.ts";
import * as reed from "./reed/conversation.ts";
import {
  DIR_NAME, findRoot, hash, modesDir, readSession, readState, startDir, writeSession,
  type State,
} from "./state.ts";

type Input = Record<string, any>;

/** Accept Claude Code's snake_case and Copilot's camelCase payloads. */
function field(input: Input, snake: string): any {
  const camel = snake.replace(/_([a-z])/g, (_m, c) => c.toUpperCase());
  return input[snake] ?? input[camel];
}

const WRITE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit", "create", "edit", "str_replace_editor", "apply_patch"]);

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

const modesKey = (s: State) => hash(s.modes);

export type Output = Record<string, unknown> | undefined;

export function handle(event: string, input: Input): Output {
  const root = findRoot(startDir(field(input, "cwd")));
  if (!existsSync(modesDir(root))) return undefined;
  const state = readState(root);
  const sessionId = String(field(input, "session_id") ?? "default");
  const session = readSession(root, sessionId);
  const reedOn = state.modes.reed === "conversation";

  switch (event) {
    case "SessionStart": {
      const text = [instructions(state), reedOn ? reed.sessionContext(root) : ""].filter(Boolean).join("\n\n");
      session.injected = modesKey(state);
      writeSession(root, sessionId, session);
      return text ? { hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } } : undefined;
    }

    case "UserPromptSubmit": {
      const parts: string[] = [];
      if (session.injected !== modesKey(state)) {
        const text = instructions(state);
        parts.push(text ? `The user changed the agent modes. These replace any earlier mode instructions.\n\n${text}` : "The user turned all agent modes off. Ignore earlier mode instructions.");
        session.injected = modesKey(state);
      }
      session.touched = [];
      session.commitNagged = false;
      writeSession(root, sessionId, session);
      if (reedOn) {
        const r = reed.onPrompt(root, String(field(input, "prompt") ?? ""));
        if (r.block) return { decision: "block", reason: r.block };
        if (r.context) parts.push(r.context);
      }
      return parts.length ? { hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: parts.join("\n\n") } } : undefined;
    }

    case "PreToolUse": {
      const tool = String(field(input, "tool_name") ?? "");
      const ti: Input = field(input, "tool_input") ?? {};
      const deny = (reason: string) => ({
        hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason },
      });
      const draft = reedOn ? reed.draftPath(root) : undefined;
      if (WRITE_TOOLS.has(tool)) {
        const fp = ti.file_path ?? ti.filePath ?? ti.path ?? ti.notebook_path;
        if (fp) {
          const abs = resolve(String(field(input, "cwd") ?? root), String(fp));
          if (abs.split(sep).includes(DIR_NAME) && abs !== draft) {
            return deny(draft
              ? `Reed conversation mode: write your reply only to ${draft}. The rest of ${DIR_NAME}/ is managed by scripts.`
              : `${DIR_NAME}/ holds the user's agent modes and is managed by the \`mode\` command. Don't edit it.`);
          }
        }
      }
      if (tool === "Bash" || tool === "bash") {
        const cmd = String(ti.command ?? "");
        if (cmd.includes(`${DIR_NAME}/`) && /(>|\btee\b|\s-i\b|\brm\b|\bmv\b|\bcp\b|\btruncate\b)/.test(cmd) && !(draft && cmd.includes("draft.md") && !/\brm\b/.test(cmd))) {
          return deny(`${DIR_NAME}/ is managed by scripts. ${draft ? `Write your reply with the Write tool to ${draft}.` : "Use the `mode` command."}`);
        }
        if (state.modes.commit === "never") {
          const reason = commitNeverDeny(cmd);
          if (reason) return deny(reason);
        }
      }
      return undefined;
    }

    case "PostToolUse": {
      const tool = String(field(input, "tool_name") ?? "");
      const ti: Input = field(input, "tool_input") ?? {};
      const fp = ti.file_path ?? ti.filePath ?? ti.path ?? ti.notebook_path;
      if (WRITE_TOOLS.has(tool) && fp) {
        session.touched.push(resolve(String(field(input, "cwd") ?? root), String(fp)));
        writeSession(root, sessionId, session);
      }
      return undefined;
    }

    case "Stop": {
      const active = Boolean(field(input, "stop_hook_active"));
      const reasons: string[] = [];
      if (reedOn) {
        const r = reed.onStop(root, String(field(input, "last_assistant_message") ?? ""), active);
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
      return reasons.length ? { decision: "block", reason: reasons.join("\n\n") } : undefined;
    }
  }
  return undefined;
}

if (import.meta.main) {
  const event = process.argv[2] ?? "";
  let input: Input = {};
  try {
    const raw = await Bun.stdin.text();
    input = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    process.exit(0);
  }
  try {
    const out = handle(event || String(field(input, "hook_event_name") ?? ""), input);
    if (out) process.stdout.write(JSON.stringify(out));
  } catch (e) {
    // Never break the user's session over a mode bug: report and carry on.
    process.stderr.write(`agent-modes: ${event} hook failed: ${(e as Error).stack ?? e}\n`);
  }
  process.exit(0);
}
