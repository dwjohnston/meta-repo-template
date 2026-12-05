# Self-initialization: OpenBao runs these requests once, the first time it
# starts with empty storage, then revokes the root token. Changing this file
# later has no effect on an existing instance: change it through the UI or
# CLI as admin instead, or delete the openbao-data volume to start over.
# https://openbao.org/docs/configuration/self-init/

initialize "policies" {
  # Full control, for the human at the UI or CLI.
  request "admin-policy" {
    operation = "update"
    path      = "sys/policies/acl/admin"
    data = {
      policy = <<-EOT
        path "*" {
          capabilities = ["create", "read", "update", "patch", "delete", "list", "sudo"]
        }
      EOT
    }
  }

  # What the agent in the dev container may do: read the KV secrets under
  # secret/agent/, and get dynamic credentials from any role named agent-*
  # (e.g. database/creds/agent-readonly) once you set one up.
  request "agent-policy" {
    operation = "update"
    path      = "sys/policies/acl/agent"
    data = {
      policy = <<-EOT
        path "secret/data/agent/*" {
          capabilities = ["read"]
        }
        path "secret/metadata/agent/*" {
          capabilities = ["read", "list"]
        }
        path "secret/metadata/agent" {
          capabilities = ["list"]
        }
        path "database/creds/agent-*" {
          capabilities = ["read"]
        }
      EOT
    }
  }
}

initialize "secrets" {
  request "enable-kv" {
    operation = "update"
    path      = "sys/mounts/secret"
    data = {
      type    = "kv"
      options = { version = "2" }
    }
  }
}

initialize "auth" {
  # The human: user `admin`, password generated into the openbao-keys volume.
  request "enable-userpass" {
    operation = "update"
    path      = "sys/auth/userpass"
    data      = { type = "userpass" }
  }
  request "admin-user" {
    operation = "update"
    path      = "auth/userpass/users/admin"
    data = {
      token_policies = ["admin"]
      password = {
        eval_type   = "string"
        eval_source = "file"
        path        = "/keys/admin-password"
      }
    }
  }

  # The agent: AppRole `agent`, whose role ID and secret ID are in the
  # openbao-agent volume, mounted read-only in the dev container.
  request "enable-approle" {
    operation = "update"
    path      = "sys/auth/approle"
    data      = { type = "approle" }
  }
  request "agent-role" {
    operation = "update"
    path      = "auth/approle/role/agent"
    data = {
      token_policies = ["agent"]
      token_ttl      = "1h"
      token_max_ttl  = "8h"
      secret_id_ttl  = "0"
    }
  }
  request "agent-role-id" {
    operation = "update"
    path      = "auth/approle/role/agent/role-id"
    data      = { role_id = "agent" }
  }
  request "agent-secret-id" {
    operation = "update"
    path      = "auth/approle/role/agent/custom-secret-id"
    data = {
      secret_id = {
        eval_type   = "string"
        eval_source = "file"
        path        = "/agent/secret-id"
      }
    }
  }
}
