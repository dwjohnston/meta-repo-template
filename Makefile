SKILLS_SOURCE := dwjohnston/agent-skills

.PHONY: skills-add skills-update

# Install the skills from $(SKILLS_SOURCE).
skills-add:
	cd skills/third-party && bunx skills add $(SKILLS_SOURCE)

# Update installed skills to their latest versions.
skills-update:
	cd skills/third-party && bunx skills update
