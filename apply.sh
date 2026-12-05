#!/usr/bin/env bash
# Generate .devcontainer/compose.local.yaml from meta-repo.yaml and
# meta-repo.local.yaml.
#
# Usage: ./apply.sh [--admin]
#
#   --admin   Also mount this repo into the container at /workspace/<repo dir>,
#             so the meta-repo itself can be edited from inside the container.
#
# Requires mikefarah/yq v4 on the host. Compatible with macOS's bash 3.2.
set -euo pipefail

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)
REPO_NAME=$(basename "$SCRIPT_DIR")
SHARED="$SCRIPT_DIR/meta-repo.yaml"
LOCAL="$SCRIPT_DIR/meta-repo.local.yaml"
STATIC_COMPOSE="$SCRIPT_DIR/.devcontainer/compose.yaml"
OUT="$SCRIPT_DIR/.devcontainer/compose.local.yaml"
ROOT_FILES_DIR="$SCRIPT_DIR/.root"

ADMIN=false

usage() {
    sed -n '2,10p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
}

for arg in "$@"; do
    case "$arg" in
        --admin) ADMIN=true ;;
        -h|--help) usage; exit 0 ;;
        *) echo "apply.sh: unknown argument: $arg" >&2; usage >&2; exit 2 ;;
    esac
done

die() { echo "apply.sh: error: $*" >&2; exit 1; }
ERRORS=0
err() { echo "  ✗ $*" >&2; ERRORS=$((ERRORS + 1)); }
warn() { echo "  ⚠️  $*" >&2; }

# ---------------------------------------------------------------------------
# Prerequisites
# ---------------------------------------------------------------------------
if ! command -v yq >/dev/null 2>&1; then
    die "yq is required but was not found.
  Install mikefarah/yq v4: https://github.com/mikefarah/yq#install
  (macOS: brew install yq)"
fi
if ! yq --version 2>&1 | grep -q 'mikefarah'; then
    die "found '$(command -v yq)', but it is not mikefarah/yq v4 (the Python yq wrapper is not supported).
  Install mikefarah/yq: https://github.com/mikefarah/yq#install"
fi

[[ -f "$SHARED" ]] || die "missing $SHARED"
[[ -f "$LOCAL" ]] || die "missing meta-repo.local.yaml. Create it from the template:
  cp meta-repo.local.yaml.template meta-repo.local.yaml"

TMP_DIR=$(mktemp -d)
trap 'rm -rf "$TMP_DIR"' EXIT
MERGED="$TMP_DIR/merged.yaml"
GEN="$TMP_DIR/compose.local.yaml"

# ---------------------------------------------------------------------------
# Merge shared + local config
#   - scalars and maps: local overrides shared (deep merge)
#   - folders: concatenated, then entries with the same `path` are merged
#     (separate_mounts and ignore are combined)
# ---------------------------------------------------------------------------
yq eval-all '. as $d ireduce ({}; . * (($d // {}) | del(.folders)))' "$SHARED" "$LOCAL" > "$TMP_DIR/base.yaml" \
    || die "could not parse meta-repo.yaml / meta-repo.local.yaml"
yq eval-all -o=json -I0 '. as $d ireduce ([]; . + (($d // {}).folders // []))' "$SHARED" "$LOCAL" > "$TMP_DIR/folders.json" \
    || die "could not read 'folders'"
NOT_LISTS=$(yq -r '.[] | . as $f | (["separate_mounts", "ignore"][] | select(($f[.] // []) | tag != "!!seq") | "folder '\''" + ($f.path // "?") + "'\'': '\''" + . + "'\'' must be a list (each entry starts with \"- \")")' "$TMP_DIR/folders.json") \
    || die "could not read 'folders'"
[[ -z "$NOT_LISTS" ]] || die "$NOT_LISTS"
yq -o=json -I0 '
    . as $all
    | [.[].path] | unique
    | map(
        . as $p
        | $all | map(select(.path == $p))
        | .[] as $f ireduce ({}; . *+ $f)
        | .separate_mounts |= ((. // []) | unique)
        | .ignore |= ((. // []) | unique)
    )' "$TMP_DIR/folders.json" > "$TMP_DIR/folders.merged.json" \
    || die "could not merge 'folders'"
FOLDERS_JSON=$(cat "$TMP_DIR/folders.merged.json") \
    yq '.folders = (strenv(FOLDERS_JSON) | from_yaml)' "$TMP_DIR/base.yaml" > "$MERGED"

q() { yq "$@" "$MERGED"; }

# Escape `$` for Compose interpolation (host paths must be taken literally).
compose_literal() { printf '%s' "${1//\$/\$\$}"; }

# Turn an arbitrary string into a Docker volume name fragment.
volume_slug() { printf '%s' "$1" | sed -e 's#[^A-Za-z0-9_.-]#-#g' -e 's#^[-.]*##'; }

# Short, stable digest of a path: what a checkout gets when no suffix is set.
path_hash() {
    local digest
    if command -v sha256sum >/dev/null 2>&1; then
        digest=$(printf '%s' "$1" | sha256sum)
    elif command -v shasum >/dev/null 2>&1; then
        digest=$(printf '%s' "$1" | shasum -a 256)
    else
        die "need sha256sum or shasum to derive a metarepo suffix from the checkout path; set metarepo_suffix instead"
    fi
    printf '%s' "${digest%% *}" | cut -c1-6
}

# Membership test for newline-separated lists (bash 3.2 has no assoc arrays).
in_list() { case $'\n'"$2"$'\n' in *$'\n'"$1"$'\n'*) return 0 ;; esac; return 1; }

# Escape glob characters so `find -path` matches a path literally.
glob_literal() { printf '%s' "$1" | sed 's/[][*?\\]/\\&/g'; }

# Relative path that stays inside its parent: not absolute, no `..`, not empty.
is_safe_relative() {
    [[ -n "$1" && "$1" != /* && "/$1/" != */../* && "$1" != "." ]]
}

echo "Validating config..."

# ---------------------------------------------------------------------------
# metarepo_id
# ---------------------------------------------------------------------------
METAREPO_ID=$(q '.metarepo_id // ""')
if [[ -z "$METAREPO_ID" ]]; then
    err "metarepo_id must be set (in meta-repo.yaml)"
elif ! [[ "$METAREPO_ID" =~ ^[a-z0-9][a-z0-9_-]*$ ]]; then
    err "metarepo_id '$METAREPO_ID' must start with a lowercase letter or digit and contain only lowercase letters, digits, '-' and '_' (it is used as the Compose project name)"
fi

# ---------------------------------------------------------------------------
# metarepo_suffix
#   Appended to metarepo_id to make the Compose project name and the volume
#   prefix, so two checkouts of the same meta-repo never share volumes.
#
#   Optional. Set it (in either yaml) to pin a checkout to a fixed name, which
#   is what you want after moving the directory. When unset, a hash of this
#   checkout's path is used: stable for a checkout that stays put, different
#   for every copy.
# ---------------------------------------------------------------------------
METAREPO_SUFFIX=$(q '.metarepo_suffix // ""')
if [[ -n "$METAREPO_SUFFIX" ]]; then
    if ! [[ "$METAREPO_SUFFIX" =~ ^[a-z0-9][a-z0-9_-]*$ ]]; then
        err "metarepo_suffix '$METAREPO_SUFFIX' must start with a lowercase letter or digit and contain only lowercase letters, digits, '-' and '_' (it is part of the Compose project name)"
    fi
    SUFFIX_SOURCE="metarepo_suffix"
else
    METAREPO_SUFFIX=$(path_hash "$SCRIPT_DIR")
    SUFFIX_SOURCE="path hash"
fi
PROJECT_NAME="$METAREPO_ID-$METAREPO_SUFFIX"

# ---------------------------------------------------------------------------
# git identity
#   Optional. `git.name` and `git.email` set who commits made inside the
#   container are attributed to, overriding the .gitconfig VS Code copies in.
#   That is the point for agent/bot accounts. Set both or neither.
# ---------------------------------------------------------------------------
GIT_NAME=$(q '.git.name // ""')
GIT_EMAIL=$(q '.git.email // ""')
if [[ -n "$GIT_NAME" || -n "$GIT_EMAIL" ]]; then
    if [[ -z "$GIT_NAME" || -z "$GIT_EMAIL" ]]; then
        err "git.name and git.email must be set together (in meta-repo.yaml or meta-repo.local.yaml)"
    elif [[ "$GIT_EMAIL" != ?*@?* ]]; then
        err "git.email '$GIT_EMAIL' does not look like an email address"
    fi
fi

# ---------------------------------------------------------------------------
# root
# ---------------------------------------------------------------------------
ROOT=$(q '.root // ""')
case "$ROOT" in
    "~") ROOT=$HOME ;;
    "~/"*) ROOT="$HOME/${ROOT#\~/}" ;;
esac
ROOT=${ROOT%/}
if [[ -z "$ROOT" ]]; then
    err "root must be set (in meta-repo.yaml or meta-repo.local.yaml)"
elif [[ "$ROOT" != /* ]]; then
    err "root '$ROOT' must be an absolute path"
elif [[ ! -d "$ROOT" ]]; then
    err "root '$ROOT' does not exist or is not a directory"
fi

# ---------------------------------------------------------------------------
# Names that are taken at /workspace/<name>
# ---------------------------------------------------------------------------
RESERVED=$(printf '%s\n' .workspace)
ROOT_ENTRIES=""
if [[ -d "$ROOT_FILES_DIR" ]]; then
    for entry in "$ROOT_FILES_DIR"/* "$ROOT_FILES_DIR"/.[!.]*; do
        [[ -e "$entry" ]] || continue
        name=$(basename "$entry")
        case "$name" in .DS_Store|.gitkeep) continue ;; esac
        ROOT_ENTRIES="$ROOT_ENTRIES$name"$'\n'
    done
fi
RESERVED="$RESERVED"$'\n'"$ROOT_ENTRIES"
if $ADMIN; then
    RESERVED="$RESERVED"$'\n'"$REPO_NAME"
fi

# ---------------------------------------------------------------------------
# folders
# ---------------------------------------------------------------------------
FOLDER_COUNT=$(q '.folders | length')
FOLDER_NAMES=""
VOLUME_KEYS=""
[[ "$FOLDER_COUNT" -gt 0 ]] || warn "no folders configured; the container will only contain the meta-repo files"

i=0
while [[ $i -lt $FOLDER_COUNT ]]; do
    path=$(q ".folders[$i].path // \"\"")
    path=${path%/}
    if [[ -z "$path" ]]; then
        err "folders[$i] has no 'path'"
    elif ! is_safe_relative "$path"; then
        err "folder '$path' must be a path relative to root, without '..'"
    else
        name=$(basename "$path")
        if in_list "$name" "$FOLDER_NAMES"; then
            err "duplicate folder name '$name' (from '$path'): each folder is mounted at /workspace/<folder name>, so names must be unique"
        elif in_list "$name" "$RESERVED"; then
            err "folder name '$name' (from '$path') clashes with /workspace/$name, which the meta-repo already uses"
        fi
        FOLDER_NAMES="$FOLDER_NAMES$name"$'\n'
        if [[ -n "$ROOT" && ! -d "$ROOT/$path" ]]; then
            err "folder '$path' does not exist under root ($ROOT/$path)"
        fi

        # Never search inside .git or the separate_mounts (they aren't host files).
        prune=(-name .git)
        mount_count=$(q ".folders[$i].separate_mounts | length")
        j=0
        while [[ $j -lt $mount_count ]]; do
            mount=$(q ".folders[$i].separate_mounts[$j]")
            mount=${mount%/}
            if ! is_safe_relative "$mount"; then
                err "separate_mount '$mount' in folder '$path' must be a path relative to the folder, without '..'"
            else
                key="folder-$(volume_slug "$name")-$(volume_slug "$mount")"
                if in_list "$key" "$VOLUME_KEYS"; then
                    err "separate_mount '$mount' in folder '$path' maps to the same volume name as another mount ($key)"
                fi
                VOLUME_KEYS="$VOLUME_KEYS$key"$'\n'
                prune+=(-o -path "./$(glob_literal "$mount")")
            fi
            j=$((j + 1))
        done

        # ignore: glob patterns, expanded now against the host files. A pattern
        # without a `/` matches a name at any depth; one with a `/` matches the
        # path from the folder root (`*` may cross directories). A trailing `/`
        # matches directories only.
        match=()
        ignore_count=$(q ".folders[$i].ignore | length")
        j=0
        while [[ $j -lt $ignore_count ]]; do
            pattern=$(q ".folders[$i].ignore[$j]")
            dir_only=false
            [[ "$pattern" == */ ]] && dir_only=true
            pattern=${pattern%/}
            if ! is_safe_relative "$pattern"; then
                err "ignore pattern '$pattern' in folder '$path' must be relative to the folder, without '..'"
            else
                [[ ${#match[@]} -gt 0 ]] && match+=(-o)
                if [[ "$pattern" == */* ]]; then
                    cond=(-path "./$pattern")
                else
                    cond=(-name "$pattern")
                fi
                $dir_only && cond+=(-type d)
                match+=(\( "${cond[@]}" \))
            fi
            j=$((j + 1))
        done
        if [[ ${#match[@]} -gt 0 && -n "$ROOT" && -d "$ROOT/$path" ]]; then
            (cd "$ROOT/$path" && find . -mindepth 1 \( "${prune[@]}" \) -prune -o \( "${match[@]}" \) -print -prune) \
                > "$TMP_DIR/ignored-$i" \
                || warn "could not search all of folder '$path' for ignored files; some may not be hidden"
        fi
    fi
    i=$((i + 1))
done

# ---------------------------------------------------------------------------
# persistent_volumes
#   Each value is a container path, or a map with `path`, an optional
#   `description`, and `appearsInIndex` (default false) to list it in the
#   container's /workspace/AGENTS.md.
# ---------------------------------------------------------------------------
PV_NAMES=$(q '.persistent_volumes // {} | keys | .[]')
# The container path of persistent volume $PV.
pv_path() {
    q '.persistent_volumes[strenv(PV)] | ((select(tag == "!!map") | .path // ""), (select(tag == "!!str")))'
}
PV_INDEX=""   # lines of `<path>\t<description>` for AGENTS.md
while IFS= read -r pv; do
    [[ -n "$pv" ]] || continue
    target=$(PV="$pv" pv_path)
    kind=$(PV="$pv" q '.persistent_volumes[strenv(PV)] | tag')
    if [[ "$kind" == "!!map" ]]; then
        in_index=$(PV="$pv" q '.persistent_volumes[strenv(PV)].appearsInIndex // false')
        description=$(PV="$pv" q '.persistent_volumes[strenv(PV)].description // ""')
        case "$in_index" in
            true) PV_INDEX="$PV_INDEX${target%/}/"$'\t'"$description"$'\n' ;;
            false) ;;
            *) err "persistent_volumes '$pv' appearsInIndex must be true or false (got '$in_index')" ;;
        esac
    elif [[ "$kind" != "!!str" ]]; then
        err "persistent_volumes '$pv' must be a container path or a map with 'path'"
    fi
    if ! [[ "$pv" =~ ^[A-Za-z0-9][A-Za-z0-9_.-]*$ ]]; then
        err "persistent_volumes name '$pv' may only contain letters, digits, '_', '.' and '-'"
    fi
    if [[ "$target" != /* ]]; then
        err "persistent_volumes '$pv' must map to an absolute container path (got '$target')"
    fi
done <<< "$PV_NAMES"

# ---------------------------------------------------------------------------
# env
# ---------------------------------------------------------------------------
ENV_KEYS=$(q '.env // {} | keys | .[]')
while IFS= read -r key; do
    [[ -n "$key" ]] || continue
    value=$(K="$key" q '.env[strenv(K)] // ""')
    if ! [[ "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
        err "env key '$key' is not a valid environment variable name"
    fi
    if [[ -z "$value" ]]; then
        err "env '$key' is declared but has no value (set it in meta-repo.local.yaml)"
        continue
    fi
    # Compose resolves $VAR references at container start; warn if they're
    # unset in this shell, since they probably will be then too.
    refs=$(printf '%s' "${value//\$\$/}" | grep -oE '\$\{?[A-Za-z_][A-Za-z0-9_]*' | sed -e 's/^\$//' -e 's/^{//' || true)
    for ref in $refs; do
        if [[ -z "${!ref+x}" ]]; then
            warn "env '$key' references \$$ref, which is not set in this shell. It must be set in the environment that launches the container (e.g. VS Code)."
        fi
    done
done <<< "$ENV_KEYS"

# ---------------------------------------------------------------------------
# ports
#   ports.publish: container ports (or `start-end` ranges) to publish on the
#   host, bound to 127.0.0.1. ports.host_offset (default 10000) is added to get
#   the host port, so containers from different checkouts can use different
#   offsets and not clash. Keep the list short: publishing a large range makes
#   the container very slow to start.
# ---------------------------------------------------------------------------
PORT_OFFSET=10000
PORT_SPECS=""
PORT_RANGES=""
PORTS_TAG=$(q '.ports // {} | tag')
if [[ "$PORTS_TAG" != "!!map" ]]; then
    err "ports must be a map with 'host_offset' and 'publish', e.g.
      ports:
        host_offset: 10000
        publish:
          - 3000-3003"
elif [[ "$(q '.ports.publish // [] | tag')" != "!!seq" ]]; then
    err "ports.publish must be a list (each entry starts with \"- \")"
else
    offset=$(q '.ports.host_offset // 10000')
    if ! [[ "$offset" =~ ^[0-9]+$ ]] || [[ $((10#$offset)) -gt 65534 ]]; then
        err "ports.host_offset '$offset' must be a whole number from 0 to 65534"
        offset=10000
    fi
    PORT_OFFSET=$((10#$offset))
    while IFS= read -r spec; do
        [[ -n "$spec" ]] || continue
        if [[ "$spec" =~ ^([0-9]+)$ ]]; then
            lo=${BASH_REMATCH[1]}; hi=$lo
        elif [[ "$spec" =~ ^([0-9]+)-([0-9]+)$ ]]; then
            lo=${BASH_REMATCH[1]}; hi=${BASH_REMATCH[2]}
        else
            err "port '$spec' must be a port number or a range like 3000-3003"
            continue
        fi
        lo=$((10#$lo)); hi=$((10#$hi))
        if [[ $lo -lt 1 || $hi -gt $((65535 - PORT_OFFSET)) || $lo -gt $hi ]]; then
            err "port '$spec' must be within 1-$((65535 - PORT_OFFSET)) (ports.host_offset is $PORT_OFFSET and host ports stop at 65535), with the start of a range not after its end"
            continue
        fi
        while IFS=' ' read -r olo ohi; do
            [[ -n "$olo" ]] || continue
            if [[ $lo -le $ohi && $hi -ge $olo ]]; then
                err "port '$spec' overlaps another entry in ports.publish"
            fi
        done <<< "$PORT_RANGES"
        PORT_RANGES="$PORT_RANGES$lo $hi"$'\n'
        if [[ $lo -eq $hi ]]; then
            PORT_SPECS="${PORT_SPECS}127.0.0.1:$((lo + PORT_OFFSET)):$lo"$'\n'
        else
            PORT_SPECS="${PORT_SPECS}127.0.0.1:$((lo + PORT_OFFSET))-$((hi + PORT_OFFSET)):$lo-$hi"$'\n'
        fi
    done <<< "$(q '.ports.publish // [] | .[]')"
fi

# ---------------------------------------------------------------------------
# infisical
#   Optional. infisical.enabled runs a self-hosted Infisical (secrets manager)
#   beside the dev container, from .devcontainer/infisical/compose.yaml. Its
#   web UI is published on 127.0.0.1:<host_port>, default 8080 + host_offset.
# ---------------------------------------------------------------------------
INFISICAL_DIR="$SCRIPT_DIR/.devcontainer/infisical"
INFISICAL_ENABLED=$(q '.infisical.enabled // false')
INFISICAL_PORT=""
case "$INFISICAL_ENABLED" in
    true|false) ;;
    *) err "infisical.enabled must be true or false (got '$INFISICAL_ENABLED')"; INFISICAL_ENABLED=false ;;
esac
if [[ "$INFISICAL_ENABLED" == true ]]; then
    [[ -f "$INFISICAL_DIR/compose.yaml" ]] || err "infisical is enabled but $INFISICAL_DIR/compose.yaml is missing"
    INFISICAL_PORT=$(q ".infisical.host_port // $((8080 + PORT_OFFSET))")
    if ! [[ "$INFISICAL_PORT" =~ ^[0-9]+$ ]] || [[ $((10#$INFISICAL_PORT)) -lt 1 || $((10#$INFISICAL_PORT)) -gt 65535 ]]; then
        err "infisical.host_port '$INFISICAL_PORT' must be a port number from 1 to 65535"
    else
        INFISICAL_PORT=$((10#$INFISICAL_PORT))
        while IFS=' ' read -r olo ohi; do
            [[ -n "$olo" ]] || continue
            if [[ $INFISICAL_PORT -ge $((olo + PORT_OFFSET)) && $INFISICAL_PORT -le $((ohi + PORT_OFFSET)) ]]; then
                err "infisical's host port $INFISICAL_PORT is also used by ports.publish; set infisical.host_port to another port"
            fi
        done <<< "$PORT_RANGES"
    fi
fi

# ---------------------------------------------------------------------------
# dotfiles (personal, from meta-repo.local.yaml)
# Each entry is a file or directory under your host home directory. It is
# mounted read-only at the same path under the container user's home.
# ---------------------------------------------------------------------------
CONTAINER_HOME=/home/vscode
DOTFILES_REL=""
DOTFILE_COUNT=$(q '.dotfiles // [] | length')
if [[ "$(q '.dotfiles // [] | tag')" != "!!seq" ]]; then
    err "dotfiles must be a list (each entry starts with \"- \")"
    DOTFILE_COUNT=0
fi
i=0
while [[ $i -lt $DOTFILE_COUNT ]]; do
    entry=$(q ".dotfiles[$i]")
    entry=${entry%/}
    case "$entry" in
        "~/"*) rel=${entry#\~/} ;;
        "$HOME/"*) rel=${entry#"$HOME"/} ;;
        *) rel=$entry ;;
    esac
    if ! is_safe_relative "$rel"; then
        err "dotfile '$entry' must be under your home directory (~/...), without '..'"
    elif [[ ! -e "$HOME/$rel" ]]; then
        warn "dotfile '$entry' does not exist ($HOME/$rel); skipped"
    elif in_list "$rel" "$DOTFILES_REL"; then
        warn "dotfile '$entry' is listed twice; ignoring the duplicate"
    else
        DOTFILES_REL="$DOTFILES_REL$rel"$'\n'
    fi
    i=$((i + 1))
done

# ---------------------------------------------------------------------------
# Skills
#   Every skill in skills/{shared,third-party,personal}/.agents/skills/<name>/
#   is mounted into each `install-skills-for` folder. Names must be unique
#   across the three tiers. Re-run apply.sh after adding or removing a skill.
# ---------------------------------------------------------------------------
SKILL_TIERS="shared third-party personal"
SKILLS=""   # lines of `<tier>/<name>`
SKILL_NAMES=""
for tier in $SKILL_TIERS; do
    dir="$SCRIPT_DIR/skills/$tier/.agents/skills"
    [[ -d "$dir" ]] || continue
    for skill in "$dir"/*/; do
        [[ -f "$skill/SKILL.md" ]] || continue
        name=$(basename "$skill")
        if printf '%s' "$SKILL_NAMES" | grep -qxF "$name"; then
            err "skill '$name' is in more than one of skills/{shared,third-party,personal}"
            continue
        fi
        SKILL_NAMES="$SKILL_NAMES$name"$'\n'
        SKILLS="$SKILLS$tier/$name"$'\n'
    done
done

SKILL_TARGETS=""
SKILL_TARGET_COUNT=$(q '.["install-skills-for"] // [] | length')
i=0
while [[ $i -lt $SKILL_TARGET_COUNT ]]; do
    tname=$(q ".[\"install-skills-for\"][$i].name // \"\"")
    folder=$(q ".[\"install-skills-for\"][$i].folder // \"\"")
    case "$folder" in
        "~") folder=$CONTAINER_HOME ;;
        "~/"*) folder="$CONTAINER_HOME/${folder#\~/}" ;;
    esac
    folder=${folder%/}
    if [[ -z "$folder" ]]; then
        err "install-skills-for '$tname' needs a folder"
    elif [[ "$folder" != /* ]]; then
        err "install-skills-for '$tname' folder '$folder' must be absolute or start with ~/"
    else
        SKILL_TARGETS="$SKILL_TARGETS$folder"$'\n'
    fi
    i=$((i + 1))
done

if [[ $ERRORS -gt 0 ]]; then
    die "$ERRORS problem(s) found; compose.local.yaml was not written"
fi

# ---------------------------------------------------------------------------
# Generate compose.local.yaml
# ---------------------------------------------------------------------------
echo "{}" > "$GEN"
gen() { yq -i "$1" "$GEN"; }

PROJECT="$PROJECT_NAME" gen '.name = strenv(PROJECT)'

# Names for the volumes declared in compose.yaml (agent state).
for key in $(yq '.volumes // {} | keys | .[]' "$STATIC_COMPOSE"); do
    K="$key" N="$PROJECT_NAME-$key" gen '.volumes[strenv(K)] = {"name": strenv(N)}'
done

# Build-time proxy -> build args
for var in http_proxy https_proxy no_proxy; do
    value=$(V="$var" q '.proxy.buildtime[strenv(V)] // ""')
    if [[ -n "$value" ]]; then
        upper=$(printf '%s' "$var" | tr '[:lower:]' '[:upper:]')
        K="BUILDTIME_$upper" V="$value" gen '.services.dev.build.args[strenv(K)] = strenv(V)'
    fi
done

# Published ports
while IFS= read -r spec; do
    [[ -n "$spec" ]] && P="$spec" gen '.services.dev.ports += [strenv(P)]'
done <<< "$PORT_SPECS"

# Environment
ID="$METAREPO_ID" gen '.services.dev.environment.META_REPO_ID = strenv(ID)'

# Git identity, as if `git config --global user.name/user.email` had been run.
# GIT_CONFIG_* outranks the .gitconfig VS Code copies into the container.
if [[ -n "$GIT_NAME" ]]; then
    K="GIT_CONFIG_COUNT" V="2" gen '.services.dev.environment[strenv(K)] = strenv(V)'
    K="GIT_CONFIG_KEY_0" V="user.name" gen '.services.dev.environment[strenv(K)] = strenv(V)'
    K="GIT_CONFIG_VALUE_0" V="$(compose_literal "$GIT_NAME")" gen '.services.dev.environment[strenv(K)] = strenv(V)'
    K="GIT_CONFIG_KEY_1" V="user.email" gen '.services.dev.environment[strenv(K)] = strenv(V)'
    K="GIT_CONFIG_VALUE_1" V="$(compose_literal "$GIT_EMAIL")" gen '.services.dev.environment[strenv(K)] = strenv(V)'
fi
for var in http_proxy https_proxy no_proxy; do
    value=$(V="$var" q '.proxy.runtime[strenv(V)] // ""')
    if [[ -n "$value" ]]; then
        upper=$(printf '%s' "$var" | tr '[:lower:]' '[:upper:]')
        V="$(compose_literal "$value")"
        K="$upper" V="$V" gen '.services.dev.environment[strenv(K)] = strenv(V)'
        K="$var" V="$V" gen '.services.dev.environment[strenv(K)] = strenv(V)'
    fi
done
while IFS= read -r key; do
    [[ -n "$key" ]] || continue
    # Passed through unexpanded: Compose resolves $VAR references at start-up.
    value=$(K="$key" q '.env[strenv(K)]')
    K="$key" V="$value" gen '.services.dev.environment[strenv(K)] = strenv(V)'
done <<< "$ENV_KEYS"

add_bind() {
    S="$(compose_literal "$1")" T="$2" gen '.services.dev.volumes += [{"type": "bind", "source": strenv(S), "target": strenv(T)}]'
    if [[ "${3:-}" == ro ]]; then
        gen '.services.dev.volumes[-1].read_only = true'
    fi
}
VOLUME_PATHS=""
add_volume() {
    local key=$1 target=$2
    K="$key" T="$target" gen '.services.dev.volumes += [{"type": "volume", "source": strenv(K), "target": strenv(T)}]'
    K="$key" N="$PROJECT_NAME-$key" gen '.volumes[strenv(K)] = {"name": strenv(N)}'
    VOLUME_PATHS="${VOLUME_PATHS:+$VOLUME_PATHS:}$target"
}

# .root/AGENTS.md may hold marker lines: one where the folder listing goes, and
# one where the secrets instructions go (empty unless infisical is enabled).
# Render them from the merged config into a generated file, and mount that
# instead.
LAYOUT_MARKER="<!-- meta-repo:folders -->"
SECRETS_MARKER="<!-- meta-repo:secrets -->"
AGENTS_TEMPLATE="$ROOT_FILES_DIR/AGENTS.md"
AGENTS_GENERATED="$SCRIPT_DIR/.devcontainer/AGENTS.generated.md"
USE_GENERATED_AGENTS=false
# Replace the line containing marker $1 in $AGENTS_GENERATED with file $2.
replace_marker() {
    awk -v marker="$1" -v src="$2" '
        index($0, marker) { while ((getline line < src) > 0) print line; next }
        { print }
    ' "$AGENTS_GENERATED" > "$TMP_DIR/agents.tmp" && mv "$TMP_DIR/agents.tmp" "$AGENTS_GENERATED"
}
if [[ -f "$AGENTS_TEMPLATE" ]] && grep -qF -e "$LAYOUT_MARKER" -e "$SECRETS_MARKER" "$AGENTS_TEMPLATE"; then
    cp "$AGENTS_TEMPLATE" "$AGENTS_GENERATED"
    USE_GENERATED_AGENTS=true
fi
if $USE_GENERATED_AGENTS && grep -qF "$LAYOUT_MARKER" "$AGENTS_TEMPLATE"; then
    # One `<path>/  # <description>` line per folder, per indexed persistent
    # volume and, in admin mode, for this repo, under a heading for each kind
    # (omitted when empty). Comments are aligned. Volumes under /workspace/ are
    # shown relative to it, like the folders; others by their full path.
    # Each record is `<section>\t<path>\t<description>`.
    { q -r '.folders[] | "Repos\t" + .path + "/\t" + (.description // "")'
      printf '%s' "$PV_INDEX" | sed -e 's|^/workspace/||' -e $'s|^|Volumes\t|'
      if $ADMIN; then
          printf 'Meta Repo\t%s/\t%s\n' "$REPO_NAME" "The meta-repo: how this environment is built"
      fi
    } | awk -F'\t' '
            { s[NR] = $1; p[NR] = $2; d[NR] = $3; if (length($2) > w) w = length($2) }
            END {
                for (i = 1; i <= NR; i++) {
                    if (s[i] != s[i - 1]) printf "\n    # %s\n", s[i]
                    if (d[i] == "") printf "    %s\n", p[i]
                    else printf "    %-" w "s  # %s\n", p[i], d[i]
                }
            }' > "$TMP_DIR/folder-listing.txt" \
        || die "could not render the folder listing"
    replace_marker "$LAYOUT_MARKER" "$TMP_DIR/folder-listing.txt" \
        || die "could not render AGENTS.md"
fi
if $USE_GENERATED_AGENTS; then
    : > "$TMP_DIR/secrets.md"
    if [[ "$INFISICAL_ENABLED" == true && -f "$INFISICAL_DIR/AGENTS.md" ]]; then
        cp "$INFISICAL_DIR/AGENTS.md" "$TMP_DIR/secrets.md"
    fi
    replace_marker "$SECRETS_MARKER" "$TMP_DIR/secrets.md" \
        || die "could not render AGENTS.md"
fi

# Files from .root/ live in /workspace/
printf '%s' "$ROOT_ENTRIES" | while IFS= read -r name; do
    [[ -n "$name" ]] || continue
    if [[ "$name" == AGENTS.md ]] && $USE_GENERATED_AGENTS; then
        add_bind "./AGENTS.generated.md" "/workspace/AGENTS.md"
    else
        add_bind "../.root/$name" "/workspace/$name"
    fi
done

# Personal dotfiles (aliases etc.), read-only, in the container user's home
printf '%s' "$DOTFILES_REL" | while IFS= read -r rel; do
    [[ -n "$rel" ]] && add_bind "$HOME/$rel" "$CONTAINER_HOME/$rel" ro
done

# The image sources each of these (files only) from its bash/zsh rc files.
DOTFILES_SOURCED=""
while IFS= read -r rel; do
    [[ -n "$rel" ]] && DOTFILES_SOURCED="${DOTFILES_SOURCED:+$DOTFILES_SOURCED:}$CONTAINER_HOME/$rel"
done <<< "$DOTFILES_REL"
if [[ -n "$DOTFILES_SOURCED" ]]; then
    D="$DOTFILES_SOURCED" gen '.services.dev.environment.META_REPO_DOTFILES = strenv(D)'
fi

# The repos, and their separate_mounts
i=0
while [[ $i -lt $FOLDER_COUNT ]]; do
    path=$(q ".folders[$i].path")
    path=${path%/}
    name=$(basename "$path")
    add_bind "$ROOT/$path" "/workspace/$name"
    mount_count=$(q ".folders[$i].separate_mounts | length")
    j=0
    while [[ $j -lt $mount_count ]]; do
        mount=$(q ".folders[$i].separate_mounts[$j]")
        mount=${mount%/}
        add_volume "folder-$(volume_slug "$name")-$(volume_slug "$mount")" "/workspace/$name/$mount"
        j=$((j + 1))
    done
    # Hide ignored paths: files become an empty read-only file, directories an
    # empty tmpfs. The host files are untouched.
    if [[ -f "$TMP_DIR/ignored-$i" ]]; then
        while IFS= read -r rel; do
            rel=${rel#./}
            T="$(compose_literal "/workspace/$name/$rel")"
            if [[ -d "$ROOT/$path/$rel" ]]; then
                T="$T" gen '.services.dev.volumes += [{"type": "tmpfs", "target": strenv(T)}]'
            else
                T="$T" gen '.services.dev.volumes += [{"type": "bind", "source": "/dev/null", "target": strenv(T), "read_only": true}]'
            fi
            echo "/workspace/$name/$rel" >> "$TMP_DIR/hidden"
        done < "$TMP_DIR/ignored-$i"
    fi
    i=$((i + 1))
done

# Skills, read-write so host edits show up live, in each install folder
printf '%s' "$SKILL_TARGETS" | while IFS= read -r folder; do
    [[ -n "$folder" ]] || continue
    printf '%s' "$SKILLS" | while IFS= read -r skill; do
        [[ -n "$skill" ]] && add_bind "../skills/${skill%%/*}/.agents/skills/${skill#*/}" "$folder/${skill#*/}"
    done
done
if [[ -n "$SKILL_TARGETS" ]]; then
    D="$(printf '%s' "$SKILL_TARGETS" | paste -sd: -)" gen '.services.dev.environment.META_REPO_SKILL_DIRS = strenv(D)'
fi

# persistent_volumes
while IFS= read -r pv; do
    [[ -n "$pv" ]] || continue
    target=$(PV="$pv" pv_path)
    add_volume "persist-$pv" "$target"
done <<< "$PV_NAMES"

# infisical: merge its services, volumes and network in, publish the UI, and
# point the dev container's infisical CLI at it.
if [[ "$INFISICAL_ENABLED" == true ]]; then
    F="$INFISICAL_DIR/compose.yaml" gen '. *= load(strenv(F))'
    for key in $(yq '.volumes // {} | keys | .[]' "$INFISICAL_DIR/compose.yaml"); do
        K="$key" N="$PROJECT_NAME-$key" gen '.volumes[strenv(K)] = {"name": strenv(N)}'
    done
    P="127.0.0.1:$INFISICAL_PORT:8080" gen '.services.infisical.ports = [strenv(P)]'
    U="http://localhost:$INFISICAL_PORT" gen '.services.infisical.environment.SITE_URL = strenv(U)'
    gen '.services.dev.environment.INFISICAL_API_URL = "http://infisical:8080/api"'
    # The CLI's login and config, kept across rebuilds.
    add_volume "infisical-cli" "$CONTAINER_HOME/.infisical"
fi

# Tell the entrypoint which volume roots need their ownership fixed.
P="$VOLUME_PATHS" gen '.services.dev.environment.META_REPO_VOLUME_PATHS = strenv(P)'

# --admin: this repo itself
if $ADMIN; then
    add_bind ".." "/workspace/$REPO_NAME"
fi

# Key order: name, services, volumes, networks (only when there are any)
gen '{"name": .name, "services": .services, "volumes": .volumes, "networks": .networks}'
gen 'del(.networks | select(. == null))'
gen '. head_comment = "GENERATED by apply.sh from meta-repo.yaml + meta-repo.local.yaml. Do not edit:\nchanges will be overwritten. Contains host paths, so it is gitignored and\nnot exposed in /workspace/.workspace.\nMode: '"$( $ADMIN && echo admin || echo standard )"'"'

mv "$GEN" "$OUT"

# Ask Compose to validate the merged result, if it's available.
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
    if ! compose_err=$(cd "$SCRIPT_DIR/.devcontainer" && docker compose -f compose.yaml -f compose.local.yaml config --quiet 2>&1); then
        warn "docker compose could not validate the generated config:"
        printf '%s\n' "$compose_err" | sed 's/^/      /' >&2
    fi
fi

echo
echo "Wrote .devcontainer/compose.local.yaml ($( $ADMIN && echo 'admin mode' || echo 'standard mode' ))"
echo "  project:  $PROJECT_NAME"
if [[ "$SUFFIX_SOURCE" != metarepo_suffix ]]; then
    echo "  suffix:   $METAREPO_SUFFIX (hash of this checkout's path; set metarepo_suffix to pin it)"
fi
if [[ -n "$GIT_NAME" ]]; then
    echo "  git:      $GIT_NAME <$GIT_EMAIL>"
fi
if [[ "$INFISICAL_ENABLED" == true ]]; then
    echo "  infisical: http://localhost:$INFISICAL_PORT (http://infisical:8080 in the container)"
fi
if [[ -n "$PORT_SPECS" ]]; then
    echo "  ports (host -> container, host_offset $PORT_OFFSET):"
    printf '%s' "$PORT_SPECS" | sed -e 's/^127\.0\.0\.1:/    /' -e 's/:/ -> /'
fi
printf '%s' "$FOLDER_NAMES" | while IFS= read -r name; do
    [[ -n "$name" ]] && echo "  /workspace/$name"
done
if $ADMIN; then
    echo "  /workspace/$REPO_NAME  (this repo)"
fi
if [[ -n "$DOTFILES_REL" ]]; then
    echo "  dotfiles (read-only, in $CONTAINER_HOME):"
    printf '%s' "$DOTFILES_REL" | sed 's/^/    /'
fi
if [[ -f "$TMP_DIR/hidden" ]]; then
    echo
    echo "Hidden by ignore (re-run ./apply.sh to pick up newly created files):"
    sed 's/^/  /' "$TMP_DIR/hidden"
fi
echo
echo "Next: in VS Code run 'Dev Containers: Rebuild and Reopen in Container'."
