// The mode catalog: modes/catalog/<axis>/<value>.md
//
// An axis is one independent setting (commit, reed, ...). Each axis has exactly
// one value at a time; "off" (no value) is always allowed. A value's markdown
// body is the instruction text injected into the agent's context.
//
//   catalog/commit/_axis.md     frontmatter: description
//   catalog/commit/always.md    frontmatter: summary; body: instructions
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const CATALOG_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "catalog");

export type ModeValue = { axis: string; value: string; summary: string; body: string };
export type Axis = { name: string; description: string; values: Record<string, ModeValue> };

function parse(text: string): { meta: Record<string, string>; body: string } {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: text.trim() };
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^(\w[\w-]*):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, "");
  }
  return { meta, body: m[2].trim() };
}

export function loadCatalog(dir = CATALOG_DIR): Record<string, Axis> {
  const axes: Record<string, Axis> = {};
  if (!existsSync(dir)) return axes;
  for (const name of readdirSync(dir).sort()) {
    const axisDir = join(dir, name);
    const axisFile = join(axisDir, "_axis.md");
    if (!existsSync(axisFile)) continue;
    const axis: Axis = { name, description: parse(readFileSync(axisFile, "utf8")).meta.description ?? "", values: {} };
    for (const f of readdirSync(axisDir).sort()) {
      if (!f.endsWith(".md") || f.startsWith("_")) continue;
      const value = f.slice(0, -3);
      const { meta, body } = parse(readFileSync(join(axisDir, f), "utf8"));
      axis.values[value] = { axis: name, value, summary: meta.summary ?? "", body };
    }
    axes[name] = axis;
  }
  return axes;
}
