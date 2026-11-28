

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


```yaml
# meta-repo.yaml

install-skills-for:
    - name: claude
      folder: ~/.claude/skills
    - name: copilot
      folder: ~/.copilot/skills
    - name: workspace
      folder: /workspace/.agents/skills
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
    .agents/
        skills/
            <skill-name>/     # same set as above
                SKILL.md
```

