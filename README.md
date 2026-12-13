# Project Emergence

An incremental game of evolution, civilisation, technology and space.

Guide life from a cell into a civilisation and eventually a spacefaring society. Manage resources, buy structures, choose research and develop policies with upgrades, synergies and adaptive behaviour. The player retains strategic control throughout.

## Status

Private development repository. A React dashboard shell and automated checks are available; the economy, policies, saves and playable progression are not implemented yet. The initial colony is a milestone, while civilisation, technology and space remain core scope.

## Development

Use Node.js 24 and npm. From a checkout:

```sh
npm ci
npm run dev
```

Run `npm run check` for formatting, linting, types, unit tests and production build. For browser tests, run `npx playwright install --with-deps chromium`, then `npm run test:e2e`. See [development guide](docs/DEVELOPMENT.md).

## Start here

- [Design](docs/DESIGN.md)
- [Decisions](docs/DECISIONS.md)
- [Current status and handoff](docs/STATUS.md)
- [Backlog](docs/BACKLOG.md)
- [Research](docs/RESEARCH.md)
- [Agent workflow](docs/AGENT_WORKFLOW.md): operating cycle, task briefs and handoff.
- [AI workflow and provenance](docs/AI_WORKFLOW.md)
- [Agent instructions](AGENTS.md)

## Working together

The owner directs design and playtests; agents research, implement and verify agreed work. Use task branches and pull requests. Carry forward approvals for the current task; ask before new merges, deployment or material scope changes unless already authorised.

For a new session, read AGENTS.md, STATUS and DECISIONS, verify the actual repository state, and continue the next authorised task. Keep the full cell-to-space vision and player control.

No project licence has been selected. Third-party instruction notices apply only to the named upstream material. Do not publish the project without the owner's decision.
