# Agent workflow

Operational steps that turn [AGENTS.md](../AGENTS.md) into a repeatable cycle. This document is subordinate to AGENTS.md and [DECISIONS](DECISIONS.md); if they conflict, they win. It does not grant new permissions.

External instruction provenance lives in [AI_WORKFLOW](AI_WORKFLOW.md). Adapted practices live in [engineering/PRACTICES](engineering/PRACTICES.md).

## Roles

| Role               | Owns                                                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Owner              | Direction, playtests, and approval for merging, deployment, dependencies and material scope changes.                   |
| Implementing agent | One task brief, one branch, one worktree. Reports evidence; does not merge.                                            |
| Integration owner  | One at a time. Resolves conflicts, verifies the combined state, and is the only role that merges after owner approval. |

If the owner has not named an integration owner, the owner is the integration owner.

## The cycle

1. Orient.
2. Take a task brief.
3. Isolate the work.
4. Implement.
5. Verify against the definition of done.
6. Hand off.
7. Open a PR with evidence.
8. Merge only with approval, then verify the remote result.

### 1. Orient

Run this before changing anything:

```shell
git fetch origin --prune
git status --short --branch
git log --oneline -5
git worktree list
```

Then read `AGENTS.md`, `docs/STATUS.md`, `docs/DECISIONS.md`, and the relevant design/backlog section. Confirm which work is already approved so it is not re-requested.

A stale local clone is a real failure mode in this repository. If `git status` shows the branch behind `origin/<branch>`, fast-forward before working:

```shell
git switch main
git merge --ff-only origin/main
```

### 2. Take a task brief

A task is only actionable when these fields are filled. If they are missing, do read-only investigation and propose the brief; do not start changing production code.

```markdown
Task: <one sentence outcome>
Backlog ref: <M1 / supporting task / issue link>
Approved by: <owner message or DECISIONS id>
Acceptance: <observable checks that decide success>
Out of scope: <explicit exclusions>
Touch points: <expected files or modules>
```

### 3. Isolate the work

Never implement directly on `main`. One branch and one worktree per task:

```shell
git fetch origin --prune
git worktree add ../worktrees/<task-slug> -b <type>/<task-slug> origin/main
cd ../worktrees/<task-slug>
npm ci
```

Branch prefixes: `feat/`, `fix/`, `docs/`, `chore/`, `test/`.

### 4. Implement

- Keep simulation logic in `src/engine`, typed content in `src/content`, presentation in `src/ui`.
- Prefer the smallest change that satisfies the acceptance criteria.
- Reproduce a defect before fixing it; add a regression check when the behaviour warrants one.
- Do not weaken a test, suppress a diagnostic, or introduce a dependency to get a green run.

### 5. Verify

Run the project checks and record the literal result:

```shell
npm run check        # format, lint, types, unit tests, build
npm run test:e2e     # requires a prior build and Chromium
```

Definition of done:

| Area      | Requirement                                                                |
| --------- | -------------------------------------------------------------------------- |
| Behaviour | Acceptance criteria demonstrably met, or the gap is stated.                |
| Checks    | `npm run check` passes; browser tests pass when UI changed.                |
| Tests     | New behaviour has meaningful tests, not restated constants.                |
| Saves     | Any progress-affecting change survives load, invalid import and migration. |
| Docs      | STATUS updated; new decisions recorded in DECISIONS with real status.      |
| Honesty   | No success claim without a result from the current commit.                 |

### 6. Hand off

End `docs/STATUS.md` with this block filled in factually:

```markdown
## Handoff

- Branch / commit:
- Completed:
- Checks run (literal results):
- Failures or unverified items:
- Pending approvals:
- Next concrete task:
```

Do not embed the commit's own SHA inside that commit; git history records identity. Verify it after committing instead.

### 7. Open a PR

Use the repository pull request template. The description explains the problem, the resulting behaviour, the validation actually performed, and the limitations. Small PRs review better than large ones.

### 8. Merge

Merging requires current owner approval for that change. Before reporting a merge:

```shell
git fetch origin --prune
git log --oneline -3 origin/main
```

Confirm the PR head matches the tested commit and that CI is green for it.

## Concurrency

Run parallel work only when the owner explicitly asks for it. Availability of agents is not permission to spawn them.

- Separate worktree and branch per task.
- One named owner per task.
- Agree shared interfaces, content IDs and save schema before parallel edits.
- A single integration owner merges and verifies the combined result.
- Never let two agents edit one working tree.

## Routine versus approval

| Do without asking                               | Ask first                                 |
| ----------------------------------------------- | ----------------------------------------- |
| Edits, tests, refactors inside an approved task | Merging a PR                              |
| Running checks and fixing failures              | Deployment or hosting                     |
| Adding tests for changed behaviour              | New runtime dependencies                  |
| Updating STATUS and recording a decision        | Changing agreed scope or game direction   |
| Opening a draft PR for review                   | Changing repository visibility or licence |

## Anti-patterns

- Starting implementation from an unfilled task brief.
- Claiming CI passed without checking the tested commit.
- Expanding content to hide a weak core loop.
- Treating a proposal in DESIGN as an approved requirement.
- Copying external skills into the repo without the adoption gate in AI_WORKFLOW.
