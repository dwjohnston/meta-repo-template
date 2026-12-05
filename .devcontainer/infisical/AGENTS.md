## Secrets (Infisical)

Secrets come from a self-hosted [Infisical](https://infisical.com/docs) running
beside this container at `http://infisical:8080`. Use the `infisical` CLI; it
already points there (`INFISICAL_API_URL`). Don't look for secrets in `.env`
files, and don't write secret values into files, commits or chat.

Log in with the machine identity, if the user has set one up:

```bash
export INFISICAL_TOKEN=$(infisical login --method=universal-auth --silent --plain)
```

This reads `INFISICAL_UNIVERSAL_AUTH_CLIENT_ID` and
`INFISICAL_UNIVERSAL_AUTH_CLIENT_SECRET`. If they aren't set, ask the user to
create a machine identity (see the meta-repo's README) rather than working
around it. `INFISICAL_PROJECT_ID`, if set, is the project to use.

```bash
infisical secrets --projectId "$INFISICAL_PROJECT_ID" --env dev            # list
infisical secrets get NAME --projectId "$INFISICAL_PROJECT_ID" --env dev --plain
infisical run --projectId "$INFISICAL_PROJECT_ID" --env dev -- <command>   # inject as env vars
```

Prefer `infisical run`: the values go straight into the process, not your
output. The identity may be read-only; if a write is refused, ask the user.
