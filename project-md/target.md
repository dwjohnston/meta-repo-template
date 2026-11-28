

```

meta-repo-template/
    .root/
        AGENT.md # contains the index 
    skills/
        shared/
            .agents/
                skills/
        third-party/
            // as above
            skills-lock.json
        personal/
            //as above
            .gitignore # ignores everything except the folders down to .agents/skills/


```gitignore
# skills/personal/.gitignore
# Personal skills stay out of git; only the empty folder path is kept.
/*
!/.gitignore
!/.agents/
/.agents/*
!/.agents/skills/
/.agents/skills/*
!/.agents/skills/.gitkeep
```

```yaml
# meta-repo.yaml

# The host folder your repos live in. `~` is expanded.
# Per person: set it in meta-repo.local.yaml.
root: "~/git-workspace"

# Folders under root, each mounted at /workspace/<path>.
folders:
  - path: "agent-skills"
  - path: "thunderjar"
    description: The thunderjar implementation
    separate_mounts:
      - node_modules

install-skills-for:
    - name: claude
      folder: ~/.claude/skills
    - name: copilot
      folder: ~/.copilot/skills
```


```


turns into: 

```
~/
    .claude/
        skills/
            <skill-name>/     # one per skill from shared/, third-party/, personal/
                SKILL.md
    .copilot/
        skills/
            <skill-name>/     # same set as above
                SKILL.md

/workspace/
    agent-skills/         # mounted from ~/git-workspace/agent-skills
    thunderjar/           # mounted from ~/git-workspace/thunderjar
        node_modules/     # separate named volume, not the host folder
```

