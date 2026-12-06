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
  mode reed view           path of the rendered conversation (open it in a browser / Live Preview)
  mode reed <prefix…>      run a navigation prefix without a model turn, e.g.
                           mode reed :dead n4 · mode reed @n3 · mode reed :close q2 done
                           mode reed :new topic-b · mode reed :conv main · mode reed :map

Changes reach running sessions on their next prompt.`;

function status(root: string): string {
  const s = readState(root);
  const catalog = loadCatalog();
  const lines = [`project: ${root}`];
  for (const axis of Object.values(catalog)) {
    const v = s.modes[axis.name];
    lines.push(`  ${axis.name.padEnd(8)} ${v ? `${v} — ${axis.values[v]?.summary ?? "(unknown value)"}` : "off"}`);
  }
  if (s.modes.reed === "conversation") lines.push("", reed.sessionContext(root));
  return lines.join("\n");
}

export function main(argv: string[]): number {
  const root = findRoot(startDir());
  const catalog = loadCatalog();
  const [a, b, ...rest] = argv;

  if (!a || a === "status") {
    console.log(existsSync(modesDir(root)) ? status(root) : `project: ${root}\n  no modes set`);
    return 0;
  }
  if (a === "-h" || a === "--help" || a === "help") {
    console.log(USAGE);
    return 0;
  }
  if (a === "list") {
    for (const axis of Object.values(catalog)) {
      console.log(`${axis.name}: ${axis.description}`);
      for (const v of Object.values(axis.values)) console.log(`  ${v.value.padEnd(14)} ${v.summary}`);
      console.log(`  ${"off".padEnd(14)} default`);
    }
    return 0;
  }
  if (a === "off") {
    const s = readState(root);
    s.modes = {};
    writeState(root, s);
    console.log("all modes off");
    return 0;
  }

  const axis = catalog[a];
  if (!axis) {
    console.error(`mode: unknown axis "${a}". Axes: ${Object.keys(catalog).join(", ")}\n\n${USAGE}`);
    return 2;
  }

  if (a === "reed" && b && !axis.values[b] && b !== "off") {
    ensureModesDir(root);
    if (b === "view") {
      const g = loadGraph(root, reed.conversationName(root));
      console.log(render(root, g));
      return 0;
    }
    const r = reed.onPrompt(root, [b, ...rest].join(" "));
    if (r.context) {
      console.error("mode reed: that is a prompt, not a navigation command. Send it in the agent chat.");
      return 2;
    }
    console.log(r.block ?? "");
    return 0;
  }

  if (!b) {
    console.log(`${a}: ${readState(root).modes[a] ?? "off"}`);
    return 0;
  }
  const s = readState(root);
  if (b === "off") delete s.modes[a];
  else if (axis.values[b]) s.modes[a] = b;
  else {
    console.error(`mode: ${a} has no value "${b}". Values: ${Object.keys(axis.values).join(", ")}, off`);
    return 2;
  }
  writeState(root, s);
  console.log(`${a} → ${b}`);
  if (a === "reed" && b === "conversation") {
    const g = loadGraph(root, reed.conversationName(root));
    saveGraph(root, g);
    console.log(`conversation "${g.name}": ${render(root, g)}`);
    console.log(`the agent writes each reply to: ${paths(root, g.name).draft}`);
  }
  return 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));
