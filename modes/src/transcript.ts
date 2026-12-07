// Best-effort: the agent's last text reply, read from a transcript file.
//
// Claude Code passes `last_assistant_message` to Stop hooks. Copilot passes only
// `transcript_path`, in a format it doesn't document, so this reads JSONL (or a
// JSON array) and takes the last assistant-looking record with text in it.
// Used for one thing: keeping a reply given only in chat (reed conversation).
import { existsSync, readFileSync, statSync } from "node:fs";

const MAX_BYTES = 20 * 1024 * 1024;

function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((c) => (typeof c === "string" ? c : c && typeof c === "object" && (c as any).type !== "tool_use" ? String((c as any).text ?? "") : ""))
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

/** The text of one record if it is an assistant message, else "". */
function assistantText(rec: any): string {
  if (!rec || typeof rec !== "object") return "";
  // Claude Code: {type:"assistant", message:{role, content:[{type:"text",text}]}}
  const msg = rec.message ?? rec.data ?? rec;
  const role = msg.role ?? rec.role ?? rec.type;
  if (!/^(assistant|assistant\.message|agent)$/.test(String(role ?? ""))) return "";
  return textOf(msg.content ?? rec.content ?? msg.text ?? rec.text).trim();
}

export function lastAssistantText(path: unknown): string {
  if (typeof path !== "string" || !path || !existsSync(path)) return "";
  try {
    if (statSync(path).size > MAX_BYTES) return "";
    const raw = readFileSync(path, "utf8");
    let records: unknown[];
    try {
      const parsed = JSON.parse(raw);
      records = Array.isArray(parsed) ? parsed : (parsed.messages ?? parsed.events ?? [parsed]);
    } catch {
      records = raw.split("\n").filter((l) => l.trim()).map((l) => {
        try {
          return JSON.parse(l);
        } catch {
          return null;
        }
      });
    }
    for (let i = records.length - 1; i >= 0; i--) {
      const t = assistantText(records[i]);
      if (t) return t;
    }
  } catch {
    /* best effort */
  }
  return "";
}
