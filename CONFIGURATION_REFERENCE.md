
# Configuration Reference 

### Identity

#### `metarepo_id` and `metarepo_suffix`

The Compose project name is `<metarepo_id>-<metarepo_suffix>`, and every volume name starts with it.


### Repos

#### `root`

The host folder your repos live in. `~` is expanded.

```yaml
root: "~/git-workspace"
```

#### `folders`

Folders under `root`, each mounted at `/workspace/<folder name>`.

```yaml
folders:
  - path: "web-app"
    description: The customer-facing site
    separate_mounts:
      - node_m    ignore:
      - .env*
```

- `description`
  - Optional. Written next to the folder in the container's `/workspace/AGENTS.md`.
- `separate_mounts`
  - Paths inside the folder that get a named volume instead of the host folder.
  - Keeps macOS and Linux builds of dependencies apart.
- `ignore`
  - Globs for files to hide, e.g. secrets, dist folders
  - e.g.
    ```yaml
    ignore:
      - .env*            # no `/`: the name at any depth
      - config/**/*.pem  # with `/`: from the folder root
      - secrets/         # trailing `/`: directories only
    ```

  - Matched when `./apply.sh` runs: re-run it after creating a file that should be hidden.
  - `.git` and `separate_mounts` aren't searched.

### Your shell

#### `dotfiles`

Files or directories under your host home, for your aliases and shell setup. Set in `meta-repo.local.yaml`.

```yaml
dotfiles:
  - ~/git-workspace/dotfiles/aliases
```

- Mounted read-only at the same path under `/home/vscode`. Host edits show up live.
- Every listed file is sourced by the image's `~/.bashrc` and `~/.zshrc`, in order. Directories are only mounted.


### Environment

#### `env`

Environment variables in the container.

```yaml
env:
  GITHUB_TOKEN: $MY_GITHUB_TOKEN
```

- `$VAR` and `${VAR}` are resolved by Compose from the host when the container starts, so secrets aren't written to disk.
  - On macOS, VS Code opened from the Dock may not see variables from your shell profile. Open it with `code .` from a terminal.
- `$$` is a literal `$`.

#### `proxy`

```yaml
proxy:
  buildtime:
    https_proxy: "http://proxy.example.com:8080"
  runtime:
    https_proxy: "http://proxy.example.com:8080"
```

- `buildtime`
  - Used only while building the image, and not kept in it.
- `runtime`
  - Set as `HTTP_PROXY`, `HTTPS_PROXY` and `NO_PROXY`, upper and lower case, in the container.
- Not picked up from your host.

#### `git`

Who commits made in the container are attributed to.

```yaml
git:
  name: "my-bot"
  email: "bot@example.com"
```

- Set both or neither.
- Overrides your host `.gitconfig`, which currently gets copied into the container.

### Storage

#### `persistent_volumes`

Container directories kept across rebuilds, e.g. tool caches.

```yaml
persistent_volumes:
  tool-cache: /home/vscode/.cache
  worktrees:
    path: /workspace/worktrees
    appearsInIndex: true
    description: Git worktrees
```

- The value is a container path, or a map:
  - `path`
  - `description`: optional.
  - `appearsInIndex`: optional, default `false`. Lists the volume in the container's `/workspace/AGENTS.md`.

### Skills

#### `install-skills-for`

Where in the container skills are installed.

```yaml
install-skills-for:
  - name: claude
    folder: ~/.claude/skills
```

- Every skill in `skills/` is mounted into each folder. `~` is the container user's home.
- Adding or removing a skill needs `./apply.sh`. Edits show up live.
- A skill name must be unique across `shared`, `third-party` and `personal`.

### Networking

#### `ports`

Statically map container ports onto the host, at port + `host_offset`, on
`127.0.0.1` only.
```yaml
ports:
  host_offset: 10000
  publish:
    - 3000-3003   # http://localhost:13000-13003
    - 5173        # http://localhost:15173
```


### The dev container files

`.devcontainer/Dockerfile`, `compose.yaml` and `devcontainer.json` are yours to change. `apply.sh` writes everything it needs into the generated `compose.local.yaml`:
- the repo mounts, `separate_mounts` and `persistent_volumes`;
- the persisted agent conversations: `~/.copilot`, `~/.claude`, `~/.dsh`, and VS Code's `agentSessionData` and `globalStorage`;
- the read-only copies of these files in `/workspace/.workspace/`;
- env, proxies, ports and volume names.

It relies on only a few things in your files, and stops with an error if one is missing:

| File | Must have |
|---|---|
| `compose.yaml` | A service named `dev`, with an `image` or a `build` |
| `devcontainer.json` | `"dockerComposeFile"` listing `"compose.local.yaml"` after `"compose.yaml"` |
| `devcontainer.json` | `"service": "dev"` and `"workspaceFolder": "/workspace"` |
| `devcontainer.json` | `"remoteUser": "vscode"`, if set: mounts target `/home/vscode` |

The image needs a `vscode` user and this repo's `docker-entrypoint.sh`, which fixes volume ownership and sets up git. Any image built from `.devcontainer/Dockerfile` has both.
