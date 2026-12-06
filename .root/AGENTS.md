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

## Agent modes

The user may set modes per project with the `mode` command (state in a gitignored `.agent-modes/`). Hooks inject the active modes' instructions and enforce them, so follow what they tell you. Change a mode only when the user asks, with `mode` or the `/mode` skill; never edit `.agent-modes/` yourself.
