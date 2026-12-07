// `mode`: show and change the agent modes of the current project.
import { loadCatalog } from "./catalog.ts";
import { DIR_NAME, ensureModesDir, findRoot, modesDir, readState, startDir, writeState } from "./state.ts";
import * as reed from "./reed/conversation.ts";
import { loadGraph, paths, saveGraph } from "./reed/graph.ts";
import { render } from "./reed/render.ts";
import { existsSync } from "node:fs";

const USAGE = `mode: agent modes for this project (state in ${DIR_NAME}/, gitignored)

  mode                     show the current modes
  mode list                every axis and value
  mode <axis> <value>      e.g. mode commit never · mode reed conversation
  mode <axis> off          turn one axis off
  mode off                 turn every mode off

  reed conversation:
  mode reed view           path of the rendered conversation (open it in the markdown preview)
  mode reed <prefix…>      run a navigation prefix without a model turn, e.g.
                           mode reed :dead n4 · mode reed @n3 · mode reed :close q2 done
                           mode reed :new topic-b · mode reed :conv main · mode reed :map

Changes reach running sessions on their next prompt.`;

/** One emoji per axis, as a label at the start of its status line. */
const AXIS_EMOJI: Record<string, string> = { commit: "💾", reed: "🌿" };

function status(root: string): string {
  const s = readState(root);
  const catalog = loadCatalog();
  const lines = [`🧭 mode · ${root}`];
  for (const axis of Object.values(catalog)) {
    const v = s.modes[axis.name];
    const icon = v ? (AXIS_EMOJI[axis.name] ?? "🔧") : "·";
    lines.push(`  ${icon} ${axis.name.padEnd(8)} ${v ? `${v} — ${axis.values[v]?.summary ?? "(unknown value)"}` : "off"}`);
  }
  if (s.modes.reed === "conversation") lines.push(`  🗂 conversation "${reed.conversationName(root)}"`, ...reed.humanStatus(root));
  return lines.join("\n");
}

/** Where the CLI prints. The hook passes its own to capture the output. */
export type IO = { out: (s: string) => void; err: (s: string) => void };
const consoleIO: IO = { out: (s) => console.log(s), err: (s) => console.error(s) };

/**
 * `mode <value>` is shorthand for `mode <axis> <value>` when exactly one axis
 * has that value, e.g. `mode conversation` → `mode reed conversation`.
 */
function expandShorthand(argv: string[], catalog: ReturnType<typeof loadCatalog>): string[] {
  const [a, ...rest] = argv;
  if (!a || catalog[a]) return argv;
  const axes = Object.values(catalog).filter((x) => x.values[a]);
  return axes.length === 1 ? [axes[0].name, a, ...rest] : argv;
}

export function main(argv: string[], io: IO = consoleIO, start: string = startDir()): number {
  const root = findRoot(start);
  const catalog = loadCatalog();
  const [a, b, ...rest] = expandShorthand(argv, catalog);

  if (!a || a === "status") {
    io.out(existsSync(modesDir(root)) ? status(root) : `project: ${root}\n  no modes set`);
    return 0;
  }
  if (a === "-h" || a === "--help" || a === "help") {
    io.out(USAGE);
    return 0;
  }
  if (a === "list") {
    for (const axis of Object.values(catalog)) {
      io.out(`${axis.name}: ${axis.description}`);
      for (const v of Object.values(axis.values)) io.out(`  ${v.value.padEnd(14)} ${v.summary}`);
      io.out(`  ${"off".padEnd(14)} default`);
    }
    return 0;
  }
  if (a === "off") {
    const s = readState(root);
    s.modes = {};
    writeState(root, s);
    io.out("all modes off");
    return 0;
  }

  const axis = catalog[a];
  if (!axis) {
    io.err(`mode: unknown axis "${a}". Axes: ${Object.keys(catalog).join(", ")}\n\n${USAGE}`);
    return 2;
  }

  if (a === "reed" && b && !axis.values[b] && b !== "off") {
    ensureModesDir(root);
    if (b === "view") {
      const g = loadGraph(root, reed.conversationName(root));
      io.out(render(root, g));
      return 0;
    }
    const r = reed.onPrompt(root, [b, ...rest].join(" "));
    if (r.context) {
      io.err("mode reed: that is a prompt, not a navigation command. Send it in the agent chat.");
      return 2;
    }
    io.out(r.block ?? "");
    return 0;
  }

  if (!b) {
    io.out(`${a}: ${readState(root).modes[a] ?? "off"}`);
    return 0;
  }
  const s = readState(root);
  if (b === "off") delete s.modes[a];
  else if (axis.values[b]) s.modes[a] = b;
  else {
    io.err(`mode: ${a} has no value "${b}". Values: ${Object.keys(axis.values).join(", ")}, off`);
    return 2;
  }
  writeState(root, s);
  io.out(`${a} → ${b}`);
  if (a === "reed" && b === "conversation") {
    const g = loadGraph(root, reed.conversationName(root));
    saveGraph(root, g);
    io.out(`conversation "${g.name}": ${render(root, g)}`);
    io.out(`the agent writes each reply to: ${paths(root, g.name).draft}`);
  }
  return 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));
