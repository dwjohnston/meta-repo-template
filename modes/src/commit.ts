// Hook behaviour for the `commit` axis.
import { spawnSync } from "node:child_process";
import { dirname, relative } from "node:path";
import { existsSync } from "node:fs";

/** git subcommands that create or publish history. */
const HISTORY_CMD =
  /(?:^|[\s;&|(`$])git(?:\s+(?:-[cC]\s+\S+|--?[\w-]+(?:=\S+)?))*\s+(commit|push|merge|rebase|cherry-pick|revert|am|tag)\b/;

export function commitNeverDeny(command: string): string | undefined {
  const m = command.match(HISTORY_CMD);
  if (!m) return undefined;
  return `Mode commit = never: \`git ${m[1]}\` is blocked. Leave changes uncommitted for the user to review. Only the user can change this, with \`mode commit off\`.`;
}

function git(cwd: string, args: string[]): string | undefined {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  return r.status === 0 ? r.stdout : undefined;
}

/** Files edited this turn that are still uncommitted, grouped by repository. */
export function uncommitted(files: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const f of new Set(files)) {
    let dir = dirname(f);
    while (!existsSync(dir) && dir !== dirname(dir)) dir = dirname(dir);
    const top = git(dir, ["rev-parse", "--show-toplevel"])?.trim();
    if (!top) continue;
    const status = git(top, ["status", "--porcelain", "--", f]);
    if (status && status.trim()) (out[top] ??= []).push(relative(top, f) || f);
  }
  return out;
}

export function commitAlwaysBlock(files: string[]): string | undefined {
  const dirty = uncommitted(files);
  const repos = Object.keys(dirty);
  if (!repos.length) return undefined;
  const list = repos.map((r) => `${r}:\n${dirty[r].map((f) => `  - ${f}`).join("\n")}`).join("\n");
  return `Mode commit = always: you edited files this turn that are not committed. Commit them now (one logical change per commit; amend if you are refining your own unpushed commit from this session), then finish.\n${list}`;
}
