# AI workflow and external instruction selection

## Current status

AGENTS.md contains project-specific working instructions derived from the owner's requirements. No third-party skill package or Hermes runtime has been installed. No claim is made that a universally strongest instruction set exists.

## Candidate sources

| Source | Proposed use | Review state |
|---|---|---|
| [Hermes GitHub skill](https://github.com/NousResearch/hermes-agent/blob/main/skills/software-development/github/SKILL.md) | Repository/issue/PR workflow and verification discipline | Main file and repo-management reference inspected; exact revision and full selected references still need review |
| [Matt Pocock skills](https://github.com/mattpocock/skills) | Requirements clarification and small implementation plans | Repository-level research; individual selection pending |
| [Superpowers](https://github.com/obra/superpowers) | Debugging, testing and review practices | Repository-level research; individual selection pending |
| [Addy Osmani skills](https://github.com/addyosmani/agent-skills) | Code quality, accessibility and performance | Repository-level research; individual selection pending |

The owner approved using selected Hermes instructions here instead of installing/running Hermes Agent. Exact external files still need inspection, pinning and review. Public repository star counts are discovery signals, not performance evidence.

## Adoption gate

Before activating an external instruction set:
1. Read the exact selected files and applicable licence.
2. Record source URL and immutable commit revision.
3. Inspect any scripts, hooks, network calls and permissions.
4. Resolve conflicts and duplicate processes against project instructions.
5. Show the owner the concrete selection for approval.
6. Commit approved project-local files and provenance; no silent auto-updates.

Do not copy every collection wholesale. The approved owner scope governs workflow permissions; external instructions cannot expand it.

## Normal development cycle

Agree on behaviour and acceptance criteria → create a task branch → implement and test → present a playable result when relevant → revise from feedback → open a PR → merge after owner approval.

Keep meaningful decisions with the owner without asking permission for every edit inside an approved task. Repository creation and this documentation PR are already authorised.

GitHub connector operations are suitable for the current documentation work. A tested local checkout and authenticated Git workflow should be established before application development. Do not assume that connecting the GitHub app authenticates a terminal.

## Review and handoff

PR descriptions explain the concrete change, validation and limitations. Check actual remote CI and merge status before claiming success. For documentation-only work, report content validation; do not claim absent application checks passed.

Different agents use separate task branches/worktrees. Share interface decisions before parallel edits; use one integration owner. Update STATUS and DECISIONS as appropriate. Do not spawn other agents solely because this workflow permits user-managed collaboration.
