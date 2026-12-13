# Development guide

## Requirements and commands

Node.js 24 and npm are required. Run `npm ci` after cloning or changing dependencies. Exact direct versions and package-lock.json are committed; do not bypass peer-dependency checks with force or legacy resolution.

| Command          | Purpose                                      |
| ---------------- | -------------------------------------------- |
| npm run dev      | Local Vite server                            |
| npm run build    | Type checking and production build into dist |
| npm run preview  | Serve the built app locally                  |
| npm run format   | Apply Prettier                               |
| npm run check    | Formatting, lint, types, unit tests, build   |
| npm run test:e2e | Chromium browser tests against the built app |

Install the browser once with `npx playwright install --with-deps chromium`. Build before browser tests. CI uses a fresh install and verifies the same commands. There is no deployment workflow or hosted playable release.

## Structure

- src/engine: pure simulation code with explicit time inputs; no React or browser globals.
- src/content: typed, stable content identifiers. Current era names describe planned scope.
- src/ui: dashboard presentation and interaction.
- tests/e2e: actual browser journeys, keyboard navigation and runtime errors.

The elapsed-time guard is a small tested foundation. It is not offline progression, a clock-tampering policy or a save system. No economy or gameplay balance has been implemented.

## Implementation expectations

Keep purchases and resource accounting atomic and deterministic. Introduce seeded randomness only when a feature needs it. Test meaningful invariants and edge cases. Save validation, versioned migrations, backup, export/import and recovery must precede reliance on persistent progress. Do not invent an offline cap without a design decision.

Research scientific claims before content implementation; record a source and label simplification or fiction. Keep policy effects in typed content and engine calculations, not UI event handlers. Implement one playable milestone before abstracting multiple future eras.

## Verification and handoff

Run relevant checks, inspect the UI and record exact results. GitHub Actions results are evidence only for their tested commit. Confirm the final PR head and merge state. Update STATUS after substantive work.

During initial setup, this assistant workspace could not directly access GitHub git transport or the npm registry. The connected GitHub API and GitHub Actions provided source publication and clean validation. A GitHub connection does not imply terminal authentication. Future agents should test their environment rather than assume the same restriction.
