# site-theme: how it works

Mapped at 2027-01-02 from commit 60d08ff by Atlas 1.28.0.

## What this is

14 parts, in JavaScript (66 files), Astro (48 files), TypeScript (20 files), CSS (4 files) and HTML (2 files). Work enters through 7 doors; the busiest is @mcptoolshop/site-theme, which reaches 5 parts. It publishes to npm. It deploys a site to GitHub Pages. People run site-theme. People import @mcptoolshop/site-theme.

## What changed since 2026-12-29 (bf21029)

- @mcptoolshop/site-theme now also runs components/StarlightSearch.astro.
- components/StarlightSearch.astro is now read by tests/components-a11y.test.mjs.
- package.json is now also read by tests/components-a11y.test.mjs.
- site/src/components/Search.astro is now also read by tests/components-a11y.test.mjs.
- 1 file added and 19 changed content, across 6 parts.

## What comes in

1. **@mcptoolshop/site-theme** (the package people import). Loads types/config.ts, cli/front-door/index.mjs, cli/front-door/mcp.mjs and 23 more.
2. **CI.** On a pull request to main; on a push to main touching 12 paths; or by hand. Runs cli/init.mjs and tests/; checks types/.
3. **Deploy site to GitHub Pages.** On a push to main touching 6 paths; or by hand. Runs site/astro.config.mjs and site/src/.
4. **Release.** When a tag matching `v*` is pushed; or by hand. Runs cli/init.mjs and tests/; checks types/.
5. **Dogfood.** On a push to main touching 4 paths; or by hand. On main, it runs cli/init.mjs.
6. **OpenSSF Scorecard.** On a `branch_protection_rule` event; on a schedule (`47 16 * * 5`), Friday at 16:47 UTC; or by hand. Runs no file this map can see.
7. **site-theme** (a command people run). Runs cli/init.mjs.

## What happens through @mcptoolshop/site-theme

1. The package loads cli/front-door/index.mjs and cli/front-door/mcp.mjs in cli, 18 files in components, lib/accessible-tables.mjs in lib, styles/theme.css in styles, and 4 files in types.
   1. Inside cli/front-door/index.mjs, `main` does, in order:
      1. `verify`
      2. `renderJson`
      3. `renderHuman`
      4. `generate`
      5. `renderStandard`
      6. `runEval`
      7. `runAblationCli`
      8. `startServer`
   2. **`verify`** runs, in order: `finding`, `checkReferences`, `checkMinimality`, `checkDoctest`, `checkAttestation`, `checkGherkin` and `buildScorecard`.
   3. **`runAblationCli`** runs, in order: `syntheticCorpus`, `definePin`, `makeNodeExecutor` and `runAblation`.

## Who reads the results

@mcptoolshop/site-theme writes nothing this map can see.

## The other doors

**CI** runs cli/init.mjs and tests/, checks types/, reaches lib, runs git, and uploads coverage to Codecov.

**Deploy site to GitHub Pages** runs site/astro.config.mjs and site/src/, reaches components, lib and types, and deploys the site.

**Release** runs cli/init.mjs and tests/, checks types/, reaches lib, runs git, uploads dist-tarballs/* and files named at run time to the release, and publishes to npm and creates a GitHub release (on a run by hand, only with dry_run false).

**Dogfood** runs cli/init.mjs on main, runs git, and sends a dispatch to dogfood-lab/testing-os on main.

**OpenSSF Scorecard** runs no file this map can see and uploads a SARIF report to code scanning.

**site-theme** (a command people run) runs cli/init.mjs and runs git.

## What breaks what

- **lib** is imported by 2 parts (components, the site), and by 1 more only from tests; it sits on the path of 4 doors.
- **types** is imported by 1 part (the site) and sits on the path of 4 doors.
- **components** is imported by 1 part (the site) and sits on the path of 2 doors.
- **cli** is imported only from tests, by 1 part (tests), and sits on the path of 5 doors.
- **tests** is imported by no other part and sits on the path of 2 doors.

styles holds only CSS files, which this map does not read, so what uses it cannot be seen.

## What tends to change together

No two source files changed together often enough to name.

Window: 180 days; a pair counts from 3 shared commits, since 0 source files reach 10 revisions; the floor rises to 10 when 25 do.

## What no test touches

- **types** is imported by no test.

styles holds only CSS files, which this map does not read, so whether a test touches it cannot be seen.

## Written but never read

No place this map can see is written, so none goes unread.

## Helpers that look duplicated

No two parts export a helper that looks alike.

## Generated, never hand-edited

Nothing in this repository writes to a tracked place this map can see.

## Hand-authored

People write .claude/, .github/, docs/, receipts/, the repository root and site/. The data in assets/ and templates/ is written by no code this map names; 5 writes with paths built at run time may land here.

## Where to start

.github/workflows/ci.yml → cli/init.mjs → cli/front-door/index.mjs → cli/front-door/verify.mjs → cli/front-door/references.mjs → cli/front-door/extract.mjs

Read those in order to follow one pull request end to end.

Beside the path, cli/front-door/index.mjs also calls cli/front-door/report.mjs, cli/front-door/ablation/index.mjs, cli/front-door/generate.mjs, cli/front-door/standard.mjs and 2 more files. Beside the path, cli/front-door/verify.mjs also calls cli/front-door/model.mjs, cli/front-door/minimality.mjs, cli/front-door/doctest.mjs, cli/front-door/attestation.mjs and 2 more files.

## What this map cannot see

- 3 imports could not be resolved: `components/StarlightSearch.astro` imports `@astrojs/starlight/components/Search.astro`, which is not declared; `tests/app-template-security-a11y.test.mjs` imports a path built at run time; `tests/dogfood-and-safety.test.mjs` imports a path built at run time.
- 5 writes and 5 reads use paths built at run time and are not named here.
- 12 writes and 47 reads go to the directory the command is run in, not to this repository.
- 10 reads go to the directory the command is run in, a temporary directory or a path their caller passes, not to this repository.
- 8 writes go to a temporary directory, not to this repository.
- 2 writes and 4 reads go to a path their caller passes, not to this repository.
- 11 commands are built at run time and not followed, 3 of them in tests.
- Statistics confidence is low: fewer than 25 source files reach 10 revisions in the window.

Regenerate with `npx --yes @dogfood-lab/atlas map`.
