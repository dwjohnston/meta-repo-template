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


## Secrets with OpenBao

Instead of handing the container secrets through `env` or `.env` files, you can
run [OpenBao](https://openbao.org/docs/), the open-source fork of HashiCorp
Vault, beside the dev container. Agents read secrets with the `bao` CLI, with
access you scope by path, and can get dynamic (short-lived, per-use) database
credentials.

```
dev container ──► openbao (API + UI)       http://openbao:8200 in the container
  bao CLI                                   http://localhost:18200/ui on the host
  /run/openbao/ (agent's AppRole login, read-only)
```

Turn it on with `openbao.enabled: true` in `meta-repo.yaml` (for the team) or
`meta-repo.local.yaml` (just you), then `./apply.sh` and rebuild the container.

On first start it sets itself up (from `.devcontainer/openbao/init.hcl`):

| | |
|---|---|
| `secret/` | A KV (version 2) store for static secrets. |
| `admin` user | You. Full control. The password is generated: see below. |
| `agent` AppRole | The agent. Reads `secret/agent/*` and `database/creds/agent-*`, nothing else, and can't write. Its credentials are mounted read-only at `/run/openbao/` in the dev container. |

It unseals itself on every start from a generated key, so there's nothing to
unlock. The data (`openbao-data` volume) and the key (`openbao-keys` volume)
survive rebuilds. They're a pair: lose `openbao-keys` and the data is unreadable.
The dev container never sees the key or the admin password.

### Sign in as admin

Get the password on the host. It's printed once by the init container, and kept
in the keys volume:

```bash
docker run --rm -v <project>-openbao-keys:/k alpine cat /k/admin-password
```

`<project>` is the project name `./apply.sh` prints. Then open
http://localhost:18200/ui (8200 + `ports.host_offset`) and sign in with the
**Username** method, as `admin`.

### Give the agent a secret

In the UI: Secrets → `secret` → create `agent/<name>` with the fields you want.
Or with the `bao` CLI, if you have it on the host:

```bash
export BAO_ADDR=http://localhost:18200
bao login -method=userpass username=admin
bao kv put -mount=secret agent/myapp API_KEY=...
```

Anything outside `secret/agent/` is invisible to the agent. For different
scopes, add policies and AppRoles: see the
[OpenBao docs](https://openbao.org/docs/concepts/policies/).

### Dynamic database credentials

Point OpenBao at a database, and the agent gets a fresh, expiring user each
time it asks. As admin, e.g. for Postgres:

```bash
bao secrets enable database
bao write database/config/app plugin_name=postgresql-database-plugin \
    allowed_roles="agent-*" username=postgres password=... \
    connection_url="postgresql://{{username}}:{{password}}@db-host:5432/app"
bao write database/roles/agent-readonly db_name=app default_ttl=15m max_ttl=1h \
    creation_statements="CREATE ROLE \"{{name}}\" WITH LOGIN PASSWORD '{{password}}' VALID UNTIL '{{expiration}}'; GRANT pg_read_all_data TO \"{{name}}\";"
```

The agent then runs `bao read database/creds/agent-readonly`. The image also
has engines for MySQL, Redis/Valkey, Cassandra, InfluxDB, RabbitMQ, SSH, PKI
certificates and Kubernetes tokens.

### Start over

Stop the container and delete the `<project>-openbao-data`, `<project>-openbao-keys`
and `<project>-openbao-agent` volumes. `init.hcl` only runs on empty storage,
so edits to it need this too.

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

