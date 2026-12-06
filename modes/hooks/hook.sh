#!/usr/bin/env bash
# Hook entry point: hook.sh <Event>, the hook's JSON on stdin.
#
# Registered twice in the dev container: by the image's managed settings (for
# every project) and by this repo's .claude/settings.json (for sessions in this
# repo). When AGENT_MODES_HOME names another copy, that copy's hooks are the
# ones running, so this one steps aside instead of acting twice.
here=$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/.." && pwd -P)
if [ -n "${AGENT_MODES_HOME:-}" ] && [ "$(cd "$AGENT_MODES_HOME" 2>/dev/null && pwd -P)" != "$here" ]; then
    exit 0
fi
# Without bun the modes can't run; never break the session over it.
PATH="$PATH:${BUN_INSTALL:-$HOME/.bun}/bin"
command -v bun >/dev/null 2>&1 || exit 0
exec bun "$here/src/hooks.ts" "$@"
