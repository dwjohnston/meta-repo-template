# OpenBao server config for the meta-repo sidecar. See compose.yaml.
ui = true

# Single-node integrated storage, on the openbao-data volume.
storage "raft" {
  path    = "/openbao/data"
  node_id = "openbao"
}

# Plain HTTP: only reachable on the Compose network and on the host's 127.0.0.1.
listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_disable = true
}

api_addr     = "http://openbao:8200"
cluster_addr = "http://openbao:8201"

# Auto-unseal with a key generated into the openbao-keys volume, so nobody has
# to unseal OpenBao after every restart. Anyone who can read that volume can
# decrypt openbao-data: the two are a pair.
seal "static" {
  current_key_id = "meta-repo-1"
  current_key    = "file:///keys/unseal.key"
}
