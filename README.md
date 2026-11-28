# meta-repo template

A template for a meta repo dev container. 


Inside the container you get a file structure like this 

```
/workspace/ 👈 starting directory when you open the container
    AGENTS.md / CLAUDE.md   # instructions for agents (from .root/)
    .workspace/             # read-only Dockerfile, devcontainer.json, compose.yaml
    foo/                    # your repos
    bar/
    meta-repo-template/     # this repo, only with ./apply.sh --admin
~/.claude/skills/<name>/    # every skill, per `install-skills-for`
~/.copilot/skills/<name>/
```

## Skills

Skills in the `./skills` folder are installed as _user skills_ inside the container (ie. globally available). 

You can still install skills in your projects per normal. 

Skills are separated into three tiers: 

- Versioned third party skills 
- Skills that are versioned specifically as part of this project
- Skills that are personal to the user and are git ignored. 



## Configuration Files

There are two config files: 

- meta-repo.yaml 
- meta-repo.local.yaml  (gitignored)

Both can be identical - the configs are merged. Put personal settings or things that are changing frequently the meta-repo.local.yaml

## Getting started

You need:

- Docker 
- The [Dev Containers extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers)
- yq (`brew install yq`)

- Clone repo
- Copy the meta-repo.local.yaml.template to `meta-repo.local.yaml` and populate
  - folders
  - env 

Then run 

```bash
./apply.sh
```

Then Cmd+Shift+P: "Dev Containers: Open Folder in Container" and select this project.


After changing `meta-repo.yaml`, `meta-repo.local.yaml` or the Dockerfile,
re-run `./apply.sh` and **Dev Containers: Rebuild Container**. Changes to
skill and `.root/` files show up live; adding or removing a skill needs `./apply.sh`.

## Configuration Reference

Settings are grouped the same way as in `meta-repo.yaml`.

### Where each setting goes

Both files take the same keys. Where both set one, `meta-repo.local.yaml` wins.

- Single values and maps
  - The local value overrides the shared one, key by key.
- `folders`
  - Combined. Entries with the same `path` are merged into one.
- Other lists, e.g. `ports.publish`, `dotfiles`
  - The local list replaces the shared one.

After changing either file, run `./apply.sh` and rebuild the container.

### Identity

#### `metarepo_id` and `metarepo_suffix`

The Compose project name is `<metarepo_id>-<metarepo_suffix>`, and every volume name starts with it.

```yaml
metarepo_id: "my-team"
metarepo_suffix: "laptop"   # optional
```

- Lowercase letters, digits, `-` and `_`.
- Without `metarepo_suffix`, a hash of the checkout's path is used.
  - So a second clone or worktree gets its own volumes.
  - Moving the directory changes the hash, and leaves the old volumes behind. Set `metarepo_suffix` to keep them.

#### Volume names

- `separate_mounts`
  - `<project>-folder-<folder>-<mount>`
- `persistent_volumes`
  - `<project>-persist-<name>`
- Agent state
  - `<project>-claude`: `~/.claude`, including `.claude.json`
  - `<project>-dsh`: `~/.dsh`, including session and diagnostic logs
  - `<project>-copilot`: `~/.copilot`
  - `<project>-vscode-agent-sessions` and `<project>-vscode-global-storage`: under `~/.vscode-server/data`

To start fresh, remove the container, then the volumes:

```sh
docker volume ls --filter name=<metarepo_id>-<suffix>-
```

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
      - node_modules
    ignore:
      - .env*
```

- `description`
  - Optional. Written next to the folder in the container's `/workspace/AGENTS.md`.
- `separate_mounts`
  - Paths inside the folder that get a named volume instead of the host folder.
  - Keeps macOS and Linux builds of dependencies apart.
- `ignore`
  - Globs for files to hide, e.g. secrets.
  - e.g.
    ```yaml
    ignore:
      - .env*            # no `/`: the name at any depth
      - config/**/*.pem  # with `/`: from the folder root
      - secrets/         # trailing `/`: directories only
    ```
  - A hidden file appears empty and read-only, a hidden directory empty. The host files are untouched.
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
- Missing entries are skipped with a warning.
- Don't list:
  - a whole `.zshrc` or `.bashrc`: it replaces the image's own, which sets up nvm.
  - files with secrets: everything mounted is readable in the container.
- Paths must not contain `:`.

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

Container ports to reach from the host, on `127.0.0.1` at port + `host_offset`.

```yaml
ports:
  host_offset: 10000
  publish:
    - 3000-3003   # http://localhost:13000-13003
    - 5173        # http://localhost:15173
```

- Servers must listen on `0.0.0.0` in the container.
- Keep the list short: a large range makes the container very slow to start.
- To run several containers at once, give each its own `host_offset` in `meta-repo.local.yaml`.

## Host platforms

- **macOS**: supported.
- **Linux**: supported. The container user is remapped to your UID, and the
  entrypoint fixes volume ownership.
- **Windows**: WSL2 only, untested. Keep the repos and this repo inside the WSL2
  filesystem and run `./apply.sh` from WSL.

See [DECISIONS.md](DECISIONS.md) for the reasoning behind the design.


## Philosophy

This is a work in progress. 

Consider the ways such a template might want to be used:


1. As a general container for a single person for multiple repos, whether related or not
2. As a single repo container for some work, to be version controlled 
3. A shared project container for an entire team 


_This started out as 3. but I'm moving it back to 1+2._

Right now, I'm indexing on this _working for me_ and I'm not paying attention to the experience for teams.



## Credential sharing

Credential sharing is proving to be a bit of a bug bear. 

This thread is informative: 

https://github.com/microsoft/vscode-remote-release/issues/9466

The issue is that I would prefer the container _not_ to share my host git credentials - I don't want the agent going rogue with my full git permissions. 

I've got it working:

- provide GITHUB_TOKEN as an env var
- It is expected to work for _all_ repos. 




## Short comings 


- Ignore globs will be lost. 
