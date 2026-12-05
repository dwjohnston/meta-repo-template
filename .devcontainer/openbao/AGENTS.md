## Secrets (OpenBao)

Secrets come from [OpenBao](https://openbao.org/docs/), an open-source fork of
HashiCorp Vault running beside this container at `http://openbao:8200`. Use
the `bao` CLI; `BAO_ADDR` already points there. Don't look for secrets in
`.env` files, and don't write secret values into files, commits or chat.

Log in as the `agent` AppRole. Its credentials are in `/run/openbao/`:

```bash
export BAO_TOKEN=$(bao write -field=token auth/approle/login \
    role_id=@/run/openbao/role-id secret_id=@/run/openbao/secret-id)
```

The token lasts an hour; log in again when you get `permission denied` on
something that worked before.

What you can read:

- Static secrets under `secret/agent/` (KV version 2):
  ```bash
  bao kv list -mount=secret agent
  bao kv get -mount=secret agent/<name>                    # all fields
  bao kv get -mount=secret -field=<FIELD> agent/<name>     # one value
  ```
- Dynamic database credentials from roles named `agent-*`, if the user has set
  any up. Each read creates a new, short-lived user:
  ```bash
  bao read database/creds/agent-<role>
  ```

Pass values straight into the command that needs them, e.g.
`API_KEY=$(bao kv get -mount=secret -field=API_KEY agent/myapp) npm start`,
rather than printing them. Your access is read-only. If you need a secret you
can't read, ask the user to add it under `secret/agent/`.
