// Mode state: one gitignored directory per project, `.agent-modes/`.
//
//   .agent-modes/
//     .gitignore        # `*`, so the directory ignores itself in any repo
//     state.json        # which value each axis is set to
//     sessions/<id>.json# per-session bookkeeping (what was injected, files touched)
//     reed/<name>/      # reed conversations (see reed/)
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createHash } from "node:crypto";

export const DIR_NAME = ".agent-modes";

export type State = {
  /** axis -> value, e.g. { commit: "always", reed: "conversation" } */
  modes: Record<string, string>;
  /** Name of the active reed conversation, under .agent-modes/reed/<name>/ */
  conversation?: string;
};

/**
 * The project root the modes apply to. Walks up from `start` for an existing
 * `.agent-modes/`; without one, the root is `start` itself.
 */
export function findRoot(start: string): string {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(join(dir, DIR_NAME))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return resolve(start);
    dir = parent;
  }
}

/** Where hooks and the CLI start looking from. */
export function startDir(cwd?: string): string {
  return process.env.AGENT_MODES_ROOT || process.env.CLAUDE_PROJECT_DIR || cwd || process.cwd();
}

export function modesDir(root: string): string {
  return join(root, DIR_NAME);
}

export function ensureModesDir(root: string): string {
  const dir = modesDir(root);
  mkdirSync(dir, { recursive: true });
  const gi = join(dir, ".gitignore");
  if (!existsSync(gi)) writeFileSync(gi, "# Agent mode state: per person, never committed.\n*\n");
  return dir;
}

export function readJson<T>(path: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch {
    return fallback;
  }
}

/** Write via a temp file and rename, so a reader never sees half a file. */
export function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n");
  renameSync(tmp, path);
}

export function readState(root: string): State {
  const s = readJson<State>(join(modesDir(root), "state.json"), { modes: {} });
  s.modes ??= {};
  return s;
}

export function writeState(root: string, state: State): void {
  ensureModesDir(root);
  writeJson(join(modesDir(root), "state.json"), state);
}

export function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 12);
}

// ---------------------------------------------------------------------------
// Per-session bookkeeping
// ---------------------------------------------------------------------------

export type Session = {
  /** Hash of the instructions last injected into this session. */
  injected?: string;
  /** Files written with Write/Edit this turn (reset on each prompt). */
  touched: string[];
  /** The commit=always Stop check already blocked once this turn. */
  commitNagged?: boolean;
};

function sessionPath(root: string, id: string): string {
  return join(modesDir(root), "sessions", `${id.replace(/[^\w.-]/g, "_")}.json`);
}

export function readSession(root: string, id: string): Session {
  const s = readJson<Session>(sessionPath(root, id), { touched: [] });
  s.touched ??= [];
  return s;
}

export function writeSession(root: string, id: string, s: Session): void {
  writeJson(sessionPath(root, id), s);
}
