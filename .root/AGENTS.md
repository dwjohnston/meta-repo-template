# Workspace

You are running inside a dev container that combines several repositories into
one workspace (a "meta-repo"). This file is at `/workspace/AGENTS.md`.

## Layout

```
/workspace/
    AGENTS.md          # this file
    .workspace/        # READ-ONLY: how this environment is built
        Dockerfile
        devcontainer.json
        compose.yaml
    <!-- meta-repo:folders -->
```

`/workspace/` itself is not version controlled. Each folder under Repos or Meta Repo is its own repository.

<!-- meta-repo:secrets -->
