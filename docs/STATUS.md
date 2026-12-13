# Current status

Upmal dated: 13 December 2026.

## State

Private repository Eskalade/project-emergence. Documentation PRs #1 and #2 are merged. PR #3 merged the development environment at a0fe4d0. The docs/agent-workflow branch adds reusable operating steps in [AGENT_WORKFLOW](AGENT_WORKFLOW.md) and a PR evidence template at .github/pull_request_template.md.

The React scientific-dashboard shell supports Overview, Policies, Research and Journal navigation. Era labels preserve cell-to-space scope. It is explicitly a development shell, not a playable economy.

Node 24, exact dependency versions, a lockfile, strict TypeScript, formatting, lint, unit tests, production build and Chromium browser checks are configured. Selected project-local engineering instructions are reviewed and pinned in AI_WORKFLOW. No Hermes runtime is installed.

## Verification

Setup run 49096515243 passed clean installation, formatting, lint, strict types, all 7 unit tests, production build, dependency audit and both Chromium browser tests. The final CI workflow uses the committed lockfile without rewriting source. Check its current result on PR #3 before merge.

Dependency resolution exposed unsupported TypeScript 7 / typescript-eslint compatibility; the setup uses supported TypeScript 6. Strict optional-property checking also caught a Playwright configuration issue, corrected by using an explicit worker count.

PR #3 merged after that setup, so its regression checks now run on main. Use GitHub Actions for the result on any given commit; this document does not substitute for a green run.

On the agent-workflow branch, `npm ci` and `npm run check` succeeded locally on Node 24 with the committed lockfile: formatting, lint, strict types, 7/7 unit tests and the production build all passed. The earlier note that this workspace blocked git transport and npm downloads no longer holds here; the stale clone first had to be fast-forwarded to origin/main. Test the local environment rather than assuming either state. The agent-workflow change itself is documentation only; no application tests were added or needed.

## Next work

The next proposed implementation milestone is the first playable colony economy: explicit resource production, player purchases, meaningful policy choices and protected saves. Use the backlog and confirm its concrete acceptance criteria with the owner before expanding beyond setup.

Opening target: first settlement under one hour of ordinary mixed play, broad policies introduced gradually, then civilisation, technology and space. Policy counts and balance values remain proposals. Research science before implementing related content.

## Limits and handoff

No economy, adaptive algorithm, save system, offline progression, deployment or playable release exists yet. The owner authorised this development setup and its merge; future merges and deployment need applicable approval. No other agents were launched.

Read AGENTS and DECISIONS, inspect branches and open PRs, and verify CI. Verify local tooling and authentication before relying on either.

## Handoff

- Branch: docs/agent-workflow (pushed; PR not yet opened).
- Completed: operating workflow doc, PR template, README/AGENTS links, stale-claim corrections.
- Checks run: `npm ci` (193 packages, 0 vulnerabilities); `npm run check` exit 0 (format, lint, strict types, 7/7 unit tests, production build); relative doc links resolve.
- Failures or unverified items: no PR opened (no gh CLI or token); CI not yet observed for this branch.
- Pending approvals: merge of the agent-workflow docs branch.
- Next concrete task: confirm M1 economy acceptance criteria with the owner.
