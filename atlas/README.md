# site-theme: how it works

Mapped at 2026-12-14 from commit e7adfab by Atlas 1.29.0.

## What this is

14 parts, in JavaScript (54 files), Astro (45 files), TypeScript (20 files), CSS (4 files) and HTML (2 files). Work enters through 7 doors; CI, Release and @mcptoolshop/site-theme each reach 5 parts, and CI is followed because a pull request goes through it. It publishes to npm. It deploys a site to GitHub Pages. People run site-theme. People import @mcptoolshop/site-theme.

## What changed since 2026-12-05 (9684a4b)

- tests now imports the site.
- Deploy site to GitHub Pages's push trigger now also names `components/**`, `layouts/**`, `styles/**` and `types/**`.
- Release now also starts when a tag matching `v*` is pushed.
- Release no longer starts when a release is published.
- And 2 more changes to doors.
- AGENTS.md is now also read by tests/fuzz.test.js.
- CHANGELOG.md is now also read by .github/workflows/release.yml.
- README.md is now also read by tests/fuzz.test.js.
- And 9 more new writers and readers of places.
- cli/init.mjs now starts at `runCli`; it started at `die`.
- 11 files added and 48 changed content, across 11 parts.

## What comes in

1. **CI.** On a pull request to main; on a push to main touching 12 paths; or by hand. Runs cli/init.mjs and tests/; checks types/.
2. **Release.** When a tag matching `v*` is pushed; or by hand. Runs cli/init.mjs and tests/; checks types/.
3. **Deploy site to GitHub Pages.** On a push to main touching 6 paths; or by hand. Runs site/astro.config.mjs and site/src/.
4. **Dogfood.** On a push to main touching 4 paths; or by hand. On main, it runs cli/init.mjs.
5. **OpenSSF Scorecard.** On a `branch_protection_rule` event; on a schedule (`47 16 * * 5`), Friday at 16:47 UTC; or by hand. Runs no file this map can see.
6. **@mcptoolshop/site-theme** (the package people import). Loads types/config.ts, cli/front-door/index.mjs, cli/front-door/mcp.mjs and 21 more.
7. **site-theme** (a command people run). Runs cli/init.mjs.

## What happens through CI

1. The workflow runs cli/init.mjs in cli and tests/ in tests; it checks types/ in types.
2. That reaches lib (1 file) and the site (1 file).
3. It runs git.
4. It uploads coverage to Codecov.

## Who reads the results

CI writes nothing this map can see.

## The other doors

**Release** runs cli/init.mjs and tests/, checks types/, reaches lib and the site, runs git, uploads dist-tarballs/* and files named at run time to the release, and publishes to npm and creates a GitHub release (on a run by hand, only with dry_run false).

**Deploy site to GitHub Pages** runs site/astro.config.mjs and site/src/, reaches components, lib and types, and deploys the site.

**Dogfood** runs cli/init.mjs on main, runs git, and sends a dispatch to dogfood-lab/testing-os on main.

**OpenSSF Scorecard** runs no file this map can see and uploads a SARIF report to code scanning.

**@mcptoolshop/site-theme** (the package people import) loads types/config.ts, cli/front-door/index.mjs, cli/front-door/mcp.mjs and 21 more, and reaches lib.

**site-theme** (a command people run) runs cli/init.mjs and runs git.

## What breaks what

- **lib** is imported by 1 part (components), and by 1 more only from tests; it sits on the path of 4 doors.
- **types** is imported by 1 part (the site) and sits on the path of 4 doors.
- **components** is imported by 1 part (the site) and sits on the path of 2 doors.
- **cli** is imported only from tests, by 1 part (tests), and sits on the path of 5 doors.
- **the site** is imported only from tests, by 1 part (tests), and sits on the path of 3 doors.
- **tests** is imported by no other part and sits on the path of 2 doors.

styles holds only CSS files, which this map does not read, so what uses it cannot be seen.

## What tends to change together

No two source files changed together often enough to name.

Window: 180 days; a pair counts from 3 shared commits, since 1 source file reaches 10 revisions; the floor rises to 10 when 25 do.

## What no test touches

Every code part this map reads is imported by at least one test.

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

Beside the path, cli/front-door/index.mjs also calls cli/front-door/report.mjs, cli/front-door/generate.mjs, cli/front-door/standard.mjs, cli/front-door/eval.mjs and 2 more files. Beside the path, cli/front-door/verify.mjs also calls cli/front-door/model.mjs, cli/front-door/minimality.mjs, cli/front-door/doctest.mjs, cli/front-door/attestation.mjs and 2 more files.

## What this map cannot see

- 5 writes and 2 reads use paths built at run time and are not named here.
- 12 writes and 44 reads go to the directory the command is run in, not to this repository.
- 7 writes and 2 reads go to a temporary directory, not to this repository.
- 6 reads go to the directory the command is run in, a temporary directory or a path their caller passes, not to this repository.
- 5 reads go to the directory the command is run in or a temporary directory, not to this repository.
- 2 writes and 2 reads go to a path their caller passes, not to this repository.
- 8 commands are built at run time and not followed, 3 of them in tests.
- Statistics confidence is low: fewer than 25 source files reach 10 revisions in the window.

Regenerate with `npx --yes @dogfood-lab/atlas map`.
