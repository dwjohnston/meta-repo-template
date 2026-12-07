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
~/.claude/skills/<name>/    # every skill, per `insta  - A hidden file appears empty and read-only, a hidden directory empty. The host files are untouched.ll-skills-for`
~/.copilot/skills/<name>/
```

## Skills

Skills in the `./skills` folder are installed as _user skills_ inside the container (ie. globally available). 

You can still install skills in your projects per normal. 

Skills are separated into three tiers: 

- Versioned third party skills 
- Skills that are versioned specifically as part of this project
- Skills that are personal to the user and are git ignored. 



## Agent modes

`mode` switches how the agents behave in a project, and hooks enforce it:

```bash
mode commit never        # git commit/push are blocked
mode commit always       # the agent can't finish a turn with uncommitted edits
mode reed conversation   # replies go into a branching conversation graph (HTML), not the chat
mode off
```

In Claude Code, `/mode …` does the same. The hooks work in Claude Code and GitHub Copilot. See [modes/README.md](modes/README.md).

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

See [CONFIGURATION_REFERENCE.md](./CONFIGURATION_REFERENCE.md)

## Additional Configuration / How tos

### Install new tools for your container

- Add them to the [Dockerfile](.devcontainer/Dockerfile)

### Configure your VS Code settings

- Edit the [devcontainer.json](.devcontainer/devcontainer.json)

## Working with a corporate proxy 

1. Set the proxy in `meta-repo.local.yaml`
   - `buildtime` is for building the image: apt, curl, installers. It isn't kept in the image.
   - `runtime` is for the container: npm, gh, claude.
   - e.g.
     ```yaml
     proxy:
       buildtime:
         http_proxy: "http://proxy.example.com:8080"
         https_proxy: "http://proxy.example.com:8080"
         no_proxy: "localhost,127.0.0.1"
       runtime:
         http_proxy: "http://proxy.example.com:8080"
         https_proxy: "http://proxy.example.com:8080"
         no_proxy: "localhost,127.0.0.1"
     ```
2. If the proxy inspects TLS, trust its CA certificate
   - Put the PEM certificates, as `.crt` files, in `.devcontainer/certs/`.
   - Uncomment the "Custom CA certificates" blocks in `.devcontainer/Dockerfile`.
     - The second block points Node, Python and curl at the system store, since they don't use it by default.
3. Run `./apply.sh`, then **Dev Containers: Rebuild Container**.

Your host's proxy settings aren't picked up: set them here even if your Mac already has them.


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

