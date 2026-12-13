# AI workflow and instruction provenance

## Adopted selection

The owner authorised development setup and its merge after approving selected Hermes guidance and engineering practices. The exact files and licences below were read before adapting a small project-local instruction set in [engineering practices](engineering/PRACTICES.md). AGENTS.md directs agents to use it.

No Hermes runtime, global skill bundle, upstream executable scripts, hooks or credential helpers are installed. Adaptations resolve permission and process conflicts in favour of the owner's instructions and AGENTS.md. No automatic upstream updates are enabled; changes require a fresh review. There is no claim of a universally strongest policy set.

| Practice              | Reviewed files                                                                                                                                                                                                                                                                                                                                                                                                   | Immutable revision                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Hermes GitHub         | [skills/software-development/github/SKILL.md](https://github.com/NousResearch/hermes-agent/blob/0cc22e86f9f24062c9e529428fb00f4fd51183df/skills/software-development/github/SKILL.md)<br>[skills/software-development/github/references/pr-workflow.md](https://github.com/NousResearch/hermes-agent/blob/0cc22e86f9f24062c9e529428fb00f4fd51183df/skills/software-development/github/references/pr-workflow.md) | 0cc22e86f9f24062c9e529428fb00f4fd51183df |
| Requirements planning | [skills/engineering/to-spec/SKILL.md](https://github.com/mattpocock/skills/blob/7dd7987c1ed67ba8703b93955830fc755546ec21/skills/engineering/to-spec/SKILL.md)                                                                                                                                                                                                                                                    | 7dd7987c1ed67ba8703b93955830fc755546ec21 |
| Systematic debugging  | [skills/systematic-debugging/SKILL.md](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/systematic-debugging/SKILL.md)                                                                                                                                                                                                                                                   | 522986dabe61efd8bee711a6ffe30df679cf6195 |
| Code quality review   | [skills/code-review-and-quality/SKILL.md](https://github.com/addyosmani/agent-skills/blob/57d90c8b288b6d87787e6451f24af6e095ef4488/skills/code-review-and-quality/SKILL.md)                                                                                                                                                                                                                                      | 57d90c8b288b6d87787e6451f24af6e095ef4488 |

Upstream licence texts are retained in [engineering/licenses](engineering/licenses). The practices document is a shortened project-specific adaptation, not an unchanged upstream skill. Its review/permission wording and game-specific engineering guidance differ from the originals. Source selection is based on task fit, not star counts as a quality guarantee.

## Development cycle

Agree on behaviour and acceptance criteria → task branch → implement and verify → playtest when applicable → revise from feedback → PR → merge under current owner authorisation.

Current permission covers development setup and merging it. It does not grant blanket future merges, deployment, paid services or a broader game implementation. Carry authorisation forward within the approved task without repeated questions.

Use the connected GitHub API when available; terminal credentials are separate. Verify actual CI and merge state. PR descriptions explain final behaviour, validation and limitations. Documentation-only changes do not need invented application tests.

Read STATUS, DECISIONS and relevant design/backlog sections at handoff. Different agents must use separate branches/worktrees when the owner requests parallel work. Tool availability alone is not permission to spawn agents.
